import {reviewTask} from './local-evidence.fixture.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {createServer} from 'node:net';import {setTimeout as delay} from 'node:timers/promises';
test('actual Fastify local office starts, gates credentials and records only Owner decisions', {timeout:30000},async()=>{
 const home=await mkdtemp(join(tmpdir(),'ai-office-http-')),owner='o'.repeat(64),runner='r'.repeat(64);
 const socket=createServer();await new Promise((r,j)=>{socket.once('error',j);socket.listen(0,'127.0.0.1',r)});const port=socket.address().port;await new Promise((r,j)=>socket.close(e=>e?j(e):r()));console.log('Reserved test port '+port);
 const task=(id,project,status='review')=>({...reviewTask(id,project),status,createdAt:new Date().toISOString()});
 const seed={projects:[{id:'p',name:'CI project',type:'github',source:'https://github.com/owner/repo'}],teams:{p:{pm:{provider:'ChatGPT',model:'fixture',limit:8000,mode:'manual'}}},verifiedProjects:{p:true},agents:{},tasks:[task('a','p'),task('b','p'),task('c','p','queued'),task('d','other'),{...task('interrupted','p','working'),automation:true,receipt:{status:'received_not_executed'}},task('unused','p','queued')]};await writeFile(join(home,'state.json'),JSON.stringify(seed));
 const child=spawn(process.execPath,['server.mjs'],{cwd:process.cwd(),env:{...process.env,OFFICE_DATA:home,PORT:String(port),OFFICE_OWNER_TOKEN:owner,OFFICE_RUNNER_TOKEN:runner,OFFICE_AGENT_EVENT_TOKEN:'e'.repeat(64),OFFICE_PHONE_VIEW:'0',OFFICE_N8N_AUTOMATION:'0'},stdio:['ignore','pipe','pipe']});let log='';child.stdout.on('data',d=>log+=d);child.stderr.on('data',d=>log+=d);
 const url='http://127.0.0.1:'+port,request=(u,o={})=>fetch(u,{...o,signal:AbortSignal.timeout(2500),headers:{...o.headers,Connection:'close'}}),post=(path,data,token)=>request(url+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)});
 try{let up=false;for(let i=0;i<30;i++){if(child.exitCode!==null)throw Error(log);try{if((await request(url+'/api/state')).ok){up=true;break}}catch{}await delay(100)}assert.ok(up,log);console.log('Server responding');const beforeEvents=await readFile(join(home,'state.json'),'utf8');for(const body of [{agent:'pm',task:'c',status:'working'},{agent:'pm',task:'c',status:'completed'},{agent:'pm',task:'d',status:'review'},{agent:'pm',status:'idle'},{agent:'pm',task:'c',project:'p',attemptId:'forged',sequence:1,status:'working'}])for(const token of [undefined,runner,'e'.repeat(64),owner])assert.equal((await post('/api/agent-event',body,token)).status,403);assert.equal(await readFile(join(home,'state.json'),'utf8'),beforeEvents);const recovered=JSON.parse(await readFile(join(home,'state.json'),'utf8'));assert.equal(recovered.tasks.find(t=>t.id==='interrupted').status,'blocked');assert.equal(recovered.tasks.find(t=>t.id==='interrupted').automation,false);
 const html=await (await request(url)).text();assert.ok(html.includes('Approve All'));assert.ok(html.includes('Reject All'));assert.ok(html.includes('data-select-approval'));
 console.log('Office HTML verified');const setup=await (await request(url+'/setup')).text();assert.ok(setup.includes('Reveal viewer password'));assert.ok(setup.includes('Download n8n automation workflow JSON'));assert.ok(setup.includes('portable ngrok'));assert.ok(setup.includes('Employee provider and identity'));assert.ok(setup.includes('Employee experience journal'));assert.ok(!setup.includes('Save provider settings'));
 console.log('Setup HTML verified');assert.equal((await post('/api/local-credential',{kind:'runner'})).status,401);const cred=await post('/api/local-credential',{kind:'runner'},owner);assert.equal(cred.status,200);assert.equal(cred.headers.get('cache-control'),'no-store');assert.equal((await cred.json()).value,runner);
 const invalidTeam=await post('/api/team',{project:'p',team:{pm:{provider:'ChatGPT',channel:'api',model:''}}},owner);assert.equal(invalidTeam.status,400);const problem=await invalidTeam.json();assert.equal(problem.role,'pm');assert.equal(problem.field,'model');console.log('Credential endpoint and field-specific validation verified');const wf=await request(url+'/api/automation-workflow');assert.equal(wf.status,200);assert.match(wf.headers.get('content-disposition'),/ai-office-automation.json/);assert.equal((await wf.json()).active,false);
 const makeDependent={project:'p',agent:'pm',title:'Dependent fixture',dependsOn:['a']};
 assert.equal((await post('/api/tasks',makeDependent,runner)).status,401);
 for(const dependsOn of [['d'],['missing'],['a','a'],null])assert.ok([400,409].includes((await post('/api/tasks',{...makeDependent,dependsOn},owner)).status));
 const created=await post('/api/tasks',makeDependent,owner);assert.equal(created.status,200);const dependent=(await created.json()).tasks.at(-1);assert.equal(dependent.dependencyState,'waiting');
 assert.equal((await post('/api/dispatch',{task:dependent.id},owner)).status,409);
 assert.equal((await post('/api/github-handoff',{task:dependent.id,authorize:true},owner)).status,409);
 const roster=await post('/api/team',{project:'p',codenames:{pm:'NOVA'}},owner);const rosterState=await roster.json();assert.equal(roster.status,200,JSON.stringify(rosterState));assert.equal(rosterState.teams.p.pm.codename,'NOVA');assert.equal(rosterState.teams.p.pm.provider,'ChatGPT');assert.equal(rosterState.teams.p.ux.provider,'Unconfigured');console.log('Workflow and optional codename roster verified');const body={project:'p',tasks:['a','b'],decision:'approve'};assert.equal((await post('/api/decisions',body,runner)).status,401);
 assert.equal((await post('/api/decisions',{...body,tasks:['a','c']},owner)).status,409);
 assert.equal(JSON.parse(await readFile(join(home,'state.json'),'utf8')).tasks[0].status,'review');
 assert.equal((await post('/api/decisions',body,owner)).status,200);const acceptedState=JSON.parse(await readFile(join(home,'state.json'),'utf8'));assert.equal(acceptedState.tasks[0].decision.localAcceptance.scope,'metadata-only; no repository edits');assert.equal(acceptedState.tasks[0].decision.localAcceptance.digest,acceptedState.tasks[0].result.binding.digest);
 assert.deepEqual(JSON.parse(await readFile(join(home,'state.json'),'utf8')).tasks.map(t=>t.status),['approved','approved','queued','review','blocked','queued','queued']);
 assert.equal((await (await request(url+'/api/state')).json()).tasks.find(t=>t.id===dependent.id).dependencyState,'ready');
 assert.equal((await post('/api/decisions',body,owner)).status,409);const memory=await post('/api/experience',{project:'p',role:'pm'},owner);assert.equal(memory.status,200);assert.equal((await memory.json()).records.length,2);assert.equal((await post('/api/experience',{project:'p',role:'pm'},runner)).status,401);assert.equal((await (await request(url+'/api/state')).json()).experience,undefined);
 const close={project:'p',task:'interrupted',reason:'Reconciled fixture',confirmedStopped:true};
 assert.equal((await post('/api/task-close',close,runner)).status,401);
 assert.equal((await post('/api/task-close',{...close,project:'other'},owner)).status,409);
 assert.equal((await post('/api/task-close',{...close,confirmedStopped:false},owner)).status,409);
 const closed=await post('/api/task-close',close,owner);assert.equal(closed.status,200);assert.deepEqual(await closed.json(),{closed:true,remoteCancelled:false});
 assert.equal((await post('/api/task-close',close,owner)).status,409);
 assert.equal((await post('/api/task-close',{project:'p',task:'unused',reason:'Not needed'},owner)).status,200);
 assert.deepEqual(JSON.parse(await readFile(join(home,'state.json'),'utf8')).tasks.filter(t=>['interrupted','unused'].includes(t.id)).map(t=>t.status),['cancelled','cancelled']);
 assert.equal((await request(url+'/.env')).status,404);
 }finally{child.kill('SIGKILL');await Promise.race([new Promise(r=>{if(child.exitCode!==null||child.signalCode!==null)r();else child.once('exit',r)}),delay(2000)]);child.stdout.destroy();child.stderr.destroy();child.unref();await rm(home,{recursive:true,force:true});console.log(log);}
});

