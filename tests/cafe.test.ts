import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID,randomBytes} from 'node:crypto';
const directory=mkdtempSync(join(tmpdir(),'club7-cafe-'));process.env.CLUB7_DB_PATH=join(directory,'test.sqlite');process.env.RAZORPAY_KEY_ID='rzp_test_unit';process.env.RAZORPAY_KEY_SECRET='unit';
import {getDb} from '../src/lib/server/db';
import {createAdmin} from '../src/lib/server/auth';
import {createSlots,availableSlots,updateBooking} from '../src/lib/server/booking-store';
import {startCheckout,applyProviderPayment,bookingReceipt} from '../src/lib/server/payments';
import {cafeMenu,saveCafeItem,cafeForBooking,listCafeOrders,updateCafeOrder} from '../src/lib/server/cafe';
createAdmin('cafe@example.com','long-test-password-only');const admin=(getDb().prepare('SELECT id FROM admins').get() as {id:string}).id;
after(()=>{getDb().close();rmSync(directory,{recursive:true,force:true});});
const day='2099-06-01';createSlots({sport:'cricket',resource:'Turf 2',from:day,to:day,start:'16:00',end:'23:00',duration:60,pricePaise:100000,maxPeople:14,weekdays:[0,1,2,3,4,5,6]},admin);
function request(){const slot=availableSlots('cricket',day,60)[0];return {slotId:slot.id,quoteKey:slot.quoteKey,expectedVersion:slot.version,expectedPricePaise:slot.pricePaise,name:'Café Guest',phone:'9000090000',email:'cafe@example.com',people:8,notes:'',requestKey:randomUUID(),checkoutToken:randomBytes(32).toString('hex'),cafeServeAt:slot.endsAt};}
function choice(name='Plain Chai',quantity=2){const item=cafeMenu().find(i=>i.name===name)!;return {itemId:item.id,quantity,version:item.version};}
const query=(state='all')=>new URLSearchParams({from:day,to:day,state});
test('venue menu is seeded once with all hot/cold prices; unavailable/deleted items stay hidden',()=>{
 const menu=cafeMenu();assert.equal(menu.length,43);assert.equal(menu.find(i=>i.name==='Cappuccino · Hot')?.pricePaise,5000);assert.equal(menu.find(i=>i.name==='Cappuccino · Cold')?.pricePaise,12000);assert.equal(menu.find(i=>i.name==='Veggie Omelette')?.diet,'egg');
 assert.equal(cafeMenu().length,43);const item=menu.find(i=>i.name==='Kacha Aam')!;saveCafeItem({...item,available:false},admin);assert.ok(!cafeMenu().some(i=>i.id===item.id));assert.ok(cafeMenu(true).some(i=>i.id===item.id));assert.throws(()=>saveCafeItem({...item,pricePaise:9000},admin),/changed/);
 const current=cafeMenu(true).find(i=>i.id===item.id)!;saveCafeItem({id:item.id,version:current.version,action:'delete'},admin);assert.ok(!cafeMenu(true).some(i=>i.id===item.id));assert.equal(cafeMenu(true).length,42);
});
let receipt:ReturnType<typeof startCheckout>;
test('combined payment is server-priced, retry-safe and snapshots original menu prices',()=>{
 const payload={...request(),cafeItems:[choice()],cafeNotes:'After the game please',totalPaise:1,cafeTotalPaise:1};receipt=startCheckout(payload);assert.equal(receipt.totalPaise,105000);assert.equal(receipt.bookingAmountPaise,100000);assert.equal(receipt.cafe?.totalPaise,5000);assert.equal(receipt.cafe?.lines[0].quantity,2);
 const item=cafeMenu().find(i=>i.name==='Plain Chai')!;saveCafeItem({...item,pricePaise:3500},admin);
 assert.equal(startCheckout(payload).id,receipt.id);assert.equal(cafeForBooking(receipt.id)?.lines[0].unitPricePaise,2500);assert.equal(startCheckout(payload).totalPaise,105000);
 assert.throws(()=>startCheckout({...payload,cafeItems:[{...payload.cafeItems[0],quantity:3}]}),/Request changed/);
 assert.equal(listCafeOrders(query('active')).total,0);assert.equal(listCafeOrders(query()).total,1);
 assert.throws(()=>updateCafeOrder({bookingId:receipt.id,version:1,kitchenStatus:'preparing'},admin),/verified paid/);
});
test('basket tampering, sold out items, stale prices, duplicate items and out-of-slot times never reserve a slot',()=>{
 const before=(getDb().prepare('SELECT count(*) n FROM bookings').get() as {n:number}).n;const item=choice();const payload={...request(),cafeItems:[item]};
 for(const bad of [{cafeItems:[{...item,quantity:-1}]},{cafeItems:[{...item,quantity:1.5}]},{cafeItems:[{...item,quantity:31}]},{cafeItems:[item,item]},{cafeItems:[{...item,version:1}]},{cafeItems:[{...item,itemId:'fake'}]},{cafeServeAt:payload.cafeServeAt+900000},{cafeServeAt:payload.cafeServeAt-1000},{cafeNotes:'x'.repeat(501)}])assert.throws(()=>startCheckout({...payload,...bad}));
 const sold=cafeMenu().find(i=>i.name==='Veg Maggi')!;saveCafeItem({...sold,available:false},admin);assert.throws(()=>startCheckout({...payload,cafeItems:[{itemId:sold.id,quantity:1,version:sold.version}]}),/menu changed/);
 assert.equal((getDb().prepare('SELECT count(*) n FROM bookings').get() as {n:number}).n,before);
});
test('only exact captured combined amount confirms food; kitchen has versioned sequential stages',()=>{
 getDb().prepare("INSERT INTO paymentOrders(bookingId,orderId,amountPaise,createdAt) VALUES(?,?,?,?)").run(receipt.id,'order_Cafe',receipt.totalPaise,Date.now());
 assert.throws(()=>applyProviderPayment({id:'pay_Cafe',order_id:'order_Cafe',amount:100000,currency:'INR',status:'captured'}),/amount/);
 applyProviderPayment({id:'pay_Cafe',order_id:'order_Cafe',amount:105000,currency:'INR',status:'captured'});applyProviderPayment({id:'pay_Cafe',order_id:'order_Cafe',amount:105000,currency:'INR',status:'captured'});
 assert.equal(listCafeOrders(query('active')).total,1);assert.equal(bookingReceipt(receipt.id).cafe?.totalPaise,5000);
 assert.throws(()=>updateCafeOrder({bookingId:receipt.id,version:1,kitchenStatus:'served'},admin),/next kitchen/);
 updateCafeOrder({bookingId:receipt.id,version:1,kitchenStatus:'preparing'},admin);assert.throws(()=>updateCafeOrder({bookingId:receipt.id,version:1,kitchenStatus:'ready'},admin),/changed/);
 updateCafeOrder({bookingId:receipt.id,version:2,kitchenStatus:'ready'},admin);updateCafeOrder({bookingId:receipt.id,version:3,kitchenStatus:'served'},admin);
 assert.equal(listCafeOrders(query('active')).total,0);assert.equal(listCafeOrders(query('served')).total,1);
});
test('cancellation, expiry and refunds remove orders from kitchen preparation while retaining history',()=>{
 const payload={...request(),cafeItems:[choice('French Fries',1)]};const held=startCheckout(payload);getDb().prepare('UPDATE bookings SET holdExpiresAt=? WHERE id=?').run(Date.now()-1,held.id);bookingReceipt(held.id);assert.equal(listCafeOrders(query('active')).total,0);assert.equal(listCafeOrders(query('review')).total,1);
 updateBooking({id:receipt.id,action:'cancel'},admin);assert.equal(listCafeOrders(query('served')).total,0);assert.equal(listCafeOrders(query('review')).total,2);assert.ok(cafeForBooking(receipt.id));
 const next=startCheckout({...request(),cafeItems:[choice('French Fries',1)]});getDb().prepare('INSERT INTO paymentOrders(bookingId,orderId,amountPaise,createdAt) VALUES(?,?,?,?)').run(next.id,'order_Refund',next.totalPaise,Date.now());applyProviderPayment({id:'pay_Refund',order_id:'order_Refund',amount:next.totalPaise,currency:'INR',status:'captured'});assert.equal(listCafeOrders(query('active')).total,1);applyProviderPayment({id:'pay_Refund',order_id:'order_Refund',amount:next.totalPaise,currency:'INR',status:'captured',amount_refunded:100});assert.equal(listCafeOrders(query('active')).total,0);
 assert.throws(()=>updateCafeOrder({bookingId:next.id,version:1,kitchenStatus:'preparing'},admin),/verified paid/);
});
test('booking without café stays unchanged and no order is created; invalid queues/ranges rejected',()=>{const held=startCheckout(request());assert.equal(held.totalPaise,100000);assert.equal(held.cafe,null);assert.throws(()=>listCafeOrders(query('bad')),/queue/);assert.throws(()=>listCafeOrders(new URLSearchParams({from:'bad',to:day})),/dates/);});
