import { queueBookingEmail } from "./email";
import { cafeSelection, quoteCafe, saveCafeOrder } from "./cafe";
import { VENUE_AREAS } from "../venue-resources";
import { resourceKey } from "./resources";
import { randomUUID } from "node:crypto";
import { getDb } from "./db";
import { hash } from "./auth";
import { ApiError } from "./http";
import type { Slot, Booking } from "../booking-types";

export function text(value: unknown, label: string, max = 100) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) throw new ApiError(400, `Enter a valid ${label}.`);
  return value.trim();
}
function integer(value: unknown, label: string, min: number, max: number) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max) throw new ApiError(400, `Invalid ${label}.`);
  return value;
}
export function dateValue(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) throw new ApiError(400, "Enter a valid date.");
  return value;
}
export function sportValue(value: unknown) { if (value !== "football" && value !== "cricket" && value !== "pickleball") throw new ApiError(400, "Choose a valid sport."); return value; }
function minutes(value: unknown, allowEnd = false) {
  if (allowEnd && value === "24:00") return 1440;
  if (typeof value !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new ApiError(400, "Enter a valid time.");
  return Number(value.slice(0,2)) * 60 + Number(value.slice(3));
}
export function audit(adminId: string, action: string, target: string) { getDb().prepare("INSERT INTO audit(adminId, action, target, createdAt) VALUES (?, ?, ?, ?)").run(adminId, action, target, Date.now()); }
export function createSlots(data: Record<string, unknown>, adminId: string) {
  const sport = sportValue(data.sport), resource = text(data.resource, "court or turf name", 60);
  const configuredArea=VENUE_AREAS.find(area=>resourceKey(area.name)===resourceKey(resource));
  if(configuredArea&&!(configuredArea.sports as readonly string[]).includes(sport))throw new ApiError(400,`${configuredArea.name} supports ${configuredArea.sports.join(" and ")} only.`);
  const from = dateValue(data.from), to = dateValue(data.to);
  const days = (Date.parse(to) - Date.parse(from)) / 86400000;
  if (days < 0 || days > 89) throw new ApiError(400, "Choose a range of up to 90 days.");
  const start = minutes(data.start), end = minutes(data.end, true);
  const duration = integer(data.duration, "duration", 30, 240), pricePaise = integer(data.pricePaise, "price", 0, 10000000), maxPeople = integer(data.maxPeople, "group size", 1, 100);
  if(start%30!==0||end%30!==0)throw new ApiError(400,"Start and end times must be on the hour or half-hour.");
  if(duration%30!==0)throw new ApiError(400,"Publish pricing blocks in 30-minute increments.");
  const weekendPrice=data.weekendPricePaise===undefined?null:integer(data.weekendPricePaise,"weekend price",0,10000000);
  if (end <= start || (end - start) % duration !== 0) throw new ApiError(400, "The time window must fit complete slots of your chosen duration.");
  if (!Array.isArray(data.weekdays) || !data.weekdays.length || data.weekdays.some(d => !Number.isInteger(d) || d < 0 || d > 6)) throw new ApiError(400, "Select at least one weekday.");
  const weekdays = data.weekdays as number[], db = getDb();
  return db.transaction(() => {
    let created = 0, skipped = 0;
    const overlap = db.prepare("SELECT id FROM slots WHERE resourceKey = ? AND sport = ? AND startsAt < ? AND endsAt > ? LIMIT 1");
    const insert = db.prepare("INSERT INTO slots(id,sport,resource,resourceKey,startsAt,endsAt,pricePaise,maxPeople,createdBy,createdAt) VALUES (?,?,?,?,?,?,?,?,?,?)");
    for (let day = 0; day <= days; day++) {
      const date = new Date(Date.parse(from) + day * 86400000);
      if (!weekdays.includes(date.getUTCDay())) continue;
      const midnight = Date.parse(`${date.toISOString().slice(0,10)}T00:00:00+05:30`);
      for (let time = start; time + duration <= end; time += duration) {
        const startsAt = midnight + time * 60000, endsAt = startsAt + duration * 60000;
        if (startsAt <= Date.now()) { skipped++; continue; }
        if (overlap.get(resourceKey(resource), sport, endsAt, startsAt)) { skipped++; continue; }
        const id = randomUUID();
        insert.run(id, sport, resource, resourceKey(resource), startsAt, endsAt, weekendPrice!==null&&[0,6].includes(date.getUTCDay())?weekendPrice:pricePaise, maxPeople, adminId, Date.now()); created++;
      }
    }
    audit(adminId, "slots.publish", JSON.stringify({ created, skipped, sport, from, to }));
    return { created, skipped };
  }).immediate();
}
const slotColumns = "s.id,s.sport,s.resource,s.startsAt,s.endsAt,s.pricePaise,s.maxPeople,s.state,s.version";
export function expireHolds(now = Date.now()) {
  getDb().prepare("UPDATE bookings SET status = 'cancelled', cancelledReason = 'Checkout hold expired' WHERE status = 'pending' AND bookingMode = 'checkout' AND holdExpiresAt <= ?").run(now);
}
export function availableSlots(sport: unknown, date: unknown, duration?: unknown) {
  if(duration!==undefined)return durationOptions(sport,date,duration);
  expireHolds();
  const day = dateValue(date), game = sportValue(sport);
  const start = Date.parse(`${day}T00:00:00+05:30`);
  return getDb().prepare(`SELECT ${slotColumns} FROM slots s WHERE s.sport = ? AND s.startsAt >= ? AND s.startsAt < ? AND s.startsAt > ? AND s.state = 'open' AND NOT EXISTS (SELECT 1 FROM slots closed WHERE closed.resourceKey=s.resourceKey AND closed.state='closed' AND closed.startsAt<s.endsAt AND closed.endsAt>s.startsAt) AND NOT EXISTS (SELECT 1 FROM bookings b JOIN slots occupied ON occupied.id=b.slotId WHERE b.resourceKey=s.resourceKey AND b.startsAt<s.endsAt AND b.endsAt>s.startsAt AND b.status IN ('pending','confirmed')) ORDER BY s.startsAt, s.resource`).all(game, start, start + 86400000, Date.now()) as Slot[];
}
export function adminSlots(from: unknown, to: unknown) {
  expireHolds();
  const start = Date.parse(`${dateValue(from)}T00:00:00+05:30`), end = Date.parse(`${dateValue(to)}T00:00:00+05:30`) + 86400000;
  if (end < start || end - start > 91 * 86400000) throw new ApiError(400, "Choose a range of up to 90 days.");
  return getDb().prepare(`SELECT s.id,s.sport,s.resource,s.startsAt,s.endsAt,s.pricePaise,s.maxPeople,CASE WHEN s.state='closed' OR EXISTS(SELECT 1 FROM slots closed WHERE closed.resourceKey=s.resourceKey AND closed.state='closed' AND closed.startsAt<s.endsAt AND closed.endsAt>s.startsAt) THEN 'closed' ELSE 'open' END as state,s.version, EXISTS(SELECT 1 FROM bookings b JOIN slots occupied ON occupied.id=b.slotId WHERE b.resourceKey=s.resourceKey AND b.startsAt<s.endsAt AND b.endsAt>s.startsAt AND b.status IN ('pending','confirmed')) as booked FROM slots s WHERE startsAt >= ? AND startsAt < ? ORDER BY startsAt, resource`).all(start, end) as Slot[];
}
export function updateSlot(data: Record<string, unknown>, adminId: string) {
  expireHolds();
  const id = text(data.id, "slot"), db = getDb();
  return db.transaction(() => {
    const slot = db.prepare("SELECT * FROM slots WHERE id = ?").get(id) as Slot | undefined;
    if (!slot) throw new ApiError(404, "Slot not found.");
    if (slot.startsAt <= Date.now()) throw new ApiError(409, "Past slots cannot be changed.");
    if (db.prepare("SELECT b.id FROM bookings b JOIN slots occupied ON occupied.id=b.slotId WHERE b.resourceKey=? AND b.startsAt<? AND b.endsAt>? AND b.status IN ('pending','confirmed')").get(resourceKey(slot.resource),slot.endsAt,slot.startsAt)) throw new ApiError(409, "This slot is booked. Cancel the booking before changing it.");
    if (data.state !== "open" && data.state !== "closed") throw new ApiError(400, "Invalid slot state.");
    const price = integer(data.pricePaise, "price", 0, 10000000), max = integer(data.maxPeople, "group size", 1, 100);
    db.prepare("UPDATE slots SET state = ?, pricePaise = ?, maxPeople = ?, version = version + 1 WHERE id = ?").run(data.state, price, max, id);
    // Turf 2 is shared by cricket and football. A staff closure represents
    // the physical resource being unavailable (including offline bookings),
    // so close every overlapping published offer for that resource as well.
    if(data.state === "closed") db.prepare("UPDATE slots SET state='closed', version=version+1 WHERE resourceKey=? AND id<>? AND startsAt<? AND endsAt>? AND state<>'closed'").run(resourceKey(slot.resource), id, slot.endsAt, slot.startsAt);
    audit(adminId, "slot.update", id);
    return { ok: true };
  }).immediate();
}
export function reserveSlot(data: Record<string, unknown>, checkout = false) {
  expireHolds();
  const optionId = text(data.slotId, "slot",150), slotId=optionId.split("~")[0], name = text(data.name, "name"), email = text(data.email, "email", 254).toLowerCase(), phone = text(data.phone, "phone", 25);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(400, "Enter a valid email address.");
  if (!/^[+\d ()-]+$/.test(phone) || phone.replace(/\D/g, "").length < 8 || phone.replace(/\D/g, "").length > 15) throw new ApiError(400, "Enter a valid phone number.");
  const people = integer(data.people, "group size", 1, 100), expectedVersion = integer(data.expectedVersion, "slot version", 1, 1000000000), expectedPrice = integer(data.expectedPricePaise, "price", 0, 160000000);
  if (typeof data.notes !== "string" || data.notes.length > 500) throw new ApiError(400, "Notes must be at most 500 characters.");
  const notes = data.notes.trim(), requestKey = text(data.requestKey, "request reference", 80);
  if (!/^[a-f0-9-]{36}$/.test(requestKey)) throw new ApiError(400, "Invalid request reference.");
  const items = cafeSelection(data.cafeItems);
  const requestHash = hash(JSON.stringify({ slotId:optionId, name, email, phone, people, notes, expectedVersion, expectedPrice,quoteKey:data.quoteKey,...(items.length?{cafeItems:items,cafeServeAt:data.cafeServeAt,cafeNotes:data.cafeNotes??""}:{}) }));
  const db = getDb();
  return db.transaction(() => {
    const existing = db.prepare("SELECT id, totalPaise, status, requestHash FROM bookings WHERE requestKey = ?").get(requestKey) as {id: string; totalPaise: number; status: string; requestHash: string} | undefined;
    if (existing) {
      if (existing.requestHash !== requestHash) throw new ApiError(409, "Request changed. Please refresh and try again.");
      return { id: existing.id, totalPaise: existing.totalPaise, status: existing.status };
    }
    const source = db.prepare("SELECT * FROM slots WHERE id = ?").get(slotId) as Slot | undefined;
    const parts=optionId.split("~");
    if(parts.length!==1&&parts.length!==3)throw new ApiError(400,"Invalid slot selection.");
    const slot=source&&parts.length===3?quoteRange(source.sport,source.resource,Number(parts[1]),Number(parts[2])):source;
    if(parts.length===3&&(!slot||slot.id!==optionId||data.quoteKey!==slot.quoteKey))throw new ApiError(409,"Prices or availability changed. Review and select your time again.");
    if(checkout&&slot&&(slot.endsAt-slot.startsAt)/60000<(slot.sport==="pickleball"?30:60))throw new ApiError(400,"Cricket and football require at least 1 hour.");
    if (!slot || slot.state !== "open" || slot.startsAt <= Date.now() || db.prepare("SELECT b.id FROM bookings b JOIN slots occupied ON occupied.id=b.slotId WHERE b.resourceKey=? AND b.startsAt<? AND b.endsAt>? AND b.status IN ('pending','confirmed')").get(resourceKey(slot.resource),slot.endsAt,slot.startsAt)) throw new ApiError(409, "This slot is no longer available. Please choose another.");
    if (slot.pricePaise !== expectedPrice || slot.version !== expectedVersion) throw new ApiError(409, "The venue updated this slot. Review the latest details and select it again.");
    if (people > slot.maxPeople) throw new ApiError(400, `This slot allows up to ${slot.maxPeople} people.`);
    if(items.length&&!checkout)throw new ApiError(400,"Café orders require online checkout.");
    const cafe=quoteCafe(data,slot.startsAt,slot.endsAt);
    const totalPaise=slot.pricePaise+(cafe?.totalPaise||0);
    const id = randomUUID();
    if (checkout && slot.pricePaise < 100) throw new ApiError(400, "Online payment requires a slot price of at least ₹1. Please contact the venue.");
    db.prepare("INSERT INTO bookings(id,slotId,name,email,phone,people,notes,totalPaise,requestKey,requestHash,createdAt,startsAt,endsAt,resourceKey) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)").run(id, slotId, name, email, phone, people, notes, totalPaise, requestKey, requestHash, Date.now(),slot.startsAt,slot.endsAt,resourceKey(slot.resource));
    if(cafe)saveCafeOrder(id,cafe);
    if (checkout) db.prepare("UPDATE bookings SET bookingMode = 'checkout', holdExpiresAt = ? WHERE id = ?").run(Date.now() + 15 * 60000, id);
    return { id, totalPaise, status: "pending" };
  }).immediate();
}
const BOOKING_SELECT = `SELECT (SELECT totalPaise FROM cafeOrders WHERE bookingId=b.id) cafeTotalPaise,b.id,b.slotId,b.name,b.email,b.phone,b.people,b.notes,b.totalPaise,b.status,b.paymentStatus,b.createdAt,b.bookingMode,b.holdExpiresAt,b.cancelledReason,b.paymentReview,
    (SELECT orderId FROM paymentOrders WHERE bookingId=b.id) as orderId,
    (SELECT state FROM paymentOrders WHERE bookingId=b.id) as orderState,
    (SELECT id FROM payments WHERE bookingId=b.id ORDER BY updatedAt DESC LIMIT 1) as paymentId,
    COALESCE((SELECT SUM(amountPaise) FROM payments WHERE bookingId=b.id AND status IN ('captured','refunded')),CASE WHEN b.paymentStatus='paid' THEN b.totalPaise ELSE 0 END) as paidAmountPaise,
    COALESCE((SELECT SUM(refundedPaise) FROM payments WHERE bookingId=b.id),0) as refundedPaise,
    (SELECT state FROM bookingCancellations WHERE bookingId=b.id) as refundState,
    (SELECT amountPaise FROM bookingCancellations WHERE bookingId=b.id) as cancellationRefundPaise,
    (SELECT failureReason FROM bookingCancellations WHERE bookingId=b.id) as refundFailureReason,
    s.sport,s.resource,b.startsAt,b.endsAt FROM bookings b JOIN slots s ON s.id = b.slotId`;
export function listBookings(from: unknown, to: unknown) {
  expireHolds();
  const start = Date.parse(`${dateValue(from)}T00:00:00+05:30`), end = Date.parse(`${dateValue(to)}T00:00:00+05:30`) + 86400000;
  if (end < start || end - start > 91 * 86400000) throw new ApiError(400, "Choose a range of up to 90 days.");
  return getDb().prepare(`${BOOKING_SELECT} WHERE b.startsAt >= ? AND b.startsAt < ? ORDER BY b.createdAt DESC`).all(start, end) as Booking[];
}
export function updateBooking(data: Record<string, unknown>, adminId: string) {
  expireHolds();
  const id = text(data.id, "booking"), db = getDb();
  return db.transaction(() => {
    const booking = db.prepare("SELECT * FROM bookings WHERE id = ?").get(id) as Booking | undefined;
    if (!booking) throw new ApiError(404, "Booking not found.");
    if(data.action!=="cancel")throw new ApiError(409,"Bookings are confirmed automatically after verified online payment. Manual approval and offline payment actions are disabled.");
    db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(id);
    if(booking.status!=="cancelled"&&booking.paymentStatus==="paid")queueBookingEmail(id,"booking-cancelled");
    audit(adminId, `booking.${data.action}`, id);
    return { ok: true };
  }).immediate();
}


/** Pricing windows are combined into one atomic reservation, including partial windows. */
function quoteRange(sport:Slot['sport'],resource:string,startsAt:number,duration:number):Slot|undefined{
 if(!Number.isSafeInteger(startsAt)||!Number.isInteger(duration)||duration<(sport==='pickleball'?30:60)||duration>480||duration%30||startsAt%1800000!==0)return;
 const endsAt=startsAt+duration*60000,db=getDb();
 if(db.prepare("SELECT id FROM slots WHERE resourceKey=? AND state='closed' AND startsAt<? AND endsAt>? LIMIT 1").get(resourceKey(resource),endsAt,startsAt))return;
 const windows=db.prepare("SELECT * FROM slots WHERE sport=? AND resourceKey=? AND startsAt<? AND endsAt>? ORDER BY startsAt").all(sport,resourceKey(resource),endsAt,startsAt) as Slot[];
 let cursor=startsAt,total=0,capacity=100;const parts:unknown[]=[];
 for(const window of windows){if(window.startsAt>cursor||window.state!=='open')return;const end=Math.min(endsAt,window.endsAt);if(end<=cursor)continue;total+=Math.round(window.pricePaise*(end-cursor)/(window.endsAt-window.startsAt));capacity=Math.min(capacity,window.maxPeople);parts.push([window.id,window.version,window.pricePaise,cursor,end]);cursor=end;if(cursor===endsAt)break;}
 if(cursor!==endsAt||!windows.length)return;
 const first=windows[0];return {...first,id:`${first.id}~${startsAt}~${duration}`,startsAt,endsAt,pricePaise:total,maxPeople:capacity,quoteKey:hash(JSON.stringify(parts))};
}
function durationOptions(sport:unknown,date:unknown,duration:unknown){
 expireHolds();const game=sportValue(sport),day=dateValue(date),length=typeof duration==='string'?Number(duration):duration;
 if(!Number.isInteger(length)||(length as number)<(game==='pickleball'?30:60)||(length as number)>480||(length as number)%30)throw new ApiError(400,"Choose a duration in 30-minute increments; cricket and football start at 1 hour (maximum 8 hours).");
 const start=Date.parse(`${day}T00:00:00+05:30`),db=getDb();
 const windows=db.prepare("SELECT * FROM slots WHERE sport=? AND startsAt<? AND endsAt>? AND state='open' ORDER BY startsAt").all(game,start+86400000,start) as Slot[];
 const options:Slot[]=[],seen=new Set<string>();
 for(const window of windows){for(let time=Math.max(start,window.startsAt);time<Math.min(start+86400000,window.endsAt);time+=1800000){const key=resourceKey(window.resource)+time;if(seen.has(key)||time<=Date.now())continue;seen.add(key);const quote=quoteRange(game,window.resource,time,length as number);if(!quote)continue;const taken=db.prepare("SELECT id FROM bookings WHERE resourceKey=? AND startsAt<? AND endsAt>? AND status IN ('pending','confirmed') LIMIT 1").get(resourceKey(window.resource),quote.endsAt,quote.startsAt);if(!taken)options.push(quote);}}
 return options.sort((a,b)=>a.startsAt-b.startsAt||a.resource.localeCompare(b.resource));
}
export function repriceSlots(data:Record<string,unknown>,adminId:string){
 const sport=sportValue(data.sport),resource=text(data.resource,'playing area',60),from=dateValue(data.from),to=dateValue(data.to),start=minutes(data.start),end=minutes(data.end,true),hourly=integer(data.hourlyPricePaise,'hourly rate',100,10000000);
 if(end<=start||Date.parse(to)<Date.parse(from)||(Date.parse(to)-Date.parse(from))/86400000>89||!Array.isArray(data.weekdays)||!data.weekdays.length||data.weekdays.some(d=>!Number.isInteger(d)||d<0||d>6))throw new ApiError(400,'Choose a valid date range, time window and weekdays.');
 const db=getDb();expireHolds();return db.transaction(()=>{const rows=adminSlots(from,to).filter(s=>s.sport===sport&&resourceKey(s.resource)===resourceKey(resource));let updated=0,skipped=0;for(const slot of rows){const date=new Date(slot.startsAt+19800000),m=date.getUTCHours()*60+date.getUTCMinutes(),finish=m+(slot.endsAt-slot.startsAt)/60000;if(!(data.weekdays as number[]).includes(date.getUTCDay())||m<start||finish>end)continue;if(slot.booked||slot.startsAt<=Date.now()){skipped++;continue;}db.prepare('UPDATE slots SET pricePaise=?,version=version+1 WHERE id=?').run(Math.round(hourly*(slot.endsAt-slot.startsAt)/3600000),slot.id);updated++;}audit(adminId,'slots.reprice',JSON.stringify({sport,resource,from,to,updated,skipped}));return {updated,skipped};}).immediate();
}

/** Staff history searches all retained bookings; only one page is returned. */
export function bookingHistory(params: URLSearchParams) {
 expireHolds();const db=getDb(),now=Date.now();const view=params.get('view')||'upcoming';
 const views:Record<string,{sql:string;args:number[]}>= {
  upcoming:{sql:"b.status<>'cancelled' AND b.endsAt>?",args:[now]},
  completed:{sql:"b.status='confirmed' AND b.endsAt<=?",args:[now]},
  cancelled:{sql:"b.status='cancelled'",args:[]},all:{sql:'1=1',args:[]}
 };
 if(!views[view])throw new ApiError(400,'Choose a valid booking view.');
 const where=['1=1'],args:(string|number)[]=[];
 const from=params.get('from'),to=params.get('to');
 if(from){where.push('b.startsAt>=?');args.push(Date.parse(`${dateValue(from)}T00:00:00+05:30`));}
 if(to){where.push('b.startsAt<?');args.push(Date.parse(`${dateValue(to)}T00:00:00+05:30`)+86400000);}
 if(from&&to&&to<from)throw new ApiError(400,'The end date must be after the start date.');
 const sport=params.get('sport')||'all';if(sport!=='all'){where.push('s.sport=?');args.push(sportValue(sport));}
 const payment=params.get('payment')||'all';
 if(payment==='review')where.push("(b.paymentReview=1 OR (b.status='cancelled' AND b.paymentStatus='paid' AND NOT EXISTS(SELECT 1 FROM bookingCancellations bc WHERE bc.bookingId=b.id)))");
 else if(['paid','pending'].includes(payment)){where.push('b.paymentStatus=?');args.push(payment);}
 else if(payment!=='all')throw new ApiError(400,'Choose a valid payment filter.');
 const q=(params.get('q')||'').trim().toLowerCase();if(q.length>100)throw new ApiError(400,'Search must be under 100 characters.');
 if(q){where.push("instr(lower(b.name||' '||b.phone||' '||b.email||' '||b.id||' '||s.resource||' '||coalesce((SELECT orderId FROM paymentOrders WHERE bookingId=b.id),'')),?)>0");args.push(q);}
 const joins='FROM bookings b JOIN slots s ON s.id=b.slotId';const base=where.join(' AND '),counts:Record<string,number>={};
 for(const [name,filter] of Object.entries(views))counts[name]=(db.prepare(`SELECT COUNT(*) n ${joins} WHERE ${base} AND (${filter.sql})`).get(...args,...filter.args) as {n:number}).n;
 const total=counts[view],pages=Math.max(1,Math.ceil(total/20)),requested=Number(params.get('page')||1);
 if(!Number.isSafeInteger(requested)||requested<1)throw new ApiError(400,'Choose a valid page.');const page=Math.min(requested,pages);
 const bookings=db.prepare(`${BOOKING_SELECT} WHERE ${base} AND (${views[view].sql}) ORDER BY b.startsAt ${view==='upcoming'?'ASC':'DESC'},b.id LIMIT 20 OFFSET ?`).all(...args,...views[view].args,(page-1)*20) as Booking[];
 return {bookings,counts,total,page,pages};
}
