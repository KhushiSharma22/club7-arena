import { randomUUID } from "node:crypto";
import { getDb } from "./db";
import { ApiError } from "./http";
import { razorpay, type ProviderPayment } from "./razorpay";
import { queueBookingEmail } from "./email";

type RefundRow = { bookingId:string; paymentId:string|null; amountPaise:number; state:string; idempotencyKey:string|null; providerRefundId:string|null; attempts:number; leaseToken:string|null; leaseUntil:number|null };
type ProviderRefund = { id:string; payment_id:string; amount:number; currency:string; status:"processed"|"pending"|"failed"|"processing" };
export function cancellationRefund(bookingId:string) {
 const row=getDb().prepare("SELECT gameRefundPaise,cafeRefundPaise,amountPaise,state,providerRefundId,failureReason,cancelledAt,updatedAt FROM bookingCancellations WHERE bookingId=?").get(bookingId) as ({gameRefundPaise:number;cafeRefundPaise:number;amountPaise:number;state:string;providerRefundId:string|null;failureReason:string;cancelledAt:number;updatedAt:number}|undefined);
 return row ? {gameRefundPaise:row.gameRefundPaise,cafeRefundPaise:row.cafeRefundPaise,amountPaise:row.amountPaise,state:row.state,providerRefundId:row.providerRefundId,failureReason:row.failureReason||null,cancelledAt:row.cancelledAt,updatedAt:row.updatedAt} : null;
}
function claim(now:number):RefundRow|null { return getDb().transaction(()=>{
 const db=getDb();
 const row=db.prepare("SELECT * FROM bookingCancellations WHERE ((state='queued' AND nextAttemptAt<=?) OR (state='pending' AND nextAttemptAt<=?) OR (state='processing' AND leaseUntil<=?)) ORDER BY nextAttemptAt,cancelledAt LIMIT 1").get(now,now,now) as RefundRow|undefined;
 if(!row)return null;const token=randomUUID();db.prepare("UPDATE bookingCancellations SET state='processing',leaseToken=?,leaseUntil=?,attempts=attempts+1,updatedAt=? WHERE bookingId=?").run(token,now+60000,now,row.bookingId);
 return {...row,state:'processing',leaseToken:token,attempts:row.attempts+1};
 }).immediate(); }
