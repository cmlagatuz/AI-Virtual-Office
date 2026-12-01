import test from 'node:test';import assert from 'node:assert/strict';
import {beginLocalEvidence,bindLocalResult,localResultBinding,acceptedLocalResult,LOCAL_SCOPE} from './local-evidence.mjs';
import {assertPersistedTasks,dependencyIndex,dependencyState} from './task-dependencies.mjs';
import {decideRequests} from './approvals.mjs';
import {reviewTask,approvedTask,START,RESULT,DECISION} from './local-evidence.fixture.mjs';
test('valid local metadata result and Owner decision bind task/project/role/attempt/digest and scope',()=>{
 const t=reviewTask('a');assert.ok(localResultBinding(t));assert.equal(acceptedLocalResult(t),false);
 decideRequests({tasks:[t]},{project:'p',tasks:['a'],decision:'approve'},DECISION);
 assert.equal(acceptedLocalResult(t),true);assert.equal(t.decision.localAcceptance.scope,LOCAL_SCOPE);assert.equal(t.decision.localAcceptance.digest,t.result.binding.digest);
});
test('changed evidence or decision metadata blocks dependency release after approval',()=>{
 const mutations=[t=>t.id='other',t=>t.project='q',t=>t.agent='ib',t=>t.title='Changed',t=>t.result.text='Changed',t=>t.result.scope='implementation',t=>t.result.model='other',t=>t.result.at='invalid',t=>t.result.binding.digest='0'.repeat(64),t=>t.localRun.attemptId='00000000-0000-4000-8000-000000000002',t=>t.localRun.startedAt=RESULT,t=>t.decision.at=RESULT,t=>t.decision.localAcceptance.scope='implementation',t=>t.decision.localAcceptance.projectId='other',t=>delete t.decision.localAcceptance,t=>t.evidence={},t=>t.handoff={},t=>t.result.verified=true,t=>t.decision.headSha='a'.repeat(40),t=>t.decision.localAcceptance.decision='reject'];
 for(const mutate of mutations){const t=approvedTask('a');mutate(t);assert.equal(acceptedLocalResult(t),false,mutate.toString());const b={id:'b',project:t.project,status:'queued',dependsOn:[t.id]};assert.equal(dependencyState(b,dependencyIndex([t,b])),'blocked');}
});
test('result must be produced for an existing current local metadata attempt, never by a generic event',()=>{
 const t={id:'a',project:'p',agent:'pm',title:'Analyze',status:'queued'};
 const raw={kind:'local_model_text',model:'fixture',text:'Analysis',scope:LOCAL_SCOPE,at:RESULT};
 assert.throws(()=>bindLocalResult({...t,status:'working'},raw));
 beginLocalEvidence(t,'fixture',START,'00000000-0000-4000-8000-000000000001');assert.throws(()=>beginLocalEvidence(t,'fixture',START));t.status='working';
 for(const patch of [{text:''},{scope:'verified implementation'},{model:'other'},{at:'2024-01-01T00:00:00.000Z'},{verified:true}])assert.throws(()=>bindLocalResult(t,{...raw,...patch}));
 assert.ok(bindLocalResult(t,raw).binding.digest);
});
test('approval rejects wrong or missing binding and invalid decision time; rejection stays available',()=>{
 for(const change of [t=>delete t.localRun,t=>t.localRun.attemptId={toString:null},t=>delete t.result.binding,t=>t.result.binding.taskId='x',t=>t.result.text=' ',t=>t.evidence={kind:'unknown'},t=>t.decision={}]){
  const t=reviewTask('a');change(t);const s={tasks:[t]},before=structuredClone(s);assert.throws(()=>decideRequests(s,{project:'p',tasks:['a'],decision:'approve'},DECISION),{statusCode:409});assert.deepEqual(s,before);
 }
 const t=reviewTask('a');for(const at of ['not-a-date',START])assert.throws(()=>decideRequests({tasks:[t]},{project:'p',tasks:['a'],decision:'approve'},at),{statusCode:409});
});
test('approval cannot bypass waiting or legacy-unverified prerequisite, including same-batch approval',()=>{
 const a=reviewTask('a'),b=reviewTask('b','p',{dependsOn:['a']}),s={tasks:[a,b]};
 assert.throws(()=>decideRequests(s,{project:'p',tasks:['a','b'],decision:'approve'},DECISION),{statusCode:409});assert.equal(a.status,'review');
 decideRequests(s,{project:'p',tasks:['a'],decision:'approve'},DECISION);decideRequests(s,{project:'p',tasks:['b'],decision:'approve'},DECISION);assert.equal(acceptedLocalResult(b),true);
});
test('restore validator rejects malformed task identities, arrays and duplicates without mutating input',()=>{
 for(const state of [null,{},[],{tasks:{}},{tasks:[null]},{tasks:[{id:'',project:'p',status:'queued'}]},{tasks:[{id:'a',project:'',status:'queued'}]},{tasks:[{id:'a',project:'p'}]},{tasks:[{id:'a',project:'p',status:'working'},{id:'a',project:'q',status:'queued'}]}]){
  const before=structuredClone(state);assert.throws(()=>assertPersistedTasks(state),{statusCode:409});assert.deepEqual(state,before);
 }
 const legacy={tasks:[{id:'a',project:'p',status:'approved',result:{kind:'local_model_text'}}]};const before=structuredClone(legacy);assert.doesNotThrow(()=>assertPersistedTasks(legacy));assert.deepEqual(legacy,before);assert.equal(acceptedLocalResult(legacy.tasks[0]),false);
});
