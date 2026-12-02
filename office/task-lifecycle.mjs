// Durable restart recovery and local task closure. No remote cancellation or automatic retry.
import {recoverAttempts} from './attempt-policy.mjs';
const bad=(message,statusCode=409)=>Object.assign(Error(message),{statusCode});
export function recoverInterrupted(state,now=new Date().toISOString()){
 let changed=recoverAttempts(state);
 for(const t of state.tasks){
  if(t.status==='working'){
   t.status='blocked';t.automation=false;t.blocker='Execution interrupted by office restart; reconcile before issuing replacement work';
   t.recovery={at:now,previousStatus:'working'};changed=true;
  }
  if(t.handoff?.state==='pending'){
   t.handoff.state='uncertain';changed=true;
  }
 }
 // No prior process heartbeat proves that an employee is still executing after restart.
 if(Object.keys(state.agents||{}).length){state.agents={};changed=true;}
 return changed;
}
export function closeLocalTask(state,{project,task,reason,confirmedStopped},now=new Date().toISOString()){
 if(typeof project!=='string'||typeof task!=='string'||typeof reason!=='string'||!reason.trim()||reason.length>500)throw bad('Select a task and enter a closure reason (1–500 characters)',400);
 const t=state.tasks.find(x=>x.id===task&&x.project===project);
 if(!t||!['queued','blocked'].includes(t.status))throw bad('Task is not eligible for local closure');
 if(t.handoff)throw bad('GitHub handoff exists or is uncertain; reconcile remote work separately before closure');
 if((t.receipt||t.dispatchAttempt||t.workAttempt||t.status==='blocked')&&confirmedStopped!==true)throw bad('Confirm that any external execution has stopped before closing the local record');
 t.status='cancelled';t.automation=false;t.closure={at:now,reason:reason.trim(),externalStopAttested:confirmedStopped===true,scope:'Local record only; no remote cancellation performed'};
 if(state.agents?.[t.agent]?.task===t.id)delete state.agents[t.agent];
 return t.id;
}
