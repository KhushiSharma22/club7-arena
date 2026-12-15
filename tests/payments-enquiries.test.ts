import {test,after} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {randomUUID,randomBytes,createHmac} from "node:crypto";
const directory=mkdtempSync(join(tmpdir(),"club7-payments-"));process.env.CLUB7_DB_PATH=join(directory,"test.sqlite");
process.env.RAZORPAY_KEY_ID="rzp_test_unit";process.env.RAZORPAY_KEY_SECRET="unit-only-secret";process.env.RAZORPAY_WEBHOOK_SECRET="unit-webhook-secret";
import {getDb} from "../src/lib/server/db";
import {createAdmin} from "../src/lib/server/auth";
import {createSlots,availableSlots,updateBooking,listBookings} from "../src/lib/server/booking-store";
import {startCheckout,createPaymentOrder,verifyCheckout,bookingReceipt,ownedBooking,reconcileBooking,reconcileOrderLink,cancelCheckout} from "../src/lib/server/payments";
import {processCancellationRefunds} from "../src/lib/server/refunds";
import {cancellationQuote} from "../src/lib/cancellation-policy";
import {createEnquiry,listEnquiries,updateEnquiry} from "../src/lib/server/enquiries";
import {processWebhook} from "../src/lib/server/webhooks";
import {validSignature,type ProviderPayment,type ProviderOrder} from "../src/lib/server/razorpay";
createAdmin("staff@example.com","unit-only-long-password");const admin=(getDb().prepare("SELECT id FROM admins").get() as {id:string}).id;
const originalFetch=globalThis.fetch;const orders=new Map<string,ProviderOrder>(),payments=new Map<string,ProviderPayment>(),refunds=new Map<string,{id:string;payment_id:string;amount:number;currency:string;status:'processed'|'pending'|'failed'|'processing'}>();let sequence=0,orderCalls=0,refundCalls=0,refundNextStatus:'processed'|'pending'|'failed'|'processing'='processed',lastRefundKey='',failCreate=false;
globalThis.fetch=async(input,init)=>{
 const path=new URL(String(input)).pathname.replace('/v1/','');
 if(path.startsWith('payments/')&&path.endsWith('/refund')&&init?.method==='POST'){
  refundCalls++;const [,paymentId]=path.split('/'),data=JSON.parse(String(init.body)),paymentRow=payments.get(paymentId)!;lastRefundKey=new Headers(init.headers).get('X-Refund-Idempotency')||'';const item={id:`rfnd_unit${++sequence}`,payment_id:paymentId,amount:data.amount,currency:'INR' as const,status:refundNextStatus};refundNextStatus='processed';refunds.set(item.id,item);if(item.status==='processed')paymentRow.amount_refunded=(paymentRow.amount_refunded||0)+item.amount;paymentRow.status='captured';return Response.json(item);
 }
 if(path.startsWith('refunds/'))return Response.json(refunds.get(path.split('/')[1]));
 if(path==='orders'&&init?.method==='POST'){
  orderCalls++;const data=JSON.parse(String(init.body));const order={id:`order_unit${++sequence}`,...data};orders.set(order.id,order);
  if(failCreate){failCreate=false;throw new Error('Network interrupted after provider created order');}
  return Response.json(order);
 }
 if(path.startsWith('payments/'))return Response.json(payments.get(path.split('/')[1]));
 if(path.endsWith('/payments'))return Response.json({items:[...payments.values()].filter(p=>p.order_id===path.split('/')[1])});
 return Response.json(orders.get(path.split('/')[1]));
};
function fixture(){const resource=`Court ${++sequence}`;createSlots({sport:"pickleball",resource,from:"2099-01-01",to:"2099-01-01",start:"18:00",end:"19:00",duration:60,pricePaise:50000,maxPeople:4,weekdays:[0,1,2,3,4,5,6]},admin);const slot=availableSlots("pickleball","2099-01-01").find(s=>s.resource===resource)!;const payload={slotId:slot.id,expectedVersion:slot.version,expectedPricePaise:slot.pricePaise,name:"Test Customer",email:"customer@example.com",phone:"9999999999",people:2,notes:"Test only",requestKey:randomUUID(),checkoutToken:randomBytes(32).toString('hex')};const booking=startCheckout(payload);return {slot,payload,booking,proof:{bookingId:booking.id,token:booking.token}};}
function payment(orderId:string,status="captured",amount=50000){const p={id:`pay_unit${++sequence}`,order_id:orderId,amount,currency:"INR",status,amount_refunded:0};payments.set(p.id,p);return p;}
function signed(orderId:string,paymentId:string){return {razorpay_payment_id:paymentId,razorpay_order_id:orderId,razorpay_signature:createHmac('sha256',process.env.RAZORPAY_KEY_SECRET!).update(`${orderId}|${paymentId}`).digest('hex')};}
function webhook(p:ProviderPayment,event="payment.captured",id=randomUUID()){const payload=event.startsWith('refund.')?{refund:{entity:{id:`rfnd_untracked${++sequence}`,payment_id:p.id,amount:p.amount_refunded||0,currency:'INR',status:event==='refund.failed'?'failed':'processed'}}}:{payment:{entity:{id:p.id}}};const raw=JSON.stringify({event,payload});return processWebhook(raw,createHmac('sha256',process.env.RAZORPAY_WEBHOOK_SECRET!).update(raw).digest('hex'),id);}
after(()=>{globalThis.fetch=originalFetch;getDb().close();rmSync(directory,{recursive:true,force:true});});
test('checkout retries reuse the booking, preserve hold and reject token theft',()=>{const f=fixture();assert.equal(startCheckout(f.payload).id,f.booking.id);assert.ok(f.booking.holdExpiresAt!>Date.now());assert.throws(()=>startCheckout({...f.payload,checkoutToken:randomBytes(32).toString('hex')}),/access/);assert.throws(()=>ownedBooking({...f.proof,token:randomBytes(32).toString('hex')}),/not found/);assert.throws(()=>updateBooking({id:f.booking.id,action:'approve'},admin),/verified/);});
test('customer cancellation releases only an unpaid checkout hold and rejects a payment in progress',async()=>{const f=fixture();const cancelled=await cancelCheckout(f.proof);assert.equal(cancelled.status,'cancelled');assert.equal(cancelled.cancelledReason,'Customer cancelled checkout');assert.ok(availableSlots('pickleball','2099-01-01').some(s=>s.id===f.slot.id));assert.equal((await cancelCheckout(f.proof)).status,'cancelled');const paidAttempt=fixture(),o=await createPaymentOrder(paidAttempt.proof);payment(o.orderId!,'authorized');await assert.rejects(cancelCheckout(paidAttempt.proof),/payment is in progress/i);assert.equal(bookingReceipt(paidAttempt.booking.id).status,'pending');assert.equal(availableSlots('pickleball','2099-01-01').some(s=>s.id===paidAttempt.slot.id),false);});
test('cancellation cutoffs are exact and apply equally to game and café amounts',()=>{
 const now=Date.now(),args={gameAmountPaise:10001,cafeAmountPaise:9999};
 assert.deepEqual([cancellationQuote({startsAt:now+48*3600000,...args,now}).tier,cancellationQuote({startsAt:now+48*3600000,...args,now}).totalRefundPaise],['full',20000]);
 assert.equal(cancellationQuote({startsAt:now+24*3600000,...args,now}).totalRefundPaise,9999);
 assert.equal(cancellationQuote({startsAt:now+24*3600000-1,...args,now}).tier,'none');
 assert.equal(cancellationQuote({startsAt:now-1,...args,now}).allowed,false);
});
test('paid customer cancellation releases slot, queues policy email and automatically refunds original Razorpay payment once',async()=>{
 const f=fixture(),o=await createPaymentOrder(f.proof),p=payment(o.orderId!,'captured',55000);
 getDb().prepare('UPDATE paymentOrders SET amountPaise=55000 WHERE bookingId=?').run(f.booking.id);
 const startsAt=Date.now()+30*3600000;getDb().prepare('UPDATE bookings SET totalPaise=55000,startsAt=?,endsAt=? WHERE id=?').run(startsAt,startsAt+3600000,f.booking.id);
 getDb().prepare('INSERT INTO cafeOrders(bookingId,lines,totalPaise,serveAt,notes,kitchenStatus,createdAt) VALUES(?,?,?,?,?,?,?)').run(f.booking.id,JSON.stringify([{itemId:'item',name:'Café item',category:'Food',quantity:1,unitPricePaise:5000,totalPaise:5000}]),5000,startsAt,'','queued',Date.now());
 const verified=await verifyCheckout({...f.proof,...signed(o.orderId!,p.id)});assert.equal(verified.status,'confirmed');
 const before=refundCalls,cancelled=await cancelCheckout(f.proof);assert.equal(cancelled.status,'cancelled');assert.equal(cancelled.cancellationQuote.cafeRefundPaise,2500);assert.equal(cancelled.refund?.amountPaise,27500);assert.equal(cancelled.refund?.state,'processed');assert.equal(refundCalls,before+1);assert.equal((await cancelCheckout(f.proof)).refund?.amountPaise,27500);assert.equal(refundCalls,before+1);
 assert.equal(p.amount_refunded,27500);assert.equal(availableSlots('pickleball','2099-01-01').some(s=>s.id===f.slot.id),true);
 const emailRows=getDb().prepare("SELECT audience,kind FROM emailJobs WHERE reference=? AND kind='booking-cancelled'").all(f.booking.id) as {audience:string;kind:string}[];assert.ok(emailRows.some(row=>row.audience==='owner'));assert.ok(emailRows.some(row=>row.audience==='customer'));
 const day=new Date(startsAt+19800000).toISOString().slice(0,10),adminBooking=listBookings(day,day).find(row=>row.id===f.booking.id)!;assert.equal(adminBooking.refundState,'processed');assert.equal(adminBooking.cancellationRefundPaise,27500);
});
test('refund failures retry with a new request key; payment mismatch is held for staff review without calling Razorpay',async()=>{
 const f=fixture(),o=await createPaymentOrder(f.proof),p=payment(o.orderId!,'captured',50000);await verifyCheckout({...f.proof,...signed(o.orderId!,p.id)});
 getDb().prepare('UPDATE bookings SET startsAt=? WHERE id=?').run(Date.now()+72*3600000,f.booking.id);
 const before=refundCalls;refundNextStatus='failed';const failed=await cancelCheckout(f.proof);assert.equal(failed.refund?.state,'queued');assert.equal(p.amount_refunded||0,0);const firstKey=lastRefundKey;assert.ok(firstKey);
 const queuedKey=(getDb().prepare('SELECT idempotencyKey FROM bookingCancellations WHERE bookingId=?').get(f.booking.id) as {idempotencyKey:string}).idempotencyKey;assert.notEqual(queuedKey,firstKey);getDb().prepare('UPDATE bookingCancellations SET nextAttemptAt=0 WHERE bookingId=?').run(f.booking.id);await processCancellationRefunds();assert.equal(refundCalls,before+2);assert.notEqual(lastRefundKey,firstKey);assert.equal(bookingReceipt(f.booking.id).refund?.state,'processed');
 const bad=fixture(),badOrder=await createPaymentOrder(bad.proof),badPayment=payment(badOrder.orderId!,'captured',50000);await verifyCheckout({...bad.proof,...signed(badOrder.orderId!,badPayment.id)});getDb().prepare("INSERT INTO payments(id,bookingId,orderId,amountPaise,currency,status,updatedAt) VALUES(?,?,?,50000,'INR','captured',?)").run('pay_duplicate_capture',bad.booking.id,badOrder.orderId,Date.now());getDb().prepare('UPDATE bookings SET startsAt=? WHERE id=?').run(Date.now()+72*3600000,bad.booking.id);const calls=refundCalls;await assert.rejects(cancelCheckout(bad.proof),/needs staff review/i);assert.equal(refundCalls,calls);assert.equal(bookingReceipt(bad.booking.id).paymentReview,true);
});
test('one order per booking, verified captured payment confirms and duplicate callback is harmless',async()=>{const f=fixture(),before=orderCalls;const o=await createPaymentOrder(f.proof);assert.equal((await createPaymentOrder(f.proof)).orderId,o.orderId);assert.equal(orderCalls,before+1);const p=payment(o.orderId!);const result=await verifyCheckout({...f.proof,...signed(o.orderId!,p.id)});assert.equal(result.status,'confirmed');assert.equal(result.paymentStatus,'paid');assert.equal((await verifyCheckout({...f.proof,...signed(o.orderId!,p.id)})).status,'confirmed');assert.equal(availableSlots('pickleball','2099-01-01').some(s=>s.id===f.slot.id),false);});
test('bad signatures, wrong amounts, foreign orders and authorization alone do not confirm',async()=>{const f=fixture(),o=await createPaymentOrder(f.proof),p=payment(o.orderId!,'authorized');await assert.rejects(verifyCheckout({...f.proof,...signed(o.orderId!,p.id),razorpay_signature:'0'.repeat(64)}),/signature/);assert.equal((await verifyCheckout({...f.proof,...signed(o.orderId!,p.id)})).paymentStatus,'pending');p.status='captured';p.amount=1;await assert.rejects(verifyCheckout({...f.proof,...signed(o.orderId!,p.id)}),/amount/);p.amount=50000;p.order_id='order_foreign';await assert.rejects(verifyCheckout({...f.proof,...signed(o.orderId!,p.id)}),/belong/);});
test('expired holds release slots; late capture is recorded for staff review without stealing a replacement booking',async()=>{const f=fixture(),o=await createPaymentOrder(f.proof);getDb().prepare('UPDATE bookings SET holdExpiresAt=1 WHERE id=?').run(f.booking.id);assert.ok(availableSlots('pickleball','2099-01-01').some(s=>s.id===f.slot.id));const replacement=startCheckout({...f.payload,requestKey:randomUUID(),checkoutToken:randomBytes(32).toString('hex')});const p=payment(o.orderId!);const receipt=await verifyCheckout({...f.proof,...signed(o.orderId!,p.id)});assert.equal(receipt.status,'cancelled');assert.equal(receipt.paymentStatus,'paid');assert.equal(receipt.paymentReview,true);assert.equal(bookingReceipt(replacement.id).status,'pending');});
test('signed webhooks deduplicate and stale failure notifications cannot downgrade a captured payment',async()=>{const f=fixture(),o=await createPaymentOrder(f.proof),p=payment(o.orderId!),eventId=randomUUID();assert.deepEqual(await webhook(p,'payment.captured',eventId),{received:true});assert.deepEqual(await webhook(p,'payment.captured',eventId),{received:true,duplicate:true});await webhook(p,'payment.failed');assert.equal(bookingReceipt(f.booking.id).status,'confirmed');await assert.rejects(processWebhook('{}','x'),/signature/);});
test('refunds are visible and flagged without pretending cancellation sends a refund',async()=>{const f=fixture(),o=await createPaymentOrder(f.proof),p=payment(o.orderId!);await webhook(p);p.amount_refunded=20000;await webhook(p,'refund.processed');const b=listBookings('2099-01-01','2099-01-01').find(b=>b.id===f.booking.id)!;assert.equal(b.refundedPaise,20000);assert.equal(b.paymentReview,1);updateBooking({id:b.id,action:'cancel'},admin);assert.equal(bookingReceipt(b.id).paymentStatus,'paid');});
test('uncertain order creation never creates a second order; staff can recover a validated provider receipt',async()=>{const f=fixture(),before=orderCalls;failCreate=true;await assert.rejects(createPaymentOrder(f.proof),/interrupted/);await assert.rejects(createPaymentOrder(f.proof),/review/);assert.equal(orderCalls,before+1);const o=[...orders.values()].find(o=>o.receipt===f.booking.id)!;await reconcileOrderLink({bookingId:f.booking.id,orderId:o.id},admin);assert.equal((await createPaymentOrder(f.proof)).orderId,o.id);payment(o.id);assert.equal((await reconcileBooking(f.booking.id,admin)).status,'confirmed');});
test('all five enquiry forms persist structured details with safe idempotent retries',()=>{const base={name:'Parent / Contact',phone:'9999999999',requestKey:randomUUID()};const samples=[{type:'birthday',headcount:'20',notes:'Cake & snacks'},{type:'corporate',headcount:45,preferredDate:'2099-01-02'},{type:'tournament',team:'Test XI',sport:'Box Cricket',squad:'11',players:'A\nB',timing:'Just registering interest',email:'captain@example.com'},{type:'academy',age:'10',experience:'Just starting out'},{type:'booking',sport:'football',preferredDate:'2099-01-03',time:'18:00',duration:'60',people:'10'}];for(const sample of samples){const data={...base,...sample,requestKey:randomUUID()},r=createEnquiry(data);assert.equal(createEnquiry(data).id,r.id);assert.throws(()=>createEnquiry({...data,name:'Changed'}),/changed/);const list=listEnquiries(new URLSearchParams({type:sample.type}));assert.ok(list.enquiries.some(e=>e.id===r.id));}});
test('invalid form payloads are rejected; enquiry search, statuses and optimistic staff edits work',()=>{assert.throws(()=>createEnquiry({type:'academy',name:'X',phone:'bad',experience:'Just starting out',requestKey:randomUUID()}),/phone/);assert.throws(()=>createEnquiry({type:'birthday',name:'X',phone:'9999999999',headcount:0,requestKey:randomUUID()}),/guest/);const row=listEnquiries(new URLSearchParams({q:'Test XI'})).enquiries[0];assert.ok(row);updateEnquiry({id:row.id,status:'contacted',staffNotes:'Called captain; awaiting dates',updatedAt:row.updatedAt},admin);assert.throws(()=>updateEnquiry({id:row.id,status:'closed',updatedAt:row.updatedAt},admin),/another staff/);const result=listEnquiries(new URLSearchParams({status:'contacted',q:'Test XI'}));assert.equal(result.total,1);assert.equal(result.enquiries[0].staffNotes,'Called captain; awaiting dates');assert.equal(validSignature('body','0'.repeat(64),'secret'),false);});
test('shared Turf 2 inventory hides all overlapping football/cricket times, keeps adjacent and independent areas free, restores on expiry',()=>{
 const base={resource:'Turf 2',from:'2099-02-01',to:'2099-02-01',start:'18:00',end:'20:00',duration:60,pricePaise:50000,maxPeople:14,weekdays:[0,1,2,3,4,5,6]};
 assert.equal(createSlots({...base,sport:'cricket'},admin).created,2);
 assert.equal(createSlots({...base,sport:'football',resource:'TURF-2',start:'17:30',end:'20:30',duration:30},admin).created,6);
 createSlots({...base,sport:'cricket',resource:'Turf 1'},admin);
 const cricket=availableSlots('cricket','2099-02-01').find(s=>s.resource==='Turf 2')!,football=availableSlots('football','2099-02-01',60).find(s=>s.resource==='TURF-2'&&s.startsAt===cricket.startsAt)!;
 function request(slot:typeof cricket){return {slotId:slot.id,quoteKey:slot.quoteKey,expectedVersion:slot.version,expectedPricePaise:slot.pricePaise,name:'Shared Turf Test',email:'shared@example.com',phone:'9000090000',people:10,notes:'',requestKey:randomUUID(),checkoutToken:randomBytes(32).toString('hex')};}
 const held=startCheckout(request(cricket));
 const visible=availableSlots('football','2099-02-01');assert.equal(visible.some(s=>s.resource==='TURF-2'&&s.startsAt<cricket.endsAt&&s.endsAt>cricket.startsAt),false);
 assert.ok(visible.some(s=>s.resource==='TURF-2'&&s.endsAt===cricket.startsAt));assert.ok(availableSlots('cricket','2099-02-01').some(s=>s.resource==='Turf 1'));
 assert.throws(()=>startCheckout(request(football)),/no longer available/);
 getDb().prepare('UPDATE bookings SET holdExpiresAt=1 WHERE id=?').run(held.id);
 assert.ok(availableSlots('football','2099-02-01',60).some(s=>s.id===football.id));
 const footballHold=startCheckout(request(football));assert.equal(availableSlots('cricket','2099-02-01').some(s=>s.id===cricket.id),false);
 updateBooking({id:footballHold.id,action:'cancel'},admin);assert.ok(availableSlots('cricket','2099-02-01').some(s=>s.id===cricket.id));
});

