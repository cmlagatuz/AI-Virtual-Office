// Original dependency policy. IDs are immutable and refer only to already existing project tasks.
// A record of acceptance is required, not a worker's completion claim.
const fail=(message,statusCode=400)=>Object.assign(Error(message),{statusCode});
export function dependencyIndex(tasks){return new Map(tasks.map(t=>[t.id,t]));}
const validIds=ids=>Array.isArray(ids)&&ids.length<=20&&ids.every(id=>typeof id==='string'&&id.length>0&&id.length<=128)&&new Set(ids).size===ids.length;
const refs=t=>t.dependsOn===undefined?[]:t.dependsOn;
const accepted=t=>t.status==='approved'&&t.decision?.decision==='approve'&&typeof t.decision.at==='string'&&Number.isFinite(Date.parse(t.decision.at))&&t.evidence?.kind!=='github_pr'&&t.result?.kind==='local_model_text';
// GitHub identity-only legacy approvals are deliberately not dependency evidence. Extend only with a verified acceptance gate.
export function dependencyState(t,index){
 if(!t||!validIds(refs(t)))return 'blocked';
 if(!refs(t).length)return 'ready';
 let waiting=false,blocked=false,visited=0;
 const visiting=new Set([t.id]),done=new Set(),stack=[{task:t,i:0}];
 while(stack.length){
  const top=stack.at(-1),ids=refs(top.task);
  if(!validIds(ids))return 'blocked';
  if(top.i===ids.length){visiting.delete(top.task.id);done.add(top.task.id);stack.pop();continue;}
  const id=ids[top.i++],p=index.get(id);
  if(!p||p.project!==t.project||visiting.has(id))return 'blocked';
  if(done.has(id))continue;
  if(++visited>1000||stack.length>=100)return 'blocked';
  if(['blocked','rejected','cancelled','failed','approved'].includes(p.status)&&!accepted(p))blocked=true;
  else if(!accepted(p))waiting=true;
  visiting.add(id);stack.push({task:p,i:0});
 }
 return blocked?'blocked':waiting?'waiting':'ready';
}
export function validateDependencies(tasks,project,id,dependsOn=[]){
 if(!validIds(dependsOn))throw fail('Select up to 20 distinct prerequisite tasks');
 const index=dependencyIndex(tasks);
 if(index.has(id)||dependsOn.includes(id)||dependsOn.some(x=>index.get(x)?.project!==project))throw fail('Prerequisites must be existing tasks in this project and cannot reference themselves');
 const draft={id,project,dependsOn};
 // Existing corrupted graphs, rejected prerequisites and unsafe legacy approvals cannot seed new work.
 if(dependencyState(draft,index)==='blocked')throw fail('Prerequisite graph is invalid or includes a blocked/unverified terminal task',409);
 return [...dependsOn];
}
export function dependenciesReady(tasks,t){return dependencyState(t,dependencyIndex(tasks))==='ready';}