function complete(row:RefundRow,state:string,patch:{providerRefundId?:string|null;failureReason?:string;nextAttemptAt?:number;newKey?:string}={}) {
 const db=getDb(),now=Date.now();const current=db.prepare("SELECT state FROM bookingCancellations WHERE bookingId=?").get(row.bookingId) as {state:string}|undefined;
 if(!current)return;
 db.prepare("UPDATE bookingCancellations SET state=?,providerRefundId=coalesce(?,providerRefundId),failureReason=?,nextAttemptAt=?,idempotencyKey=coalesce(?,idempotencyKey),leaseToken=NULL,leaseUntil=NULL,updatedAt=? WHERE bookingId=?").run(state,patch.providerRefundId??null,patch.failureReason||"",patch.nextAttemptAt??0,patch.newKey??null,now,row.bookingId);
 if(state==='processed'||state==='needs_review')queueBookingEmail(row.bookingId,'booking-cancelled',`refund-${state}`);
}
export async function processOneCancellationRefund(now=Date.now()):Promise<boolean>{
 const row=claim(now);if(!row)return false;
 try {
  if(!row.paymentId||!row.idempotencyKey) { complete(row,'needs_review',{failureReason:'Payment reference is missing.'});return true; }
  let refund:ProviderRefund;
  if(row.providerRefundId) refund=await razorpay<ProviderRefund>(`refunds/${encodeURIComponent(row.providerRefundId)}`);
  else {
   const stored=getDb().prepare("SELECT orderId,amountPaise,currency,status,refundedPaise FROM payments WHERE id=? AND bookingId=?").get(row.paymentId,row.bookingId) as {orderId:string;amountPaise:number;currency:string;status:string;refundedPaise:number}|undefined;
   if(!stored||stored.status!=="captured"||stored.currency!=="INR"||stored.refundedPaise!==0||row.amountPaise>stored.amountPaise){complete(row,'needs_review',{failureReason:'Captured payment changed or already has a refund.'});return true;}
   const payment=await razorpay<ProviderPayment>(`payments/${encodeURIComponent(row.paymentId)}`);
   if(payment.id!==row.paymentId||payment.order_id!==stored.orderId||payment.amount!==stored.amountPaise||payment.currency!=="INR"||payment.status!=="captured"||(payment.amount_refunded||0)!==0){complete(row,'needs_review',{failureReason:'Razorpay payment changed or already has a refund.'});return true;}
   refund=await razorpay<ProviderRefund>(`payments/${encodeURIComponent(row.paymentId)}/refund`,"POST",{amount:row.amountPaise,notes:{booking_id:row.bookingId,policy:"customer-cancellation-v1"}}, {"X-Refund-Idempotency":row.idempotencyKey});
  }
  if(refund.payment_id!==row.paymentId||refund.amount!==row.amountPaise||refund.currency!=="INR"||!/^rfnd_[a-zA-Z0-9]+$/.test(refund.id)) { complete(row,'needs_review',{failureReason:'Razorpay refund details did not match the booking.'});return true; }
  if(refund.status==='processed')complete(row,'processed',{providerRefundId:refund.id});
  else if(refund.status==='pending'||refund.status==='processing')complete(row,'pending',{providerRefundId:refund.id,nextAttemptAt:now+60000});
  else if(refund.status==='failed'&&row.attempts<8)complete(row,'queued',{providerRefundId:null,newKey:randomUUID(),failureReason:'Razorpay declined the refund attempt.',nextAttemptAt:now+Math.min(3600000,30000*2**(row.attempts-1))});
  else complete(row,'needs_review',{providerRefundId:refund.id,failureReason:'Razorpay could not complete the refund automatically.'});
 } catch {
  if(row.attempts>=8)complete(row,'needs_review',{failureReason:'Automatic refund retries were exhausted.'});
  else complete(row,'queued',{failureReason:'Temporary payment-provider error; safely retrying.',nextAttemptAt:now+Math.min(3600000,30000*2**(row.attempts-1))});
 }
 return true;
}
export async function processCancellationRefunds(limit=10){let processed=0;for(let i=0;i<Math.min(50,limit);i++){if(!await processOneCancellationRefund())break;processed++;}return {processed};}
export async function processRefundWebhook(entity:ProviderRefund){
 if(!entity||typeof entity.id!=="string"||typeof entity.payment_id!=="string"||!/^rfnd_[a-zA-Z0-9]+$/.test(entity.id))throw new ApiError(400,"Invalid refund reference.");
 const row=getDb().prepare("SELECT * FROM bookingCancellations WHERE providerRefundId=? OR (paymentId=? AND state IN ('queued','processing','pending')) ORDER BY cancelledAt DESC LIMIT 1").get(entity.id,entity.payment_id) as RefundRow|undefined;
 if(!row){
  const payment=getDb().prepare("SELECT bookingId FROM payments WHERE id=?").get(entity.payment_id) as {bookingId:string}|undefined;
  if(payment)getDb().prepare("UPDATE bookings SET paymentReview=1 WHERE id=?").run(payment.bookingId);
  return {matched:false};
 }
 if(entity.payment_id!==row.paymentId||entity.amount!==row.amountPaise||entity.currency!=="INR")throw new ApiError(409,"Refund does not match the recorded booking request.");
 if(entity.status==='processed')complete(row,'processed',{providerRefundId:entity.id});
 else if(entity.status==='failed')complete(row,'queued',{providerRefundId:null,newKey:randomUUID(),failureReason:'Razorpay reported a failed refund; retrying safely.',nextAttemptAt:Date.now()+30000});
 else complete(row,'pending',{providerRefundId:entity.id,nextAttemptAt:Date.now()+60000});
 return {matched:true};
}
