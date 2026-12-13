import { queueEnquiryEmail } from "./email";
import {tournamentSettings} from "./settings";
import {eventById,eventHasEnded} from "./events";
import {randomUUID} from "node:crypto";
import {getDb} from "./db";
import {hash} from "./auth";
import {ApiError} from "./http";
import {audit,dateValue,text} from "./booking-store";
import {enquiryTypes,enquiryStatuses,type Enquiry,type EnquiryType} from "../enquiry-types";
import {TOURNAMENT_SPORTS,TOURNAMENT_TIMING} from "../events-data";
function optional(v:unknown,label:string,max=500){if(v===undefined||v==="")return "";return text(v,label,max);}
function count(v:unknown,label:string,min=1,max=1000){const n=typeof v==="string"&&/^\d+$/.test(v)?Number(v):v;if(typeof n!=="number"||!Number.isSafeInteger(n)||n<min||n>max)throw new ApiError(400,`Enter a valid ${label} (${min}–${max}).`);return n;}
export function createEnquiry(data:Record<string,unknown>){
 if(typeof data.type!=="string"||!enquiryTypes.includes(data.type as EnquiryType))throw new ApiError(400,"Invalid enquiry type.");
 const type=data.type as EnquiryType,name=text(data.name,"name"),phone=text(data.phone,"phone",25),email=optional(data.email,"email",254).toLowerCase();
 if(!/^\+?[\d ()-]+$/.test(phone)||phone.replace(/\D/g,"").length<8||phone.replace(/\D/g,"").length>15)throw new ApiError(400,"Enter a valid phone number.");
 if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new ApiError(400,"Enter a valid email address.");
 const preferredDate=data.preferredDate?dateValue(data.preferredDate):"";
 if(preferredDate&&preferredDate<new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()))throw new ApiError(400,"Choose today or a future preferred date.");
 const details:Record<string,string|number>={};
 const event=data.eventId?eventById(text(data.eventId,"event reference")):null;
 if(data.eventId&&!event)throw new ApiError(409,"This event is no longer accepting enquiries.");
 if(event&&eventHasEnded(event))throw new ApiError(409,"This event has ended.");
 if(event&&type!=="event"&&type!=="tournament")throw new ApiError(400,"Use the registration form for this event.");
 if(event){details.eventId=event.id;details.eventName=event.name;}
 if(type==="event"){if(!event||event.category==='tournament')throw new ApiError(400,"Choose a published event.");details.headcount=count(data.headcount,"guest count");details.notes=optional(data.notes,"notes",2000);}

 if(type==="birthday"||type==="corporate"){details.headcount=count(data.headcount,"guest count");details.notes=optional(data.notes,"notes",2000);}
 if(type==="tournament"){
  details.team=text(data.team,"team name");details.squad=count(data.squad,"squad size",1,100);
  if(event&&event.category!=="tournament")throw new ApiError(400,"This event is not a tournament.");
  const required=event?event.playersPerTeam:tournamentSettings().players[String(data.sport)];
  if(!required||Number(details.squad)!==required||(event&&data.sport!==event.sport))throw new ApiError(409,"The tournament squad size or sport changed. Refresh the form and use the player count set by Club 7.");

  if(!TOURNAMENT_SPORTS.includes(data.sport as typeof TOURNAMENT_SPORTS[number]))throw new ApiError(400,"Choose a valid sport.");details.sport=data.sport as string;
  details.timing=optional(data.timing,"timing",100);if(details.timing&&!TOURNAMENT_TIMING.includes(details.timing as typeof TOURNAMENT_TIMING[number]))throw new ApiError(400,"Choose a valid timing preference.");
  details.players=optional(data.players,"player names",2000);
 }
 if(type==="academy"){
  details.age=data.age?count(data.age,"age",1,21):"Not specified";
  const choices=["Just starting out","Plays for fun","Has had coaching before","Would like to discuss"];
  if(!choices.includes(data.experience as string))throw new ApiError(400,"Choose an experience level.");details.experience=data.experience as string;
 }
 if(type==="booking"){
  if(!["cricket","football","pickleball"].includes(data.sport as string))throw new ApiError(400,"Choose a sport.");details.sport=data.sport as string;
  if(typeof data.time!=="string"||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(data.time))throw new ApiError(400,"Choose a time.");
  if(!preferredDate||Date.parse(`${preferredDate}T${data.time}:00+05:30`)<=Date.now())throw new ApiError(400,"Choose a future date and time.");
  details.time=data.time;details.duration=count(data.duration,"duration",15,240);details.people=count(data.people,"group size",1,100);details.notes=optional(data.notes,"notes",500);
 }
 const requestKey=text(data.requestKey,"request key",80);if(!/^[a-f0-9-]{36}$/.test(requestKey))throw new ApiError(400,"Invalid request reference.");
 const requestHash=hash(JSON.stringify({type,name,phone,email,preferredDate,details}));const db=getDb();
 return db.transaction(()=>{
  const old=db.prepare("SELECT id,requestHash FROM enquiries WHERE requestKey=?").get(requestKey) as {id:string;requestHash:string}|undefined;
  if(old){if(old.requestHash!==requestHash)throw new ApiError(409,"This request changed. Please retry with a new reference.");return {id:old.id};}
  const id=randomUUID(),now=Date.now();db.prepare("INSERT INTO enquiries(id,type,name,phone,email,preferredDate,details,requestKey,requestHash,createdAt,updatedAt) VALUES(?,?,?,?,?,?,?,?,?,?,?)").run(id,type,name,phone,email,preferredDate,JSON.stringify(details),requestKey,requestHash,now,now);queueEnquiryEmail(id);return {id};
 }).immediate();
}
export function listEnquiries(params:URLSearchParams){
 const status=params.get("status")||"all",type=params.get("type")||"all",search=(params.get("q")||"").trim().slice(0,100);
 if(status!=="all"&&!enquiryStatuses.includes(status as Enquiry['status']))throw new ApiError(400,"Invalid status.");
 if(type!=="all"&&!enquiryTypes.includes(type as EnquiryType))throw new ApiError(400,"Invalid type.");
 const queue=params.get("queue")||"all",sort=params.get("sort")||"newest";
 if(!["all","active","archive","overdue"].includes(queue)||!["newest","oldest","followup"].includes(sort))throw new ApiError(400,"Invalid inbox view.");
 const page=Math.max(1,Math.min(100000,Number(params.get("page"))||1));if(!Number.isInteger(page))throw new ApiError(400,"Invalid page.");
 const clauses:string[]=[],values:(string|number)[]=[];
 if(queue==="active")clauses.push("status NOT IN ('closed','spam')");
 if(queue==="archive")clauses.push("status IN ('closed','spam')");
 if(queue==="overdue"){clauses.push("status NOT IN ('closed','spam') AND followUpAt IS NOT NULL AND followUpAt<=?");values.push(Date.now());}
 if(status!=="all"){clauses.push("status=?");values.push(status);}if(type!=="all"){clauses.push("type=?");values.push(type);}
 if(search){clauses.push("(name LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\' OR id LIKE ? ESCAPE '\\' OR details LIKE ? ESCAPE '\\')");const q=`%${search.replace(/[\\%_]/g,"\\$&")}%`;values.push(q,q,q,q,q);}
 const where=clauses.length?" WHERE "+clauses.join(" AND "):"",db=getDb();
 const total=(db.prepare("SELECT COUNT(*) AS n FROM enquiries"+where).get(...values) as {n:number}).n;
 const pages=Math.max(1,Math.ceil(total/25)),currentPage=Math.min(page,pages);
 const order=sort==="oldest"?"createdAt ASC":sort==="followup"?"followUpAt IS NULL,followUpAt ASC,createdAt ASC":"createdAt DESC";
 const rows=db.prepare("SELECT * FROM enquiries"+where+" ORDER BY "+order+",id LIMIT 25 OFFSET ?").all(...values,(currentPage-1)*25) as (Omit<Enquiry,"details">&{details:string})[];
 const counts=db.prepare("SELECT status,COUNT(*) as count FROM enquiries GROUP BY status").all();
 const overdue=(db.prepare("SELECT COUNT(*) AS n FROM enquiries WHERE status NOT IN ('closed','spam') AND followUpAt<=?").get(Date.now()) as {n:number}).n;
 return {enquiries:rows.map(r=>({...r,details:JSON.parse(r.details)})),total,page:currentPage,pages,counts,overdue};
}
export function updateEnquiry(data:Record<string,unknown>,adminId:string){
 if(Array.isArray(data.items)){
  if(!data.items.length||data.items.length>25||!["contacted","closed","spam"].includes(data.status as string))throw new ApiError(400,"Select up to 25 enquiries and a valid bulk action.");
  const items=data.items as {id:string;updatedAt:number}[];
  if(new Set(items.map(i=>i?.id)).size!==items.length||items.some(i=>!i||typeof i.id!=="string"||!Number.isSafeInteger(i.updatedAt)))throw new ApiError(400,"Invalid enquiry selection.");
  return getDb().transaction(()=>{
   for(const item of items){const result=getDb().prepare("UPDATE enquiries SET status=?,updatedAt=MAX(updatedAt+1,?) WHERE id=? AND updatedAt=?").run(data.status as string,Date.now(),item.id,item.updatedAt);if(!result.changes)throw new ApiError(409,"An enquiry changed. Refresh and select the items again; nothing was updated.");audit(adminId,"enquiry.bulk."+data.status,item.id);}
   return {ok:true,count:items.length};
  }).immediate();
 }
 const id=text(data.id,"enquiry reference"),status=data.status,notes=optional(data.staffNotes,"staff notes",2000);
 if(!enquiryStatuses.includes(status as Enquiry['status']))throw new ApiError(400,"Invalid enquiry status.");
 if(!Number.isSafeInteger(data.updatedAt))throw new ApiError(400,"Missing version.");
 const followUp=data.followUpAt;
 if(followUp!==undefined&&followUp!==null&&(!Number.isSafeInteger(followUp)||(followUp as number)<0||(followUp as number)>4102444800000))throw new ApiError(400,"Choose a valid follow-up date.");
 return getDb().transaction(()=>{
  const result=getDb().prepare("UPDATE enquiries SET status=?,staffNotes=?,followUpAt=CASE WHEN ? THEN ? ELSE followUpAt END,updatedAt=MAX(updatedAt+1,?) WHERE id=? AND updatedAt=?").run(status as string,notes,followUp!==undefined?1:0,followUp??null,Date.now(),id,data.updatedAt as number);
  if(!result.changes)throw new ApiError(409,"This enquiry was updated by another staff member. Refresh before editing.");audit(adminId,"enquiry.update",id);return {ok:true};
 }).immediate();
}
