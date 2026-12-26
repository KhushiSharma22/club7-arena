import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sports} from '../src/lib/sports-seo';
test('turf size, floodlights and equipment match the facts confirmed on 25 Dec 2026',()=>{for(const slug of ['box-cricket','football'] as const){const text=JSON.stringify(sports[slug]);assert.match(text,/120 ft long and 60 ft wide/);assert.match(text,/40 ft high/);assert.match(text,/floodlights/);assert.match(text,/equipment is provided for turf sessions/);assert.ok(!/free (?:equipment|kit|bats?|balls?)|₹/i.test(text));}assert.ok(!/floodlight|120 ft/i.test(JSON.stringify(sports.pickleball)));});
