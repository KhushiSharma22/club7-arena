import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID,randomBytes} from 'node:crypto';
const directory=mkdtempSync(join(tmpdir(),'club7-events-'));process.env.CLUB7_DB_PATH=join(directory,'test.sqlite');process.env.RAZORPAY_KEY_ID='rzp_test_unit';process.env.RAZORPAY_KEY_SECRET='unit';
import {getDb} from '../src/lib/server/db';
import {createAdmin} from '../src/lib/server/auth';
import {createSlots,availableSlots,updateSlot,updateBooking,listBookings,repriceSlots} from '../src/lib/server/booking-store';
import {startCheckout} from '../src/lib/server/payments';
import {saveEvent,listEvents,eventBySlug,eventHasEnded,deleteEvent,restoreEvent,eventById} from '../src/lib/server/events';
import {createEnquiry,listEnquiries} from '../src/lib/server/enquiries';
import {tournamentSettings,saveTournamentSettings} from '../src/lib/server/settings';
createAdmin('events@example.com','long-test-password-only');const admin=(getDb().prepare('SELECT id FROM admins').get() as {id:string}).id;
after(()=>{getDb().close();rmSync(directory,{recursive:true,force:true});});
const base={sport:'cricket',resource:'Turf 2',from:'2099-04-04',to:'2099-04-04',start:'18:00',end:'19:00',duration:60,pricePaise:100000,maxPeople:14,weekdays:[0,1,2,3,4,5,6]};
function request(slot:ReturnType<typeof availableSlots>[number]){return {slotId:slot.id,quoteKey:slot.quoteKey,expectedVersion:slot.version,expectedPricePaise:slot.pricePaise,name:'Duration Test',phone:'9000090000',email:'duration@example.com',people:10,notes:'',requestKey:randomUUID(),checkoutToken:randomBytes(32).toString('hex')};}
test('90-minute and 2-hour quotes combine different rates, lock the full shared turf, preserve adjacent free time',()=>{
 createSlots(base,admin);createSlots({...base,start:'19:00',end:'21:00',pricePaise:200000,maxPeople:12},admin);createSlots({...base,sport:'football',end:'21:00',pricePaise:150000},admin);
 const ninety=availableSlots('cricket','2099-04-04',90).find(s=>s.startsAt===Date.parse('2099-04-04T18:00:00+05:30'))!;assert.ok(ninety);assert.equal(ninety.pricePaise,200000);assert.equal(ninety.maxPeople,12);
 const two=availableSlots('cricket','2099-04-04',120).find(s=>s.startsAt===ninety.startsAt)!;assert.equal(two.pricePaise,300000);
 const held=startCheckout(request(ninety));assert.equal(held.totalPaise,200000);
 const saved=listBookings('2099-04-04','2099-04-04').find(b=>b.id===held.id)!;assert.equal(saved.endsAt-saved.startsAt,90*60000);
 const other=availableSlots('football','2099-04-04',60);assert.ok(other.every(s=>s.startsAt>=ninety.endsAt));assert.ok(other.some(s=>s.startsAt===ninety.endsAt));
 // Two adjacent reservations can share an underlying pricing block without colliding.
 const adjacent=availableSlots('cricket','2099-04-04',60).find(s=>s.startsAt===ninety.endsAt)!;const second=startCheckout(request(adjacent));assert.ok(second.id);
 updateBooking({id:held.id,action:'cancel'},admin);assert.ok(availableSlots('football','2099-04-04',60).some(s=>s.startsAt===ninety.startsAt));
});
test('minimum duration, gaps, capacity and stale prices are enforced by the server',()=>{
 assert.throws(()=>availableSlots('cricket','2099-04-04',30),/1 hour/);assert.throws(()=>availableSlots('football','2099-04-04',45),/30-minute/);
 createSlots({...base,resource:'Turf 1',from:'2099-04-05',to:'2099-04-05',duration:30,end:'18:30'},admin);
 const half=availableSlots('cricket','2099-04-05')[0];assert.throws(()=>startCheckout(request(half)),/at least 1 hour/);assert.equal(availableSlots('cricket','2099-04-05',60).length,0);
 createSlots({...base,resource:'Turf 1',from:'2099-04-06',to:'2099-04-06',end:'20:00'},admin);
 const quote=availableSlots('cricket','2099-04-06',90)[0];const windows=availableSlots('cricket','2099-04-06');updateSlot({id:windows[1].id,state:'open',pricePaise:300000,maxPeople:8},admin);
 assert.throws(()=>startCheckout(request(quote)),/Prices or availability changed/);const current=availableSlots('cricket','2099-04-06',90)[0];assert.throws(()=>startCheckout({...request(current),people:9}),/up to 8/);
 updateSlot({id:windows[1].id,state:'closed',pricePaise:300000,maxPeople:8},admin);assert.equal(availableSlots('cricket','2099-04-06',90).length,0);
});
test('weekend pricing and bulk hourly updates apply only to matching future unreserved windows',()=>{
 createSlots({...base,resource:'Turf 1',from:'2099-04-10',to:'2099-04-16',weekendPricePaise:200000},admin);
 const saturday='2099-04-11';assert.equal(new Date(saturday).getUTCDay(),6);assert.equal(availableSlots('cricket',saturday)[0].pricePaise,200000);
 const before=availableSlots('cricket','2099-04-10',60)[0];const held=startCheckout(request(before));
 const result=repriceSlots({sport:'cricket',resource:'Turf 1',from:'2099-04-10',to:'2099-04-16',start:'18:00',end:'19:00',weekdays:[0,6],hourlyPricePaise:250000},admin);assert.equal(result.updated,2);assert.equal(availableSlots('cricket',saturday)[0].pricePaise,250000);
 const skip=repriceSlots({sport:'cricket',resource:'Turf 1',from:'2099-04-10',to:'2099-04-10',start:'18:00',end:'19:00',weekdays:[5],hourlyPricePaise:300000},admin);assert.equal(skip.skipped,1);assert.equal(listBookings('2099-04-10','2099-04-10').find(b=>b.id===held.id)?.totalPaise,before.pricePaise);
});
function eventPayload(){const id=randomUUID();getDb().prepare('INSERT INTO eventMedia VALUES(?,?,?,?)').run(id,'image/webp',Buffer.from('test-image'),Date.now());return {name:'Club 7 Community Day',slug:'community-day',category:'community',status:'draft',summary:'A community day at the ground.',description:'Games for everyone.\n\nBring your friends.',startsAt:Date.parse('2099-05-01T18:00:00+05:30'),endsAt:Date.parse('2099-05-01T21:00:00+05:30'),location:'Club 7 Arena',cover:`/api/event-media/${id}`,gallery:[],entryInfo:'Contact the venue for entry details'};}
let draft:ReturnType<typeof saveEvent>['event'];
test('event drafts stay private, publishing creates a public detail record, updates reject stale versions',()=>{
 draft=saveEvent(eventPayload(),admin).event;assert.equal(listEvents().length,0);assert.equal(eventBySlug(draft.slug),null);assert.equal(eventBySlug(draft.slug,true)?.id,draft.id);
 const published=saveEvent({...draft,status:'published'},admin).event;assert.equal(listEvents()[0].id,draft.id);assert.equal(eventBySlug(draft.slug)?.summary,draft.summary);
 assert.throws(()=>saveEvent({...draft,status:'published'},admin),/changed/);assert.throws(()=>saveEvent({...published,slug:'another-url'},admin),/cannot change/);assert.throws(()=>saveEvent({...eventPayload(),slug:'birthday'},admin),/unique URL/);
 draft=published;assert.equal(eventHasEnded(draft),false);
});
test('event enquiries are linked to published events and closed events reject registrations',()=>{
 const payload={type:'event',eventId:draft.id,name:'Event Guest',phone:'9000090000',headcount:3,notes:'Interested',requestKey:randomUUID()};const saved=createEnquiry(payload);assert.equal(createEnquiry(payload).id,saved.id);assert.equal(listEnquiries(new URLSearchParams({q:draft.name})).enquiries[0].details.eventId,draft.id);
 draft=saveEvent({...draft,status:'archived'},admin).event;assert.equal(eventBySlug(draft.slug),null);assert.throws(()=>createEnquiry({...payload,requestKey:randomUUID()}),/no longer accepting/);
});
test('admin controls squad size globally and per tournament; old/forged player counts are rejected',()=>{
 const current=tournamentSettings();saveTournamentSettings({players:{'Box Cricket':8,Football:7,Pickleball:2},version:current.version},admin);assert.throws(()=>saveTournamentSettings({...current},admin),/changed/);
 const payload={type:'tournament',name:'Captain',phone:'9000090000',team:'Test XI',sport:'Box Cricket',squad:8,requestKey:randomUUID()};assert.ok(createEnquiry(payload));assert.throws(()=>createEnquiry({...payload,squad:11,requestKey:randomUUID()}),/squad size/);
 const ev=saveEvent({...eventPayload(),slug:'six-a-side',name:'Six a side',category:'tournament',status:'published',sport:'Box Cricket',playersPerTeam:6},admin).event;
 assert.ok(createEnquiry({...payload,eventId:ev.id,squad:6,requestKey:randomUUID()}));assert.throws(()=>createEnquiry({...payload,eventId:ev.id,squad:8,requestKey:randomUUID()}),/squad size/);
});

