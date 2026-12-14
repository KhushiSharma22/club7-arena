import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
const directory=mkdtempSync(join(tmpdir(),'club7-history-'));process.env.CLUB7_DB_PATH=join(directory,'history.sqlite');
import {getDb} from '../src/lib/server/db';
import {createAdmin} from '../src/lib/server/auth';
import {bookingHistory,listBookings} from '../src/lib/server/booking-store';
import {listCafeOrders} from '../src/lib/server/cafe';
createAdmin('history@example.com','history-test-password-123');const db=getDb(),admin=(db.prepare('SELECT id FROM admins').get() as {id:string}).id;
after(()=>{db.close();rmSync(directory,{recursive:true,force:true});});
function insert(index:number,startsAt:number,status='confirmed',payment='paid'){
 const slot=randomUUID(),id=randomUUID();db.prepare('INSERT INTO slots(id,sport,resource,resourceKey,startsAt,endsAt,pricePaise,maxPeople,createdBy,createdAt) VALUES(?,?,?,?,?,?,?,?,?,?)').run(slot,'cricket','Turf 1','turf1',startsAt,startsAt+3600000,10000,14,admin,Date.now());
 db.prepare('INSERT INTO bookings(id,slotId,name,email,phone,people,notes,totalPaise,status,paymentStatus,requestKey,requestHash,createdAt,startsAt,endsAt,resourceKey,bookingMode,holdExpiresAt) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,slot,`History Guest ${index}`,'history@example.com',`90000${String(index).padStart(5,'0')}`,4,'',10000,status,payment,randomUUID(),'test',Date.now(),startsAt,startsAt+3600000,'turf1','checkout',Date.now()+900000);
 return id;
}
const old=Date.parse('2025-01-15T18:00:00+05:30'),oldId=insert(0,old),futureId=insert(1,Date.now()+86400000),cancelId=insert(2,old+86400000,'cancelled','pending');
for(let i=3;i<29;i++)insert(i,old+i*86400000);
const query=(values:Record<string,string>={})=>new URLSearchParams({view:'all',...values});
test('all-history finds old bookings outside dashboard dates and separates upcoming/completed/cancelled',()=>{
 assert.equal(listBookings('2020-12-01','2020-12-31').length,0);
 assert.ok(bookingHistory(query({view:'completed',q:'History Guest 0'})).bookings.some(b=>b.id===oldId));
 assert.ok(bookingHistory(query({view:'upcoming'})).bookings.some(b=>b.id===futureId));
 assert.ok(!bookingHistory(query({view:'upcoming'})).bookings.some(b=>b.id===oldId));
 assert.ok(bookingHistory(query({view:'cancelled'})).bookings.some(b=>b.id===cancelId));
 assert.equal(bookingHistory(query()).counts.all,29);
});
test('history pagination is bounded, stable, searchable by customer/reference and does not hide older years',()=>{
 const a=bookingHistory(query()),b=bookingHistory(query({page:'2'}));assert.equal(a.bookings.length,20);assert.equal(b.bookings.length,9);assert.ok(!b.bookings.some(row=>a.bookings.some(first=>first.id===row.id)));
 assert.equal(bookingHistory(query({q:oldId})).total,1);assert.equal(bookingHistory(query({q:'9000000000'})).bookings[0].id,oldId);
 assert.equal(bookingHistory(query({from:'2025-01-01',to:'2026-01-01'})).total,28);
 assert.equal(bookingHistory(query({q:'%'})).total,0);assert.equal(bookingHistory(query({q:"' OR 1=1 --"})).total,0);
 assert.equal(bookingHistory(query({sport:'football'})).total,0);assert.equal(bookingHistory(query({payment:'pending'})).bookings[0].id,cancelId);
 for(const value of ([{page:'-1'},{view:'hidden'},{from:'2025-02-30'},{from:'2026-01-01',to:'2025-01-01'},{payment:'free'}] as Record<string,string>[]))assert.throws(()=>bookingHistory(query(value)));
 assert.equal((db.prepare('SELECT count(*) n FROM bookings').get() as {n:number}).n,29);
});
test('served cafe history searches all dates without reactivating or deleting old orders',()=>{
 db.prepare('INSERT INTO cafeOrders(bookingId,lines,totalPaise,serveAt,notes,kitchenStatus,createdAt) VALUES(?,?,?,?,?,?,?)').run(oldId,'[]',1000,old,'','served',Date.now());
 assert.equal(listCafeOrders(new URLSearchParams({state:'served',allDates:'1',q:oldId})).total,1);
 assert.equal(listCafeOrders(new URLSearchParams({state:'active',allDates:'1'})).total,0);
 assert.equal(listCafeOrders(new URLSearchParams({state:'served',from:'2025-01-01',to:'2026-01-01'})).total,1);
 assert.equal((db.prepare('SELECT kitchenStatus FROM cafeOrders WHERE bookingId=?').get(oldId) as {kitchenStatus:string}).kitchenStatus,'served');
});