test('malformed persisted state fails before recovery, listener or file rewrite',{timeout:15000},async()=>{
 for(const seed of [{tasks:[{id:'dup',project:'p',status:'working'},{id:'dup',project:'q',status:'queued'}],agents:{pm:{status:'working'}}},{tasks:[null]},{tasks:{}},null]){
  const home=await mkdtemp(join(tmpdir(),'ai-office-invalid-state-'));const path=join(home,'state.json'),raw=JSON.stringify(seed);
  await writeFile(path,raw);
  const child=spawn(process.execPath,['server.mjs'],{cwd:process.cwd(),env:{...process.env,OFFICE_DATA:home,PORT:'0',OFFICE_PHONE_VIEW:'0',OFFICE_N8N_AUTOMATION:'0'},stdio:['ignore','pipe','pipe']});
  let log='';child.stdout.on('data',d=>log+=d);child.stderr.on('data',d=>log+=d);
  try{const code=await new Promise((r,j)=>{const timer=setTimeout(()=>{child.kill('SIGKILL');j(Error('Invalid state did not fail closed'));},4000);child.once('error',e=>{clearTimeout(timer);j(e)});child.once('close',c=>{clearTimeout(timer);r(c)})});assert.notEqual(code,0);assert.match(log,/Invalid persisted task records or duplicate task IDs/);assert.doesNotMatch(log,/Office: http/);assert.equal(await readFile(path,'utf8'),raw);}finally{if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');await rm(home,{recursive:true,force:true});}
 }
});
