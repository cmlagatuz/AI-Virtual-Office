// Dependency acceptance is limited to Owner-accepted local metadata analysis.
// GitHub identity-only evidence and unbound legacy local results never release work.
import {acceptedLocalResult} from './local-evidence.mjs';
const fail=(message,statusCode=400)=>Object.assign(Error(message),{statusCode});
const validId=id=>typeof id==='string'&&id.length>0&&id.length<=128&&id.trim()===id;
const identity=t=>t&&typeof t==='object'&&!Array.isArray(t)&&validId(t.id)&&validId(t.project);
export function dependencyIndex(tasks){
 const index=new Map();
 if(!Array.isArray(tasks)){index.invalid=true;return index;}
 for(const t of tasks){
  if(!identity(t)||typeof t.status!=='string'||!t.status||index.has(t.id)){index.clear();index.invalid=true;return index;}
  index.set(t.id,t);
 }
 return index;
}
// Fail before any persisted lookup, recovery or write. Leave invalid snapshots intact for Owner reconciliation.
export function assertPersistedTasks(state){
 if(!state||typeof state!=='object'||Array.isArray(state)||dependencyIndex(state.tasks).invalid)throw fail('Invalid persisted task records or duplicate task IDs; state left unchanged for Owner reconciliation',409);
}
const validIds=ids=>Array.isArray(ids)&&ids.length<=20&&ids.every(validId)&&new Set(ids).size===ids.length;
const refs=t=>t.dependsOn===undefined?[]:t.dependsOn;
const terminal=new Set(['blocked','rejected','cancelled','failed','approved']);
const MAX_PATH_NODES=100,MAX_PREREQUISITES=1000;
export function dependencyState(t,index){
 if(!identity(t)||!(index instanceof Map)||index.invalid||!validIds(refs(t))||(index.has(t.id)&&index.get(t.id).project!==t.project))return 'blocked';
 let waiting=false,blocked=false,visited=0;
 const visiting=new Set(),height=new Map();
 // Memoize longest suffix, not merely whether a node has been visited. Bound includes root.
 function walk(task,depth){
  if(depth>MAX_PATH_NODES||visiting.has(task.id)||!validIds(refs(task)))throw Error('Invalid graph');
  if(height.has(task.id)){
   const h=height.get(task.id);
   if(depth+h-1>MAX_PATH_NODES)throw Error('Path too deep');
   return h;
  }
  if(depth>1){
   if(++visited>MAX_PREREQUISITES)throw Error('Graph too large');
   const accepted=acceptedLocalResult(task);
   if(!accepted){if(terminal.has(task.status))blocked=true;else waiting=true;}
  }
  visiting.add(task.id);
  let h=1;
  for(const id of refs(task)){
   const p=index.get(id);
   if(!p||p.project!==t.project)throw Error('Missing or foreign prerequisite');
   h=Math.max(h,1+walk(p,depth+1));
  }
  visiting.delete(task.id);height.set(task.id,h);
  return h;
 }
 try{walk(t,1);}catch{return 'blocked';}
 return blocked?'blocked':waiting?'waiting':'ready';
}
export function validateDependencies(tasks,project,id,dependsOn=[]){
 if(!validIds(dependsOn))throw fail('Select up to 20 distinct prerequisite tasks');
 const index=dependencyIndex(tasks);
 if(index.invalid)throw fail('Invalid or duplicate persisted task IDs',409);
 if(!validId(project)||!validId(id)||index.has(id)||dependsOn.includes(id)||dependsOn.some(x=>index.get(x)?.project!==project))throw fail('Prerequisites must be existing tasks in this project and cannot reference themselves');
 const draft={id,project,dependsOn};
 if(dependencyState(draft,index)==='blocked')throw fail('Prerequisite graph is invalid or includes a blocked/unverified terminal task',409);
 return [...dependsOn];
}
export function dependenciesReady(tasks,t){return dependencyState(t,dependencyIndex(tasks))==='ready';}
