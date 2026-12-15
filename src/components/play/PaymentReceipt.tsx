"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {rupees,slotDate,slotTime,type Slot} from "@/lib/booking-types";
import {trackConversion} from "@/lib/analytics";
import type {CafeSummary} from "@/lib/cafe-types";
export type CheckoutReceipt={cafe?:CafeSummary|null;bookingAmountPaise?:number;id:string;token:string;totalPaise:number;status:string;paymentStatus?:string;holdExpiresAt?:number|null;paymentReview?:boolean;cancelledReason?:string|null;cancellationQuote?:{allowed:boolean;tier:string;label:string;gameRefundPaise:number;cafeRefundPaise:number;totalRefundPaise:number}|null;refund?:{gameRefundPaise:number;cafeRefundPaise:number;amountPaise:number;state:string;providerRefundId?:string|null;failureReason?:string|null}|null;slot:Slot;testMode?:boolean};
type PaymentResult={razorpay_payment_id:string;razorpay_order_id:string;razorpay_signature:string};
type CheckoutOptions={key:string;amount:number;currency:string;name:string;description:string;order_id:string;prefill:{name:string;email:string;contact:string};handler:(r:PaymentResult)=>void;modal:{ondismiss:()=>void};theme:{color:string}};
type RazorpayInstance={open:()=>void;on:(event:string,callback:()=>void)=>void};
declare global {interface Window{Razorpay?:new(options:CheckoutOptions)=>RazorpayInstance;}}
let checkoutScript:Promise<void>|null=null;
function loadCheckout(){
 if(window.Razorpay)return Promise.resolve();
 if(checkoutScript)return checkoutScript;
 checkoutScript=new Promise<void>((resolve,reject)=>{
  const script=document.createElement("script"),timer=setTimeout(()=>{script.remove();checkoutScript=null;reject(new Error("Payment window took too long to load. Please retry."));},15000);
  script.src="https://checkout.razorpay.com/v1/checkout.js";script.async=true;
  script.onload=()=>{clearTimeout(timer);if(window.Razorpay)resolve();else{checkoutScript=null;reject(new Error("Could not load secure checkout."));}};
  script.onerror=()=>{clearTimeout(timer);script.remove();checkoutScript=null;reject(new Error("Could not load secure checkout. Check your connection and retry."));};document.head.appendChild(script);
 });return checkoutScript;
}
async function post(path:string,payload:unknown){const r=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),signal:AbortSignal.timeout(20000)});const data=await r.json();if(!r.ok)throw new Error(data.error||"Could not check the payment.");return data;}
export default function PaymentReceipt({initial,onUpdate,onDone}:{initial:CheckoutReceipt;onUpdate:(r:CheckoutReceipt)=>void;onDone:()=>void}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[now,setNow]=useState(0),[testMode,setTestMode]=useState(initial.testMode??false);const pending=useRef(false);const initialId=initial.id;
 const receiptRef=useRef<HTMLElement>(null);
 useEffect(()=>{receiptRef.current?.focus({preventScroll:true});receiptRef.current?.scrollIntoView({block:"start",behavior:"instant"});},[initialId]);
 const update=useCallback((data:Partial<CheckoutReceipt>)=>{onUpdate({...initial,...data});},[initial,onUpdate]);
 const check=useCallback(async()=>{if(pending.current)return;pending.current=true;setBusy(true);try{update(await post("/api/payments/status",{bookingId:initial.id,token:initial.token}));setMessage("");}catch(e){setMessage(e instanceof Error?e.message:"Could not verify payment.");}finally{pending.current=false;setBusy(false);}},[initial,update]);
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[]);
 const pollStatus=initial.status==="pending"||(initial.status==="cancelled"&&["queued","processing","pending"].includes(initial.refund?.state||""));
 useEffect(()=>{const timer=setInterval(()=>{if(!pending.current&&pollStatus)void check();},15000);return()=>clearInterval(timer);},[check,pollStatus]);
 useEffect(()=>{const focus=()=>{if(!pending.current&&pollStatus)void check();};window.addEventListener("focus",focus);return()=>window.removeEventListener("focus",focus);},[check,pollStatus]);
 async function pay(){
  if(pending.current)return;pending.current=true;setBusy(true);setMessage("");
  try{
   await loadCheckout();const order=await post("/api/payments/order",{bookingId:initialId,token:initial.token});setTestMode(order.testMode);
   let callbackReceived=false;
   const checkout=new window.Razorpay!({key:order.keyId,amount:order.amount,currency:order.currency,name:"Club 7 Arena",description:`${initial.slot.resource} · ${slotDate(initial.slot.startsAt)}`,order_id:order.orderId,prefill:order.prefill,theme:{color:"#c8202b"},
    handler:async result=>{callbackReceived=true;pending.current=true;setBusy(true);try{update(await post("/api/payments/verify",{bookingId:initialId,token:initial.token,...result}));setMessage("");}catch(e){setMessage((e instanceof Error?e.message:"Verification pending.")+" If payment was completed, use Check payment status before paying again.");}finally{pending.current=false;setBusy(false);}},
    modal:{ondismiss:()=>{if(callbackReceived)return;pending.current=false;setBusy(false);setMessage("Checkout closed. Your slot remains held until the deadline below. Check payment status if you attempted a payment.");}}
   });checkout.on("payment.failed",()=>{setMessage("Payment was not completed. You can retry within the hold period; contact Club 7 if money was debited.");});checkout.open();
  }catch(e){pending.current=false;setBusy(false);setMessage(e instanceof Error?e.message:"Could not open checkout.");}
 }
 async function cancel(){
  if(initial.status==="confirmed"&&!window.confirm(`Cancel this booking and release the slot?\n\nEligible refund to your original payment method: ${rupees(initial.cancellationQuote?.totalRefundPaise||0)} (game ${rupees(initial.cancellationQuote?.gameRefundPaise||0)} + café ${rupees(initial.cancellationQuote?.cafeRefundPaise||0)}). The café follows the same policy.`))return;
  if(pending.current)return;pending.current=true;setBusy(true);setMessage("");
  try{update(await post("/api/payments/cancel",{bookingId:initial.id,token:initial.token}));setMessage("");}
  catch(e){setMessage(e instanceof Error?e.message:"Could not cancel this checkout. Check payment status or contact Club 7.");}
  finally{pending.current=false;setBusy(false);}
 }
 const paid=initial.paymentStatus==="paid",confirmed=initial.status==="confirmed"&&paid&&!initial.paymentReview;
 useEffect(()=>{
  if(!confirmed)return;
  // Browser dedupe only; the payment database remains the booking-count source of truth.
  const key=`club7_analytics_confirmed_${initial.id}`;
  try{if(sessionStorage.getItem(key))return;trackConversion('booking_confirmed');sessionStorage.setItem(key,'1');}catch{trackConversion('booking_confirmed');}
 },[confirmed,initial.id]);
 const expired=initial.status==="cancelled"||(now>0&&!!initial.holdExpiresAt&&now>=initial.holdExpiresAt),customerCancelled=initial.cancelledReason==="Customer cancelled booking";
 const cancellationAvailable=confirmed&&!!initial.cancellationQuote?.allowed;
 const refundStateLabel:Record<string,string>={not_eligible:"No refund due",queued:"Refund queued",processing:"Refund being sent",pending:"Razorpay processing refund",processed:"Refund processed by Razorpay",needs_review:"Club 7 review required"};
 return <section ref={receiptRef} className="booking-receipt" role="status" aria-label="Booking receipt" tabIndex={-1}><p className="booking-receipt-label">{customerCancelled?"BOOKING CANCELLED":confirmed?"BOOKING CONFIRMED":initial.paymentReview?"PAYMENT RECEIVED / STAFF REVIEW":expired?"CHECKOUT EXPIRED OR CANCELLED":"SLOT HELD / COMPLETE PAYMENT"}</p><h2>{customerCancelled?"Your booking has been cancelled.":confirmed?"You’re booked in.":initial.paymentReview?"Our team is reviewing your payment.":expired?"This checkout is no longer active.":"Review your booking"}</h2>
 <p>{customerCancelled?"The slot has been released and is available to book again.":confirmed?"Your payment has been verified and your slot is confirmed.":initial.paymentReview?"Payment was recorded, but the booking needs staff review. Do not pay again. Contact Club 7 with this reference.":expired?"This slot is not reserved by this request. Check payment status before making another booking if you attempted payment.":"Your slot is reserved for 15 minutes while you pay. Complete payment to confirm your booking."}</p>
 <dl><div><dt>Booking reference</dt><dd className="booking-reference">{initial.id}</dd></div><div><dt>Game / area</dt><dd>{initial.slot.resource}</dd></div><div><dt>When</dt><dd>{slotDate(initial.slot.startsAt)} · {slotTime(initial.slot.startsAt)}–{slotTime(initial.slot.endsAt)} IST</dd></div><div><dt>Total</dt><dd>{rupees(initial.totalPaise)}</dd></div><div><dt>Payment</dt><dd>{paid?"Received": "Not paid yet"}</dd></div>{!confirmed&&initial.holdExpiresAt&&<div><dt>Complete payment by</dt><dd>{slotTime(initial.holdExpiresAt)} IST</dd></div>}</dl>
 {initial.cafe&&<div className="cafe-basket receipt-cafe"><h3>Your café order</h3><p>Ready-time request: {slotTime(initial.cafe.serveAt)} · Collect from the café</p>{initial.cafe.lines.map(line=><div className="cafe-basket-line" key={line.itemId}><span>{line.quantity} × {line.name}</span><strong>{rupees(line.totalPaise)}</strong></div>)}<div className="cafe-basket-line"><span>Game booking</span><strong>{rupees(initial.bookingAmountPaise??initial.totalPaise-initial.cafe.totalPaise)}</strong></div><div className="cafe-basket-line"><span>Café subtotal</span><strong>{rupees(initial.cafe.totalPaise)}</strong></div>{initial.cafe.notes&&<p>{initial.cafe.notes}</p>}<p>{confirmed?'Paid with your booking. Your pre-order is with the café team.':initial.status==='cancelled'?'This booking is cancelled. Its café amount follows the same cancellation and refund policy as the game booking.':initial.paymentReview?'Café preparation is paused until payment review is resolved.':'Your food is included in the total. We’ll send the order to the café once payment is confirmed.'}</p></div>}
 {cancellationAvailable&&<div className="cafe-basket" aria-label="Cancellation refund estimate"><h3>Cancellation policy</h3><p>{initial.cancellationQuote!.label}</p><div className="cafe-basket-line"><span>Game refund</span><strong>{rupees(initial.cancellationQuote!.gameRefundPaise)}</strong></div><div className="cafe-basket-line"><span>Café refund (same policy)</span><strong>{rupees(initial.cancellationQuote!.cafeRefundPaise)}</strong></div><div className="cafe-basket-line"><span>Refund to original payment method</span><strong>{rupees(initial.cancellationQuote!.totalRefundPaise)}</strong></div><p>Refunds are requested automatically when you cancel. Your bank may take additional time to show the credit.</p></div>}
 {initial.status==="pending"&&!expired&&<div className="cafe-basket"><h3>Cancellation policy</h3><p>For both the game and any café pre-order: cancel 48 hours or more before the booking for a full refund; from 24 to under 48 hours before for a 50% refund; less than 24 hours before for no refund. Online cancellation closes when the booking starts. Eligible refunds are automatically requested to the original payment method; your bank may take additional time to show the credit.</p></div>}
 {initial.refund&&<div className={initial.refund.state==='needs_review'?'admin-error':'admin-notice'} role="status"><strong>{refundStateLabel[initial.refund.state]||initial.refund.state}</strong><p>Game: {rupees(initial.refund.gameRefundPaise)} · Café: {rupees(initial.refund.cafeRefundPaise)} · Total: {rupees(initial.refund.amountPaise)}</p><p>{initial.refund.state==='processed'?'Razorpay has processed the refund to your original payment method. Your bank may take additional time to show it.':initial.refund.state==='not_eligible'?'This cancellation does not qualify for a refund.':initial.refund.state==='needs_review'?'Club 7 needs to review this refund. Please contact the team.':'The refund is being handled automatically through Razorpay to your original payment method.'}</p></div>}
 {!paid&&!expired&&<button className="booking-pay" type="button" disabled={busy} onClick={()=>void pay()}>{busy?"Processing…":"Pay securely with Razorpay ↗"}</button>}
 {initial.status==="pending"&&!paid&&!initial.paymentReview&&<button type="button" disabled={busy} onClick={()=>void cancel()}>{busy?"Cancelling…":"Cancel checkout & choose another slot"}</button>}
 {cancellationAvailable&&<button type="button" disabled={busy} onClick={()=>void cancel()}>{busy?"Cancelling…":"Cancel booking and release slot"}</button>}
 {!confirmed&&<button type="button" disabled={busy} onClick={()=>void check()}>Check payment status</button>}
 {(confirmed||expired)&&<button type="button" disabled={busy} onClick={onDone}>Choose another slot</button>}
 {testMode&&<p className="booking-payment-note">Razorpay test checkout · No real money is collected in test mode.</p>}{message&&<p role="alert">{message}</p>}<p><a href="tel:+919911046717">Need help? Call 9911046717</a></p></section>;
}
