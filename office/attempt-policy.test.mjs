import test from 'node:test';import assert from 'node:assert/strict';
import {taskScope,canDispatch,canStartWork,reserveDispatch,reserveWork,assertAttempt,acknowledgeDispatch,finishWork,markUncertain,invalidateAuthorization,receiptCurrent,captureHandoff,assertHandoff,setLocalAgent} from './attempt-policy.mjs';
import {recoverInterrupted} from './task-lifecycle.mjs';
import {beginLocalEvidence,bindLocalResult,LOCAL_SCOPE} from './local-evidence.mjs';
const h={ready:true,readySince:1},now=1000;
function fixture(provider='ChatGPT'){
 const t={id:'t',project:'p',agent:'pm',title:'Synthetic analysis',status:'queued',automation:true};
 return {tasks:[t],projects:[{id:'p',type:'github',source:'https://github.com/fixture/repo'}],teams:{p:{pm:{provider,model:'fixture'}}},verifiedProjects:{p:true},agents:{}};
}
const response=a=>({protocol:'ai-office-v1',kind:'receipt',nonce:a.id,taskId:a.taskId,status:'received_not_executed'});
const reserve=s=>reserveDispatch(s,'t',taskScope(s,s.tasks[0]),h,now);
function ack(s){const a=reserve(s);acknowledgeDispatch(s,a,h,response(a),now+1);return a;}
const work=(s,kind)=>reserveWork(s,'t',kind,taskScope(s,s.tasks[0]),h,now+2);
test('reservation is one-shot, persisted before sending and receipt does not assert execution',()=>{
 const s=fixture(),a=reserve(s);assert.equal(s.tasks[0].dispatchAttempt.state,'reserved');assert.equal(canDispatch(s,s.tasks[0]),false);assert.throws(()=>reserve(s),{statusCode:409});
 const restored=JSON.parse(JSON.stringify(s));acknowledgeDispatch(restored,a,h,response(a),now+1);assert.equal(restored.tasks[0].status,'queued');assert.deepEqual(restored.agents,{});assert.ok(receiptCurrent(restored,restored.tasks[0]));assert.throws(()=>acknowledgeDispatch(restored,a,h,response(a),now+2),{statusCode:409});
});
test('wrong nonce, task, receipt status, expiry, scope, unassigned and replayed receipts cannot advance',()=>{
 for(const patch of [{nonce:'wrong'},{taskId:'foreign'},{status:'working'},{kind:'pong'}]){const s=fixture(),a=reserve(s),before=structuredClone(s);assert.throws(()=>acknowledgeDispatch(s,a,h,{...response(a),...patch},now+1));assert.deepEqual(s,before);}
 const s=fixture(),a=reserve(s);assert.throws(()=>acknowledgeDispatch(s,a,h,response(a),a.expiresAt+1));assert.throws(()=>acknowledgeDispatch(s,a,{...h,readySince:2},response(a),now+1));assert.throws(()=>acknowledgeDispatch(s,{...a,projectId:'q'},h,response(a),now+1));assert.throws(()=>acknowledgeDispatch(fixture(),a,h,response(a),now+1));assert.equal(s.tasks[0].receipt,undefined);
});
test('configuration change and change-back or reverification invalidate reservation and receipt',()=>{
 const s=fixture(),a=reserve(s);invalidateAuthorization(s,'p');assert.throws(()=>acknowledgeDispatch(s,a,h,response(a),now+1));assert.equal(markUncertain(s,a,now+2),true);assert.equal(s.tasks[0].status,'blocked');assert.equal(canDispatch(s,s.tasks[0]),false);
 const q=fixture();ack(q);const scope=taskScope(q,q.tasks[0]);invalidateAuthorization(q,'p');assert.notEqual(taskScope(q,q.tasks[0]),scope);assert.equal(canStartWork(q,q.tasks[0]),false);
});
test('restart during dispatch or local execution never replays even if receipt was not saved',()=>{
 for(const kind of ['dispatch','local']){const s=fixture('Ollama');if(kind==='dispatch')reserve(s);else{ack(s);work(s,'local');}const restored=JSON.parse(JSON.stringify(s));assert.equal(recoverInterrupted(restored),true);const t=restored.tasks[0];assert.equal(t.status,'blocked');assert.equal(t.automation,false);assert.equal(canDispatch(restored,t),false);assert.equal(canStartWork(restored,t),false);assert.equal(recoverInterrupted(restored),false);}
});
test('legacy receipts and arbitrary unassigned attempt objects do not authorize new execution',()=>{
 const s=fixture('Ollama');s.tasks[0].receipt={status:'received_not_executed',at:'2026-01-01'};assert.equal(canStartWork(s,s.tasks[0]),false);assert.throws(()=>work(s,'local'));assert.equal(canDispatch(s,s.tasks[0]),false);
});
test('local analysis reserves the same attempt used for evidence and cannot complete after expiry or config invalidation',()=>{
 const s=fixture('Ollama');ack(s);const a=work(s,'local'),t=assertAttempt(s,a,h,now+3);beginLocalEvidence(t,'fixture','2025-01-01T00:00:00.000Z',a.id);t.status='working';setLocalAgent(s,t,a,'working',now+3);assert.throws(()=>work(s,'local'));
 const result={kind:'local_model_text',model:'fixture',text:'Analysis only',scope:LOCAL_SCOPE,at:'2025-01-01T00:00:01.000Z'};
 const apply=x=>{x.result=bindLocalResult(x,result);x.status='review';setLocalAgent(s,x,a,'review',now+4);};
 assert.throws(()=>finishWork(s,a,h,'working',apply,a.expiresAt+1));assert.throws(()=>finishWork(s,{...a,id:'wrong'},h,'working',apply,now+4));
 finishWork(s,a,h,'working',apply,now+4);assert.equal(t.result.binding.attemptId,a.id);assert.equal(t.workAttempt.state,'completed');assert.throws(()=>finishWork(s,a,h,'working',apply,now+5));assert.equal(markUncertain(s,a),false);
 const q=fixture('Ollama');ack(q);const old=work(q,'local');q.tasks[0].status='working';setLocalAgent(q,q.tasks[0],old,'working');invalidateAuthorization(q,'p');assert.deepEqual(q.agents,{});assert.throws(()=>finishWork(q,old,h,'working',()=>assert.fail('late result applied'),now+3));markUncertain(q,old);assert.equal(q.tasks[0].status,'blocked');
});
test('local and handoff attempts are mutually exclusive and scoped to provider channel',()=>{
 const s=fixture();ack(s);assert.throws(()=>work(s,'local'));const a=work(s,'handoff');s.tasks[0].handoff={state:'pending',attemptId:a.id,plan:{repo:'fixture/repo'}};assert.throws(()=>work(s,'handoff'));assert.throws(()=>work(s,'local'));assert.ok(assertAttempt(s,a,h,now+3));finishWork(s,a,h,'queued',t=>{t.handoff.state='created';},now+4);assert.equal(s.tasks[0].workAttempt.state,'completed');
});
test('handoff interruption retains uncertain plan and cannot automatically publish again',()=>{
 const s=fixture();ack(s);const a=work(s,'handoff');s.tasks[0].handoff={state:'pending',attemptId:a.id,plan:{repo:'fixture/repo'}};recoverInterrupted(s);assert.equal(s.tasks[0].handoff.state,'uncertain');assert.equal(s.tasks[0].handoff.plan.repo,'fixture/repo');assert.equal(s.tasks[0].status,'queued');assert.equal(canStartWork(s,s.tasks[0]),false);assert.throws(()=>finishWork(s,a,h,'queued',()=>assert.fail('late issue applied'),now+4));const f=captureHandoff(s,s.tasks[0],['uncertain']);assert.equal(assertHandoff(s,f,['uncertain']).id,'t');
});
test('read-only handoff result cannot apply after config, task, plan or project scope changes',()=>{
 for(const change of [s=>invalidateAuthorization(s,'p'),s=>s.tasks[0].handoff.issue.number++,s=>s.tasks[0].project='q',s=>s.tasks[0].status='review',s=>s.tasks[0].title='Changed']){const s=fixture();s.tasks[0].handoff={state:'created',issue:{number:1}};const f=captureHandoff(s,s.tasks[0],['created']);change(s);assert.throws(()=>assertHandoff(s,f,['created']));}
 const s=fixture();s.tasks[0].handoff={state:'created',issue:{number:1}};const f=captureHandoff(s,s.tasks[0],['created']);assert.equal(assertHandoff(s,f,['created']),s.tasks[0]);
});
test('same-role other-project telemetry is not cleared or overwritten by stale completion',()=>{
 const s=fixture('Ollama');ack(s);const a=work(s,'local'),t=s.tasks[0];s.agents.pm={task:'other',project:'q',attemptId:'other',status:'working',at:2};const before=structuredClone(s.agents);setLocalAgent(s,t,a,'review');markUncertain(s,a);assert.deepEqual(s.agents,before);
});

test('malformed persisted attempt timestamp is rejected without a RangeError',()=>{const s=fixture();ack(s);const t=s.tasks[0];t.dispatchAttempt.startedAt=Number.MAX_SAFE_INTEGER-120000;t.dispatchAttempt.expiresAt=Number.MAX_SAFE_INTEGER;t.dispatchAttempt.finishedAt=Number.MAX_SAFE_INTEGER;assert.equal(receiptCurrent(s,t),false);assert.equal(canStartWork(s,t),false);});
test('working telemetry cannot overwrite another active same-role project',()=>{const s=fixture('Ollama');ack(s);const a=work(s,'local');s.agents.pm={task:'other',project:'q',attemptId:'other',status:'working',at:2};const before=structuredClone(s.agents);assert.throws(()=>setLocalAgent(s,s.tasks[0],a,'working'));assert.deepEqual(s.agents,before);});
