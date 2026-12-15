import {randomUUID} from 'node:crypto';
import {getDb} from './db';
import {ApiError} from './http';
import {INITIAL_CAFE_MENU} from '../cafe-menu';
import {CAFE_STATES,type CafeItem,type CafeSummary,type CafeOrder,type CafeSelection} from '../cafe-types';
import {isCafeServingTime} from '../cafe-schedule';
function string(value:unknown,label:string,max:number){if(typeof value!=='string'||!value.trim()||value.trim().length>max)throw new ApiError(400,`Enter a valid ${label}.`);return value.trim();}
function integer(value:unknown,label:string,min:number,max:number){if(typeof value!=='number'||!Number.isSafeInteger(value)||value<min||value>max)throw new ApiError(400,`Invalid ${label}.`);return value;}
function seed(){const db=getDb();db.transaction(()=>{if(db.prepare("SELECT key FROM settings WHERE key='cafe-menu-seeded'").get())return;const insert=db.prepare('INSERT INTO cafeMenu(id,name,category,diet,pricePaise,sortOrder) VALUES(?,?,?,?,?,?)');INITIAL_CAFE_MENU.forEach((item,i)=>insert.run(randomUUID(),item.name,item.category,item.diet,item.price*100,i));db.prepare("INSERT INTO settings VALUES('cafe-menu-seeded','1',?)").run(Date.now());}).immediate();}
export function cafeMenu(admin=false):CafeItem[]{seed();return (getDb().prepare(`SELECT * FROM cafeMenu WHERE deletedAt IS NULL ${admin?'':'AND available=1'} ORDER BY sortOrder,category,name`).all() as (Omit<CafeItem,'available'>&{available:number})[]).map(row=>({...row,available:!!row.available}));}
function audit(admin:string,action:string,target:string){getDb().prepare('INSERT INTO audit(adminId,action,target,createdAt) VALUES(?,?,?,?)').run(admin,action,target,Date.now());}
export function saveCafeItem(data:Record<string,unknown>,admin:string){seed();const db=getDb();return db.transaction(()=>{
 const id=data.id?string(data.id,'item',80):randomUUID();const previous=db.prepare('SELECT * FROM cafeMenu WHERE id=? AND deletedAt IS NULL').get(id) as CafeItem|undefined;
 if(data.id&&(!previous||previous.version!==data.version))throw new ApiError(409,'Menu item changed. Refresh before saving.');
 if(data.action==='delete'){if(!previous)throw new ApiError(404,'Menu item not found.');db.prepare('UPDATE cafeMenu SET deletedAt=?,available=0,version=version+1 WHERE id=?').run(Date.now(),id);audit(admin,'cafe.item.delete',id);return {ok:true};}
 const name=string(data.name,'item name',100),category=string(data.category,'category',60),price=integer(data.pricePaise,'price',100,1000000),sort=integer(data.sortOrder??0,'display order',0,10000);
 if(!['veg','egg','nonveg'].includes(String(data.diet))||typeof data.available!=='boolean')throw new ApiError(400,'Choose dietary type and availability.');
 const description=data.description??'';if(typeof description!=='string'||description.length>300)throw new ApiError(400,'Description must be at most 300 characters.');
 if(previous)db.prepare('UPDATE cafeMenu SET name=?,category=?,description=?,diet=?,pricePaise=?,available=?,sortOrder=?,version=version+1 WHERE id=?').run(name,category,description.trim(),String(data.diet),price,Number(data.available),sort,id);
 else db.prepare('INSERT INTO cafeMenu(id,name,category,description,diet,pricePaise,available,sortOrder) VALUES(?,?,?,?,?,?,?,?)').run(id,name,category,description.trim(),String(data.diet),price,Number(data.available),sort);
 audit(admin,previous?'cafe.item.update':'cafe.item.create',id);return {ok:true};
 }).immediate();}
