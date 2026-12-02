import {open,readFile,writeFile,lstat,realpath,unlink,link,mkdir} from 'node:fs/promises';
import {readFileSync,unlinkSync,lstatSync} from 'node:fs';
import {createHash,randomBytes} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {hostname} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {parseEnv} from 'node:util';

const office=await realpath(fileURLToPath(new URL('.',import.meta.url)));
const path=join(office,'.env');
const token=()=>randomBytes(32).toString('hex');
const hash=value=>createHash('sha256').update(value).digest('hex');
const marker=join(office,'node_modules','.office-install-fingerprint');
const guardPath=join(office,'.office-operation.lock');
const ciArgs=['ci','--ignore-scripts','--no-audit','--no-fund','--engine-strict','--include=dev','--include=optional'];
class SetupError extends Error {}
function fail(message){throw new SetupError(message)}
function npm(args,quiet=false){
  const options={cwd:office,stdio:quiet?'pipe':'inherit',encoding:'utf8',windowsHide:true};
  // Only fixed argument lists reach the Windows command shell.
  const result=process.platform==='win32'
    ? spawnSync('npm.cmd '+args.join(' '),{...options,shell:true})
    : spawnSync('npm',args,options);
  if(result.error)fail('Unable to run npm. Install Node.js 24 LTS with npm.');
  return result;
}
async function readOptional(file){
  try{return await readFile(file,'utf8');}catch(e){if(e.code==='ENOENT')return null;throw e;}
}
async function checkModulesDirectory(){
  try{
    const info=await lstat(join(office,'node_modules'));
    if(!info.isDirectory()||info.isSymbolicLink())fail('Refusing to install into a linked or non-directory node_modules.');
  }catch(e){if(e.code!=='ENOENT')throw e;}
}
async function installedVersionsMatch(manifest,lock){
  for(const name of Object.keys(manifest.dependencies??{})){
    try{
      const actual=JSON.parse(await readFile(join(office,'node_modules',name,'package.json'),'utf8'));
      if(actual.version!==lock.packages['node_modules/'+name]?.version)return false;
    }catch(e){if(e.code==='ENOENT'||e instanceof SyntaxError)return false;throw e;}
  }
  return true;
}
async function acquire(mode){
  const identity={version:1,pid:process.pid,host:hostname(),mode,started:new Date().toISOString(),nonce:token()};
  let guard;
  try{guard=await open(guardPath,'wx',0o600);}
  catch(e){
    if(e.code!=='EEXIST')throw e;
    let detail='metadata unavailable or incomplete';
    try{
      const info=await lstat(guardPath);
      if(info.isFile()&&!info.isSymbolicLink()&&info.size<=4096){
        const m=JSON.parse(await readFile(guardPath,'utf8'));
        if(m.version===1&&Number.isSafeInteger(m.pid)&&m.pid>0&&['runtime','maintenance','configuration'].includes(m.mode)&&typeof m.started==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(m.started)){
          let status='process state unknown (different host)';
          if(m.host===hostname()){
            try{process.kill(m.pid,0);status='PID exists; may be active or reused';}
            catch(e){status=e.code==='ESRCH'?'PID not found; child processes may still exist':'PID state unknown';}
          }
          detail=m.mode+', PID '+m.pid+', since '+m.started+'; '+status;
        }
      }
    }catch{}
    fail('Office operation reserved ('+detail+'). Stop the office normally and confirm no office or npm process is active before manually removing '+guardPath+'. Never remove an active or unknown reservation.');
  }
  // On interruption before metadata is complete the exclusive file remains, fail closed.
  try{await guard.writeFile(JSON.stringify(identity)+'\n');await guard.sync();}finally{await guard.close();}
  return ()=>{
    try{
      const info=lstatSync(guardPath);
      if(info.isFile()&&!info.isSymbolicLink()&&info.size<=4096&&JSON.parse(readFileSync(guardPath,'utf8')).nonce===identity.nonce)unlinkSync(guardPath);
    }catch(e){if(e.code!=='ENOENT')console.error('Office reservation could not be safely released; use documented manual recovery.');}
  };
}
async function install(){
  const [major,minor]=process.versions.node.split('.').map(Number);
  if(!((major===22&&minor>=16)||major===24))fail('Installer policy: Node 22.16+ within 22.x or Node 24.x. See the exact tested matrix.');
  const npmVersion=npm(['--version'],true);
  if(npmVersion.status!==0||!/^(10|11)\.\d+\.\d+\s*$/.test(npmVersion.stdout??''))fail('Installer policy requires npm 10 or 11.');
  const manifestText=await readFile(join(office,'package.json'),'utf8');
  const lockText=await readOptional(join(office,'package-lock.json'));
  if(lockText===null)fail('Committed package-lock.json is missing. Extract a complete qualified source archive; no unlocked install was attempted.');
  const manifest=JSON.parse(manifestText),lock=JSON.parse(lockText),root=lock.packages?.[''];
  const deps=manifest.dependencies??{},lockedDeps=root?.dependencies??{};
  if(lock.lockfileVersion!==3||root?.name!==manifest.name||root?.version!==manifest.version||
    Object.keys(deps).length!==Object.keys(lockedDeps).length||
    Object.keys(deps).some(name=>deps[name]!==lockedDeps[name]||!lock.packages['node_modules/'+name]?.version)){
    fail('Lockfile does not match package.json. Obtain a qualified source archive; do not regenerate dependencies locally.');
  }
  const fingerprint=hash(JSON.stringify([manifestText,lockText,process.platform,process.arch,process.versions.node,npmVersion.stdout.trim()]));
  await checkModulesDirectory();
  if((await readOptional(marker))?.trim()===fingerprint&&await installedVersionsMatch(manifest,lock)&&npm(['ls','--all','--silent','--include=dev','--include=optional'],true).status===0){
    console.log('Existing locked AI Virtual Office dependencies verified; no reinstall required.');
    return;
  }
  try{await unlink(marker);}catch(e){if(e.code!=='ENOENT')throw e;}
  console.log('Installing AI Virtual Office dependencies from the committed lockfile only...');
  if(npm(ciArgs).status!==0)fail('Locked npm ci failed. Check the network and npm error above; existing local configuration and data were not changed.');
  if(!await installedVersionsMatch(manifest,lock)||npm(['ls','--all','--silent','--include=dev','--include=optional'],true).status!==0)fail('Installed dependency tree verification failed.');
  await mkdir(join(office,'node_modules'),{recursive:true});
  await writeFile(marker,fingerprint+'\n',{mode:0o600});
  console.log('Locked dependency installation completed.');
}
const keys=['OFFICE_OWNER_TOKEN','OFFICE_RUNNER_TOKEN','OFFICE_AGENT_EVENT_TOKEN'];
const validBearer=v=>typeof v==='string'&&/^[A-Za-z0-9._~+\/=-]{32,512}$/.test(v);
const validFileToken=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
async function readCredential(file,label){
  try{
    const info=await lstat(file);
    if(!info.isFile()||info.isSymbolicLink()||info.size>65536)fail(label+' must be a regular local file of reasonable size; repair privately.');
    return await readFile(file,'utf8');
  }catch(e){if(e.code==='ENOENT')return null;throw e;}
}
function validate(values,viewer,automation,context){
  for(const k of keys.slice(0,2))if(!validBearer(values[k]))fail(context+': '+k+' missing or invalid; require 32–512 ASCII token characters (letters, digits, . _ ~ + / = -). Repair privately; no values displayed.');
  if(values[keys[2]]&&!validBearer(values[keys[2]]))fail(context+': optional agent-event token invalid; repair privately.');
  const credentials=[values[keys[0]],values[keys[1]],values[keys[2]],viewer,automation].filter(Boolean);
  if(new Set(credentials).size!==credentials.length)fail(context+': credentials must be distinct. Repair privately; no values displayed.');
}
async function configPlan(){
  const raw=await readCredential(path,'.env');
  const viewerPath=join(office,'.viewer-token'),autoPath=join(office,'.automation-token');
  const vr=await readCredential(viewerPath,'viewer token'),ar=await readCredential(autoPath,'automation token');
  const viewer=vr===null?null:vr.trim(),automation=ar===null?null:ar.trim();
  if(vr!==null&&!validFileToken(viewer))fail('Existing .viewer-token is malformed; restore or repair privately; no overwrite.');
  if(ar!==null&&!validFileToken(automation))fail('Existing .automation-token is malformed; restore or repair privately; no overwrite.');
  let fileValues;
  if(raw!==null){
    try{fileValues=parseEnv(raw);}catch{fail('Existing .env cannot be parsed; restore or repair privately.');}
    for(const k of keys){
      // Reject repeated assignments even if Node would choose the last.
      if(raw.split(/\r?\n/).filter(line=>new RegExp('^\\s*(?:export\\s+)?'+k+'\\s*=').test(line)).length>1)fail('Existing .env has duplicate '+k+' assignments; repair privately.');
    }
    validate(fileValues,viewer,automation,'Existing .env');
  }else{
    fileValues={OFFICE_OWNER_TOKEN:process.env.OFFICE_OWNER_TOKEN??token(),OFFICE_RUNNER_TOKEN:process.env.OFFICE_RUNNER_TOKEN??token()};
  }
  const effective=Object.fromEntries(keys.map(k=>[k,process.env[k]??fileValues[k]]));
  validate(fileValues,viewer,automation,'Local credential files');
  validate(effective,viewer,automation,'Effective environment');
  const enabled=(process.env.OFFICE_PHONE_VIEW??fileValues.OFFICE_PHONE_VIEW)==='1';
  const nextViewer=viewer??(enabled?token():null),nextAuto=automation??token();
  validate(fileValues,nextViewer,nextAuto,'Prepared credential files');
  validate(effective,nextViewer,nextAuto,'Prepared effective environment');
  const creates=[];
  if(raw===null)creates.push([path,'OFFICE_OWNER_TOKEN='+JSON.stringify(fileValues.OFFICE_OWNER_TOKEN)+'\nOFFICE_RUNNER_TOKEN='+JSON.stringify(fileValues.OFFICE_RUNNER_TOKEN)+'\nOFFICE_N8N_PORT=5678\nOFFICE_N8N_CONTAINER=auto\nOFFICE_LOCAL_INFERENCE=0\nPORT=5173\n','local .env']);
  if(vr===null&&nextViewer)creates.push([viewerPath,nextViewer+'\n','private viewer token']);
  if(ar===null)creates.push([autoPath,nextAuto+'\n','private automation token']);
  return creates;
}
async function createExclusive(target,content,label){
  // Same-directory private staging, fsync, atomic no-replace hard link.
  // Unsupported filesystems fail closed; never fall back to a partial target write.
  const stage=join(office,'.office-credential-stage-'+token());
  let file;
  try{
    file=await open(stage,'wx',0o600);
    try{await file.writeFile(content,'utf8');await file.sync();}finally{await file.close();}
    await link(stage,target);
    console.log('Created '+label+'; open privately if needed.');
  }catch(e){
    if(e.code==='EEXIST')fail('Credential target already exists; no overwrite. Retry after inspecting existing files privately.');
    fail('Exclusive credential creation failed ('+(typeof e.code==='string'&&/^[A-Z0-9_]+$/.test(e.code)?e.code:'unknown')+'). Use a local filesystem supporting hard links, such as NTFS; preserve existing files.');
  }finally{if(file)try{await unlink(stage);}catch(e){if(e.code!=='ENOENT')console.error('Private staging file cleanup failed; see recovery instructions.');}}
}
let release;
try{
  const args=process.argv.slice(2);
  if(args.length>1||(args.length===1&&!['--install','--start'].includes(args[0])))fail('Usage: node prepare-local.mjs [--install|--start]');
  const mode=args[0]==='--start'?'runtime':args[0]==='--install'?'maintenance':'configuration';
  release=await acquire(mode);
  const creates=await configPlan();
  if(mode!=='configuration')await install();
  for(const [target,content,label] of creates)await createExclusive(target,content,label);
  if(!creates.length)console.log('Existing credential files validated and preserved.');
  if(mode==='runtime'){
    process.chdir(office);
    process.loadEnvFile(path);
    // Keep the reservation in the actual serving process, not a parent that could die first.
    process.once('exit',release);
    process.once('SIGINT',()=>process.exit(130));
    process.once('SIGTERM',()=>process.exit(143));
    try{await import(pathToFileURL(join(office,'server.mjs')).href);}
    catch{console.error('Office runtime startup failed. Check local configuration and port availability.');process.exit(1);}
    // Exit handler owns release for the rest of the runtime lifetime.
    release=undefined;
  }
}catch(e){console.error(e instanceof SetupError?e.message:'Office preparation failed ('+(typeof e.code==='string'&&/^[A-Z0-9_]+$/.test(e.code)?e.code:'unexpected error')+'); inspect local configuration privately.');process.exitCode=1;}
finally{if(release)release();}
