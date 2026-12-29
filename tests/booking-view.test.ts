import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const page=readFileSync('src/components/play/BookingFlow.tsx','utf8');
test('the slot picker comes before the long policy, and every refund rule stays above it',()=>{
 const line=page.indexOf('booking-policy-line'),picker=page.indexOf('id="booking-sport"'),policy=page.indexOf('className="booking-cancellation-policy"'),pay=page.indexOf('id="booking-summary" aria-label');
 assert.ok(line>0&&line<picker&&picker<policy&&policy<pay);
 const short=page.slice(line,picker);for(const rule of ['48 hours or more before start, full refund','24 to under 48 hours, 50% refund','Less than 24 hours, no refund'])assert.ok(short.includes(rule));
 assert.equal(page.split('className="booking-cancellation-policy"').length,2);assert.equal(page.split('className="booking-preview-note"').length,2);
});
