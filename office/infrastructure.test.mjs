import test from 'node:test';
import assert from 'node:assert/strict';
import {probe,initialHealth,effectiveHealth,reconcileHealth,freshAgent} from './infrastructure.mjs';
import {entrance,stations,pathfind} from './layout.mjs';
const command=async a=>a[0]==='info'?'28.0':a[0]==='inspect'?'true':'127.0.0.1:5678';
const opts={container:'ai-office-n8n',port:5678,command,request:async()=>({status:200})};
test('Docker missing fails closed',async()=>{const h=await probe({...opts,command:async()=>{throw Error('missing')}});assert.equal(h.ready,false);assert.equal(h.docker,'offline')});
test('stopped container fails closed',async()=>{assert.equal((await probe({...opts,command:async a=>a[0]==='inspect'?'false':command(a)})).ready,false)});
test('incorrect mapping fails closed',async()=>{assert.equal((await probe({...opts,command:async a=>a[0]==='port'?'0.0.0.0:5678':command(a)})).ready,false)});
test('n8n readiness fails closed',async()=>{assert.equal((await probe({...opts,request:async()=>({status:503})})).ready,false)});
test('ready only with both dependencies',async()=>{assert.equal((await probe(opts)).ready,true)});
test('outage and stale health invalidate old telemetry',()=>{let h=reconcileHealth(initialHealth(),{ready:true,docker:'online',n8n:'online'},100);assert.equal(freshAgent({at:101},h,102),true);assert.equal(effectiveHealth(h,16000).ready,false);h=reconcileHealth(h,{ready:false},200);h=reconcileHealth(h,{ready:true},300);assert.equal(freshAgent({at:101},h,301),false);assert.equal(freshAgent({at:301},h,302),true)});
for(const [id,x,y] of stations)test('entry route '+id,()=>assert.ok(pathfind(entrance,[x,y])?.length>1));

test('existing n8n automatically discovered without reinstall',async()=>{const calls=[];const h=await probe({container:'auto',port:5678,command:async a=>{calls.push(a[0]);if(a[0]==='ps')return JSON.stringify({Names:'n8n',Image:'n8nio/n8n:latest'});return command(a)},request:async()=>({status:200})});assert.equal(h.ready,true);assert.equal(h.container,'n8n');assert.equal(h.n8nInstalled,true);assert.ok(calls.every(x=>['info','ps','inspect','port'].includes(x)));});
test('installed Docker but stopped engine is not a reinstall',async()=>{const h=await probe({container:'auto',command:async a=>{if(a[0]==='--version')return 'Docker version';throw Error('engine down')},request:async()=>{throw Error('offline')}});assert.equal(h.dockerInstalled,true);assert.equal(h.ready,false);});
test('unrelated images not discovered',async()=>{const h=await probe({container:'auto',command:async a=>a[0]==='ps'?JSON.stringify({Names:'fake',Image:'not-n8n'}):command(a),request:async()=>({status:200})});assert.equal(h.ready,false);assert.equal(h.n8nInstalled,false);});
