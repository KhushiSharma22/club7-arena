import test from 'node:test';
import assert from 'node:assert/strict';
import {sports} from '../src/lib/sports-seo';
test('pickleball page states only the equipment the client confirmed on 30 Dec 2026',()=>{
  const text=JSON.stringify(sports.pickleball);
  assert.match(text,/provides paddles \(rackets\) and balls/);assert.match(text,/start at 30 minutes/);
  // Not confirmed by the client: number of courts, indoor or outdoor, court lights, size, surface, coaching, shoes, prices, free equipment.
  assert.doesNotMatch(text,/\b(two|three|\d+) (pickleball )?courts\b|indoor|outdoor|floodl|\blights?\b|surface|free (paddle|racket|equipment|ball)|coaching|shoes|₹|\bRs\b/i);
  assert.match(sports.pickleball.description,/Check available slots and prices online\.$/); // never "free sessions": it reads like no charge
  assert.ok(sports.pickleball.description.length<=160);
});
