// Local server-owned attempt fences. No worker authentication is inferred from a shared token.
// The persisted reservation is a one-shot permit, never a retry lease.
import {createHash,randomUUID} from 'node:crypto';
import {dependencyIndex,dependencyState} from './task-dependencies.mjs';
const bad=()=>Object.assign(Error('Task authorization or attempt is no longer eligible; reconcile without replay'),{statusCode:409});
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
const own=(o,k)=>o&&Object.hasOwn(o,k)?o[k]:undefined;
const indexOf=s=>dependencyIndex(s.tasks);
export function taskScope(s,t){
 if(!t||typeof t.id!=='string'||typeof t.project!=='string'||typeof t.agent!=='string'||typeof t.title!=='string'||!t.title.trim())return null;
 const index=indexOf(s);
 if(index.invalid||index.get(t.id)!==t||dependencyState(t,index)!=='ready')return null;
 const projects=Array.isArray(s.projects)?s.projects.filter(p=>p?.id===t.project):[];
 const p=projects[0],c=own(own(s.teams,t.project),t.agent),v=own(s.verifiedProjects,t.project);
 if(projects.length!==1||!['github','local'].includes(p.type)||typeof p.source!=='string'||!p.source||!c||typeof c.provider!=='string'||!c.provider||c.provider==='Unconfigured'||!(v===true||typeof v==='string'&&v.length>0))return null;
 return digest([1,t.id,t.project,t.agent,t.title,t.dependsOn??[],t.automation===true,p.type,p.source,c,v,own(s.authorizationEpochs,t.project)??null]);
}
const clean=t=>t&&t.status==='queued'&&t.evidence===undefined&&t.result===undefined&&t.decision===undefined&&t.localRun===undefined&&t.handoff===undefined&&t.workAttempt===undefined;
export function canDispatch(s,t){return Boolean(clean(t)&&t.dispatchAttempt===undefined&&t.receipt===undefined&&taskScope(s,t));}
const recordOK=(a,t,kind)=>a&&a.version===1&&uuid(a.id)&&a.kind===kind&&a.taskId===t.id&&a.projectId===t.project&&a.agent===t.agent&&typeof a.scope==='string'&&/^[a-f0-9]{64}$/.test(a.scope)&&Number.isSafeInteger(a.startedAt)&&a.startedAt>=0&&a.startedAt<=8640000000000000-120000&&a.expiresAt===a.startedAt+120000&&Number.isSafeInteger(a.healthEpoch)&&a.healthEpoch>=0;
export function receiptCurrent(s,t){
 const a=t?.dispatchAttempt,r=t?.receipt;
 return Boolean(t&&recordOK(a,t,'dispatch')&&a.state==='acknowledged'&&a.scope===taskScope(s,t)&&Number.isSafeInteger(a.finishedAt)&&a.finishedAt>=a.startedAt&&a.finishedAt<=a.expiresAt&&r&&r.status==='received_not_executed'&&r.attemptId===a.id&&r.at===new Date(a.finishedAt).toISOString());
}
export function canStartWork(s,t){return Boolean(clean(t)&&receiptCurrent(s,t));}
export function canCollectAutomatically(s,t){const a=t?.workAttempt;return Boolean(t?.status==='queued'&&t.handoff?.state==='created'&&recordOK(a,t,'handoff')&&a.state==='completed'&&a.scope===taskScope(s,t)&&Number.isSafeInteger(a.finishedAt)&&a.finishedAt>=a.startedAt&&a.finishedAt<=a.expiresAt&&t.handoff.attemptId===a.id&&receiptCurrent(s,t));}
const get=(s,id)=>{const i=indexOf(s),t=i.get(id);if(i.invalid||!t)throw bad();return t;};
const healthOK=h=>h?.ready===true&&Number.isSafeInteger(h.readySince)&&h.readySince>=0;
function make(t,kind,scope,h,now,id){
 if(!scope||!healthOK(h)||!Number.isSafeInteger(now)||now<0||now>8640000000000000-120000||!uuid(id))throw bad();
 return {version:1,id,kind,taskId:t.id,projectId:t.project,agent:t.agent,scope,healthEpoch:h.readySince,startedAt:now,expiresAt:now+120000,state:'reserved'};
}
export function reserveDispatch(s,id,expectedScope,h,now=Date.now(),attemptId=randomUUID()){
 const t=get(s,id),scope=taskScope(s,t);if(!canDispatch(s,t)||scope!==expectedScope)throw bad();
 t.dispatchAttempt=make(t,'dispatch',scope,h,now,attemptId);return structuredClone(t.dispatchAttempt);
}
export function reserveWork(s,id,kind,expectedScope,h,now=Date.now(),attemptId=randomUUID()){
 const t=get(s,id),scope=taskScope(s,t),c=own(own(s.teams,t.project),t.agent),p=s.projects.find(p=>p.id===t.project);
 if(!['local','handoff'].includes(kind)||!canStartWork(s,t)||scope!==expectedScope||kind==='local'&&(c.provider!=='Ollama'||(c.channel??'api')!=='api')||kind==='handoff'&&(p.type!=='github'||c.provider==='Ollama'||c.channel==='api'))throw bad();
 t.workAttempt=make(t,kind,scope,h,now,attemptId);return structuredClone(t.workAttempt);
}
export function assertAttempt(s,a,h,now=Date.now(),status='queued'){
 const t=get(s,a.taskId),dispatch=a.kind==='dispatch',current=dispatch?t.dispatchAttempt:t.workAttempt;
 if(!recordOK(a,t,a.kind)||!recordOK(current,t,a.kind)||current.state!=='reserved'||a.state!=='reserved'||current.id!==a.id||digest(current)!==digest(a)||!healthOK(h)||h.readySince!==a.healthEpoch||!Number.isSafeInteger(now)||now<a.startedAt||now>a.expiresAt||t.status!==status||taskScope(s,t)!==a.scope||(!dispatch&&!receiptCurrent(s,t)))throw bad();
 if(dispatch&&(t.receipt!==undefined||t.workAttempt!==undefined||t.handoff!==undefined)||a.kind==='local'&&(t.handoff!==undefined||t.evidence!==undefined||t.result!==undefined||t.decision!==undefined)||a.kind==='handoff'&&(t.localRun!==undefined||t.evidence!==undefined||t.result!==undefined||t.decision!==undefined||t.handoff?.state!=='pending'||t.handoff.attemptId!==a.id))throw bad();
 return t;
}
export function acknowledgeDispatch(s,a,h,response,now=Date.now()){
 const t=assertAttempt(s,a,h,now);
 if(response?.protocol!=='ai-office-v1'||response.kind!=='receipt'||response.nonce!==a.id||response.taskId!==t.id||response.status!=='received_not_executed')throw bad();
 t.dispatchAttempt={...a,state:'acknowledged',finishedAt:now};
 t.receipt={at:new Date(now).toISOString(),status:'received_not_executed',attemptId:a.id};
 return t;
}
export function finishWork(s,a,h,status,apply,now=Date.now()){
 const t=assertAttempt(s,a,h,now,status);apply(t);
 t.workAttempt={...a,state:'completed',finishedAt:now};return t;
}
// Side effects may already have happened. Never clear or retry a reservation automatically.
export function markUncertain(s,a,now=Date.now()){
 const t=get(s,a.taskId),key=a.kind==='dispatch'?'dispatchAttempt':'workAttempt',current=t[key];
 if(!current||current.id!==a.id||current.state!=='reserved')return false;
 t[key]={...current,state:'uncertain',finishedAt:now};t.automation=false;
 if(a.kind==='handoff'&&t.handoff?.state==='pending'){t.handoff.state='uncertain';t.blocker='Issue publication uncertain; reconcile the existing issue without replay';}
 else if(['queued','working'].includes(t.status)){t.status='blocked';t.blocker='Attempt interrupted or uncertain; reconcile before issuing replacement work';}
 clearAgent(s,t,a.id);return true;
}
export function setLocalAgent(s,t,a,status,now=Date.now()){
 const current=own(s.agents,t.agent);
 if(status==='working'&&current?.status==='working'&&(current.task!==t.id||current.project!==t.project||current.attemptId!==a.id))throw bad();
 if(status==='working'||current?.task===t.id&&current.project===t.project&&current.attemptId===a.id)s.agents[t.agent]={status,task:t.id,project:t.project,attemptId:a.id,at:now};
}
export function clearAgent(s,t,attemptId){
 const a=own(s.agents,t.agent);if(a?.task===t.id&&a.project===t.project&&a.attemptId===attemptId)delete s.agents[t.agent];
}
export function invalidateAuthorization(s,project,epoch=randomUUID()){
 s.authorizationEpochs??={};s.authorizationEpochs[project]=epoch;
 // Invalidation must not leave a stale local heartbeat visible.
 for(const [role,a] of Object.entries(s.agents||{}))if(a?.project===project||s.tasks.some(t=>t.project===project&&t.id===a?.task))delete s.agents[role];
}
export function recoverAttempts(s,now=Date.now()){
 let changed=false;
 for(const t of s.tasks)for(const key of ['dispatchAttempt','workAttempt']){
  const a=t[key];if(a?.state!=='reserved')continue;
  // Use the task's actual identity, not a potentially malformed persisted pointer.
  t[key]={...a,state:'uncertain',finishedAt:now};t.automation=false;changed=true;
  if(key==='workAttempt'&&t.handoff?.state==='pending'){t.handoff.state='uncertain';t.blocker='Issue publication uncertain after restart; reconcile without replay';}
  else if(['queued','working'].includes(t.status)){t.status='blocked';t.blocker='Attempt interrupted by restart; reconcile before issuing replacement work';}
 }
 return changed;
}
// Read-only GitHub reconciliation/result collection: compare full handoff identity and current scope
// around the external read. This cannot create an issue or imply worker execution.
export function captureHandoff(s,t,states){
 const scope=taskScope(s,t);if(!scope||t.status!=='queued'||!states.includes(t.handoff?.state)||t.workAttempt?.state==='reserved'||t.localRun!==undefined||t.result!==undefined||t.evidence!==undefined||t.decision!==undefined)throw bad();
 return {taskId:t.id,scope,handoff:digest(t.handoff)};
}
export function assertHandoff(s,fence,states){
 const t=get(s,fence.taskId),current=captureHandoff(s,t,states);
 if(current.scope!==fence.scope||current.handoff!==fence.handoff)throw bad();return t;
}
