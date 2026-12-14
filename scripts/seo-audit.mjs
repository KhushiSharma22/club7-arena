import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const base=process.env.SEO_AUDIT_ORIGIN||'http://127.0.0.1:3009';
const production='https://www.club7.org.in';
const routes=['/','/play','/academy','/events','/events/birthday','/events/corporate','/events/tournament','/location','/socials','/sports/box-cricket','/sports/football','/sports/pickleball'];
const rows=[];
for(const path of routes){const res=await fetch(base+path);assert.equal(res.status,200,path);const html=await res.text();const title=html.match(/<title>(.*?)<\/title>/s)?.[1];const description=html.match(/<meta name="description" content="([^"]*)"/s)?.[1];const canonical=html.match(/<link rel="canonical" href="([^"]*)"/s)?.[1];assert.ok(title&&description,path+' metadata');assert.equal(new URL(canonical).href,new URL(production+path).href,path+' canonical');assert.equal([...html.matchAll(/<h1(?:\s[^>]*)?>/g)].length,1,path+' single H1');assert.equal(new URL(html.match(/<meta property="og:url" content="([^"]*)"/)?.[1]).href,new URL(production+path).href,path+' social URL');assert.ok(!/<meta name="robots" content="[^"]*noindex/.test(html),path+' indexable');let schemas=0;for(const match of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)){JSON.parse(match[1]);schemas++;}assert.ok(schemas,path+' structured data');const images=[...html.matchAll(/<img\b[^>]*>/g)];assert.ok(images.every(([tag])=>/\balt="[^"]*"/.test(tag)),path+' image alt attributes');rows.push({path,status:res.status,title,description,canonical,schemas,images:images.length});}
assert.equal(new Set(rows.map(row=>row.title)).size,routes.length,'unique titles');
assert.equal(new Set(rows.map(row=>row.description)).size,routes.length,'unique descriptions');
for(const query of ['cricket','football','pickleball']){const html=await(await fetch(base+'/play?sport='+query)).text();assert.ok(html.includes('rel="canonical" href="'+production+'/play"'),'booking query canonical');}
const robots=await(await fetch(base+'/robots.txt')).text();assert.match(robots,/Disallow: \/admin/);assert.match(robots,/Allow: \/api\/event-media\//);assert.match(robots,/Sitemap: https:\/\/www.club7.org.in\/sitemap.xml/);
const sitemap=await(await fetch(base+'/sitemap.xml')).text();for(const path of routes)assert.ok(sitemap.includes('<loc>'+production+path+'</loc>'),path+' sitemap');assert.ok(!sitemap.includes('/admin'));
const admin=await(await fetch(base+'/admin/login')).text();assert.match(admin,/<meta name="robots" content="[^"]*noindex/);
assert.equal((await fetch(base+'/sports/not-a-sport')).status,404);
assert.equal((await fetch(base+'/events/seo-missing-event')).status,404);
const result={origin:base,date:new Date().toISOString(),pages:rows,checks:['12 public pages return 200 and have one H1','Unique titles and descriptions','Self canonical and matching Open Graph URL','JSON-LD parses','All image elements have alt attributes','Three booking query variants consolidate to /play','Robots and 12 sitemap entries verified','Admin noindex','Invalid sport/event return 404']};
writeFileSync('docs/seo-audit.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({pages:rows.length,checks:result.checks},null,2));
