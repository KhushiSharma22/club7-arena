import {campaignQuery} from './analytics';
/**
 * Remembers where a visit came from until the visitor answers the analytics question.
 * Book links reload the page, so by the booking page the browser names our own site as the previous page and a visit
 * from Google looks "Direct". Kept in this browser tab only, for at most 30 minutes without a page view:
 *   from   the outside website's address without path or search words, e.g. https://www.google.com
 *   tags   our own campaign tags (utm_*), cleaned by campaignQuery
 * Analytics.tsx sends it once, with the first page view after "Allow analytics". It is deleted then, and on "Continue
 * without analytics". No booking, form, payment or contact detail is read. Every failure is ignored.
 */
export type VisitSource={from:string;tags:string};
type Saved=VisitSource&{seen:number};
const KEY='club7_visit_source',OWN_HOSTS=['club7.org.in','www.club7.org.in'];
export const SOURCE_TTL=30*60000;
/** Origin of the previous page: '' when there is none, null when it is our own site (the source is then not known here). */
export function outsideOrigin(referrer:string,host:string):string|null {
  if(!referrer)return '';
  try{const url=new URL(referrer);if(url.protocol!=='https:'&&url.protocol!=='http:')return '';return url.host===host||OWN_HOSTS.includes(url.hostname)?null:url.origin;}catch{return '';}
}
function parse(value:string|null,now:number):Saved|null {
  try{
    const s=JSON.parse(value||'null');
    if(!s||typeof s.from!=='string'||typeof s.tags!=='string'||typeof s.seen!=='number'||s.seen>now||now-s.seen>SOURCE_TTL)return null;
    // Checked again on the way out, so an altered note can never carry anything else.
    const from=s.from===''?'':outsideOrigin(s.from,'');return from===null?null:{from,tags:campaignQuery(s.tags),seen:s.seen};
  }catch{return null;}
}
/** The first source of a visit wins, as in GA4; only a link with our own campaign tags starts a new one. */
export function nextSource(saved:string|null,referrer:string,search:string,host:string,now:number):Saved|null {
  const old=parse(saved,now),from=outsideOrigin(referrer,host),tags=campaignQuery(search);
  if(old&&!(tags&&from!==null))return {...old,seen:now};
  return from===null&&!tags?null:{from:from??'',tags,seen:now};
}
export function noteSource():void {try{const next=nextSource(sessionStorage.getItem(KEY),document.referrer,location.search,location.host,Date.now());if(next)sessionStorage.setItem(KEY,JSON.stringify(next));else sessionStorage.removeItem(KEY);}catch{}}
export function forgetSource():void {try{sessionStorage.removeItem(KEY);}catch{}}
/** Reads the note and deletes it, so it is used for one page view only. */
export function takeSource():VisitSource|null {
  try{const saved=parse(sessionStorage.getItem(KEY),Date.now());sessionStorage.removeItem(KEY);return saved&&{from:saved.from,tags:saved.tags};}catch{return null;}
}
