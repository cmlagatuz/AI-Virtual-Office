// Server-issued, versioned binding for local metadata analysis only. Not a signature,
// independent QA, repository execution, or proof against an attacker who can rewrite state.json.
import {createHash,randomUUID} from 'node:crypto';
export const LOCAL_SCOPE='metadata-only; no repository edits';
const version=1;
const roles=new Set(['pm','ux','if','ib','iq','epm','ef','eb','eq','devops','marketing']);
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const id=x=>typeof x==='string'&&x.length>0&&x.length<=128&&x.trim()===x;
const model=x=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=120&&!/[\x00-\x1f\x7f]/.test(x)&&!/cloud|remote/i.test(x);
const timestamp=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const exact=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const digest=x=>createHash('sha256').update(JSON.stringify(x),'utf8').digest('hex');
const taskOK=t=>t&&id(t.id)&&id(t.project)&&roles.has(t.agent)&&typeof t.title==='string'&&t.title.trim()===t.title&&t.title.length>0&&t.title.length<=500;
const exclusive=t=>t.evidence===undefined&&t.handoff===undefined;
const identity=t=>({version,taskId:t.id,projectId:t.project,agent:t.agent,titleDigest:digest(t.title)});
function runOK(t){
 if(!taskOK(t)||!exclusive(t))return false;
 const a=t.localRun;
 return exact(a,['version','taskId','projectId','agent','titleDigest','attemptId','model','startedAt'])&&Object.entries(identity(t)).every(([k,v])=>a[k]===v)&&typeof a.attemptId==='string'&&uuid.test(a.attemptId)&&model(a.model)&&timestamp(a.startedAt);
}
export function beginLocalEvidence(t,selectedModel,now=new Date().toISOString(),attemptId=randomUUID()){
 if(!taskOK(t)||!exclusive(t)||t.status!=='queued'||t.localRun!==undefined||t.result!==undefined||t.decision!==undefined||!model(selectedModel)||!timestamp(now)||typeof attemptId!=='string'||!uuid.test(attemptId))throw Error('Invalid or ambiguous local evidence attempt');
 t.localRun={...identity(t),attemptId,model:selectedModel,startedAt:now};
 return t.localRun;
}
const resultKeys=['kind','model','text','scope','at'];
function payloadOK(t,r){
 return runOK(t)&&r.kind==='local_model_text'&&r.model===t.localRun.model&&r.scope===LOCAL_SCOPE&&typeof r.text==='string'&&r.text.trim().length>0&&r.text.length<=16000&&timestamp(r.at)&&r.at>=t.localRun.startedAt;
}
function resultBinding(t,r){
 const a=t.localRun;
 return {...identity(t),attemptId:a.attemptId,digest:digest([version,a.taskId,a.projectId,a.agent,a.titleDigest,a.attemptId,a.model,a.startedAt,r.kind,r.model,r.text,r.scope,r.at])};
}
export function bindLocalResult(t,r){
 if(t.status!=='working'||t.result!==undefined||t.decision!==undefined||!exact(r,resultKeys)||!payloadOK(t,r))throw Error('Local result is not bound to the current metadata analysis attempt');
 return {...r,binding:resultBinding(t,r)};
}
export function localResultBinding(t){
 const r=t?.result;
 if(!exact(r,[...resultKeys,'binding'])||!payloadOK(t,r))return null;
 const expected=resultBinding(t,r);
 return exact(r.binding,Object.keys(expected))&&Object.entries(expected).every(([k,v])=>r.binding[k]===v)?expected:null;
}
export function localAcceptance(t,now){
 const b=localResultBinding(t);
 if(!b||!timestamp(now)||now<t.result.at)throw Object.assign(Error('Local metadata result lacks valid attempt-bound evidence'),{statusCode:409});
 return {...b,scope:LOCAL_SCOPE,decision:'approve',decisionAt:now};
}
export function acceptedLocalResult(t){
 if(t?.status!=='approved'||!localResultBinding(t))return false;
 const d=t.decision;
 if(!exact(d,['decision','reason','at','localAcceptance'])||d.decision!=='approve'||d.reason!=='Owner decision in Virtual Office'||!timestamp(d.at)||d.at<t.result.at)return false;
 const expected=localAcceptance(t,d.at);
 return exact(d.localAcceptance,Object.keys(expected))&&Object.entries(expected).every(([k,v])=>d.localAcceptance[k]===v);
}
