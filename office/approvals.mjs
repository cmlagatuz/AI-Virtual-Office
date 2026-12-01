// All selected requests are validated before any mutation. Never called by n8n.
export function decideRequests(state,{project,tasks,decision},now=new Date().toISOString(),expectedHeads=null){
 const error=(message,statusCode=400)=>Object.assign(Error(message),{statusCode});
 if(typeof project!=='string'||!Array.isArray(tasks)||tasks.length<1||tasks.length>100||tasks.some(id=>typeof id!=='string')||new Set(tasks).size!==tasks.length||!['approve','reject'].includes(decision))throw error('Select 1–100 unique approval requests in a single project');
 const selected=tasks.map(id=>state.tasks.find(t=>t.id===id&&t.project===project));
 if(selected.some(t=>!t||t.status!=='review'))throw error('Selection changed; no requests were decided',409);
 if(decision==='approve'&&expectedHeads&&selected.some(t=>t.evidence?.kind==='github_pr'&&expectedHeads.get(t.id)!==t.evidence.headSha))throw error('PR evidence changed; no requests were decided',409);
 if(decision==='approve'&&selected.some(t=>!t.evidence&&!t.result))throw error('One or more requests lack verified result evidence; no requests were decided',409);
 // Temporary fail-closed gate: identity-only GitHub evidence is not acceptance evidence.
 // Keep rejection and local text decisions available; a separate trusted QA/PM/checks gate must supersede this restriction.
 if(decision==='approve'&&selected.some(t=>t.evidence?.kind==='github_pr'))throw error('GitHub PR approval paused: independent QA, PM review and required check verification are not implemented',409);
 for(const t of selected){t.status=decision==='approve'?'approved':'rejected';t.decision={decision,reason:'Owner decision in Virtual Office',at:now, ...(t.evidence?.headSha?{headSha:t.evidence.headSha}:{})};}
 return selected.length;
}
