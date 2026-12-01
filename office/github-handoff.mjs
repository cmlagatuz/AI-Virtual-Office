// Owner-authorized GitHub issue handoff. No GitHub credentials reach the browser or n8n.
const sha=/^[a-f0-9]{40}$/;
const taskId=/^[a-f0-9-]{36}$/;
const login=/^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}$/;
export function repository(p){
 if(p?.type!=='github')throw Error('GitHub repository required');
 const u=new URL(p.source);
 if(u.origin!=='https://github.com'||u.username||u.password||u.search||u.hash||!/^\/[\w.-]+\/[\w.-]+\/?$/.test(u.pathname))throw Error('Invalid GitHub repository');
 const parts=u.pathname.split('/').filter(Boolean);if(parts.some(x=>x==='.'||x==='..'))throw Error('Invalid repository');
 return parts.join('/');
}
export function marker(id){if(!taskId.test(id))throw Error('Invalid task ID');return 'AI-OFFICE-TASK: '+id;}
export function githubBridge({request=fetch,token=process.env.OFFICE_GITHUB_ISSUES_TOKEN,worker=process.env.OFFICE_GITHUB_WORKER_LOGIN}={}){
 if(!token||typeof worker!=='string'||!login.test(worker))throw Error('Set OFFICE_GITHUB_ISSUES_TOKEN and OFFICE_GITHUB_WORKER_LOGIN');
 async function api(repo,path='',body){
  const r=await request('https://api.github.com/repos/'+repo+path,{method:body?'POST':'GET',headers:{Accept:'application/vnd.github+json','User-Agent':'AI-Virtual-Office',Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error('GitHub returned HTTP '+r.status);return r.json();
 }
 const issuePath=n=>{if(!Number.isSafeInteger(n)||n<1)throw Error('Invalid issue number');return '/issues/'+n;};
 function issueEvidence(j,repo,id){if(!Number.isSafeInteger(j.number)||j.number<1||j.pull_request||typeof j.body!=='string'||!j.body.split(/\r?\n/).includes(marker(id)))throw Error('Issue does not match task');return {number:j.number,url:'https://github.com/'+repo+'/issues/'+j.number};}
 return {
  async prepare(p){const repo=repository(p),j=await api(repo);if(j.full_name?.toLowerCase()!==repo.toLowerCase()||typeof j.default_branch!=='string'||!j.default_branch||j.archived||j.has_issues!==true)throw Error('Repository unavailable for issue handoff');const c=await api(repo,'/commits/'+encodeURIComponent(j.default_branch));if(!sha.test(c.sha))throw Error('Invalid baseline');return {repo,branch:j.default_branch,baseSha:c.sha,worker,public:j.private===false};},
  async create(plan,t,c,role){
   if(plan.worker!==worker||!sha.test(plan.baseSha))throw Error('Invalid handoff plan');
   const body=[marker(t.id),'Assigned role: '+role,'Configured AI: '+c.provider+' / '+c.model,'Authorized repository: '+plan.repo,'Baseline: '+plan.baseSha,'Base branch: '+plan.branch,'','Owner directive:',t.title,'','Worker protocol: Use only the authorized repository. Do not deploy, merge, spend, expose secrets or change unrelated projects. Implement in a separate branch, run applicable tests and open a PR to the recorded base branch. Include the exact AI-OFFICE-TASK line above in the PR body, and report actual tests and limitations. This issue is a handoff, not evidence of execution.'].join('\n');
   return issueEvidence(await api(plan.repo,'/issues',{title:'[AI Office] '+t.title.slice(0,220),body}),plan.repo,t.id);
  },
  async findResult(p,t){const repo=repository(p),plan=t.handoff?.plan;if(!plan||plan.repo!==repo||plan.worker!==worker)throw Error('No confirmed handoff');const list=await api(repo,'/pulls?state=open&base='+encodeURIComponent(plan.branch)+'&per_page=50');if(!Array.isArray(list))throw Error('Unexpected PR list');const matches=list.filter(j=>j.user?.login?.toLowerCase()===worker.toLowerCase()&&typeof j.body==='string'&&j.body.split(/\r?\n/).includes(marker(t.id)));if(matches.length>1)throw Error('Multiple PRs match this task; manual reconciliation required');return matches[0]?.number??null;},
  async reconcile(p,t,n){return issueEvidence(await api(repository(p),issuePath(n)),repository(p),t.id);},
  async verify(p,t,n){
   const repo=repository(p),plan=t.handoff?.plan;if(!plan||plan.repo!==repo||plan.worker!==worker||!t.handoff.issue)throw Error('No confirmed handoff');
   if(!Number.isSafeInteger(n)||n<1)throw Error('Invalid PR number');
   await api(repo,issuePath(t.handoff.issue.number)).then(j=>issueEvidence(j,repo,t.id));
   const j=await api(repo,'/pulls/'+n);
   if(j.number!==n||j.state!=='open'||j.merged||j.user?.login?.toLowerCase()!==worker.toLowerCase()||j.base?.repo?.full_name?.toLowerCase()!==repo.toLowerCase()||j.head?.repo?.full_name?.toLowerCase()!==repo.toLowerCase()||j.base?.ref!==plan.branch||!sha.test(j.head?.sha)||typeof j.body!=='string'||!j.body.split(/\r?\n/).includes(marker(t.id))||!Number.isInteger(j.changed_files)||j.changed_files<1)throw Error('PR must be open, nonempty, same-repository, from configured worker, and carry the exact task marker');
   return {kind:'github_pr',number:n,url:'https://github.com/'+repo+'/pull/'+n,headSha:j.head.sha,baseSha:plan.baseSha,worker:j.user.login,changedFiles:j.changed_files,at:new Date().toISOString(),scope:'PR existence and identity verified; content, tests and acceptance not verified'};
  }
 };
}
