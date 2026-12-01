import {createServer} from 'node:http';
import {createHash,timingSafeEqual} from 'node:crypto';
import {liveHTML} from './live-html.mjs';
import {roles} from './team-config.mjs';
import {freshAgent} from './infrastructure-state.mjs';
const statuses=new Set(['queued','working','blocked','review','completed','approved','rejected','cancelled']);
export function viewerSnapshot(s){
 const h=s.infrastructure||{},projects=(s.projects||[]).filter(p=>s.verifiedProjects?.[p.id]&&s.teams?.[p.id]),ids=new Map(projects.map((p,i)=>[p.id,'project-'+(i+1)])),tasks=[],taskIds=new Map(),agents={},teams={},verifiedProjects={};
 for(const p of projects){const id=ids.get(p.id);teams[id]=Object.fromEntries(Object.keys(roles).map(r=>[r,{provider:'Configured',model:'Private'}]));verifiedProjects[id]=true;}
 for(const t of s.tasks||[]){if(!ids.has(t.project)||!Object.hasOwn(roles,t.agent)||!statuses.has(t.status))continue;const id='task-'+(tasks.length+1);taskIds.set(t.id,id);tasks.push({id,project:ids.get(t.project),agent:t.agent,title:'Directive '+(tasks.length+1),status:t.status,...(['ready','waiting','blocked'].includes(t.dependencyState)?{dependencyState:t.dependencyState}:{}),...(t.receipt?{receipt:true}:{}),...(t.handoff?{handoff:{state:t.handoff.state==='created'?'created':'uncertain'}}:{}),...(t.automation===true?{automation:true}:{})});}
 for(const [id,a] of Object.entries(s.agents||{})){if(Object.hasOwn(roles,id)&&taskIds.has(a.task)&&statuses.has(a.status)&&freshAgent(a,h))agents[id]={status:a.status,task:taskIds.get(a.task),at:a.at};}
 const auto=s.automationStatus||{};const automationStatus={message:!auto.enabled?'n8n scheduler disabled':!auto.lastTick||Date.now()-auto.lastTick>150000?'n8n scheduler unconfirmed':'n8n scheduler connected'};
 return {automationStatus,projects:projects.map((p,i)=>({id:ids.get(p.id),name:'Project '+(i+1)})),tasks,agents,teams,verifiedProjects,infrastructure:{ready:h.ready===true,docker:['online','offline','checking'].includes(h.docker)?h.docker:'unconfirmed',n8n:['online','offline','checking','reachable'].includes(h.n8n)?h.n8n:'unconfirmed',checkedAt:h.checkedAt??null,readySince:h.readySince??null}};
}
export function viewerHTML(original){
 let html=liveHTML(original);
 const replace=(a,b)=>{if(!html.includes(a))throw Error('Viewer transformation missing: '+a.slice(0,80));html=html.replace(a,b);};
 for(const id of ['register-project','assign']){const match=new RegExp('<button id="'+id+'"[^>]*>[\\s\\S]*?</button>').exec(html);if(!match)throw Error('Viewer button missing: '+id);html=html.replace(match[0],'');}
 replace('<section class="action-row">','<section class="action-row"><strong>Private phone viewer · Read only</strong>');
 replace('Live local office','Private live office');
 replace('AI execution requires authenticated runner evidence. No autonomous execution enabled.','Read-only monitoring. Project names and directive contents are hidden.');
 for(const id of ['settings','dispatch','prompt','local-run','github-handoff','github-reconcile','github-result']){const match=new RegExp('<button id="'+id+'"[^>]*>[^<]*</button>').exec(html);if(!match)throw Error('Viewer button not found: '+id);html=html.replace(match[0],'');}
 const employee=/<label>Assign to <select id="employee"[^>]*><\/select><\/label>/.exec(html);if(!employee)throw Error('Viewer employee control missing');html=html.replace(employee[0],'');
 replace('Runtime controls','Runtime status');replace('let approvalInteractive=true','let approvalInteractive=false');
 const start=html.indexOf("async function post(url,data,token)"),end=html.indexOf("for(const name of ['Office','Task board','Approvals','Organization'])",start);
 if(start<0||end<start)throw Error('Viewer control wiring missing');
 html=html.slice(0,start)+"$('view-all').onclick=()=>$('cards').scrollIntoView({behavior:'smooth',block:'start'});$('project').onchange=render;\n"+html.slice(end);
 const stream=html.indexOf("const stream=new EventSource('/api/events')"),finish=html.indexOf("},700);",stream);
 if(stream<0||finish<stream)throw Error('Viewer telemetry wiring missing');
 html=html.slice(0,stream)+"let pendingFetch=false;\nasync function refreshViewer(){if(pendingFetch)return;pendingFetch=true;try{const r=await fetch('/api/viewer-state',{cache:'no-store',signal:AbortSignal.timeout(6000)});if(!r.ok)throw Error('Viewer disconnected');const j=await r.json(),p=$('project'),selected=p.value;latest.current={states:j.agents,tasks:j.tasks,teams:j.teams,automationStatus:j.automationStatus,connected:true,infrastructure:j.infrastructure,ready:j.infrastructure.ready};if(p.options.length!==j.projects.length||j.projects.some((x,i)=>p.options[i]?.value!==x.id)){p.replaceChildren(...j.projects.map(x=>{const o=document.createElement('option');o.value=x.id;o.textContent=x.name;return o}));if(j.projects.some(x=>x.id===selected))p.value=selected;}render();}catch{latest.current.connected=false;latest.current.ready=false;latest.current.infrastructure=initialHealth();render();}finally{pendingFetch=false;}}\nrefreshViewer();setInterval(refreshViewer,5000);setInterval(()=>{const v=latest.current;v.infrastructure=effectiveHealth(v.infrastructure);v.ready=v.connected&&v.infrastructure.ready;render()},1000);"+html.slice(finish+7);
 return html;
}
export function createViewer({token,html,snapshot}){
 if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))throw Error('Invalid private viewer token');
 const hash=x=>createHash('sha256').update(x).digest(),expected=hash('Basic '+Buffer.from('owner:'+token).toString('base64'));
 const server=createServer({requestTimeout:10000,headersTimeout:5000,maxHeaderSize:8192},(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
  if(!timingSafeEqual(hash(req.headers.authorization||''),expected)){res.writeHead(401,{'WWW-Authenticate':'Basic realm="AI Virtual Office private viewer", charset="UTF-8"'});return res.end('Private viewer login required');}
  if(req.method!=='GET'){res.writeHead(405,{'Allow':'GET'});return res.end('Read only');}
  if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(html);}
  if(req.url==='/api/viewer-state'){res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify(viewerSnapshot(snapshot())));}
  res.writeHead(404);res.end('Not found');
 });server.maxConnections=32;return server;
}
