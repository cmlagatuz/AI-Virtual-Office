import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(execFile);
export {initialHealth,effectiveHealth,reconcileHealth,freshAgent} from './infrastructure-state.mjs';
export async function probe({command=async(args)=>(await run('docker',args,{timeout:3000,windowsHide:true,maxBuffer:64*1024})).stdout.trim(),request=fetch,container=process.env.OFFICE_N8N_CONTAINER||'ai-office-n8n',port=Number(process.env.OFFICE_N8N_PORT||5678)}={}){
 const h={docker:'offline',n8n:'unconfirmed',ready:false,reason:'Docker Engine unavailable'};
 try{await command(['info','--format','{{.ServerVersion}}']);h.docker='online';}catch{if(Number.isInteger(port)&&port>0&&port<=65535){try{const response=await request('http://127.0.0.1:'+port+'/healthz/readiness',{signal:AbortSignal.timeout(2500),redirect:'error'});h.n8n=response.status===200?'reachable':'unconfirmed';}catch{h.n8n='offline';}}return h;}
 h.n8n='offline';h.reason='n8n container unavailable';
 if(!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(container)||!Number.isInteger(port)||port<1||port>65535){h.reason='Invalid n8n container or port configuration';return h;}
 try{
  if(await command(['inspect','--type','container','--format','{{.State.Running}}',container])!=='true')return h;
  h.reason='n8n loopback port mapping not verified';
  const mapping=await command(['port',container,'5678/tcp']);
  if(mapping.trim()!=='127.0.0.1:'+port)return h;
  h.reason='n8n database readiness check failed';
  const response=await request('http://127.0.0.1:'+port+'/healthz/readiness',{signal:AbortSignal.timeout(2500),redirect:'error'});
  if(response.status!==200)return h;
  return {docker:'online',n8n:'online',ready:true,reason:'Docker and n8n verified'};
 }catch{return h;}
}
