import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,copyFile,writeFile,readFile,rm,mkdir,stat,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
const own='a'.repeat(64),runner='b'.repeat(64),viewer='c'.repeat(64),automation='d'.repeat(64);
const envText='OFFICE_OWNER_TOKEN='+own+'\nOFFICE_RUNNER_TOKEN='+runner+'\n';
const env={...process.env};for(const k of Object.keys(env))if(k.startsWith('OFFICE_')||k==='PORT')delete env[k];
async function fixture(t){
  const dir=await mkdtemp(join(tmpdir(),'aivo-prepare-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  await copyFile(new URL('./prepare-local.mjs',import.meta.url),join(dir,'prepare-local.mjs'));
  return dir;
}
const invoke=(dir,args=[],extra={})=>spawnSync(process.execPath,[join(dir,'prepare-local.mjs'),...args],{cwd:dir,env:{...env,...extra},encoding:'utf8',timeout:30000,windowsHide:true});
const output=r=>r.stdout+r.stderr;
const read=(dir,p)=>readFile(join(dir,p),'utf8');
async function exists(dir,p){try{await stat(join(dir,p));return true;}catch(e){if(e.code==='ENOENT')return false;throw e;}}
async function config(dir,body=envText,v=viewer+'\n',a=automation+'\n'){
  await writeFile(join(dir,'.env'),body);
  await writeFile(join(dir,'.viewer-token'),v);
  await writeFile(join(dir,'.automation-token'),a);
}
test('first preparation creates complete distinct credentials; reuse preserves all bytes',async t=>{
  const d=await fixture(t);let r=invoke(d,[],{OFFICE_PHONE_VIEW:'1'});assert.equal(r.status,0,output(r));
  const paths=['.env','.viewer-token','.automation-token'];const before=await Promise.all(paths.map(p=>read(d,p)));
  const values=[...before[0].matchAll(/OFFICE_(?:OWNER|RUNNER)_TOKEN="([a-f0-9]{64})"/g)].map(m=>m[1]).concat(before.slice(1).map(x=>x.trim()));
  assert.equal(values.length,4);assert.equal(new Set(values).size,4);
  r=invoke(d,[],{OFFICE_PHONE_VIEW:'1'});assert.equal(r.status,0,output(r));assert.deepEqual(await Promise.all(paths.map(p=>read(d,p))),before);
  assert.equal(await exists(d,'.office-operation.lock'),false);
});
test('partial, blank, duplicate, short and colliding credentials fail without overwrite or secret output',async t=>{
  for(const [body,v,a] of [['OFFICE_OWNER_TOKEN=\n',viewer,automation],[envText,'',automation],[envText,viewer,''],[envText+'OFFICE_OWNER_TOKEN='+own+'\n',viewer,automation],['OFFICE_OWNER_TOKEN=short\nOFFICE_RUNNER_TOKEN='+runner+'\n',viewer,automation],[envText,own,automation],[envText,viewer,runner],['OFFICE_OWNER_TOKEN='+own+'\nOFFICE_RUNNER_TOKEN='+own+'\n',viewer,automation]]){
    const d=await fixture(t);await config(d,body,v,a);const r=invoke(d);
    assert.equal(r.status,1,output(r));for(const secret of [own,runner,viewer,automation])assert.ok(!output(r).includes(secret));
    assert.equal(await read(d,'.env'),body);assert.equal(await read(d,'.viewer-token'),v);assert.equal(await read(d,'.automation-token'),a);assert.equal(await exists(d,'.office-operation.lock'),false);
  }
});
test('effective credential override collision and missing required file values fail closed',async t=>{
  const d=await fixture(t);await config(d);let r=invoke(d,[],{OFFICE_OWNER_TOKEN:runner});assert.equal(r.status,1,output(r));assert.ok(!output(r).includes(runner));
  await writeFile(join(d,'.env'),'OFFICE_RUNNER_TOKEN='+runner+'\n');r=invoke(d,[],{OFFICE_OWNER_TOKEN:own});assert.equal(r.status,1,output(r));
});
test('valid existing credentials and interrupted staging are preserved; absent optional files recover',async t=>{
  const d=await fixture(t);await writeFile(join(d,'.env'),envText);await writeFile(join(d,'.office-credential-stage-interrupted'),'synthetic interrupted data');
  const r=invoke(d,[],{OFFICE_PHONE_VIEW:'1'});assert.equal(r.status,0,output(r));assert.equal(await read(d,'.env'),envText);assert.equal(await read(d,'.office-credential-stage-interrupted'),'synthetic interrupted data');assert.match(await read(d,'.viewer-token'),/^[a-f0-9]{64}\n$/);assert.match(await read(d,'.automation-token'),/^[a-f0-9]{64}\n$/);
});
test('stable reservation rejects different temporary roots and malformed stale metadata; manual recovery only',async t=>{
  const d=await fixture(t),ta=join(d,'tmp-a'),tb=join(d,'tmp-b');await mkdir(ta);await mkdir(tb);
  const guard=join(d,'.office-operation.lock');await writeFile(guard,'partial');
  for(const root of [ta,tb]){const r=invoke(d,[],{TEMP:root,TMP:root,TMPDIR:root});assert.equal(r.status,1,output(r));assert.match(output(r),/operation reserved/);assert.equal(await read(d,'.office-operation.lock'),'partial');}
  assert.equal(await exists(d,'.env'),false);await rm(guard);assert.equal(invoke(d).status,0);
});
test('failed locked preparation releases reservation without creating or changing configuration',async t=>{
  const d=await fixture(t);await config(d);await writeFile(join(d,'package.json'),JSON.stringify({name:'fixture',version:'1.0.0'}));
  const r=invoke(d,['--install']);assert.equal(r.status,1,output(r));assert.match(output(r),/package-lock.json is missing/);assert.equal(await read(d,'.env'),envText);assert.equal(await exists(d,'.office-operation.lock'),false);
});
test('actual long-lived runtime wrapper holds same reservation across temp roots and aliases, blocks install and configuration, and recovers after stop',{timeout:90000},async t=>{
  const d=await fixture(t);const pkg={name:'aivo-test-fixture',version:'1.0.0',private:true};
  await writeFile(join(d,'package.json'),JSON.stringify(pkg));await writeFile(join(d,'package-lock.json'),JSON.stringify({name:pkg.name,version:pkg.version,lockfileVersion:3,requires:true,packages:{'':{name:pkg.name,version:pkg.version}}}));
  await writeFile(join(d,'server.mjs'),"import {writeFileSync} from 'node:fs';writeFileSync('runtime-ready','ready');setInterval(()=>{},1000);");
  const ta=join(d,'tmp-a'),tb=join(d,'tmp-b');await mkdir(ta);await mkdir(tb);
  const alias=join(tb,'alias');await symlink(d,alias,process.platform==='win32'?'junction':'dir');
  const child=spawn(process.execPath,[join(d,'prepare-local.mjs'),'--start'],{cwd:d,env:{...env,TMP:ta,TEMP:ta,TMPDIR:ta},stdio:['ignore','pipe','pipe'],windowsHide:true});
  let log='';child.stdout.on('data',x=>log+=x);child.stderr.on('data',x=>log+=x);
  const stopped=new Promise(resolve=>child.once('exit',resolve));
  try{
    for(let i=0;i<300&&!await exists(d,'runtime-ready');i++){assert.equal(child.exitCode,null,log);await delay(100);}
    assert.ok(await exists(d,'runtime-ready'),log);
    const before=await read(d,'.office-operation.lock');assert.equal(JSON.parse(before).pid,child.pid);assert.equal(JSON.parse(before).mode,'runtime');
    for(const args of [[],['--install'],['--start']]){
      const r=invoke(d,args,{TEMP:tb,TMP:tb,TMPDIR:tb});assert.equal(r.status,1,output(r));assert.match(output(r),/operation reserved/);assert.equal(await read(d,'.office-operation.lock'),before);
    }
    const viaAlias=invoke(alias,['--install'],{TEMP:tb,TMP:tb,TMPDIR:tb});assert.equal(viaAlias.status,1,output(viaAlias));assert.match(output(viaAlias),/operation reserved/);
    assert.equal(child.exitCode,null);assert.equal(await read(d,'runtime-ready'),'ready');
  }finally{child.kill('SIGTERM');await stopped;await rm(alias,{force:true});}
  // Windows may terminate the process without JS exit handlers. Never delete a live or unknown guard.
  if(await exists(d,'.office-operation.lock')){
    assert.equal(process.platform,'win32');const r=invoke(d);assert.equal(r.status,1,output(r));await rm(join(d,'.office-operation.lock'));
  }
  const r=invoke(d);assert.equal(r.status,0,output(r));assert.equal(await exists(d,'.office-operation.lock'),false);
});
