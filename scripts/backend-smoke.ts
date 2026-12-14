import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {randomUUID,randomBytes} from "node:crypto";
import {addDays,getTodayInKolkata,toISODate} from "../src/lib/date-utils";
async function main(){
const origin=process.env.APP_ORIGIN||"http://127.0.0.1:3007";
if(!origin.startsWith("http://127.0.0.1:")||!process.env.CLUB7_DB_PATH?.includes("backend-test"))throw new Error("Smoke test is restricted to local backend-test database.");
const file=readdirSync('.data').filter(f=>/^admin-\d+\.txt$/.test(f)).sort().at(-1)!;
const credentials=readFileSync('.data/'+file,'utf8');const email=credentials.match(/^Email: (.+)$/m)![1],password=credentials.match(/^Password: (.+)$/m)![1];
async function request(path:string,method="GET",data?:unknown,cookie?:string,originOverride=origin){const r=await fetch(origin+path,{method,headers:{Origin:originOverride,"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{})},...(data?{body:JSON.stringify(data)}:{})});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};}
assert.equal((await request('/api/admin/enquiries')).status,401);
const login=await request('/api/auth/login','POST',{email,password});assert.equal(login.status,200);assert.ok(login.cookie);const cookie=login.cookie;
assert.equal((await request('/api/enquiries','POST',{},undefined,'https://example.invalid')).status,403);
const suffix=randomUUID().slice(0,8),base={name:`SMOKE ${suffix}`,phone:'9000090000'};
const tournament=(await request('/api/tournament-settings')).data;
const samples=[{type:'birthday',headcount:15},{type:'corporate',headcount:30},{type:'tournament',team:`SMOKE XI ${suffix}`,squad:tournament.players['Box Cricket'],sport:'Box Cricket',timing:'Just registering interest',players:'Test player A\nTest player B'},{type:'academy',age:10,experience:'Just starting out'},{type:'booking',sport:'football',preferredDate:toISODate(addDays(getTodayInKolkata(),1)),time:'21:00',duration:60,people:10}];
const ids=[];for(const item of samples){const result=await request('/api/enquiries','POST',{...base,...item,requestKey:randomUUID()});assert.equal(result.status,201);ids.push(result.data.id);}
const inbox=await request(`/api/admin/enquiries?q=${suffix}`,'GET',undefined,cookie);assert.equal(inbox.status,200);assert.equal(inbox.data.total,5);assert.ok(ids.every(id=>inbox.data.enquiries.some((e:{id:string})=>e.id===id)));
const enquiry=inbox.data.enquiries[0];assert.equal((await request('/api/admin/enquiries','PATCH',{id:enquiry.id,status:'contacted',staffNotes:'Smoke test follow-up',updatedAt:enquiry.updatedAt},cookie)).status,200);
assert.equal((await request('/api/admin/enquiries','PATCH',{id:enquiry.id,status:'closed',staffNotes:'stale',updatedAt:enquiry.updatedAt},cookie)).status,409);
const day=toISODate(addDays(getTodayInKolkata(),1)),resource=`SMOKE Turf 2 ${suffix}`,slotTemplate={resource,from:day,to:day,start:'20:00',end:'21:00',duration:60,pricePaise:10000,maxPeople:14,weekdays:[0,1,2,3,4,5,6]};
for(const sport of ['cricket','football'])assert.equal((await request('/api/admin/slots','POST',{...slotTemplate,sport},cookie)).data.created,1);
const slots=await Promise.all(['cricket','football'].map(async sport=>(await request(`/api/slots?sport=${sport}&date=${day}`)).data.slots.find((s:{resource:string})=>s.resource===resource)));
const attempted=await Promise.all(slots.map((s,i)=>request('/api/bookings','POST',{slotId:s.id,quoteKey:s.quoteKey,expectedVersion:s.version,expectedPricePaise:s.pricePaise,name:`SMOKE race ${i}`,email:`smoke-${suffix}-${i}@example.com`,phone:'9000090000',people:4,notes:'API concurrency test',requestKey:randomUUID(),checkoutToken:randomBytes(32).toString('hex')})));
assert.deepEqual(attempted.map(a=>a.status).sort(),[201,409]);const winner=attempted.find(a=>a.status===201)!;
for(const sport of ['cricket','football'])assert.equal((await request(`/api/slots?sport=${sport}&date=${day}`)).data.slots.some((s:{resource:string})=>s.resource===resource),false);
const bookings=await request(`/api/admin/bookings?from=${day}&to=${day}`,'GET',undefined,cookie);assert.ok(bookings.data.bookings.some((b:{id:string})=>b.id===winner.data.id));
assert.equal((await request('/api/admin/bookings','PATCH',{id:winner.data.id,action:'cancel'},cookie)).status,200);
for(const sport of ['cricket','football'])assert.ok((await request(`/api/slots?sport=${sport}&date=${day}`)).data.slots.some((s:{resource:string})=>s.resource===resource));
await request('/api/auth/logout','POST',{},cookie);
console.log('PASS: staff authentication, admin privacy, CSRF, all 5 form submissions visible in inbox, staff notes/stale edit guard, booking visible in dashboard, concurrent shared-turf exclusion, cancellation release. Synthetic records retained in isolated test database.');

}
void main().catch(e=>{console.error("Backend smoke test failed:",e instanceof Error?e.message:"Unknown error");process.exitCode=1;});
