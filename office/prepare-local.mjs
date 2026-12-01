import {open,readFile,writeFile,lstat,realpath,unlink} from 'node:fs/promises';
import {createHash,randomBytes} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const office=fileURLToPath(new URL('.',import.meta.url));
const path=new URL('./.env',import.meta.url);
const token=()=>randomBytes(32).toString('hex');
const hash=value=>createHash('sha256').update(value).digest('hex');
const marker=join(office,'node_modules','.office-install-fingerprint');
const ciArgs=['ci','--ignore-scripts','--no-audit','--no-fund','--engine-strict','--include=dev','--include=optional'];
// Only fixed argument lists below reach the Windows command shell. No task, user or project input.
function npm(args,quiet=false){
  const options={cwd:office,stdio:quiet?'pipe':'inherit',encoding:'utf8',windowsHide:true};
  const result=process.platform==='win32'
    ? spawnSync('npm.cmd '+args.join(' '),{...options,shell:true})
    : spawnSync('npm',args,options);
  if(result.error)throw new Error('Unable to run npm. Install Node.js 24 LTS with npm.');
  return result;
}
async function readOptional(file){
  try{return await readFile(file,'utf8');}catch(e){if(e.code==='ENOENT')return null;throw e;}
}
async function checkModulesDirectory(){
  try{
    const info=await lstat(join(office,'node_modules'));
    if(!info.isDirectory()||info.isSymbolicLink())throw new Error('Refusing to install into a linked or non-directory node_modules. Use a normal local application directory.');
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
async function install(){
  const [major,minor]=process.versions.node.split('.').map(Number);
  if(!((major===22&&minor>=12)||major===24))throw new Error('Use Node.js 24 LTS or Node.js 22.12+ in the 22.x line.');
  const npmVersion=npm(['--version'],true);
  if(npmVersion.status!==0||!/^(10|11)\.\d+\.\d+\s*$/.test(npmVersion.stdout??''))throw new Error('npm 10 or 11 is required. Install Node.js 24 LTS with its bundled npm.');
  const manifestText=await readFile(join(office,'package.json'),'utf8');
  const lockText=await readOptional(join(office,'package-lock.json'));
  if(lockText===null)throw new Error('Committed package-lock.json is missing. Extract a complete qualified source archive; no unlocked install was attempted.');
  const manifest=JSON.parse(manifestText),lock=JSON.parse(lockText),root=lock.packages?.[''];
  const deps=manifest.dependencies??{},lockedDeps=root?.dependencies??{};
  if(lock.lockfileVersion!==3||root?.name!==manifest.name||root?.version!==manifest.version||
    Object.keys(deps).length!==Object.keys(lockedDeps).length||
    Object.keys(deps).some(name=>deps[name]!==lockedDeps[name]||!lock.packages['node_modules/'+name]?.version)){
    throw new Error('Lockfile does not match package.json. Obtain a qualified source archive; do not regenerate dependencies locally.');
  }
  const fingerprint=hash(JSON.stringify([manifestText,lockText,process.platform,process.arch,process.versions.node,npmVersion.stdout.trim()]));
  // Serialize installation per real application path; never lock or modify project data.
  const guardPath=join(tmpdir(),'aivo-install-'+hash(await realpath(office))+'.lock');
  let guard;
  try{guard=await open(guardPath,'wx',0o600);}
  catch(e){if(e.code==='EEXIST')throw new Error('Another installation may be running. Close other office launchers. If none is running, remove the stale temporary lock: '+guardPath);throw e;}
  try{
    await checkModulesDirectory();
    if((await readOptional(marker))?.trim()===fingerprint&&await installedVersionsMatch(manifest,lock)&&npm(['ls','--all','--silent','--include=dev','--include=optional'],true).status===0){
      console.log('Existing locked AI Virtual Office dependencies verified; no reinstall required.');
      return;
    }
    try{await unlink(marker);}catch(e){if(e.code!=='ENOENT')throw e;}
    console.log('Installing AI Virtual Office dependencies from the committed lockfile only...');
    if(npm(ciArgs).status!==0)throw new Error('Locked npm ci failed. Check the network and npm error above; existing local configuration and data were not changed.');
    if(!await installedVersionsMatch(manifest,lock)||npm(['ls','--all','--silent','--include=dev','--include=optional'],true).status!==0)throw new Error('Installed dependency tree verification failed.');
    // A successful-install marker is not a tamper-proof integrity audit.
    await writeFile(marker,fingerprint+'\n',{mode:0o600});
    console.log('Locked dependency installation completed.');
  }finally{await guard.close();await unlink(guardPath);}
}
async function prepareConfiguration(){
  try{await writeFile(path,'OFFICE_OWNER_TOKEN='+token()+'\nOFFICE_RUNNER_TOKEN='+token()+'\nOFFICE_N8N_PORT=5678\nOFFICE_N8N_CONTAINER=auto\nOFFICE_LOCAL_INFERENCE=0\nPORT=5173\n',{flag:'wx',mode:0o600});console.log('Created local office/.env. Open it privately to copy the Owner and runner tokens for setup.');}catch(e){if(e.code!=='EEXIST')throw e;console.log('Existing office/.env preserved.');}
  if(process.env.OFFICE_PHONE_VIEW==='1'){try{await writeFile(new URL('./.viewer-token',import.meta.url),token()+'\n',{flag:'wx',mode:0o600});console.log('Created private office/.viewer-token. Open privately in Notepad for phone login.');}catch(e){if(e.code!=='EEXIST')throw e;console.log('Existing phone viewer token preserved.');}}
  try{await writeFile(new URL('./.automation-token',import.meta.url),token()+'\n',{flag:'wx',mode:0o600});}catch(e){if(e.code!=='EEXIST')throw e;}
}
try{
  const args=process.argv.slice(2);
  if(args.length===1&&args[0]==='--install')await install();
  else if(args.length)throw new Error('Usage: node prepare-local.mjs [--install]');
  await prepareConfiguration();
}catch(e){console.error(e.message);process.exitCode=1;}
