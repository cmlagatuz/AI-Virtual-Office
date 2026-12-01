import test from 'node:test';import assert from 'node:assert/strict';import {decideRequests} from './approvals.mjs';
import {reviewTask} from './local-evidence.fixture.mjs';
const state=()=>({tasks:[{id:'a',project:'p',status:'review',evidence:{kind:'github_pr',headSha:'a'.repeat(40)}},reviewTask('b','p'),{id:'c',project:'p',status:'queued'},reviewTask('d','other'),{id:'e',project:'p',status:'review'},reviewTask('f','p')]});
test('single approval and single rejection only affect selected requests',()=>{const s=state();decideRequests(s,{project:'p',tasks:['b'],decision:'approve'});decideRequests(s,{project:'p',tasks:['a'],decision:'reject'});assert.deepEqual(s.tasks.map(t=>t.status),['rejected','approved','queued','review','review','review']);assert.equal(s.tasks[0].decision.headSha,'a'.repeat(40));});
test('bulk approve and reject affect only selected pending requests',()=>{for(const decision of ['approve','reject']){const s=state();assert.equal(decideRequests(s,{project:'p',tasks:['b','f'],decision}),2);assert.deepEqual(s.tasks.map(t=>t.status),['review',decision==='approve'?'approved':'rejected','queued','review','review',decision==='approve'?'approved':'rejected']);}});
test('stale, foreign, missing, duplicate and empty selections are atomic',()=>{for(const ids of [['b','c'],['b','d'],['b','missing'],['b','b'],[]]){const s=state(),before=structuredClone(s);assert.throws(()=>decideRequests(s,{project:'p',tasks:ids,decision:'approve'}));assert.deepEqual(s,before);}});
test('unverified result cannot be approved; reject permitted',()=>{const s=state(),before=structuredClone(s);assert.throws(()=>decideRequests(s,{project:'p',tasks:['b','e'],decision:'approve'}));assert.deepEqual(s,before);decideRequests(s,{project:'p',tasks:['e'],decision:'reject'});assert.equal(s.tasks[4].status,'rejected');});
test('changed PR evidence cannot be approved',()=>{const s=state(),before=structuredClone(s);assert.throws(()=>decideRequests(s,{project:'p',tasks:['a','b'],decision:'approve'},'now',new Map([['a','b'.repeat(40)]])));assert.deepEqual(s,before);});

test('identity-only GitHub PR approval is paused, even with matching heads; mixed batches stay atomic and rejection works',()=>{const s=state(),before=structuredClone(s);for(const tasks of [['a'],['b','a']])assert.throws(()=>decideRequests(s,{project:'p',tasks,decision:'approve'},'now',new Map([['a','a'.repeat(40)]])),e=>e.statusCode===409&&/GitHub PR approval paused/.test(e.message));assert.deepEqual(s,before);assert.equal(decideRequests(s,{project:'p',tasks:['a'],decision:'reject'}),1);});

test('AEGIS-01: empty, legacy, forged or ambiguous results never approve; mixed batch remains atomic',()=>{
 for(const result of [{},{kind:'local_model_text'},{kind:'local_model_text',verified:true}]){
  const s=state();s.tasks[1].result=result;const before=structuredClone(s);
  assert.throws(()=>decideRequests(s,{project:'p',tasks:['f','b'],decision:'approve'}),{statusCode:409});assert.deepEqual(s,before);
  decideRequests(s,{project:'p',tasks:['b'],decision:'reject'});assert.equal(s.tasks[1].status,'rejected');
 }
});
test('duplicate task IDs prevent approval and rejection before lookup',()=>{
 const s=state();s.tasks.push({...s.tasks[1],project:'other'});const before=structuredClone(s);
 for(const decision of ['approve','reject'])assert.throws(()=>decideRequests(s,{project:'p',tasks:['b'],decision}),{statusCode:409});
 assert.deepEqual(s,before);
});
