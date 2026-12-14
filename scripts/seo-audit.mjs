import {writeFileSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {BUSINESS} from '../src/lib/business.ts';
import {inspectHtml,isPrivatePath,canonicalKey} from '../src/lib/seo-audit.ts';
const base=new URL(process.env.SEO_AUDIT_ORIGIN||'http://127.0.0.1:3007').origin;
const output=process.env.SEO_AUDIT_OUTPUT||'/private/tmp/club7-seo-audit.json';
const routes=['/','/play','/academy','/events','/events/birthday','/events/corporate','/events/tournament','/location','/socials','/sports/box-cricket','/sports/football','/sports/pickleball'];
const report={date:new Date().toISOString(),origin:base,pages:[],links:[],resources:[],errors:[],warnings:[],checks:[]};
function check(condition,message){if(!condition)report.errors.push(message);}
const cache=new Map();
async function request(path,method='GET'){const url=new URL(path,base).href,key=method+' '+url;if(cache.has(key))return cache.get(key);const promise=(async()=>{try{const start=performance.now(),r=await fetch(url,{method,redirect:'manual',signal:AbortSignal.timeout(20000)});return {status:r.status,headers:r.headers,text:method==='GET'?await r.text():'',ms:Math.round(performance.now()-start)};}catch(e){return {status:0,text:'',headers:new Headers(),error:e.message};}})();cache.set(key,promise);return promise;}
const robot=await request('/robots.txt'),xml=await request('/sitemap.xml');
check(robot.status===200&&robot.headers.get('content-type')?.includes('text/plain'),'robots.txt must be public text/plain 200');
check(robot.text.includes('Sitemap: '+BUSINESS.origin+'/sitemap.xml'),'robots must name the production sitemap');
check(!/^Disallow:\s*\/$/m.test(robot.text),'public production crawling blocked');
check(xml.status===200&&/xml/i.test(xml.headers.get('content-type')||''),'sitemap must return XML with HTTP 200');
const locations=[...xml.text.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1].replaceAll('&amp;','&'));
check(locations.length>=routes.length,'sitemap is missing public pages');check(new Set(locations).size===locations.length,'duplicate sitemap entries');
for(const loc of locations){let u;try{u=new URL(loc);}catch{report.errors.push('invalid sitemap URL '+loc);continue;}check(u.origin===BUSINESS.origin&&!u.search&&!u.hash&&!isPrivatePath(u.pathname),'noncanonical/private sitemap entry '+loc);if(!routes.includes(u.pathname))routes.push(u.pathname);}
const documents=new Map(),allLinks=[],allResources=new Set();
for(const path of routes){const r=await request(path);check(r.status===200,path+' must return 200 (got '+r.status+')');if(r.status!==200)continue;let doc;try{doc=inspectHtml(r.text);}catch(e){report.errors.push(path+' invalid JSON-LD: '+e.message);continue;}documents.set(path,doc);
 const meta=(name)=>doc.meta.filter(m=>m.name===name),canonical=doc.links.filter(l=>l.rel==='canonical');
 check(doc.titles.length===1&&doc.titles[0].length>0,path+' must have one non-empty title');check(meta('description').length===1&&meta('description')[0].content?.length>0,path+' description missing/duplicated');
 check(canonical.length===1&&canonicalKey(canonical[0].href)===canonicalKey(BUSINESS.origin+path),path+' incorrect canonical');
 check(!meta('robots').some(m=>/noindex|none/i.test(m.content)),path+' unexpected noindex');check(!/noindex|none/i.test(r.headers.get('x-robots-tag')||''),path+' HTTP noindex');
 check(doc.h1.length===1&&doc.h1[0].length>0,path+' needs one initial HTML H1');check(doc.images.every(i=>Object.hasOwn(i,'alt')),path+' image missing alt');
 check(doc.schemas.length>0,path+' missing structured data');const graph=doc.schemas.flatMap(s=>s['@graph']||[s]);const venue=graph.find(s=>s['@type']==='SportsActivityLocation');check(venue?.telephone===BUSINESS.phone&&venue?.name===BUSINESS.name,path+' inconsistent venue entity');
 check(r.text.includes(BUSINESS.displayPhone)&&r.text.includes(BUSINESS.city),path+' missing business contact/location');
 check(!/(?:localhost|127\.0\.0\.1|\.vercel\.app)/.test([...doc.anchors,...doc.resources,...canonical.map(l=>l.href)].join(' ')),path+' staging/local URL in public attributes');
 const og=doc.meta.filter(m=>m.property==='og:url');check(og.length===1&&canonicalKey(og[0].content)===canonicalKey(BUSINESS.origin+path),path+' incorrect social URL');
 for(const href of doc.anchors)allLinks.push({from:path,href});for(const src of doc.resources)allResources.add(src);
 report.pages.push({path,status:r.status,title:doc.titles[0],description:meta('description')[0]?.content,canonical:canonical[0]?.href,h1:doc.h1,schemas:doc.schemas.length,initialHtmlBytes:Buffer.byteLength(r.text),responseMs:r.ms});
}
for(const key of ['title','description'])check(new Set(report.pages.map(p=>p[key])).size===report.pages.length,'duplicate '+key+' across pages');
for(const loc of locations)check(report.pages.some(p=>canonicalKey(BUSINESS.origin+p.path)===canonicalKey(loc)),'sitemap entry is not a verified indexable 200 page '+loc);
const checkedLinks=new Set();
for(const {from,href} of allLinks){let u;try{u=new URL(href,BUSINESS.origin+from);}catch{report.errors.push(from+' malformed href '+href);continue;}if(![BUSINESS.origin,base].includes(u.origin)||isPrivatePath(u.pathname))continue;const key=u.pathname+u.search+u.hash;if(checkedLinks.has(key))continue;checkedLinks.add(key);
 let doc=documents.get(u.pathname);const r=await request(u.pathname+u.search);check(r.status===200,from+' broken or redirected internal link '+key+' (HTTP '+r.status+')');if(!doc&&r.status===200){try{doc=inspectHtml(r.text);}catch{}}
 if(u.hash&&u.hash!=='#')check(doc?.ids.has(decodeURIComponent(u.hash.slice(1))),from+' missing fragment '+key);
 report.links.push({from,target:key,status:r.status});
}
const resourcePaths=[...allResources].map(src=>{try{const u=new URL(src,BUSINESS.origin);return [BUSINESS.origin,base].includes(u.origin)?u.pathname+u.search:null;}catch{return null;}}).filter(Boolean);
for(let i=0;i<resourcePaths.length;i+=4)await Promise.all(resourcePaths.slice(i,i+4).map(async path=>{const r=await request(path,'HEAD');check(r.status===200||r.status===206,'unavailable rendering/media resource '+path+' (HTTP '+r.status+')');report.resources.push({path,status:r.status,contentType:r.headers.get('content-type'),contentLength:r.headers.get('content-length'),cacheControl:r.headers.get('cache-control')});}));
for(const query of ['cricket','football','pickleball']){const r=await request('/play?sport='+query);const d=inspectHtml(r.text);check(r.status===200&&d.links.some(l=>l.rel==='canonical'&&canonicalKey(l.href)===canonicalKey(BUSINESS.origin+'/play')),'booking query canonical '+query);}
for(const path of ['/__seo_missing_route__','/sports/__seo_missing_sport__','/events/__seo_missing_event__'])check((await request(path)).status===404,'soft 404 at '+path);
const admin=await request('/admin/login');check(/noindex/i.test(inspectHtml(admin.text).meta.find(m=>m.name==='robots')?.content||''),'admin login must be noindex');check((await request('/api/admin/bookings')).status===401,'private bookings API must require authentication');
report.checks=['Initial HTML metadata and business entity','Unique titles/descriptions and single H1','Canonical and social URLs','Indexing directives and dynamic sitemap','Internal links and fragment targets','CSS, JavaScript, images and media accessibility','Booking query consolidation','Real 404s and private API authentication'];
report.warnings.push('HTTP probes do not prove Google indexing, real Googlebot accessibility or structured-data rich-result eligibility.');mkdirSync(dirname(output),{recursive:true});writeFileSync(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({origin:base,pages:report.pages.length,links:report.links.length,resources:report.resources.length,errors:report.errors,warnings:report.warnings,output},null,2));if(report.errors.length)process.exitCode=1;
