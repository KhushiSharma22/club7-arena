"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {rupees,slotDate,slotTime,type Slot} from "@/lib/booking-types";
import {trackConversion} from "@/lib/analytics";
import type {CafeSummary} from "@/lib/cafe-types";
export type CheckoutReceipt={cafe?:CafeSummary|null;bookingAmountPaise?:number;id:string;token:string;totalPaise:number;status:string;paymentStatus?:string;holdExpiresAt?:number|null;paymentReview?:boolean;cancelledReason?:string|null;slot:Slot;testMode?:boolean};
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
 useEffect(()=>{const timer=setInterval(()=>{if(!pending.current&&initial.status==="pending")void check();},15000);return()=>clearInterval(timer);},[check,initial.status]);
 useEffect(()=>{const focus=()=>{if(!pending.current&&initial.status==="pending")void check();};window.addEventListener("focus",focus);return()=>window.removeEventListener("focus",focus);},[check,initial.status]);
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
  if(pending.current)return;pending.current=true;setBusy(true);setMessage("");
  try{await post("/api/payments/cancel",{bookingId:initial.id,token:initial.token});onDone();}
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
 const expired=initial.status==="cancelled"||(now>0&&!!initial.holdExpiresAt&&now>=initial.holdExpiresAt);
 return <section ref={receiptRef} className="booking-receipt" role="status" aria-label="Booking receipt" tabIndex={-1}><p className="booking-receipt-label">{confirmed?"BOOKING CONFIRMED":initial.paymentReview?"PAYMENT RECEIVED / STAFF REVIEW":expired?"CHECKOUT EXPIRED OR CANCELLED":"SLOT HELD / COMPLETE PAYMENT"}</p><h2>{confirmed?"You’re booked in.":initial.paymentReview?"Our team is reviewing your payment.":expired?"This checkout is no longer active.":"Review your booking"}</h2>
 <p>{confirmed?"Your payment has been verified and your slot is confirmed.":initial.paymentReview?"Payment was recorded, but the booking needs staff review. Do not pay again. Contact Club 7 with this reference.":expired?"This slot is not reserved by this request. Check payment status before making another booking if you attempted payment.":"Your slot is reserved for 15 minutes while you pay. Complete payment to confirm your booking."}</p>
 <dl><div><dt>Booking reference</dt><dd className="booking-reference">{initial.id}</dd></div><div><dt>Game / area</dt><dd>{initial.slot.resource}</dd></div><div><dt>When</dt><dd>{slotDate(initial.slot.startsAt)} · {slotTime(initial.slot.startsAt)}–{slotTime(initial.slot.endsAt)} IST</dd></div><div><dt>Total</dt><dd>{rupees(initial.totalPaise)}</dd></div><div><dt>Payment</dt><dd>{paid?"Received": "Not paid yet"}</dd></div>{!confirmed&&initial.holdExpiresAt&&<div><dt>Complete payment by</dt><dd>{slotTime(initial.holdExpiresAt)} IST</dd></div>}</dl>
 {initial.cafe&&<div className="cafe-basket receipt-cafe"><h3>Your café order</h3><p>Ready-time request: {slotTime(initial.cafe.serveAt)} · Collect from the café</p>{initial.cafe.lines.map(line=><div className="cafe-basket-line" key={line.itemId}><span>{line.quantity} × {line.name}</span><strong>{rupees(line.totalPaise)}</strong></div>)}<div className="cafe-basket-line"><span>Game booking</span><strong>{rupees(initial.bookingAmountPaise??initial.totalPaise-initial.cafe.totalPaise)}</strong></div><div className="cafe-basket-line"><span>Café subtotal</span><strong>{rupees(initial.cafe.totalPaise)}</strong></div>{initial.cafe.notes&&<p>{initial.cafe.notes}</p>}<p>{confirmed?'Paid with your booking. Your pre-order is with the café team.':initial.status==='cancelled'?'This booking is cancelled. Contact Club 7 about any payment or refund.':initial.paymentReview?'Café preparation is paused until payment review is resolved.':'Your food is included in the total. We’ll send the order to the café once payment is confirmed.'}</p></div>}
 {!paid&&!expired&&<button className="booking-pay" type="button" disabled={busy} onClick={()=>void pay()}>{busy?"Processing…":"Pay securely with Razorpay ↗"}</button>}
 {initial.status==="pending"&&!paid&&!initial.paymentReview&&<button type="button" disabled={busy} onClick={()=>void cancel()}>{busy?"Cancelling…":"Cancel checkout & choose another slot"}</button>}
 {!confirmed&&<button type="button" disabled={busy} onClick={()=>void check()}>Check payment status</button>}
 {(confirmed||expired)&&<button type="button" disabled={busy} onClick={onDone}>Choose another slot</button>}
 {testMode&&<p className="booking-payment-note">Razorpay test checkout · No real money is collected in test mode.</p>}{message&&<p role="alert">{message}</p>}<p><a href="tel:+919911046717">Need help? Call 9911046717</a></p></section>;
}
