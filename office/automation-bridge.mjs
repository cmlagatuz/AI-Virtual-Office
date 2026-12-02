import {createServer} from 'node:http';
import {createHash,timingSafeEqual} from 'node:crypto';
import {dependencyIndex,dependencyState} from './task-dependencies.mjs';
import {canDispatch,canStartWork,receiptCurrent} from './attempt-policy.mjs';
// Scheduler belongs to n8n. This endpoint does not run on a timer and has no decision or arbitrary command API.
export async function automationTick({tasks,projects,teams,verified,authorizationEpochs,ready,invoke,findResult,lastAttempt,now=Date.now()}){
 if(!ready)return {action:'paused',message:'Infrastructure unavailable'};
 const index=dependencyIndex(tasks);
 const state={tasks,projects,teams,verifiedProjects:verified,authorizationEpochs};
 const eligible=tasks.filter(t=>dependencyState(t,index)==='ready'&&t.automation===true&&t.status==='queued'&&(canDispatch(state,t)||canStartWork(state,t)||t.handoff?.state==='created'&&t.workAttempt?.state==='completed'&&t.workAttempt.kind==='handoff'&&t.handoff.attemptId===t.workAttempt.id&&receiptCurrent(state,t)));
 eligible.sort((a,b)=>(lastAttempt.get(a.id)||0)-(lastAttempt.get(b.id)||0)||a.createdAt.localeCompare(b.createdAt));
 const t=eligible[0];if(!t)return {action:'idle',message:'No eligible authorized directives'};
 if(now-(lastAttempt.get(t.id)||0)<50000)return {action:'cooldown',message:'Awaiting next scheduled check'};
 lastAttempt.set(t.id,now);
 const p=projects.find(p=>p.id===t.project),c=teams[t.project][t.agent];if(!p)throw Error('Registered project missing');
 if(!t.receipt){await invoke('/api/dispatch',{task:t.id});return {action:'acknowledged',message:'n8n received directive; not execution'};}
 if(t.handoff?.state==='created'){const number=await findResult(p,t);if(number===null)return {action:'waiting',message:'Waiting for authorized worker PR'};await invoke('/api/github-result',{task:t.id,number});return {action:'review',message:'PR verified; awaiting Owner decision'};}
 if(c.provider==='Ollama'&&(c.channel??'api')==='api'){await invoke('/api/local-run',{task:t.id,authorize:true});return {action:'review',message:'Local model result submitted for Owner review'};}
 if(c.channel==='api'&&c.provider!=='Ollama')return {action:'blocked',message:'Cloud API adapter not connected or zero-cost eligibility not verified'};
 if(p.type!=='github')return {action:'blocked',message:'No zero-cost automated adapter for selected local project/provider'};
 await invoke('/api/github-handoff',{task:t.id,authorize:true});return {action:'handoff',message:'GitHub issue created; worker must execute separately'};
}
export function createAutomationBridge({token,tick}){
 if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))throw Error('Automation token missing or invalid');
 const hash=x=>createHash('sha256').update(x).digest(),expected=hash('Bearer '+token);let running=false;
 const server=createServer({requestTimeout:10000,headersTimeout:5000,maxHeaderSize:8192},async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json');res.setHeader('X-Content-Type-Options','nosniff');
  const send=(code,obj)=>{res.writeHead(code);res.end(JSON.stringify(obj))};
  if(!timingSafeEqual(hash(req.headers.authorization||''),expected))return send(401,{error:'Automation credential required'});
  if(req.method!=='POST'||req.url!=='/tick')return send(404,{error:'Only scheduler tick is supported'});
  if(req.headers['transfer-encoding']||Number(req.headers['content-length']||0)>0)return send(400,{error:'No request body allowed'});
  if(running)return send(409,{error:'Previous tick still active'});
  running=true;try{return send(200,await tick());}catch{return send(503,{error:'Automation tick failed; see local office status'});}finally{running=false;}
 });server.maxConnections=8;return server;
}
