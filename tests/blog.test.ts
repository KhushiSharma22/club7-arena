import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {posts,publishedPosts,hasPublishedPosts,getPublishedPost,inlineParts,isLive,type BlogPost} from '../src/lib/blog';
import {sports} from '../src/lib/sports-seo';
import {publicAnalyticsPath} from '../src/lib/analytics';
import {venueData} from '../src/lib/seo';

const PUBLIC_ROUTES=/^\/(?:$|play(?:\?sport=(?:cricket|football|pickleball))?$|academy$|location$|socials$|blog(?:\/[a-z0-9-]+)?$|events(?:\/(?:birthday|corporate|tournament))?$|sports\/(?:box-cricket|football|pickleball)$)/;

test('posts have unique slugs, sane metadata and no prices or external links',()=>{
  assert.equal(new Set(posts.map(p=>p.slug)).size,posts.length);
  for(const post of posts){
    assert.match(post.slug,/^[a-z0-9-]+$/);
    assert.ok(post.title.length<=70,post.title);
    assert.ok(post.description.length>=70&&post.description.length<=160,post.slug+' description length '+post.description.length);
    if(post.publishedAt!==null){assert.match(post.publishedAt,/^\d{4}-\d{2}-\d{2}$/);assert.ok(post.updatedAt!==null&&post.updatedAt>=post.publishedAt);}
    assert.ok(existsSync(join('public',post.image)),'missing image '+post.image);
    const text=JSON.stringify(post);
    assert.ok(!/₹\s?\d|Rs\.?\s?\d/.test(text),'no prices in posts');
    assert.ok(!/aggregateRating|testimonial/i.test(text));
  }
});

test('every inline and related link in posts points to a real public route',()=>{
  for(const post of posts){
    const hrefs=[...post.related.map(r=>r.href),post.cta.href];
    for(const block of post.body){const texts='text' in block?[block.text]:block.items;for(const t of texts)for(const part of inlineParts(t))if('href' in part)hrefs.push(part.href);}
    for(const href of hrefs)assert.match(href,PUBLIC_ROUTES,post.slug+' -> '+href);
  }
  for(const sport of Object.values(sports))assert.match(sport.guide.href,PUBLIC_ROUTES);
  for(const sport of Object.values(sports))assert.ok(sport.guide.href.startsWith('/blog/'));
});

test('posts stay hidden until scheduled and until their IST publish date',()=>{
  const base=posts[0];
  const unscheduled:BlogPost={...base,publishedAt:null,updatedAt:null};
  const scheduled:BlogPost={...base,slug:'x',publishedAt:'2027-01-05',updatedAt:'2027-01-05'};
  const before=new Date('2027-01-04T18:00:00Z'); // 23:30 IST on 4 Jan
  const after=new Date('2027-01-04T18:31:00Z');  // 00:01 IST on 5 Jan
  assert.equal(isLive(unscheduled,after),false);
  assert.equal(isLive(scheduled,before),false);
  assert.equal(isLive(scheduled,after),true);
  assert.deepEqual(publishedPosts(after,[unscheduled,scheduled]).map(p=>p.slug),['x']);
});

test('only client-approved posts are scheduled, each on its agreed date',()=>{
  // Add a line here only when the client has approved the post and its date.
  const approved:Record<string,string>={'corporate-sports-day-faridabad':'2026-12-24','box-cricket-rules-faridabad':'2027-01-04'};
  for(const post of posts)assert.equal(post.publishedAt,approved[post.slug]??null,post.slug);
  const dayBefore=new Date('2026-12-23T23:59:00+05:30'),releaseDay=new Date('2026-12-24T00:01:00+05:30');
  assert.deepEqual(publishedPosts(dayBefore),[]);
  assert.equal(getPublishedPost('corporate-sports-day-faridabad',dayBefore),null);
  assert.deepEqual(publishedPosts(releaseDay).map(p=>p.slug),['corporate-sports-day-faridabad']);
});

test('the box cricket guide opens on 4 January, not before',()=>{
  assert.equal(getPublishedPost('box-cricket-rules-faridabad',new Date('2027-01-03T23:59:00+05:30')),null);
  assert.ok(getPublishedPost('box-cricket-rules-faridabad',new Date('2027-01-04T00:01:00+05:30')));
});

test('inline parser only links internal paths',()=>{
  assert.deepEqual(inlineParts('See [booking](/play) or [x](https://evil.example).'),[{text:'See '},{text:'booking',href:'/play'},{text:' or [x](https://evil.example).'}]);
});

test('analytics allowlist includes guides; venue data has geo and the confirmed postcode but no ratings',()=>{
  assert.equal(publicAnalyticsPath('/blog'),'/blog');
  assert.equal(publicAnalyticsPath('/blog/box-cricket-rules-faridabad?utm_source=x'),'/blog/box-cricket-rules-faridabad');
  assert.equal(publicAnalyticsPath('/admin'),null);
  const json=JSON.stringify(venueData);
  assert.ok(json.includes('GeoCoordinates'));
  assert.ok(!json.includes('aggregateRating'));
  assert.ok(json.includes('"postalCode":"121014"')); // confirmed by the founder 21 Dec 2026
  assert.ok(json.includes('"latitude":28.4147933,"longitude":77.3670535')); // entrance pin, confirmed by the founder 23 Dec 2026
});

test('sport pages target their commercial terms with unique titles',()=>{
  const titles=Object.values(sports).map(s=>s.title);
  assert.equal(new Set(titles).size,titles.length);
  assert.match(sports['box-cricket'].title,/Box Cricket.*Cricket Turf.*Faridabad/);
  assert.match(sports.football.title,/Football Turf in Faridabad/);
  assert.match(sports.pickleball.title,/Pickleball Court in Faridabad/);
  for(const s of Object.values(sports))assert.ok(s.description.length<=160,s.name);
});

test('guides index stays out of the index and footer until a post is live',()=>{
  const draft=posts.map(post=>({...post,publishedAt:null,updatedAt:null})) as BlogPost[];
  assert.equal(hasPublishedPosts(new Date('2026-12-21T12:00:00+05:30'),draft),false);
  const live=posts.map((post,i)=>i===0?{...post,publishedAt:'2026-12-21',updatedAt:'2026-12-21'}:post) as BlogPost[];
  assert.equal(hasPublishedPosts(new Date('2026-12-21T12:00:00+05:30'),live),true);
  assert.equal(hasPublishedPosts(new Date('2026-12-20T12:00:00+05:30'),live),false);
});

test('booking page intro sits after the booking tool and states the live booking minimums',()=>{
  const page=readFileSync('src/app/play/page.tsx','utf8'),store=readFileSync('src/lib/server/booking-store.ts','utf8');
  assert.ok(page.indexOf('<PlayPageClient')<page.indexOf('<PageContext'));
  assert.ok(page.indexOf('<PageContext')<page.indexOf('</Suspense>'),'must stream with the booking tool, or it shows first and jumps');
  assert.match(page,/minimum booking of one hour\. Pickleball starts at 30 minutes\./);
  assert.ok(store.includes("sport==='pickleball'?30:60"),'booking minimums changed: update the /play intro');
  assert.ok(!/₹\s?\d|Rs\.?\s?\d/.test(page),'no prices in the intro');
});