test('inbox queues archive resolved records, retain notes, surface due follow-ups and clamp pagination',()=>{
 const ids=[0,1,2].map(i=>createEnquiry({type:'birthday',name:`Queue Customer ${i}`,phone:'9999999999',headcount:20,requestKey:randomUUID()}).id);
 const rows=()=>listEnquiries(new URLSearchParams({q:'Queue Customer'})).enquiries;
 let [first]=rows().filter(r=>r.id===ids[0]);
 updateEnquiry({id:first.id,status:'contacted',staffNotes:'Call tomorrow',followUpAt:Date.now()-60000,updatedAt:first.updatedAt},admin);
 assert.ok(listEnquiries(new URLSearchParams({queue:'overdue',q:'Queue Customer'})).enquiries.some(r=>r.id===first.id));
 first=rows().find(r=>r.id===first.id)!;
 updateEnquiry({id:first.id,status:'closed',staffNotes:first.staffNotes,updatedAt:first.updatedAt},admin);
 assert.equal(listEnquiries(new URLSearchParams({queue:'active',q:'Queue Customer'})).total,2);
 const archive=listEnquiries(new URLSearchParams({queue:'archive',q:'Queue Customer',page:'999'}));assert.equal(archive.page,1);assert.equal(archive.enquiries[0].staffNotes,'Call tomorrow');
 assert.equal(listEnquiries(new URLSearchParams({queue:'overdue',q:'Queue Customer'})).total,0);
 const saved=archive.enquiries[0];updateEnquiry({id:saved.id,status:'in_progress',staffNotes:saved.staffNotes,followUpAt:null,updatedAt:saved.updatedAt},admin);
 assert.equal(listEnquiries(new URLSearchParams({queue:'active',q:'Queue Customer'})).total,3);
 assert.equal(rows().find(r=>r.id===saved.id)!.followUpAt,null);
});
test('bulk enquiry updates are atomic, version protected, audited and never delete records',()=>{
 const data=[0,1].map(i=>createEnquiry({type:'academy',name:`Bulk Customer ${i}`,phone:'9999999999',experience:'Just starting out',requestKey:randomUUID()}));
 const rows=listEnquiries(new URLSearchParams({q:'Bulk Customer'})).enquiries;
 assert.throws(()=>updateEnquiry({status:'closed',items:[{id:rows[0].id,updatedAt:rows[0].updatedAt},{id:rows[1].id,updatedAt:1}]},admin),/nothing was updated/);
 assert.equal(listEnquiries(new URLSearchParams({queue:'active',q:'Bulk Customer'})).total,2);
 updateEnquiry({status:'closed',items:rows.map(({id,updatedAt})=>({id,updatedAt}))},admin);
 assert.equal(listEnquiries(new URLSearchParams({queue:'archive',q:'Bulk Customer'})).total,2);
 assert.equal(listEnquiries(new URLSearchParams({q:'Bulk Customer'})).total,data.length);
 assert.throws(()=>updateEnquiry({status:'closed',items:[null]},admin),/Invalid enquiry selection/);
 assert.throws(()=>updateEnquiry({status:'closed',items:[{id:rows[0].id,updatedAt:1},{id:rows[0].id,updatedAt:1}]},admin),/selection/);
 assert.equal((getDb().prepare("SELECT COUNT(*) AS n FROM audit WHERE action='enquiry.bulk.closed'").get() as {n:number}).n,2);
});

test('venue areas enforce Turf 1 cricket only, Turf 2 shared sports and pickleball',()=>{
 const data={from:'2099-03-01',to:'2099-03-01',start:'18:00',end:'19:00',duration:60,pricePaise:50000,maxPeople:14,weekdays:[0,1,2,3,4,5,6]};
 assert.throws(()=>createSlots({...data,sport:'football',resource:'TURF-1'},admin),/cricket only/);
 assert.throws(()=>createSlots({...data,sport:'pickleball',resource:'Turf 2'},admin),/cricket and football only/);
 assert.throws(()=>createSlots({...data,sport:'cricket',resource:'Pickleball Court'},admin),/pickleball only/);
 assert.equal(createSlots({...data,sport:'cricket',resource:'Turf 1'},admin).created,1);
 assert.equal(createSlots({...data,sport:'cricket',resource:'Turf 2'},admin).created,1);
 assert.equal(createSlots({...data,sport:'football',resource:'Turf 2'},admin).created,1);
 assert.equal(createSlots({...data,sport:'pickleball',resource:'Pickleball Court'},admin).created,1);
});
