import Fastify from 'fastify';
import {initialHealth,effectiveHealth,probe,reconcileHealth} from './infrastructure.mjs';
import {createServer} from 'vite';
import {readFile,writeFile,realpath,stat,rename,mkdir} from 'node:fs/promises';
import {resolve,isAbsolute} from 'node:path';
import {randomUUID,timingSafeEqual} from 'node:crypto';
const app=Fastify({logger:false}), port=Number(process.env.PORT||5173);
const home=resolve(process.env.OFFICE_DATA||'.office-data');
await mkdir(home,{recursive:true,mode:0o700});
const file=resolve(home,'state.json');
let state={projects:[],tasks:[],agents:{},updatedAt:null};
try{state=JSON.parse(await readFile(file,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
const clients=new Set(), roles=['pm','ux','if','ib','iq','epm','ef','eb','eq','devops','marketing'];
let infrastructure=initialHealth(), healthTimer, stopped=false;
const snapshot=()=>({...state,infrastructure:effectiveHealth(infrastructure),serverTime:Date.now()});
function broadcast(){const msg='data: '+JSON.stringify(snapshot())+'\n\n';for(const c of clients){if(c.destroyed||c.writableLength>1024*1024){c.destroy();clients.delete(c);}else c.write(msg);}}
async function refreshInfrastructure(){try{infrastructure=reconcileHealth(infrastructure,await probe());broadcast();}finally{if(!stopped)healthTimer=setTimeout(refreshInfrastructure,5000);}}
app.addHook('onClose',async()=>{stopped=true;clearTimeout(healthTimer);});
let chain=Promise.resolve();
function mutate(fn){const job=chain.then(async()=>{const next=structuredClone(state);await fn(next);next.updatedAt=new Date().toISOString();await writeFile(file+'.tmp',JSON.stringify(next),{mode:0o600});await rename(file+'.tmp',file);state=next;broadcast();return snapshot()});chain=job.catch(()=>{});return job}
app.addHook('onRequest',async(req,reply)=>{if(!['localhost:'+port,'127.0.0.1:'+port,'[::1]:'+port].includes(req.headers.host))return reply.code(403).send({error:'Local host only'});if(req.method!=='GET'&&req.headers.origin&& !['http://localhost:'+port,'http://127.0.0.1:'+port].includes(req.headers.origin))return reply.code(403).send({error:'Invalid origin'});if(req.method!=='GET'&&!req.headers['content-type']?.startsWith('application/json'))return reply.code(415).send({error:'JSON required'})});
app.get('/api/state',()=>snapshot());
app.get('/api/events',(req,reply)=>{reply.hijack();reply.raw.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive'});clients.add(reply.raw);reply.raw.write('data: '+JSON.stringify(snapshot())+'\n\n');const t=setInterval(()=>reply.raw.write(': heartbeat\n\n'),15000);reply.raw.on('close',()=>{clearInterval(t);clients.delete(reply.raw)})});
app.post('/api/projects',async(req,reply)=>{const {name,type,source}=req.body||{};if(typeof name!=='string'||!name.trim()||name.length>100||typeof source!=='string'||source.length>1000||!['github','local'].includes(type))return reply.code(400).send({error:'Invalid project'});let location=source;if(type==='github'){let u;try{u=new URL(source)}catch{return reply.code(400).send({error:'Invalid URL'})}if(u.origin!=='https://github.com'||u.username||u.password||u.search||u.hash||!/^\/[\w.-]+\/[\w.-]+\/?$/.test(u.pathname))return reply.code(400).send({error:'Use a GitHub repository URL'});location=u.origin+u.pathname.replace(/\/$/,'')}else{if(!isAbsolute(source))return reply.code(400).send({error:'Use an absolute local folder path'});try{location=await realpath(source);if(!(await stat(location)).isDirectory())throw Error()}catch{return reply.code(400).send({error:'Folder not accessible to local server'})}}return mutate(s=>{if(!s.projects.some(p=>p.source===location))s.projects.push({id:randomUUID(),name:name.trim(),type,source:location})})});
app.post('/api/tasks',async(req,reply)=>{const {project,agent,title}=req.body||{};if(!state.projects.some(p=>p.id===project)||!roles.includes(agent)||typeof title!=='string'||!title.trim()||title.length>500)return reply.code(400).send({error:'Invalid directive'});return mutate(s=>{s.tasks.push({id:randomUUID(),project,agent,title:title.trim(),status:'queued',createdAt:new Date().toISOString()})})});
app.post('/api/agent-event',async(req,reply)=>{const token=process.env.OFFICE_RUNNER_TOKEN||'', supplied=req.headers.authorization||'';const expected='Bearer '+token;if(!token||Buffer.byteLength(supplied)!==Buffer.byteLength(expected)||!timingSafeEqual(Buffer.from(supplied),Buffer.from(expected)))return reply.code(401).send({error:'Runner authentication required'});if(!effectiveHealth(infrastructure).ready)return reply.code(503).send({error:'Docker and n8n must be ready'});const {agent,task,status}=req.body||{};if(!roles.includes(agent)||!['working','completed','blocked','review','idle'].includes(status)||((status!=='idle'||task)&&!state.tasks.some(t=>t.id===task&&t.agent===agent)))return reply.code(400).send({error:'Invalid event'});return mutate(s=>{if(!effectiveHealth(infrastructure).ready)throw Object.assign(Error('Infrastructure unavailable'),{statusCode:503});const t=s.tasks.find(t=>t.id===task&&t.agent===agent);if(t&&['completed','review','approved','rejected'].includes(t.status))throw Object.assign(Error('Task already submitted or decided'),{statusCode:409});if(t&&status==='idle')throw Object.assign(Error('Idle reports must not reference a task'),{statusCode:400});const next=status==='completed'?'review':status;if(t)t.status=next;s.agents[agent]={status:next,task:task||null,at:Date.now()}})});
// Records an Owner task decision only; never triggers deployment or execution.
app.post('/api/decisions',async(req,reply)=>{
 const expected=process.env.OFFICE_OWNER_TOKEN||'',supplied=req.headers.authorization||'';
 const bearer='Bearer '+expected;
 if(!expected||Buffer.byteLength(supplied)!==Buffer.byteLength(bearer)||!timingSafeEqual(Buffer.from(supplied),Buffer.from(bearer)))return reply.code(401).send({error:'Owner token required'});
 const {task,decision,reason}=req.body||{};
 if(typeof task!=='string'||!['approve','reject'].includes(decision)||typeof reason!=='string'||reason.length>500||!reason.trim())return reply.code(400).send({error:'Task, decision and reason required'});
 return mutate(s=>{const t=s.tasks.find(x=>x.id===task);if(!t||t.status!=='review')throw Object.assign(Error('Task is not awaiting a decision'),{statusCode:409});t.status=decision==='approve'?'approved':'rejected';t.decision={decision,reason:reason.trim(),at:new Date().toISOString()};});
});
const vite=await createServer({root:process.cwd(),server:{middlewareMode:true,hmr:false},appType:'spa'});
app.setNotFoundHandler((req,reply)=>{if(req.url.startsWith('/api/'))return reply.code(404).send({error:'Unknown API'});reply.hijack();vite.middlewares(req.raw,reply.raw,()=>{reply.raw.statusCode=404;reply.raw.end()})});
await app.listen({host:'127.0.0.1',port});console.log('Office: http://localhost:'+port);void refreshInfrastructure();
