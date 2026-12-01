import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(execFile);
export {initialHealth,effectiveHealth,reconcileHealth,freshAgent} from './infrastructure-state.mjs';
const validName=s=>typeof s==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(s);
const officialImage=s=>typeof s==='string'&&/^(?:(?:docker\.n8n\.io|docker\.io|registry-1\.docker\.io)\/)?n8nio\/n8n(?::[\w.-]+|@sha256:[a-f0-9]{64})?$/.test(s);
export async function probe({command=async(args)=>(await run('docker',args,{timeout:3000,windowsHide:true,maxBuffer:64*1024})).stdout.trim(),request=fetch,container=process.env.OFFICE_N8N_CONTAINER||'auto',port=Number(process.env.OFFICE_N8N_PORT||5678)}={}){
 const h={docker:'offline',n8n:'unconfirmed',dockerInstalled:null,n8nInstalled:null,container:null,port:null,ready:false,reason:'Docker Engine unavailable'};
 const validPort=Number.isInteger(port)&&port>0&&port<=65535;
 if(validPort)h.port=port;
 try{await command(['info','--format','{{.ServerVersion}}']);h.docker='online';h.dockerInstalled=true;}catch{
  try{await command(['--version']);h.dockerInstalled=true;}catch{h.dockerInstalled=false;}
  if(validPort){try{const response=await request('http://127.0.0.1:'+port+'/healthz/readiness',{signal:AbortSignal.timeout(2500),redirect:'error'});h.n8n=response.status===200?'reachable':'unconfirmed';}catch{h.n8n='offline';}}
  h.reason=h.dockerInstalled?'Docker is installed but its engine is unavailable. Start Docker Desktop.':'Docker CLI not detected. Install Docker Desktop or check PATH.';
  return h;
 }
 if(!validPort||!(container==='auto'||validName(container))){h.reason='Invalid n8n container or port configuration';return h;}
 let names=[];
 if(container!=='auto')names=[container];
 else{
  try{const listing=await command(['ps','-a','--format','{{json .}}']);for(const line of listing.split(/\r?\n/).filter(Boolean)){const row=JSON.parse(line);if(officialImage(row.Image)&&validName(row.Names))names.push(row.Names);}}
  catch{h.reason='Unable to discover existing n8n containers';return h;}
  names=[...new Set(names)].sort((a,b)=>Number(b==='ai-office-n8n')-Number(a==='ai-office-n8n')||a.localeCompare(b));
 }
 h.n8nInstalled=container==='auto'?names.length>0:null;h.n8n='offline';
 h.reason=names.length?'Existing n8n container is stopped or not mapped to the configured local port.':'No standard n8n container detected. Check existing installations before installing.';
 for(const name of names){
  try{
   const running=await command(['inspect','--type','container','--format','{{.State.Running}}',name]);
   h.n8nInstalled=true;h.container=name;
   if(running!=='true')continue;
   const mapping=await command(['port',name,'5678/tcp']);
   if(mapping.trim()!=='127.0.0.1:'+port){h.reason='Existing n8n found, but its loopback-only port mapping is not verified. Do not reinstall; check the port or binding.';continue;}
   h.reason='Existing n8n detected; waiting for database readiness.';
   const response=await request('http://127.0.0.1:'+port+'/healthz/readiness',{signal:AbortSignal.timeout(2500),redirect:'error'});
   if(response.status!==200)continue;
   return {...h,docker:'online',n8n:'online',ready:true,reason:'Existing Docker and n8n verified. Installation not required.'};
  }catch{continue;}
 }
 return h;
}
