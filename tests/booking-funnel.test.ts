import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bookingStep,recordStep,isNewConfirmation,emptyFunnel,asSport,type FunnelStep} from '../src/lib/booking-funnel';
import {safeConversion} from '../src/lib/analytics';
import {PLAY_SPORTS} from '../src/lib/play-data';

const inside=(...selectors:string[])=>({closest:(s:string)=>selectors.includes(s)?{} as Element:null}) as Pick<Element,'closest'>;
const SLOT='.booking-live-times button:not(:disabled)',PAY='.booking-receipt button.booking-pay:not(:disabled)',FORM='form.booking-layout:not([novalidate])';

test('each step is recognised by its own control and nothing else counts',()=>{
  assert.equal(bookingStep('click',inside(SLOT,FORM)),'slot_selected');
  assert.equal(bookingStep('submit',inside(FORM)),'booking_submitted');
  assert.equal(bookingStep('click',inside(PAY)),'payment_attempted');
  assert.equal(bookingStep('click',inside(FORM)),null,'tapping the submit button alone is not a sent form');
  assert.equal(bookingStep('submit',inside()),null,'other forms');
  assert.equal(bookingStep('click',inside()),null);
});

test('the watched controls still exist in the booking tool',()=>{
  const flow=readFileSync('src/components/play/BookingFlow.tsx','utf8'),receipt=readFileSync('src/components/play/PaymentReceipt.tsx','utf8');
  assert.match(flow,/<div className="booking-times booking-live-times"[^>]*>\{slots\.map\(slot => <button type="button"/);
  assert.match(flow,/<form className="booking-layout" onSubmit=\{submit\}>/);
  assert.match(flow,/<select id="booking-sport"/);
  assert.match(receipt,/className="booking-receipt"/);
  assert.match(receipt,/<button className="booking-pay"[^\n]*onClick=\{\(\)=>void pay\(\)\}/);
  assert.equal(receipt.match(/className="booking-pay"/g)?.length,1);
  assert.equal(receipt.match(/trackConversion\('booking_confirmed'\)/g)?.length,2,'one send plus its no-storage fallback');
  for(const file of [flow,receipt])assert.ok(!/slot_selected|booking_submitted|payment_attempted/.test(file),'steps are counted in one place only');
});

test('browsing slots and retrying count once per sport; a confirmed booking starts afresh',()=>{
  let state=emptyFunnel();const sent:string[]=[];
  const go=(step:FunnelStep,sport?:'cricket'|'pickleball')=>{const r=recordStep(state,step,sport);state=r.state;if(r.send)sent.push(`${step}:${r.sport??'-'}`);};
  go('slot_selected','cricket');go('slot_selected','cricket');go('slot_selected','pickleball');
  go('booking_submitted','pickleball');go('booking_submitted','pickleball');go('payment_attempted');go('payment_attempted');
  assert.deepEqual(sent,['slot_selected:cricket','slot_selected:pickleball','booking_submitted:pickleball','payment_attempted:pickleball']);
  state=emptyFunnel();go('slot_selected','pickleball');assert.equal(sent.length,5);
  state=emptyFunnel();go('payment_attempted');assert.equal(sent.at(-1),'payment_attempted:-','a reopened checkout has no known sport, so none is guessed');
});

test('reopening a booking from its email is not a new confirmed booking',()=>{
  const paid=recordStep(emptyFunnel(),'payment_attempted').state;
  assert.equal(isNewConfirmation(emptyFunnel(),'#booking=abc&token=def'),false);
  assert.equal(isNewConfirmation(paid,'#booking=abc&token=def'),true,'an unpaid booking opened from its link and paid here');
  assert.equal(isNewConfirmation(paid,''),true);
  assert.equal(isNewConfirmation(emptyFunnel(),''),true,'consent given after paying');
  assert.equal(isNewConfirmation(emptyFunnel(),'#booking-summary'),true);
});

test('booking steps carry the sport and nothing else',()=>{
  const personal={sport:'cricket',name:'Private Name',phone:'9999999999',email:'a@b.c',price:95000,slot:'x',id:'y',date:'2027-01-01'};
  for(const step of ['slot_selected','booking_submitted','payment_attempted','booking_confirmed'])assert.deepEqual(safeConversion(step,personal),{name:step,params:{sport:'cricket'}});
  assert.deepEqual(safeConversion('payment_attempted',{sport:'person@example.com'}),{name:'payment_attempted',params:{}});
  for(const s of PLAY_SPORTS)assert.equal(asSport(s.id),s.id);
  assert.equal(asSport('tennis'),undefined);
});

test('steps are sent only from the consented part of analytics',()=>{
  const code=readFileSync('src/components/site/Analytics.tsx','utf8');
  assert.ok(code.indexOf("if(consent!=='granted'){send('consent','update'")<code.indexOf("document.addEventListener('submit',funnel,true)"));
  assert.equal(code.match(/addEventListener\('(?:click|submit)',funnel,true\)/g)?.length,code.match(/removeEventListener\('(?:click|submit)',funnel,true\)/g)?.length);
});
