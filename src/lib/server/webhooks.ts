import {getDb} from "./db";
import {hash} from "./auth";
import {ApiError} from "./http";
import {validSignature,razorpay,type ProviderPayment} from "./razorpay";
import {applyProviderPayment} from "./payments";
import {processRefundWebhook} from "./refunds";
export async function processWebhook(raw:string,signature:unknown,eventId?:string|null){
  const secret=process.env.RAZORPAY_WEBHOOK_SECRET;
  if(!secret)throw new ApiError(503,"Webhook is not configured.");
  if(!validSignature(raw,signature,secret))throw new ApiError(400,"Invalid webhook signature.");
  let payload;
  try{payload=JSON.parse(raw);}catch{throw new ApiError(400,"Invalid webhook payload.");}
  const event=payload?.event;
  if(!["payment.captured","payment.authorized","payment.failed","order.paid","refund.processed","refund.failed"].includes(event))return {received:true,ignored:true};
  const id=eventId||hash(raw);
  if(id.length>200)throw new ApiError(400,"Invalid event ID.");
  if(getDb().prepare("SELECT id FROM webhookEvents WHERE id=?").get(id))return {received:true,duplicate:true};
  const refundEntity=payload?.payload?.refund?.entity;
  const paymentId=payload?.payload?.payment?.entity?.id||refundEntity?.payment_id;
  if(typeof paymentId!=="string"||!/^pay_[a-zA-Z0-9]+$/.test(paymentId))throw new ApiError(400,"Missing payment reference.");
  // Fetch current provider state: delayed failure/authorization events cannot downgrade a capture/refund.
  const payment=await razorpay<ProviderPayment>(`payments/${paymentId}`);
  if(payment.id!==paymentId)throw new ApiError(409,"Payment reference mismatch.");
  const linked=getDb().prepare("SELECT bookingId FROM paymentOrders WHERE orderId=?").get(payment.order_id);
  if(!linked)return {received:true,ignored:true}; // Other applications may share the merchant account.
  return getDb().transaction(()=>{
    if(getDb().prepare("SELECT id FROM webhookEvents WHERE id=?").get(id))return {received:true,duplicate:true};
    if(event.startsWith("refund."))processRefundWebhook(refundEntity);
    applyProviderPayment(payment);
    getDb().prepare("INSERT INTO webhookEvents(id,event,createdAt) VALUES(?,?,?)").run(id,event,Date.now());
    return {received:true};
  }).immediate();
}
