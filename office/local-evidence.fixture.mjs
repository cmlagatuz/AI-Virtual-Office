// Deterministic synthetic metadata evidence; no provider calls.
import {beginLocalEvidence,bindLocalResult,LOCAL_SCOPE} from './local-evidence.mjs';
import {decideRequests} from './approvals.mjs';
export const START='2025-01-01T00:00:00.000Z',RESULT='2025-01-01T00:00:01.000Z',DECISION='2025-01-01T00:00:02.000Z';
export function reviewTask(id,project='p',extra={}){
 const t={id,project,agent:'pm',title:'Synthetic metadata analysis',status:'queued',...extra};
 beginLocalEvidence(t,'fixture',START,'00000000-0000-4000-8000-000000000001');
 t.status='working';t.result=bindLocalResult(t,{kind:'local_model_text',model:'fixture',text:'Synthetic metadata analysis only',scope:LOCAL_SCOPE,at:RESULT});t.status='review';return t;
}
export function approvedTask(id,project='p'){
 const t=reviewTask(id,project);decideRequests({tasks:[t]},{project,tasks:[id],decision:'approve'},DECISION);return t;
}
