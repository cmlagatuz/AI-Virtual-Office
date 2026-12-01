// Private, project/role-scoped experience journal. No raw task titles, provider output or credentials are copied.
const roleIds=new Set(['pm','ux','if','ib','iq','epm','ef','eb','eq','devops','marketing']);
const hash=/^[a-f0-9]{40}$/;
const categories=new Set(['requirements','implementation','testing','security','integration','operations','communication','other']);
const bad=(message,statusCode=400)=>Object.assign(Error(message),{statusCode});
export function recordOutcomes(state,project,ids){
 state.experience??=[];
 for(const id of ids){const t=state.tasks.find(x=>x.id===id&&x.project===project);
  if(!t?.decision||!roleIds.has(t.agent)||!['approved','rejected'].includes(t.status))continue;
  const key='decision:'+t.id;if(state.experience.some(x=>x.id===key))continue;
  state.experience.push({id:key,project,role:t.agent,kind:'decision',task:t.id,outcome:t.status,at:t.decision.at,...(hash.test(t.decision.headSha||'')?{sha:t.decision.headSha}:{}),verification:'owner_decision',interpretation:t.status==='rejected'?'Rejected; cause not established':'Accepted by Owner; not proof of independent QA'});
 }
}
export function recordLesson(state,{project,role,rejectedTask,correctionTask,category,lesson,attest},now=new Date().toISOString()){
 if(attest!==true||!roleIds.has(role)||!categories.has(category)||typeof lesson!=='string'||!lesson.trim()||lesson.length>2000||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(lesson))throw bad('Provide an Owner-attested, sanitized lesson and valid category');
 const a=state.tasks.find(t=>t.id===rejectedTask&&t.project===project&&t.agent===role&&t.status==='rejected'&&t.decision?.decision==='reject');
 const b=state.tasks.find(t=>t.id===correctionTask&&t.project===project&&t.agent===role&&t.status==='approved'&&t.decision?.decision==='approve');
 if(!a||!b||a.id===b.id||!b.evidence&&!b.result||!a.decision.at||!b.decision.at||!Number.isFinite(Date.parse(a.decision.at))||!Number.isFinite(Date.parse(b.decision.at))||Date.parse(b.decision.at)<Date.parse(a.decision.at))throw bad('Link a rejected task and a later approved correction for this same employee and project',409);
 // Attestation is human review, not automated proof that the correction fixes the defect.
 const id='lesson:'+a.id+':'+b.id;state.experience??=[];if(state.experience.some(x=>x.id===id))throw bad('Lesson already recorded',409);
 state.experience.push({id,project,role,kind:'lesson',category,lesson:lesson.trim(),rejectedTask:a.id,correctionTask:b.id,at:now,verification:'owner_attested',...(hash.test(b.decision.headSha||'')?{correctionSha:b.decision.headSha}:{})});
}
export function employeeExperience(state,project,role){
 if(!state.projects.some(p=>p.id===project)||!roleIds.has(role))throw bad('Unknown project or employee',404);
 // Retain all visible lessons; window only decision/history entries, without crossing project or role boundaries.
 const mine=(state.experience||[]).filter(e=>e.project===project&&e.role===role),recent=new Set(mine.filter(e=>e.kind!=='lesson').slice(-100));
 return mine.filter(e=>e.kind==='lesson'||recent.has(e));
}
