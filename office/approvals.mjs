import {localAcceptance} from './local-evidence.mjs';
import {dependencyIndex,dependencyState} from './task-dependencies.mjs';
// All selected requests are validated before any mutation. Never called by n8n.
export function decideRequests(state,{project,tasks,decision},now=new Date().toISOString(),expectedHeads=null){
 const error=(message,statusCode=400)=>Object.assign(Error(message),{statusCode});
 if(typeof project!=='string'||!Array.isArray(tasks)||tasks.length<1||tasks.length>100||tasks.some(id=>typeof id!=='string')||new Set(tasks).size!==tasks.length||!['approve','reject'].includes(decision))throw error('Select 1–100 unique approval requests in a single project');
 const index=dependencyIndex(state.tasks);
 if(index.invalid)throw error('Invalid or duplicate persisted task IDs; no requests were decided',409);
 const selected=tasks.map(id=>{const t=index.get(id);return t?.project===project?t:null;});
 if(selected.some(t=>!t||t.status!=='review'))throw error('Selection changed; no requests were decided',409);
 if(decision==='approve'&&expectedHeads&&selected.some(t=>t.evidence?.kind==='github_pr'&&expectedHeads.get(t.id)!==t.evidence.headSha))throw error('PR evidence changed; no requests were decided',409);
 // Temporary fail-closed gate: identity-only GitHub evidence is not acceptance evidence.
 // Keep rejection and local text decisions available; a separate trusted QA/PM/checks gate must supersede this restriction.
 if(decision==='approve'&&selected.some(t=>t.evidence?.kind==='github_pr'))throw error('GitHub PR approval paused: independent QA, PM review and required check verification are not implemented',409);
 // Validate every local result and its dependencies before any mutation. No implicit
 // acceptance of a prerequisite in the same batch; Owner can decide it first.
 const bindings=decision==='approve'?selected.map(t=>{
  if(t.decision!==undefined||dependencyState(t,index)!=='ready')throw error('Request has an existing decision or unaccepted prerequisites; no requests were decided',409);
  return localAcceptance(t,now);
 }):[];
 for(const [i,t] of selected.entries()){t.status=decision==='approve'?'approved':'rejected';t.decision={decision,reason:'Owner decision in Virtual Office',at:now,...(decision==='approve'?{localAcceptance:bindings[i]}:t.evidence?.headSha?{headSha:t.evidence.headSha}:{})};}
 return selected.length;
}
