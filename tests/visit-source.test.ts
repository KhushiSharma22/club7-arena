import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {nextSource,outsideOrigin,SOURCE_TTL,noteSource,takeSource,forgetSource} from '../src/lib/visit-source';
const HOST='www.club7.org.in',HOME='https://www.club7.org.in/',NOW=1_800_000_000_000,GBP='?utm_source=google&utm_medium=organic&utm_campaign=gbp&utm_content=booking';
const step=(saved:string|null,referrer:string,search='',now=NOW)=>{const n=nextSource(saved,referrer,search,HOST,now);return n?JSON.stringify(n):null;};
const view=(s:string|null):{from:string;tags:string}|null=>{if(!s)return null;const {from,tags}=JSON.parse(s);return {from,tags};};

test('Google, then Book: the booking page still knows Google',()=>{const home=step(null,'https://www.google.com/');assert.deepEqual(view(step(home,HOME,'?sport=cricket',NOW+60000)),{from:'https://www.google.com',tags:''});});
test('a tagged Business Profile link survives the Book click',()=>{const home=step(null,'https://www.google.com/',GBP);assert.deepEqual(view(step(home,HOME)),{from:'https://www.google.com',tags:GBP});});
test('a direct visit stays direct, and an unknown source is never invented',()=>{const home=step(null,'');assert.deepEqual(view(home),{from:'',tags:''});assert.deepEqual(view(step(home,HOME)),{from:'',tags:''});assert.equal(step(null,HOME),null);});
test('payment pages and later websites do not replace the first source; a new campaign link does',()=>{const home=step(null,'https://www.google.com/');assert.equal(view(step(home,'https://api.razorpay.com/v1/x'))!.from,'https://www.google.com');assert.deepEqual(view(step(home,'https://www.venuelook.com/a','?utm_source=venuelook&utm_campaign=listings')),{from:'https://www.venuelook.com',tags:'?utm_source=venuelook&utm_campaign=listings'});});
test('an old note expires after 30 minutes without a page view',()=>{const home=step(null,'https://www.google.com/');assert.equal(step(home,HOME,'',NOW+SOURCE_TTL+1),null);assert.ok(step(home,HOME,'',NOW+SOURCE_TTL));assert.equal(step(home,HOME,'',NOW-1),null);});
test('no search words, paths, personal data or foreign values are kept',()=>{
  const s=step(null,'https://mail.example.com/inbox/asha@example.com?q=asha+9999999999#x','?utm_source=asha%40example.com&utm_campaign=gbp&email=a%40b.com&phone=9999999999&booking=abc&token=def')!;
  assert.deepEqual(view(s),{from:'https://mail.example.com',tags:'?utm_campaign=gbp'});assert.deepEqual(Object.keys(JSON.parse(s)).sort(),['from','seen','tags']);
  assert.equal(outsideOrigin('https://user:secret@example.com/a',HOST),'https://example.com');assert.equal(outsideOrigin('android-app://com.example/x',HOST),'');assert.equal(outsideOrigin('not a url',HOST),'');assert.equal(outsideOrigin('https://club7.org.in/',HOST),null);
});
test('an altered note cannot carry anything else',()=>{for(const bad of ['{','1','{"from":1,"tags":"","seen":1}'])assert.equal(step(bad,HOME),null);const s=step(JSON.stringify({from:'https://x.example/private?name=asha',tags:'?email=a%40b.com&utm_source=ok',seen:NOW,name:'asha'}),HOME);assert.deepEqual(view(s),{from:'https://x.example',tags:'?utm_source=ok'});assert.ok(!s!.includes('asha'));});
test('the note is used once, a "no" deletes it, and blocked storage never breaks the page',()=>{
  const g=globalThis as unknown as Record<string,unknown>,store=new Map<string,string>();
  g.document={referrer:'https://www.google.com/'};g.location={search:'',host:HOST};g.sessionStorage={getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v),removeItem:(k:string)=>store.delete(k)};
  try{noteSource();assert.deepEqual(takeSource(),{from:'https://www.google.com',tags:''});assert.equal(takeSource(),null);noteSource();forgetSource();assert.equal(store.size,0);assert.equal(takeSource(),null);
    g.sessionStorage={getItem(){throw new Error('blocked');},setItem(){throw new Error('blocked');},removeItem(){throw new Error('blocked');}};noteSource();forgetSource();assert.equal(takeSource(),null);
  }finally{delete g.document;delete g.location;delete g.sessionStorage;}
});
test('the note is written only while the question is open, and read only after "Allow"',()=>{
  const code=readFileSync(new URL('../src/components/site/Analytics.tsx',import.meta.url),'utf8');
  assert.match(code,/const answer=readConsent\(\);[^\n]*\n\s*if\(answer==='denied'\)forgetSource\(\);else if\(valid&&answer===null\)noteSource\(\);/);
  assert.ok(code.indexOf('takeSource();')>code.indexOf("if(consent!=='granted'){send('consent','update'"));assert.equal(code.split('takeSource()').length,2);
});
