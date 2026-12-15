import { randomUUID, timingSafeEqual } from "node:crypto";
import { queueBookingEmail } from "./email";
import { isBookingEmailToken } from "./booking-access";
import { cafeForBooking } from "./cafe";
import { getDb } from "./db";
import { hash, consumeRateLimit } from "./auth";
import { ApiError } from "./http";
import { expireHolds, reserveSlot, text, audit } from "./booking-store";
import { paymentConfig } from "./payment-config";
import { razorpay, validSignature, type ProviderOrder, type ProviderPayment } from "./razorpay";
import type { Booking, Slot } from "../booking-types";
import { cancellationQuote } from "../cancellation-policy";
import { cancellationRefund, processOneCancellationRefund } from "./refunds";

type StoredBooking=Booking & {checkoutTokenHash:string|null};
type OrderRow={bookingId:string;orderId:string|null;amountPaise:number;currency:string;state:string;createdAt:number};
function bookingById(id:string) {return getDb().prepare("SELECT * FROM bookings WHERE id = ?").get(id) as StoredBooking|undefined;}
export function ownedBooking(data:Record<string,unknown>) {
  const id=text(data.bookingId,"booking reference"),token=text(data.token,"booking access token",100);
  const booking=bookingById(id);
  const validFormat=/^[a-f0-9]{64}$/.test(token);
  const validCheckoutToken=validFormat&&!!booking?.checkoutTokenHash&&/^[a-f0-9]{64}$/.test(booking.checkoutTokenHash)&&timingSafeEqual(Buffer.from(hash(token),"hex"),Buffer.from(booking.checkoutTokenHash,"hex"));
  if(!validFormat||!booking?.checkoutTokenHash||(!validCheckoutToken&&!isBookingEmailToken(token,id,booking.checkoutTokenHash)))throw new ApiError(404,"Booking not found or access token is invalid.");
  return booking;
}
export function customerBookingReceipt(data:Record<string,unknown>) {
  const booking=ownedBooking(data);
  if(booking.bookingMode!=="checkout")throw new ApiError(404,"Booking not found.");
  const slot=getDb().prepare("SELECT id,sport,resource,startsAt,endsAt,pricePaise,maxPeople,state,version FROM slots WHERE id=?").get(booking.slotId) as Slot|undefined;
  if(!slot)throw new ApiError(404,"Booking not found.");
  return {...bookingReceipt(booking.id),slot,token:data.token,testMode:paymentConfig().testMode};
}
export function startCheckout(data:Record<string,unknown>) {
  const config=paymentConfig();
  const token=text(data.checkoutToken,"checkout token",100);
  if(!/^[a-f0-9]{64}$/.test(token))throw new ApiError(400,"Invalid checkout token.");
  return getDb().transaction(()=>{
    const receipt=reserveSlot(data,true);const b=bookingById(receipt.id)!;
    if(b.bookingMode!=="checkout")throw new ApiError(409,"This request belongs to the manual booking flow.");
    if(b.checkoutTokenHash&&b.checkoutTokenHash!==hash(token))throw new ApiError(403,"Checkout access does not match this request.");
    if(!b.checkoutTokenHash)getDb().prepare("UPDATE bookings SET checkoutTokenHash=? WHERE id=?").run(hash(token),b.id);
    const cafe=cafeForBooking(b.id);
    return {...receipt,token,holdExpiresAt:b.holdExpiresAt,testMode:config.testMode,cafe,bookingAmountPaise:b.totalPaise-(cafe?.totalPaise||0)};
  }).immediate();
}
export function bookingReceipt(id:string) {
  expireHolds();const b=bookingById(id);if(!b)throw new ApiError(404,"Booking not found.");
  const cafe=cafeForBooking(id);
  const quote=cancellationQuote({startsAt:b.startsAt,gameAmountPaise:b.totalPaise-(cafe?.totalPaise||0),cafeAmountPaise:cafe?.totalPaise||0});
  return {cafe,bookingAmountPaise:b.totalPaise-(cafe?.totalPaise||0),id:b.id,status:b.status,paymentStatus:b.paymentStatus,totalPaise:b.totalPaise,holdExpiresAt:b.holdExpiresAt,paymentReview:!!b.paymentReview,cancelledReason:b.cancelledReason,cancellationQuote:quote,refund:cancellationRefund(id)};
}
export async function cancelCheckout(data:Record<string,unknown>) {
  const booking=ownedBooking(data),db=getDb();
  if(booking.status==="cancelled")return bookingReceipt(booking.id);
  if(booking.bookingMode!=="checkout")throw new ApiError(409,"This booking cannot be cancelled online. Please contact Club 7.");
  const order=db.prepare("SELECT orderId FROM paymentOrders WHERE bookingId=?").get(booking.id) as {orderId:string|null}|undefined;
  if(order?.orderId)await reconcileBooking(booking.id);
  const result=db.transaction(()=>{
    const current=bookingById(booking.id);
    if(!current)throw new ApiError(404,"Booking not found.");
    if(current.status==="cancelled")return {id:current.id,created:false};
    if(current.startsAt<=Date.now())throw new ApiError(409,"The booking has started; online cancellation is no longer available.");
    if(current.paymentReview)throw new ApiError(409,"This payment needs staff review before it can be cancelled online. Please contact Club 7.");
    if(current.paymentStatus==="pending"){
      const inProgress=db.prepare("SELECT id FROM payments WHERE bookingId=? AND status IN ('authorized','captured','refunded') LIMIT 1").get(current.id);
      if(inProgress)throw new ApiError(409,"A payment is in progress. Check payment status before trying again.");
      db.prepare("UPDATE bookings SET status='cancelled',cancelledReason='Customer cancelled checkout' WHERE id=? AND status='pending'").run(current.id);
      db.prepare("UPDATE paymentOrders SET state='cancelled' WHERE bookingId=? AND state<>'paid'").run(current.id);
      queueBookingEmail(current.id,"booking-cancelled");
      return {id:current.id,created:true};
    }
    if(current.paymentStatus!=="paid"||current.status!=="confirmed")throw new ApiError(409,"This booking cannot be cancelled online in its current payment state.");
    const cafe=cafeForBooking(current.id),cafeAmount=cafe?.totalPaise||0,gameAmount=current.totalPaise-cafeAmount;
    const quote=cancellationQuote({startsAt:current.startsAt,gameAmountPaise:gameAmount,cafeAmountPaise:cafeAmount});
    if(!quote.allowed)throw new ApiError(409,quote.label);
    const paid=db.prepare("SELECT * FROM payments WHERE bookingId=? AND status IN ('captured','refunded') ORDER BY updatedAt DESC").all(current.id) as {id:string;amountPaise:number;currency:string;status:string;refundedPaise:number}[];
    const payment=paid.length===1?paid[0]:undefined;
    const safePayment=!!payment&&payment.status==="captured"&&payment.amountPaise===current.totalPaise&&payment.currency==="INR"&&payment.refundedPaise===0;
    const amount=quote.totalRefundPaise;
    const state=amount===0?"not_eligible":amount<100?"needs_review":safePayment?"queued":"needs_review";
    const issue=state==="needs_review"?(amount>0&&amount<100?"Refund is below Razorpay's minimum amount.":"Payment record needs staff review before refund."):"";
    db.prepare("UPDATE bookings SET status='cancelled',cancelledReason='Customer cancelled booking' WHERE id=? AND status='confirmed'").run(current.id);
    db.prepare("INSERT INTO bookingCancellations(bookingId,paymentId,policyVersion,gameRefundPaise,cafeRefundPaise,amountPaise,state,idempotencyKey,attempts,nextAttemptAt,failureReason,cancelledAt,updatedAt) VALUES(?,?,?,?,?,?,?,?,0,?,?,?,?)")
      .run(current.id,safePayment?payment!.id:null,"v1-48h-24h",quote.gameRefundPaise,quote.cafeRefundPaise,amount,state,state==="queued"?randomUUID():null,Date.now(),issue,Date.now(),Date.now());
    db.prepare("UPDATE cafeOrders SET kitchenStatus='cancelled',version=version+1 WHERE bookingId=?").run(current.id);
    queueBookingEmail(current.id,"booking-cancelled");
    return {id:current.id,created:true};
  }).immediate();
  if(result.created){const cancellation=cancellationRefund(result.id);if(cancellation?.state==="queued")await processOneCancellationRefund();}
  return bookingReceipt(result.id);
}
export async function createPaymentOrder(data:Record<string,unknown>) {
  expireHolds();const b=ownedBooking(data);const db=getDb();const config=paymentConfig();
  if(b.status!=="pending"||!b.holdExpiresAt||b.holdExpiresAt<=Date.now())throw new ApiError(409,"This checkout is no longer active. Check its status before selecting another slot.");
  const claim=db.transaction(()=>{
    const existing=db.prepare("SELECT * FROM paymentOrders WHERE bookingId=?").get(b.id) as OrderRow|undefined;
    if(existing)return {row:existing,create:false};
    db.prepare("INSERT INTO paymentOrders(bookingId,amountPaise,createdAt) VALUES(?,?,?)").run(b.id,b.totalPaise,Date.now());
    return {row:{bookingId:b.id,orderId:null,amountPaise:b.totalPaise,currency:"INR",state:"creating",createdAt:Date.now()},create:true};
  }).immediate();
  let orderId=claim.row.orderId;
  if(!orderId&&!claim.create)throw new ApiError(409,"This payment order is being prepared or needs staff review. Use Check payment status; do not submit another payment.");
  if(claim.create){
    try {
      const order=await razorpay<ProviderOrder>("orders","POST",{amount:b.totalPaise,currency:"INR",receipt:b.id,notes:{booking_id:b.id}});
      if(!/^order_[a-zA-Z0-9]+$/.test(order.id)||order.amount!==b.totalPaise||order.currency!=="INR")throw new ApiError(502,"Payment order mismatch. Contact Club 7 with your booking reference.");
      orderId=order.id;db.prepare("UPDATE paymentOrders SET orderId=?,state='created' WHERE bookingId=?").run(orderId,b.id);
    }catch(e){db.prepare("UPDATE paymentOrders SET state='review' WHERE bookingId=? AND orderId IS NULL").run(b.id);throw e;}
  }
  const current=bookingReceipt(b.id);
  if(current.status!=="pending")throw new ApiError(409,"This booking is no longer payable. Check payment status or contact Club 7.");
  return {keyId:config.keyId,testMode:config.testMode,orderId,amount:b.totalPaise,currency:"INR",bookingId:b.id,holdExpiresAt:b.holdExpiresAt,prefill:{name:b.name,email:b.email,contact:b.phone}};
}
export function applyProviderPayment(payment:ProviderPayment) {
  if(!/^pay_[a-zA-Z0-9]+$/.test(payment.id)||!/^order_[a-zA-Z0-9]+$/.test(payment.order_id))throw new ApiError(400,"Invalid payment reference.");
  const db=getDb();return db.transaction(()=>{
    expireHolds();
    const order=db.prepare("SELECT * FROM paymentOrders WHERE orderId=?").get(payment.order_id) as OrderRow|undefined;
    if(!order)throw new ApiError(404,"Payment order is not linked to a Club 7 booking.");
    if(payment.amount!==order.amountPaise||payment.currency!=="INR")throw new ApiError(409,"Payment amount or currency does not match the booking.");
    const previous=db.prepare("SELECT bookingId FROM payments WHERE id=?").get(payment.id) as {bookingId:string}|undefined;
    if(previous&&previous.bookingId!==order.bookingId)throw new ApiError(409,"Payment is already linked to another booking.");
    const refund=payment.amount_refunded||0;
    if(!Number.isSafeInteger(refund)||refund<0||refund>payment.amount)throw new ApiError(400,"Invalid refund amount.");
    db.prepare(`INSERT INTO payments(id,bookingId,orderId,amountPaise,currency,status,refundedPaise,updatedAt) VALUES(?,?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET status=CASE WHEN payments.status='refunded' THEN payments.status WHEN payments.status='captured' AND excluded.status NOT IN ('captured','refunded') THEN payments.status ELSE excluded.status END,refundedPaise=MAX(payments.refundedPaise,excluded.refundedPaise),updatedAt=excluded.updatedAt`).run(payment.id,order.bookingId,order.orderId,payment.amount,payment.currency,payment.status,refund,Date.now());
    const b=bookingById(order.bookingId)!;
    if(payment.status==="captured"||payment.status==="refunded"){
      const others=db.prepare("SELECT id FROM payments WHERE bookingId=? AND id<>? AND status IN ('captured','refunded')").get(b.id,payment.id);
      const cancellation=db.prepare("SELECT paymentId,amountPaise,state FROM bookingCancellations WHERE bookingId=?").get(b.id) as {paymentId:string|null;amountPaise:number;state:string}|undefined;
      const expectedPolicyRefund=!!cancellation&&cancellation.paymentId===payment.id&&refund>0&&refund<=cancellation.amountPaise&&["queued","processing","pending","processed"].includes(cancellation.state);
      const review=(b.status==="cancelled"&&!cancellation)||(refund>0&&!expectedPolicyRefund)||(payment.status==="refunded"&&!expectedPolicyRefund)||!!others;
      db.prepare("UPDATE bookings SET paymentStatus='paid',status=CASE WHEN status='pending' AND ?=0 THEN 'confirmed' ELSE status END,paymentReview=MAX(paymentReview,?) WHERE id=?").run(Number(review),Number(review),b.id);
      db.prepare("UPDATE paymentOrders SET state='paid' WHERE bookingId=?").run(b.id);
      if(review)queueBookingEmail(b.id,"payment-review",`${payment.id}:${refund}`);
      else queueBookingEmail(b.id,"booking-confirmed");
    }
    return bookingReceipt(b.id);
  }).immediate();
}
export async function verifyCheckout(data:Record<string,unknown>) {
  const b=ownedBooking(data),paymentId=text(data.razorpay_payment_id,"payment ID");
  const order=getDb().prepare("SELECT * FROM paymentOrders WHERE bookingId=?").get(b.id) as OrderRow|undefined;
  if(!order?.orderId||data.razorpay_order_id!==order.orderId||!validSignature(`${order.orderId}|${paymentId}`,data.razorpay_signature,paymentConfig().secret))throw new ApiError(400,"Payment signature could not be verified.");
  if(!consumeRateLimit(`payment-verify:${b.id}`,30,60000))throw new ApiError(429,"Please wait before verifying again.");
  const payment=await razorpay<ProviderPayment>(`payments/${encodeURIComponent(paymentId)}`);
  if(payment.id!==paymentId||payment.order_id!==order.orderId)throw new ApiError(409,"Payment does not belong to this booking.");
  return applyProviderPayment(payment);
}
export async function reconcileBooking(id:string,adminId?:string) {
  const b=bookingById(id);if(!b)throw new ApiError(404,"Booking not found.");
  const order=getDb().prepare("SELECT * FROM paymentOrders WHERE bookingId=?").get(id) as OrderRow|undefined;
  if(order?.orderId){
    const result=await razorpay<{items:ProviderPayment[]}>(`orders/${encodeURIComponent(order.orderId)}/payments`);
    for(const payment of result.items){if(payment.order_id!==order.orderId)throw new ApiError(409,"Payment reconciliation mismatch.");applyProviderPayment(payment);}
  }
  if(adminId)audit(adminId,"payment.reconcile",id);
  return bookingReceipt(id);
}
export function reconcileOrderLink(data:Record<string,unknown>,adminId:string) {
  // Staff must supply the provider order after inspecting an uncertain API response.
  return (async()=>{
    const bookingId=text(data.bookingId,"booking reference"),orderId=text(data.orderId,"Razorpay order ID");
    if(!/^order_[a-zA-Z0-9]+$/.test(orderId))throw new ApiError(400,"Invalid order ID.");
    const order=await razorpay<ProviderOrder>(`orders/${orderId}`);const b=bookingById(bookingId);
    if(!b||order.receipt!==b.id||order.amount!==b.totalPaise||order.currency!=="INR")throw new ApiError(409,"Order receipt, currency or amount does not match this booking.");
    getDb().transaction(()=>{const row=getDb().prepare("SELECT orderId FROM paymentOrders WHERE bookingId=?").get(b.id) as {orderId:string|null}|undefined;
      if(!row||row.orderId)throw new ApiError(409,"This booking already has an order or no order attempt exists.");
      getDb().prepare("UPDATE paymentOrders SET orderId=?,state='created' WHERE bookingId=?").run(orderId,b.id);audit(adminId,"payment.order-link",b.id);
    }).immediate();return reconcileBooking(b.id,adminId);
  })();
}
