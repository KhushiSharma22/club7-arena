import {randomUUID} from 'node:crypto';
import {getDb} from './db';
import {ApiError} from './http';
import {audit,text} from './booking-store';
import {eventCategories,type ClubEvent} from '../event-types';
import {TOURNAMENT_SPORTS} from '../events-data';
type Row=Omit<ClubEvent,'gallery'>&{gallery:string};
const decode=(row:Row):ClubEvent=>({...row,gallery:JSON.parse(row.gallery)});
const reserved=['birthday','corporate','tournament','new','preview'];
export function listEvents(admin=false,includeDeleted=false){return (getDb().prepare(`SELECT * FROM events ${admin?(includeDeleted?'':'WHERE deletedAt IS NULL'):"WHERE status='published' AND deletedAt IS NULL"} ORDER BY CASE WHEN startsAt IS NULL THEN 1 ELSE 0 END,startsAt DESC,createdAt DESC`).all() as Row[]).map(decode);}
export function eventBySlug(slug:string,admin=false){const row=getDb().prepare("SELECT * FROM events WHERE slug=? AND deletedAt IS NULL"+(admin?'':" AND status='published'")).get(slug) as Row|undefined;return row?decode(row):null;}
export function eventById(id:string){const row=getDb().prepare("SELECT * FROM events WHERE id=? AND status='published' AND deletedAt IS NULL").get(id) as Row|undefined;return row?decode(row):null;}
function media(value:unknown){if(typeof value!=='string'||!/^\/api\/event-media\/[a-f0-9-]{36}$/.test(value))throw new ApiError(400,'Upload an event image first.');if(!getDb().prepare('SELECT id FROM eventMedia WHERE id=?').get(value.split('/').pop()))throw new ApiError(400,'Image no longer exists. Upload it again.');return value;}
export function saveEvent(data:Record<string,unknown>,adminId:string){
 const name=text(data.name,'event name',120),slug=text(data.slug,'page URL',100).toLowerCase();if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||reserved.includes(slug))throw new ApiError(400,'Use a unique URL with lowercase letters, numbers and hyphens (avoid birthday, corporate and tournament).');
 if(!eventCategories.includes(data.category as ClubEvent['category'])||!['draft','published','archived'].includes(data.status as string))throw new ApiError(400,'Choose an event category and status.');
 const summary=text(data.summary,'short description',280),description=text(data.description,'event details',12000),location=text(data.location,'location',200),cover=media(data.cover);
 if(!Array.isArray(data.gallery)||data.gallery.length>8)throw new ApiError(400,'Add up to 8 gallery images.');const gallery=[...new Set(data.gallery.map(media))];
 const startsAt=data.startsAt??null,endsAt=data.endsAt??null;
 for(const value of [startsAt,endsAt])if(value!==null&&(!Number.isSafeInteger(value)||(value as number)<0||(value as number)>4102444800000))throw new ApiError(400,'Enter a valid event date.');
 if(endsAt!==null&&(startsAt===null||(endsAt as number)<=(startsAt as number)))throw new ApiError(400,'The end must be after the event start.');
 const sport=data.sport?text(data.sport,'sport',40):'';if(sport&&!TOURNAMENT_SPORTS.filter(s=>s!=='Not sure yet').includes(sport as never))throw new ApiError(400,'Choose a valid sport.');
 const players=data.playersPerTeam===null||data.playersPerTeam===''||data.playersPerTeam===undefined?null:Number(data.playersPerTeam);
 if(players!==null&&(!Number.isInteger(players)||players<1||players>100))throw new ApiError(400,'Players per team must be 1–100.');
 if(data.category==='tournament'&&(!sport||!players))throw new ApiError(400,'Tournament events need a sport and players per team.');
 const entryInfo=typeof data.entryInfo==='string'?data.entryInfo.trim():'';if(entryInfo.length>300)throw new ApiError(400,'Entry information must be under 300 characters.');
 const db=getDb();return db.transaction(()=>{const old=data.id?db.prepare('SELECT id,version,slug FROM events WHERE id=? AND deletedAt IS NULL').get(text(data.id,'event reference')) as {id:string;version:number;slug:string}|undefined:undefined;
 if(data.id&&(!old||old.version!==data.version))throw new ApiError(409,'This event changed. Refresh before saving.');
 const exists=db.prepare('SELECT id FROM events WHERE slug=? AND id<>?').get(slug,old?.id||'');if(exists)throw new ApiError(409,'This event URL is already used. Choose another.');
 // URLs stay stable after creation, so existing shared links keep working.
 if(old&&old.slug!==slug)throw new ApiError(400,'The event URL cannot change after creation.');
 const id=old?.id||randomUUID(),now=Date.now();
 if(old)db.prepare('UPDATE events SET name=?,category=?,status=?,summary=?,description=?,startsAt=?,endsAt=?,location=?,cover=?,gallery=?,sport=?,playersPerTeam=?,entryInfo=?,version=version+1,updatedAt=? WHERE id=?').run(name,data.category as string,data.status as string,summary,description,startsAt as number|null,endsAt as number|null,location,cover,JSON.stringify(gallery),sport,players,entryInfo,now,id);
 else db.prepare('INSERT INTO events(id,slug,name,category,status,summary,description,startsAt,endsAt,location,cover,gallery,sport,playersPerTeam,entryInfo,createdAt,updatedAt) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,slug,name,data.category as string,data.status as string,summary,description,startsAt as number|null,endsAt as number|null,location,cover,JSON.stringify(gallery),sport,players,entryInfo,now,now);
 audit(adminId,old?'event.update':'event.create',id);return {event:decode(db.prepare('SELECT * FROM events WHERE id=?').get(id) as Row)};
 }).immediate();
}

export function eventHasEnded(event:Pick<ClubEvent,'endsAt'|'startsAt'>){const end=event.endsAt??event.startsAt;return end!==null&&end<Date.now();}

/** Deletion removes the public page immediately while preserving enquiries and recovery. */
export function deleteEvent(data:Record<string,unknown>,adminId:string){return changeTrash(data,adminId,false);}
export function restoreEvent(data:Record<string,unknown>,adminId:string){return changeTrash(data,adminId,true);}
function changeTrash(data:Record<string,unknown>,adminId:string,restore:boolean){
 const id=text(data.id,'event reference');if(!Number.isSafeInteger(data.version))throw new ApiError(400,'Missing event version. Refresh and try again.');
 const db=getDb();return db.transaction(()=>{
  const current=db.prepare('SELECT * FROM events WHERE id=?').get(id) as Row|undefined;
  if(!current)throw new ApiError(404,'Event not found.');
  if(current.version!==data.version||Boolean(current.deletedAt)!==restore)throw new ApiError(409,'This event changed. Refresh the events list and try again.');
  if(restore)db.prepare("UPDATE events SET deletedAt=NULL,status='draft',version=version+1,updatedAt=? WHERE id=?").run(Date.now(),id);
  else db.prepare('UPDATE events SET deletedAt=?,version=version+1,updatedAt=? WHERE id=?').run(Date.now(),Date.now(),id);
  audit(adminId,restore?'event.restore':'event.delete',id);
  return {event:decode(db.prepare('SELECT * FROM events WHERE id=?').get(id) as Row)};
 }).immediate();
}
