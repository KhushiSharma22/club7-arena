import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sports} from '../src/lib/sports-seo';
const tournament=readFileSync(new URL('../src/app/events/tournament/page.tsx',import.meta.url),'utf8');
test('sport pages answer where, how to book and how prices work, without amounts',()=>{
 for(const slug of ['box-cricket','pickleball'] as const){const questions=sports[slug].faq.map(([q])=>q).join(' ');assert.match(questions,/book/);assert.match(questions,/How much/);assert.ok(!/₹|\bRs\b|\bINR\b/.test(JSON.stringify(sports[slug])));assert.equal(new Set(sports[slug].faq.map(([q])=>q)).size,sports[slug].faq.length);}
 assert.match(JSON.stringify(sports['box-cricket'].faq),/Greater Faridabad/);
});
test('tournament page uses only confirmed facts',()=>{
 assert.match(tournament,/Box Cricket & Football Tournaments in Faridabad/);assert.match(tournament,/120 ft long and 60 ft wide/);
 assert.ok(!/₹|free parking|prize money|entry fee|guaranteed/i.test(tournament));
});
