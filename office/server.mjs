import Fastify from 'fastify';
import {decideRequests} from './approvals.mjs';
import {beginLocalEvidence,bindLocalResult} from './local-evidence.mjs';
import {recoverInterrupted,closeLocalTask} from './task-lifecycle.mjs';
import {dependencyIndex,dependencyState,dependenciesReady,validateDependencies,assertPersistedTasks} from './task-dependencies.mjs';
import {recordOutcomes,recordLesson,employeeExperience} from './experience.mjs';
import {createAutomationBridge,automationTick} from './automation-bridge.mjs';
import {githubBridge} from './github-handoff.mjs';
import {createViewer,viewerHTML} from './viewer.mjs';
import {projectMetadata,localModel,inferLocal} from './local-runner.mjs';
import {liveHTML} from './live-html.mjs';
import {roles as roleNames,validateTeam,rosterFromCodenames,instructions} from './team-config.mjs';
import {initialHealth,effectiveHealth,probe,reconcileHealth} from './infrastructure.mjs';
import {readFile,writeFile,realpath,stat,rename,mkdir} from 'node:fs/promises';
import {resolve,isAbsolute} from 'node:path';
import {randomUUID,timingSafeEqual} from 'node:crypto';
const app=Fastify({logger:false}), port=Number(process.env.PORT||5173);
const home=resolve(process.env.OFFICE_DATA||'.office-data');
await mkdir(home,{recursive:true,mode:0o700});
const file=resolve(home,'state.json');
let state={projects:[],tasks:[],agents:{},updatedAt:null};
try{state=JSON.parse(await readFile(file,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
assertPersistedTasks(state);
state.teams??={};state.verifiedProjects??={};
if(recoverInterrupted(state)){state.updatedAt=new Date().toISOString();await writeFile(file+'.tmp',JSON.stringify(state),{mode:0o600});await rename(file+'.tmp',file);}
const clients=new Set(), roles=['pm','ux','if','ib','iq','epm','ef','eb','eq','devops','marketing'];
let infrastructure=initialHealth(), healthTimer, stopped=false;
let automationStatus={enabled:false,lastTick:null,message:'n8n scheduler not connected'};
const snapshot=()=>{const {experience,...publicState}=state;const index=dependencyIndex(state.tasks);return {...publicState,tasks:state.tasks.map(t=>({...t,dependencyState:dependencyState(t,index)})),automationStatus:automationStatus.lastTick&&Date.now()-automationStatus.lastTick>150000?{...automationStatus,message:'n8n scheduler heartbeat expired'}:automationStatus,infrastructure:effectiveHealth(infrastructure),serverTime:Date.now()};};
function broadcast(){const msg='data: '+JSON.stringify(snapshot())+'\n\n';for(const c of clients){if(c.destroyed||c.writableLength>1024*1024){c.destroy();clients.delete(c);}else c.write(msg);}}
async function refreshInfrastructure(){try{infrastructure=reconcileHealth(infrastructure,await probe());broadcast();}finally{if(!stopped)healthTimer=setTimeout(refreshInfrastructure,5000);}}
app.addHook('onClose',async()=>{stopped=true;clearTimeout(healthTimer);});
let chain=Promise.resolve();
function mutate(fn){const job=chain.then(async()=>{const next=structuredClone(state);await fn(next);assertPersistedTasks(next);next.updatedAt=new Date().toISOString();await writeFile(file+'.tmp',JSON.stringify(next),{mode:0o600});await rename(file+'.tmp',file);state=next;broadcast();return snapshot()});chain=job.catch(()=>{});return job}
app.addHook('onRequest',async(req,reply)=>{if(!['localhost:'+port,'127.0.0.1:'+port,'[::1]:'+port].includes(req.headers.host))return reply.code(403).send({error:'Local host only'});if(req.method!=='GET'&&req.headers.origin&& !['http://localhost:'+port,'http://127.0.0.1:'+port].includes(req.headers.origin))return reply.code(403).send({error:'Invalid origin'});if(req.method!=='GET'&&!req.headers['content-type']?.startsWith('application/json'))return reply.code(415).send({error:'JSON required'})});
app.get('/api/state',()=>snapshot());
app.get('/api/events',(req,reply)=>{reply.hijack();reply.raw.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive'});clients.add(reply.raw);reply.raw.write('data: '+JSON.stringify(snapshot())+'\n\n');const t=setInterval(()=>reply.raw.write(': heartbeat\n\n'),15000);reply.raw.on('close',()=>{clearInterval(t);clients.delete(reply.raw)})});
app.post('/api/projects',{preHandler:requireOwner},async(req,reply)=>{const {name,type,source}=req.body||{};if(typeof name!=='string'||!name.trim()||name.length>100||typeof source!=='string'||source.length>1000||!['github','local'].includes(type))return reply.code(400).send({error:'Invalid project'});let location=source;if(type==='github'){let u;try{u=new URL(source)}catch{return reply.code(400).send({error:'Invalid URL'})}if(u.origin!=='https://github.com'||u.username||u.password||u.search||u.hash||!/^\/[\w.-]+\/[\w.-]+\/?$/.test(u.pathname))return reply.code(400).send({error:'Use a GitHub repository URL'});location=u.origin+u.pathname.replace(/\/$/,'')}else{if(!isAbsolute(source))return reply.code(400).send({error:'Use an absolute local folder path'});try{location=await realpath(source);if(!(await stat(location)).isDirectory())throw Error()}catch{return reply.code(400).send({error:'Folder not accessible to local server'})}}let projectId;const result=await mutate(s=>{let p=s.projects.find(p=>p.source===location);if(!p){p={id:randomUUID(),name:name.trim(),type,source:location};s.projects.push(p);}projectId=p.id;});return {...result,projectId}});
app.post('/api/tasks',{preHandler:requireOwner},async(req,reply)=>{const {project,agent,title,automation,dependsOn}=req.body||{};if(!state.verifiedProjects[project]||!state.projects.some(p=>p.id===project)||!roles.includes(agent)||!state.teams[project]?.[agent]||typeof title!=='string'||!title.trim()||title.length>500)return reply.code(400).send({error:'Invalid directive'});return mutate(s=>{if(!s.verifiedProjects[project]||!s.teams[project]?.[agent])throw Object.assign(Error('Project configuration changed'),{statusCode:409});const id=randomUUID(),dependencies=validateDependencies(s.tasks,project,id,dependsOn);s.tasks.push({id,project,agent,title:title.trim(),status:'queued',dependsOn:dependencies,automation:automation===true,createdAt:new Date().toISOString()})})});
app.post('/api/agent-event',async(req,reply)=>{const token=process.env.OFFICE_AGENT_EVENT_TOKEN||'', supplied=req.headers.authorization||'';const expected='Bearer '+token;if(!token||token===process.env.OFFICE_RUNNER_TOKEN||token===process.env.OFFICE_OWNER_TOKEN||Buffer.byteLength(supplied)!==Buffer.byteLength(expected)||!timingSafeEqual(Buffer.from(supplied),Buffer.from(expected)))return reply.code(401).send({error:'Runner authentication required'});if(!effectiveHealth(infrastructure).ready)return reply.code(503).send({error:'Docker and n8n must be ready'});const {agent,task,status}=req.body||{};if(!roles.includes(agent)||!['working','completed','blocked','review','idle'].includes(status)||((status!=='idle'||task)&&!state.tasks.some(t=>t.id===task&&t.agent===agent)))return reply.code(400).send({error:'Invalid event'});return mutate(s=>{if(!effectiveHealth(infrastructure).ready)throw Object.assign(Error('Infrastructure unavailable'),{statusCode:503});const t=s.tasks.find(t=>t.id===task&&t.agent===agent);if(t&&!dependenciesReady(s.tasks,t))throw Object.assign(Error('Prerequisites not accepted'),{statusCode:409});if(t&&t.handoff)throw Object.assign(Error('GitHub handoff requires verified PR evidence'),{statusCode:409});if(t&&activeLocal===t.id)throw Object.assign(Error('Local runner owns this task'),{statusCode:409});if(t&&['blocked','cancelled','completed','review','approved','rejected'].includes(t.status))throw Object.assign(Error('Task already submitted or decided'),{statusCode:409});if(t&&status==='idle')throw Object.assign(Error('Idle reports must not reference a task'),{statusCode:400});const next=status==='completed'?'review':status;if(t)t.status=next;s.agents[agent]={status:next,task:task||null,at:Date.now()}})});
// Records an Owner task decision only; never triggers deployment or execution.
app.post('/api/decisions',{preHandler:requireOwner},async(req,reply)=>{
 const {project,tasks,decision}=req.body||{},expectedHeads=new Map();
 // Validate the entire selection before any external requests.
 try{decideRequests(structuredClone(state),{project,tasks,decision});}catch(e){return reply.code(e.statusCode||400).send({error:e.message});}
 // Recheck current PR identity/head before recording an approval; a changed PR requires a new review.
 if(decision==='approve'&&Array.isArray(tasks)&&tasks.length<=100){
  for(const id of tasks){const t=state.tasks.find(t=>t.id===id&&t.project===project&&t.status==='review');if(t?.evidence?.kind==='github_pr'){const p=state.projects.find(p=>p.id===project);try{const e=await githubBridge().verify(p,t,t.evidence.number);if(e.headSha!==t.evidence.headSha)throw Error('PR head changed');expectedHeads.set(id,e.headSha);}catch{return reply.code(409).send({error:'PR evidence changed or unavailable; no requests were decided'});}}}
 }
 return mutate(s=>{decideRequests(s,{project,tasks,decision},new Date().toISOString(),expectedHeads);recordOutcomes(s,project,tasks);});
});
function owner(req){const token=process.env.OFFICE_OWNER_TOKEN||'',a=req.headers.authorization||'',b='Bearer '+token;return Boolean(token&&Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b)))}
async function requireOwner(req,reply){if(!owner(req))return reply.code(401).send({error:'Owner token required'});}
const originalOffice=await readFile(new URL('../demo.html',import.meta.url),'utf8');
const livePage=liveHTML(originalOffice);
app.get('/',(req,reply)=>Object.keys(state.verifiedProjects).length?reply.type('text/html').send(livePage):reply.redirect('/setup'));
app.post('/api/experience',{preHandler:requireOwner},async(req,reply)=>{try{return reply.header('Cache-Control','no-store').send({records:employeeExperience(state,req.body?.project,req.body?.role)})}catch(e){return reply.code(e.statusCode||400).send({error:e.message})}});
app.post('/api/experience/lesson',{preHandler:requireOwner},async(req,reply)=>{try{await mutate(s=>{recordLesson(s,req.body||{});});return reply.header('Cache-Control','no-store').send({recorded:true})}catch(e){return reply.code(e.statusCode||400).send({error:e.message})}});
app.get('/setup',async(req,reply)=>reply.type('text/html').send(await readFile(new URL('./setup.html',import.meta.url),'utf8')));
app.post('/api/local-credential',{preHandler:requireOwner},async(req,reply)=>{const kind=req.body?.kind;if(!['viewer','automation','runner'].includes(kind))return reply.code(400).send({error:'Unknown credential type'});try{const value=kind==='runner'?process.env.OFFICE_RUNNER_TOKEN:(await readFile(new URL(kind==='viewer'?'./.viewer-token':'./.automation-token',import.meta.url),'utf8')).trim();if(typeof value!=='string'||!value||value.length>512||/[\r\n]/.test(value)||(kind!=='runner'&&!/^[a-f0-9]{64}$/.test(value)))throw Error('Invalid credential');return reply.header('Cache-Control','no-store').send({value});}catch{return reply.code(404).send({error:'Credential missing. Start the corresponding launcher first.'})}});
app.get('/api/automation-workflow',async(req,reply)=>reply.header('Cache-Control','no-store').header('Content-Disposition','attachment; filename="ai-office-automation.json"').type('application/json').send(await readFile(new URL('../n8n/ai-office-automation.json',import.meta.url),'utf8')));
app.get('/api/workflow',async(req,reply)=>reply.header('Cache-Control','no-store').header('Content-Disposition','attachment; filename="ai-office-workflow.json"').type('application/json').send(await readFile(new URL('../n8n/ai-office-workflow.json',import.meta.url),'utf8')));
app.get('/api/instructions',(req,reply)=>{const {project,agent}=req.query;const p=state.projects.find(x=>x.id===project),c=state.teams[project]?.[agent];if(!p||!Object.hasOwn(roleNames,agent)||!c)return reply.code(404).send({error:'Unknown project or employee'});if(c.provider==='Unconfigured')return reply.code(409).send({error:'Configure a provider separately; draft profiles are not activated'});return reply.header('Content-Disposition','attachment; filename="'+agent+'-instructions.txt"').type('text/plain').send(instructions(p,agent,c));});
app.post('/api/team',{preHandler:requireOwner},async(req,reply)=>{
 const {project,team,codenames}=req.body||{},p=state.projects.find(x=>x.id===project);if(!p)return reply.code(404).send({error:'Unknown project'});let config;
 try{config=codenames!==undefined?rosterFromCodenames(codenames,state.teams[p.id]):validateTeam(team);for(const id of roles)if(config[id].provider!=='Unconfigured')instructions(p,id,config[id])}catch(e){return reply.code(400).send({error:e.message,...(e.role?{role:e.role,field:e.field}:{})})}
 return mutate(s=>{s.teams[p.id]=config;delete s.verifiedProjects[p.id];s.setupComplete=Object.keys(s.verifiedProjects).length>0;});
});
async function callWorkflow(body){if(!effectiveHealth(infrastructure).ready)throw Error('Docker and n8n not ready');const token=process.env.OFFICE_RUNNER_TOKEN;if(!token||token===process.env.OFFICE_OWNER_TOKEN)throw Error('Set a separate OFFICE_RUNNER_TOKEN on host');const port=Number(process.env.OFFICE_N8N_PORT||5678);if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid n8n port');const nonce=randomUUID(),payload={protocol:'ai-office-v1',nonce,...body};const r=await fetch('http://127.0.0.1:'+port+'/webhook/ai-office-intake',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(payload),redirect:'error',signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error('Workflow did not accept request (HTTP '+r.status+')');const raw=await r.json(),j=Array.isArray(raw)?raw[0]:raw;if(j?.protocol!==payload.protocol||j.nonce!==nonce||j.kind!==(body.kind==='ping'?'pong':'receipt')||(body.kind==='directive'&&(j.taskId!==body.taskId||j.status!=='received_not_executed')))throw Error('Unexpected workflow response');return j;}
app.post('/api/workflow-check',{preHandler:requireOwner},async(req,reply)=>{try{const project=req.body?.project;if(!state.projects.some(p=>p.id===project)||!state.teams[project])throw Error('Configure the selected project team first');const p=state.projects.find(x=>x.id===project),configured=JSON.stringify(state.teams[project]);const metadata=await projectMetadata(p);await callWorkflow({kind:'ping'});await mutate(s=>{if(JSON.stringify(s.teams[project])!==configured||!effectiveHealth(infrastructure).ready)throw Error('Configuration or infrastructure changed; verify again');s.projects.find(x=>x.id===project).connection={...metadata,checkedAt:new Date().toISOString()};s.verifiedProjects[project]=new Date().toISOString();s.setupComplete=true});return {verified:true,metadata}}catch(e){return reply.code(503).send({error:e.message})}});
app.post('/api/project-check',{preHandler:requireOwner},async(req,reply)=>{const p=state.projects.find(x=>x.id===req.body?.project);if(!p)return reply.code(404).send({error:'Unknown project'});try{const metadata=await projectMetadata(p);await mutate(s=>{s.projects.find(x=>x.id===p.id).connection={...metadata,checkedAt:new Date().toISOString()}});return {metadata};}catch(e){return reply.code(503).send({error:'Project access not verified: '+e.message})}});
let activeLocal=null;
app.post('/api/local-run',{preHandler:requireOwner},async(req,reply)=>{
 const t=state.tasks.find(x=>x.id===req.body?.task),c=t&&state.teams[t.project]?.[t.agent],p=t&&state.projects.find(x=>x.id===t.project);
 if(process.env.OFFICE_LOCAL_INFERENCE!=='1'||req.body?.authorize!==true)return reply.code(403).send({error:'Explicit local inference authorization required'});
 if(activeLocal||!t||!dependenciesReady(state.tasks,t)||!c||!p||c.provider!=='Ollama'||t.handoff||t.status!=='queued'||!t.receipt||!state.verifiedProjects[t.project])return reply.code(409).send({error:'Choose an acknowledged queued Ollama directive; only one local run at a time'});
 if(!effectiveHealth(infrastructure).ready)return reply.code(503).send({error:'Infrastructure unavailable'});
 activeLocal=t.id;let timer,controller=new AbortController(),begun=false;
 try{const metadata=await projectMetadata(p);await localModel(c.model);const epoch=effectiveHealth(infrastructure).readySince;await mutate(s=>{if(!effectiveHealth(infrastructure).ready||!s.verifiedProjects[t.project]||JSON.stringify(s.teams[t.project]?.[t.agent])!==JSON.stringify(c)||s.tasks.find(x=>x.id===t.id).status!=='queued'||!dependenciesReady(s.tasks,s.tasks.find(x=>x.id===t.id)))throw Error('Task no longer eligible');const x=s.tasks.find(x=>x.id===t.id);beginLocalEvidence(x,c.model);x.status='working';s.agents[t.agent]={status:'working',task:t.id,at:Date.now()};});begun=true;
 timer=setInterval(()=>{const h=effectiveHealth(infrastructure);if(!h.ready||h.readySince!==epoch)controller.abort();},500);
 const timeout=setTimeout(()=>controller.abort(),90000);let result;try{result=await inferLocal({model:c.model,title:t.title,role:roleNames[t.agent],metadata},{signal:controller.signal});}finally{clearTimeout(timeout);}
 if(controller.signal.aborted||!effectiveHealth(infrastructure).ready||effectiveHealth(infrastructure).readySince!==epoch)throw Error('Infrastructure interrupted');
 await mutate(s=>{const x=s.tasks.find(x=>x.id===t.id);if(x.status!=='working'||!effectiveHealth(infrastructure).ready||effectiveHealth(infrastructure).readySince!==epoch)throw Error('Task or infrastructure changed during run');x.result=bindLocalResult(x,result);x.status='review';s.agents[t.agent]={status:'review',task:t.id,at:Date.now()};});return {result};
 }catch(e){if(begun)await mutate(s=>{const x=s.tasks.find(x=>x.id===t.id);if(x.status==='working'){x.status='blocked';x.blocker='Local inference interrupted or failed';s.agents[t.agent]={status:'blocked',task:t.id,at:Date.now()};}});return reply.code(503).send({error:'Local run failed; no repository changes made'});}finally{clearInterval(timer);activeLocal=null;}
});
const dispatching=new Set();
app.post('/api/dispatch',{preHandler:requireOwner},async(req,reply)=>{const id=req.body?.task,t=state.tasks.find(t=>t.id===id);if(!t||t.status!=='queued'||t.receipt||dispatching.has(id)||!dependenciesReady(state.tasks,t))return reply.code(409).send({error:'Task not eligible'});const c=state.teams[t.project]?.[t.agent];if(!state.verifiedProjects[t.project]||!c||c.provider==='Unconfigured')return reply.code(400).send({error:'Employee not configured'});dispatching.add(id);try{await callWorkflow({kind:'directive',taskId:id,agent:t.agent,provider:c.provider,model:c.model,channel:c.channel??(c.provider==='Ollama'?'api':'web'),title:t.title});await mutate(s=>{const x=s.tasks.find(t=>t.id===id);x.receipt={at:new Date().toISOString(),status:'received_not_executed'};});return {received:true,executed:false};}catch(e){return reply.code(503).send({error:e.message})}finally{dispatching.delete(id)}});
const handoffBusy=new Set();
app.post('/api/github-handoff',{preHandler:requireOwner},async(req,reply)=>{
 const id=req.body?.task,t=state.tasks.find(x=>x.id===id),p=t&&state.projects.find(x=>x.id===t.project),c=t&&state.teams[t.project]?.[t.agent];
 if(req.body?.authorize!==true)return reply.code(403).send({error:'Explicit issue publication authorization required'});
 if(!t||!dependenciesReady(state.tasks,t)||!p||p.type!=='github'||!c||c.provider==='Unconfigured'||c.channel==='api'||!state.verifiedProjects[t.project]||!t.receipt||t.status!=='queued'||t.handoff||activeLocal===id||handoffBusy.has(id)||!effectiveHealth(infrastructure).ready)return reply.code(409).send({error:'Choose a queued Web-mode GitHub directive with an n8n receipt and healthy infrastructure'});
 handoffBusy.add(id);let reserved=false;
 try{const bridge=githubBridge(),plan=await bridge.prepare(p);await mutate(s=>{const x=s.tasks.find(x=>x.id===id);if(x.status!=='queued'||!dependenciesReady(s.tasks,x)||x.handoff||activeLocal===id||!s.verifiedProjects[t.project]||JSON.stringify(s.teams[t.project]?.[t.agent])!==JSON.stringify(c)||!effectiveHealth(infrastructure).ready)throw Error('Task no longer eligible');x.handoff={state:'pending',plan,at:new Date().toISOString()};});reserved=true;
 const issue=await bridge.create(plan,t,c,roleNames[t.agent]);await mutate(s=>{const x=s.tasks.find(x=>x.id===id);x.handoff={...x.handoff,state:'created',issue};});return {issue,executed:false};
 }catch(e){if(reserved)await mutate(s=>{const x=s.tasks.find(x=>x.id===id);if(x.handoff?.state==='pending')x.handoff.state='uncertain';});return reply.code(503).send({error:reserved?'Issue publication uncertain. Check GitHub and reconcile the existing issue; do not duplicate.':e.message});}finally{handoffBusy.delete(id);}
});
app.post('/api/github-reconcile',{preHandler:requireOwner},async(req,reply)=>{
 const id=req.body?.task,t=state.tasks.find(x=>x.id===id),p=t&&state.projects.find(x=>x.id===t.project);
 if(!t||!p||t.status!=='queued'||!['pending','uncertain'].includes(t.handoff?.state)||handoffBusy.has(id))return reply.code(409).send({error:'No uncertain handoff to reconcile'});
 handoffBusy.add(id);try{const issue=await githubBridge().reconcile(p,t,req.body.number);await mutate(s=>{const x=s.tasks.find(x=>x.id===id);if(x.status!=='queued'||!['pending','uncertain'].includes(x.handoff?.state))throw Error('Task changed');x.handoff={...x.handoff,state:'created',issue};});return {issue};}catch(e){return reply.code(503).send({error:e.message})}finally{handoffBusy.delete(id)}
});
app.post('/api/github-result',{preHandler:requireOwner},async(req,reply)=>{
 const id=req.body?.task,t=state.tasks.find(x=>x.id===id),p=t&&state.projects.find(x=>x.id===t.project);
 if(!t||!dependenciesReady(state.tasks,t)||!p||!state.verifiedProjects[t.project]||t.status!=='queued'||t.handoff?.state!=='created'||handoffBusy.has(id))return reply.code(409).send({error:'No eligible GitHub handoff'});
 handoffBusy.add(id);try{const evidence=await githubBridge().verify(p,t,req.body.number);await mutate(s=>{const x=s.tasks.find(x=>x.id===id);if(x.status!=='queued'||!dependenciesReady(s.tasks,x)||x.handoff?.state!=='created'||!s.verifiedProjects[x.project])throw Error('Task changed');x.evidence=evidence;x.status='review';});return {evidence};}catch(e){return reply.code(503).send({error:e.message})}finally{handoffBusy.delete(id)}
});
// Owner-only local closure. Never claim remote cancellation or replay a directive.
app.post('/api/task-close',{preHandler:requireOwner},async(req,reply)=>{
 try{const {task}=req.body||{};await mutate(s=>{if(activeLocal===task||dispatching.has(task)||handoffBusy.has(task))throw Object.assign(Error('Task operation still in progress'),{statusCode:409});closeLocalTask(s,req.body||{});});return {closed:true,remoteCancelled:false};}
 catch(e){return reply.code(e.statusCode||400).send({error:e.statusCode?e.message:'Local closure failed'});}
});
// Serve only explicitly authorized public application modules; do not expose the data directory.
for(const name of ['setup-client.js','team-config.mjs','wizard-health.mjs'])app.get('/'+name,async(req,reply)=>reply.type('application/javascript').send(await readFile(new URL('./'+name,import.meta.url),'utf8')));
app.setNotFoundHandler((req,reply)=>reply.code(404).send({error:'Not found'}));
let phoneViewer,automationServer;app.addHook('onClose',async()=>{for(const s of [phoneViewer,automationServer])if(s?.listening){s.closeAllConnections();await new Promise(r=>s.close(r));}});
await app.listen({host:'127.0.0.1',port});console.log('Office: http://localhost:'+port);void refreshInfrastructure();
if(process.env.OFFICE_PHONE_VIEW==='1'){
 try{const token=(await readFile(new URL('./.viewer-token',import.meta.url),'utf8')).trim();
 if([process.env.OFFICE_OWNER_TOKEN,process.env.OFFICE_RUNNER_TOKEN,process.env.OFFICE_AGENT_EVENT_TOKEN].includes(token))throw Error('Viewer token must be separate');
 const viewer=phoneViewer=createViewer({token,html:viewerHTML(originalOffice),snapshot});viewer.on('error',e=>console.error('Phone viewer unavailable: '+e.code));viewer.listen(5174,'127.0.0.1',()=>console.log('Private read-only viewer: http://127.0.0.1:5174 (share only via Tailscale Serve)'));
 }catch(e){console.error('Phone viewer not started: '+e.message);}
}

if(process.env.OFFICE_N8N_AUTOMATION==='1'){
 try{
  const token=(await readFile(new URL('./.automation-token',import.meta.url),'utf8')).trim(),ownerToken=process.env.OFFICE_OWNER_TOKEN;
  const viewerToken=await readFile(new URL('./.viewer-token',import.meta.url),'utf8').then(s=>s.trim(),e=>{if(e.code==='ENOENT')return null;throw e});
  if(!ownerToken||[ownerToken,viewerToken,process.env.OFFICE_RUNNER_TOKEN,process.env.OFFICE_AGENT_EVENT_TOKEN].includes(token))throw Error('Use separate automation and Owner credentials');
  const lastAttempt=new Map();
  // Internal fixed action allowlist. No Owner approval route, no command execution, no arbitrary URL.
  const invoke=async(url,payload)=>{if(!['/api/dispatch','/api/github-handoff','/api/github-result','/api/local-run'].includes(url))throw Error('Unsupported scheduler action');const r=await app.inject({method:'POST',url,headers:{host:'localhost:'+port,authorization:'Bearer '+ownerToken,'content-type':'application/json'},payload});if(r.statusCode>=400)throw Error(r.json().error||'Action rejected');return r.json();};
  automationServer=createAutomationBridge({token,tick:async()=>{try{const result=await automationTick({tasks:state.tasks,projects:state.projects,teams:state.teams,verified:state.verifiedProjects,ready:effectiveHealth(infrastructure).ready,invoke,findResult:(p,t)=>githubBridge().findResult(p,t),lastAttempt});automationStatus={enabled:true,lastTick:Date.now(),message:result.message};broadcast();return result;}catch(e){automationStatus={enabled:true,lastTick:Date.now(),message:'Blocked: '+String(e.message).slice(0,200)};broadcast();throw e;}}});
  automationServer.on('error',()=>{automationStatus={enabled:false,lastTick:null,message:'Automation listener unavailable'};broadcast()});automationServer.listen(5175,'127.0.0.1',()=>{automationStatus={enabled:true,lastTick:null,message:'Awaiting n8n scheduler tick'};broadcast()});
 }catch{automationStatus={enabled:false,lastTick:null,message:'Automation setup incomplete'};}
}
