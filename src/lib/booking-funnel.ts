import type {PlaySportId} from './play-data';
import type {ConversionEvent} from './analytics';
/**
 * Counts how far visitors get in the booking tool, by watching taps from outside. No booking or payment file is involved,
 * nothing is read except the sport, and nothing can block or delay a booking. Analytics.tsx only runs this after consent.
 *   slot_selected      a free slot was tapped
 *   booking_submitted  "Continue to payment" was sent with a complete form (the slot may still have been taken meanwhile)
 *   payment_attempted  "Pay securely with Razorpay" was tapped: an attempt, never a booking
 *   booking_confirmed  payment verified by the server (sent by PaymentReceipt.tsx)
 * Each step counts once per sport in a browser tab until a booking is confirmed, so browsing times or retrying a payment
 * doesn't inflate the numbers.
 */
export type FunnelStep=Extract<ConversionEvent,'slot_selected'|'booking_submitted'|'payment_attempted'>;
export type FunnelState={sent:string[];sport?:PlaySportId};
const KEY='club7_funnel',SPORT_IDS:readonly string[]=['cricket','football','pickleball'];
export const emptyFunnel=():FunnelState=>({sent:[]});
export function asSport(value:unknown):PlaySportId|undefined {return typeof value==='string'&&SPORT_IDS.includes(value)?value as PlaySportId:undefined;}
type Target=Pick<Element,'closest'>;
export function bookingStep(type:string,target:Target):FunnelStep|null {
  if(type==='submit')return target.closest('form.booking-layout:not([novalidate])')?'booking_submitted':null;
  if(target.closest('.booking-live-times button:not(:disabled)'))return 'slot_selected';
  return target.closest('.booking-receipt button.booking-pay:not(:disabled)')?'payment_attempted':null;
}
/** The sport comes from the booking form; at payment the form is gone, so the sport sent with the form is used. */
export function recordStep(state:FunnelState,step:FunnelStep,formSport?:PlaySportId):{state:FunnelState;send:boolean;sport?:PlaySportId} {
  const sport=step==='payment_attempted'?state.sport:formSport,key=`${step}:${sport??''}`;
  const next={sent:state.sent.includes(key)?state.sent:[...state.sent,key],sport:step==='booking_submitted'?formSport:state.sport};
  return {state:next,send:!state.sent.includes(key),sport};
}
/** The link in a confirmation email shows the same paid booking again on any device; only a payment made in this tab is new. */
export function isNewConfirmation(state:FunnelState,hash:string):boolean {
  return state.sent.some(key=>key.startsWith('payment_attempted:'))||!new URLSearchParams(hash.replace(/^#/,'')).has('booking');
}
let memory:FunnelState=emptyFunnel();
export function readFunnel():FunnelState {
  try{
    const saved=JSON.parse(sessionStorage.getItem(KEY)||'null');
    return saved&&Array.isArray(saved.sent)?{sent:saved.sent.filter((k:unknown)=>typeof k==='string'),sport:asSport(saved.sport)}:emptyFunnel();
  }catch{return memory;}
}
export function saveFunnel(state:FunnelState){memory=state;try{sessionStorage.setItem(KEY,JSON.stringify(state));}catch{}}