// Normalize before hashing. Prices are never accepted from the browser.
export function cafeSelection(value:unknown):CafeSelection[]{if(value===undefined)return [];if(!Array.isArray(value)||value.length>30)throw new ApiError(400,'Choose up to 30 different café items.');const ids=new Set<string>();return value.map(raw=>{if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new ApiError(400,'Invalid café item.');const id=string(raw.itemId,'menu item',80);if(ids.has(id))throw new ApiError(400,'Duplicate café item.');ids.add(id);return {itemId:id,quantity:integer(raw.quantity,'item quantity',1,30),version:integer(raw.version,'menu version',1,1000000000)};}).sort((a,b)=>a.itemId.localeCompare(b.itemId));}
export function quoteCafe(data:Record<string,unknown>,startsAt:number,endsAt:number):CafeSummary|null{
 const selection=cafeSelection(data.cafeItems);if(!selection.length)return null;
 const serveAt=integer(data.cafeServeAt,'café serving time',startsAt,endsAt);
 if(serveAt%900000!==0)throw new ApiError(400,'Choose a café serving time in 15-minute steps.');
 if(!isCafeServingTime(serveAt))throw new ApiError(400,'Café pre-orders are available daily from 2:00 PM to 11:00 PM IST. Choose a serving time within those hours.');
 const notes=data.cafeNotes??'';if(typeof notes!=='string'||notes.length>500)throw new ApiError(400,'Café notes must be at most 500 characters.');
 const menu=cafeMenu(true);const lines=selection.map(choice=>{const item=menu.find(i=>i.id===choice.itemId);if(!item||!item.available||item.version!==choice.version)throw new ApiError(409,'The café menu changed or an item sold out. Refresh the menu and review your basket.');return {itemId:item.id,name:item.name,category:item.category,quantity:choice.quantity,unitPricePaise:item.pricePaise,totalPaise:item.pricePaise*choice.quantity};});
 return {lines,totalPaise:lines.reduce((sum,line)=>sum+line.totalPaise,0),serveAt,notes:notes.trim(),kitchenStatus:'queued'};
}
export function saveCafeOrder(bookingId:string,quote:CafeSummary){getDb().prepare('INSERT INTO cafeOrders(bookingId,lines,totalPaise,serveAt,notes,createdAt) VALUES(?,?,?,?,?,?)').run(bookingId,JSON.stringify(quote.lines),quote.totalPaise,quote.serveAt,quote.notes,Date.now());}
export function cafeForBooking(id:string):CafeSummary|null{const row=getDb().prepare('SELECT lines,totalPaise,serveAt,notes,kitchenStatus FROM cafeOrders WHERE bookingId=?').get(id) as (Omit<CafeSummary,'lines'>&{lines:string})|undefined;return row?{...row,lines:JSON.parse(row.lines)}:null;}
export function listCafeOrders(query:URLSearchParams){
 const allDates=query.get('allDates')==='1';const from=query.get('from')??'',to=query.get('to')||from;
 const where=['1=1'];const args:(string|number)[]=[];const state=query.get('state')||'active';
 if(!allDates){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(from)||!/^\d{4}-\d{2}-\d{2}$/.test(to))throw new ApiError(400,'Choose valid café service dates or select All dates.');
  const start=Date.parse(`${from}T00:00:00+05:30`),end=Date.parse(`${to}T00:00:00+05:30`)+86400000;
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)throw new ApiError(400,'Choose a valid café service range.');
  where.push('c.serveAt>=?','c.serveAt<?');args.push(start,end);
 }
 const payable="b.status='confirmed' AND b.paymentStatus='paid' AND b.paymentReview=0";
 if(state==='active')where.push(`(${payable}) AND c.kitchenStatus<>'served'`);
 else if(state==='review')where.push("(b.status='cancelled' OR b.paymentReview=1)");
 else if(state!=='all'){if(!(CAFE_STATES as readonly string[]).includes(state))throw new ApiError(400,'Invalid order queue.');where.push(`(${payable}) AND c.kitchenStatus=?`);args.push(state);}
 const search=(query.get('q')||'').trim().slice(0,100);if(search){where.push('(b.name LIKE ? OR b.phone LIKE ? OR b.id LIKE ? OR s.resource LIKE ?)');args.push(...Array(4).fill(`%${search}%`));}
 const joins='FROM cafeOrders c JOIN bookings b ON b.id=c.bookingId JOIN slots s ON s.id=b.slotId';const filter=where.join(' AND ');
 const total=(getDb().prepare(`SELECT COUNT(*) n ${joins} WHERE ${filter}`).get(...args) as {n:number}).n;
 const pages=Math.max(1,Math.ceil(total/20));const page=Math.min(Math.max(1,Number(query.get('page'))||1),pages);if(!Number.isInteger(page))throw new ApiError(400,'Invalid page.');
 const rows=getDb().prepare(`SELECT c.*,b.name,b.phone,b.email,b.people,b.status bookingStatus,b.paymentStatus,b.paymentReview,b.totalPaise bookingTotalPaise,b.startsAt,b.endsAt,s.resource,s.sport,COALESCE((SELECT SUM(refundedPaise) FROM payments WHERE bookingId=b.id),0) refundedPaise,(SELECT state FROM bookingCancellations WHERE bookingId=b.id) refundState,(SELECT amountPaise FROM bookingCancellations WHERE bookingId=b.id) cancellationRefundPaise ${joins} WHERE ${filter} ORDER BY c.serveAt ${['served','review','all'].includes(state)?'DESC':'ASC'},c.createdAt,c.bookingId LIMIT 20 OFFSET ?`).all(...args,(page-1)*20) as (Omit<CafeOrder,'lines'>&{lines:string})[];
 return {orders:rows.map(r=>({...r,lines:JSON.parse(r.lines)})),total,page,pages};
}
export function updateCafeOrder(data:Record<string,unknown>,admin:string){const id=string(data.bookingId,'booking reference',80);if(!(CAFE_STATES as readonly unknown[]).includes(data.kitchenStatus))throw new ApiError(400,'Invalid kitchen status.');return getDb().transaction(()=>{
 const row=getDb().prepare('SELECT c.version,c.kitchenStatus,b.status,b.paymentStatus,b.paymentReview FROM cafeOrders c JOIN bookings b ON b.id=c.bookingId WHERE c.bookingId=?').get(id) as {version:number;kitchenStatus:string;status:string;paymentStatus:string;paymentReview:number}|undefined;
 if(!row)throw new ApiError(404,'Café order not found.');if(row.version!==data.version)throw new ApiError(409,'Order changed. Refresh before updating.');if(row.status!=='confirmed'||row.paymentStatus!=='paid'||row.paymentReview)throw new ApiError(409,'Only confirmed, verified paid orders can be prepared. Review the booking/payment first.');
 const current=CAFE_STATES.indexOf(row.kitchenStatus as typeof CAFE_STATES[number]),next=CAFE_STATES.indexOf(data.kitchenStatus as typeof CAFE_STATES[number]);if(next!==current+1)throw new ApiError(409,'Move the order to the next kitchen stage.');
 getDb().prepare('UPDATE cafeOrders SET kitchenStatus=?,version=version+1 WHERE bookingId=?').run(String(data.kitchenStatus),id);audit(admin,`cafe.order.${data.kitchenStatus}`,id);return {ok:true};
 }).immediate();}
