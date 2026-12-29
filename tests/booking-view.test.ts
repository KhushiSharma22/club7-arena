import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isBookingClick} from '../src/lib/analytics';
const page=readFileSync('src/components/play/BookingFlow.tsx','utf8');
const FULL=['<strong>48 hours or more before start:</strong> full refund.','<strong>24 to under 48 hours before start:</strong> 50% refund.','<strong>Less than 24 hours before start:</strong> no refund.','You can cancel online until the booking starts.','Your slot is held for 15 minutes during secure checkout.'];
test('the slot picker comes first, with every refund rule above it and the full policy before the pay button',()=>{
 const line=page.indexOf('className="booking-policy-line"'),picker=page.indexOf('id="booking-sport"'),slots=page.indexOf('booking-live-times"'),full=page.lastIndexOf('{terms}'),summary=page.indexOf('id="booking-summary" aria-label');
 assert.ok(line>0&&line<picker&&picker<slots&&slots<full&&full<summary);
 const short=page.slice(line,picker);for(const rule of ['48 hours or more before start, full refund','24 to under 48 hours, 50% refund','Less than 24 hours, no refund','href="#booking-policy-title"'])assert.ok(short.includes(rule),rule);
});
test('the full policy is written once and also stays on the page while a payment is open',()=>{
 for(const rule of FULL)assert.equal(page.split(rule).length,2,rule);
 assert.match(page,/<PaymentReceipt[^\n]+\/>\{terms\}<\/>/);assert.match(page,/Opening your booking…<\/p>\{terms\}<\/>/);
});
test('links inside the booking page are not counted as Book clicks',()=>{
 const site='https://www.club7.org.in',click=(href:string,from:string)=>isBookingClick(new URL(href,site+from),site,from);
 for(const from of ['/','/sports/pickleball','/blog/x'])assert.equal(click('/play?sport=cricket#book-enquiry',from),true);
 for(const href of ['#booking-policy-title','#slot-title','/play#book-enquiry'])assert.equal(click(href,'/play'),false);
 assert.equal(click('https://example.com/play','/'),false);assert.equal(click('/academy','/'),false);
});
