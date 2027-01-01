import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {sports} from '../src/lib/sports-seo';
test('the football page answers where, how to book and how prices work, without a price',()=>{
  const questions=sports.football.faq.map(([question])=>question as string),text=JSON.stringify(sports.football);
  for(const question of ['Where can we play football in Greater Faridabad?','How do we book a football turf?','How much does the football turf cost at Club 7?'])assert.ok(questions.includes(question),question);
  assert.equal(new Set(questions).size,questions.length);
  assert.ok(!/₹|\bRs\b|rupee/i.test(text));
});
test('exactly one IndexNow key file, and it contains its own name',()=>{
  const keys=readdirSync('public').filter(name=>/^[a-f0-9]{32}\.txt$/.test(name));
  assert.equal(keys.length,1);assert.equal(readFileSync(`public/${keys[0]}`,'utf8'),keys[0].replace('.txt',''));
});
