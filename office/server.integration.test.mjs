import test from 'node:test';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {createServer} from 'node:net';import {setTimeout as delay} from 'node:timers/promises';
test('actual Fastify local office starts, gates credentials and records only Owner decisions', {timeout:30000},async()=>{
 const home=await mkdtemp(join(tmpdir(),'ai-office-http-')),owner='o'.repeat(64),runner='r'.repeat(64);
 const socket=createServer();await new Promise((r,j)=>{socket.once('error',j);socket.listen(0,'127.0.0.1',r)});const port=socket.address().port;await new Promise((r,j)=>socket.close(e=>e?j(e):r()));console.log('Reserved test port '+port);
 const task=(id,project,status='review')=>({id,project,agent:'pm',title:'Synthetic CI task',status,result:{kind:'local_model_text',text:'Synthetic evidence'},createdAt:new Date().toISOString()});
 const seed={projects:[{id:'p',name:'CI project',type:'github',source:'https://github.com/owner/repo'}],teams:{p:{pm:{provider:'ChatGPT',model:'fixture'}}},verifiedProjects:{p:true},agents:{},tasks:[task('a','p'),task('b','p'),task('c','p','queued'),task('d','other')]};await writeFile(join(home,'state.json'),JSON.stringify(seed));
 const child=spawn(process.execPath,['server.mjs'],{cwd:process.cwd(),env:{...process.env,OFFICE_DATA:home,PORT:String(port),OFFICE_OWNER_TOKEN:owner,OFFICE_RUNNER_TOKEN:runner,OFFICE_PHONE_VIEW:'0',OFFICE_N8N_AUTOMATION:'0'},stdio:['ignore','pipe','pipe']});let log='';child.stdout.on('data',d=>log+=d);child.stderr.on('data',d=>log+=d);
 const url='http://127.0.0.1:'+port,request=(u,o={})=>fetch(u,{...o,signal:AbortSignal.timeout(2500),headers:{...o.headers,Connection:'close'}}),post=(path,data,token)=>request(url+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)});
 try{let up=false;for(let i=0;i<30;i++){if(child.exitCode!==null)throw Error(log);try{if((await request(url+'/api/state')).ok){up=true;break}}catch{}await delay(100)}assert.ok(up,log);console.log('Server responding');
 const html=await (await request(url)).text();assert.ok(html.includes('Approve All'));assert.ok(html.includes('Reject All'));assert.ok(html.includes('data-select-approval'));
 console.log('Office HTML verified');const setup=await (await request(url+'/setup')).text();assert.ok(setup.includes('Reveal viewer password'));assert.ok(setup.includes('Download n8n automation workflow JSON'));assert.ok(setup.includes('portable ngrok'));
 console.log('Setup HTML verified');assert.equal((await post('/api/local-credential',{kind:'runner'})).status,401);const cred=await post('/api/local-credential',{kind:'runner'},owner);assert.equal(cred.status,200);assert.equal(cred.headers.get('cache-control'),'no-store');assert.equal((await cred.json()).value,runner);
 console.log('Credential endpoint verified');const wf=await request(url+'/api/automation-workflow');assert.equal(wf.status,200);assert.match(wf.headers.get('content-disposition'),/ai-office-automation.json/);assert.equal((await wf.json()).active,false);
 console.log('Workflow download verified');const body={project:'p',tasks:['a','b'],decision:'approve'};assert.equal((await post('/api/decisions',body,runner)).status,401);
 assert.equal((await post('/api/decisions',{...body,tasks:['a','c']},owner)).status,409);
 assert.equal(JSON.parse(await readFile(join(home,'state.json'),'utf8')).tasks[0].status,'review');
 assert.equal((await post('/api/decisions',body,owner)).status,200);
 assert.deepEqual(JSON.parse(await readFile(join(home,'state.json'),'utf8')).tasks.map(t=>t.status),['approved','approved','queued','review']);
 assert.equal((await post('/api/decisions',body,owner)).status,409);
 assert.equal((await request(url+'/.env')).status,404);
 }finally{child.kill('SIGKILL');await Promise.race([new Promise(r=>{if(child.exitCode!==null||child.signalCode!==null)r();else child.once('exit',r)}),delay(2000)]);child.stdout.destroy();child.stderr.destroy();child.unref();await rm(home,{recursive:true,force:true});console.log(log);}
});