test('event deletion hides the listing, detail and registrations; recovery preserves enquiries and restores a draft',()=>{
 const event=saveEvent({...eventPayload(),slug:'delete-test-event',status:'published'},admin).event;
 const enquiry=createEnquiry({type:'event',eventId:event.id,name:'Retained Event Guest',phone:'9000090000',headcount:2,requestKey:randomUUID()});
 assert.throws(()=>deleteEvent({id:event.id,version:event.version+1},admin),/changed/);
 assert.ok(eventById(event.id));
 const deleted=deleteEvent({id:event.id,version:event.version},admin).event;
 assert.ok(deleted.deletedAt);assert.equal(eventBySlug(event.slug),null);assert.equal(eventBySlug(event.slug,true),null);assert.equal(eventById(event.id),null);
 assert.equal(listEvents(true).some(e=>e.id===event.id),false);assert.ok(listEvents(true,true).some(e=>e.id===event.id));
 assert.equal(listEnquiries(new URLSearchParams({q:enquiry.id})).enquiries[0].details.eventId,event.id);
 assert.throws(()=>saveEvent({...deleted,name:'Resurrect'},admin),/changed/);
 assert.throws(()=>createEnquiry({type:'event',eventId:event.id,name:'Guest',phone:'9000090000',headcount:2,requestKey:randomUUID()}),/no longer accepting/);
 assert.throws(()=>restoreEvent({id:event.id,version:event.version},admin),/changed/);
 const restored=restoreEvent({id:deleted.id,version:deleted.version},admin).event;
 assert.equal(restored.deletedAt,null);assert.equal(restored.status,'draft');assert.equal(eventBySlug(event.slug),null);assert.ok(eventBySlug(event.slug,true));
 assert.equal(saveEvent({...restored,status:'published'},admin).event.status,'published');assert.ok(eventById(event.id));
});
