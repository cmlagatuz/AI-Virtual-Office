// Read-only project checks and optional local inference. Never executes model output.
import {stat} from 'node:fs/promises';
export async function projectMetadata(p,{request=fetch,checkDirectory=stat,token=process.env.OFFICE_GITHUB_READ_TOKEN}={}){
 if(p.type==='local'){if(!(await checkDirectory(p.source)).isDirectory())throw Error('Registered directory unavailable');return {kind:'local',name:p.name,accessible:true};}
 const u=new URL(p.source);if(u.origin!=='https://github.com'||u.username||u.password||u.search||u.hash||!/^\/[\w.-]+\/[\w.-]+\/?$/.test(u.pathname))throw Error('Invalid repository source');
 const path=u.pathname.replace(/\/$/,'');const r=await request('https://api.github.com/repos'+path,{headers:{Accept:'application/vnd.github+json','User-Agent':'AI-Virtual-Office',...(token?{Authorization:'Bearer '+token}:{})},redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw Error('GitHub repository check returned HTTP '+r.status);
 const j=await r.json();if(typeof j.full_name!=='string'||typeof j.default_branch!=='string'||typeof j.private!=='boolean')throw Error('Unexpected GitHub metadata');
 return {kind:'github',name:j.full_name,branch:j.default_branch,private:j.private,accessible:true};
}
export async function localModel(model,{request=fetch,enabled=process.env.OFFICE_LOCAL_INFERENCE==='1'}={}){
 if(!enabled)throw Error('Local inference disabled. Configure OFFICE_LOCAL_INFERENCE=1 only after disabling Ollama cloud access.');
 if(typeof model!=='string'||/cloud|remote/i.test(model))throw Error('Only installed local models allowed');
 const r=await request('http://127.0.0.1:11434/api/tags',{redirect:'error',signal:AbortSignal.timeout(5000)});
 if(!r.ok)throw Error('Ollama model check failed');const j=await r.json();const m=j.models?.find(x=>(x.name===model||x.model===model)&&!x.remote_host&&!x.remote_model&&typeof x.size==='number'&&x.size>0);
 if(!m)throw Error('Exact local model not installed');return m.name||m.model;
}
export async function inferLocal({model,title,role,metadata},{request=fetch,enabled=process.env.OFFICE_LOCAL_INFERENCE==='1',signal}={}){
 const verified=await localModel(model,{request,enabled});
 const prompt='Role: '+role+'\nRead-only project metadata: '+JSON.stringify(metadata)+'\nOwner directive: '+title+'\nProvide a bounded analysis or plan. You cannot read repository files, run tools or modify code. Do not claim to have done so.';
 const r=await request('http://127.0.0.1:11434/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:verified,prompt,stream:false,options:{num_predict:512,num_ctx:2048}}),redirect:'error',signal:signal||AbortSignal.timeout(90000)});
 if(!r.ok)throw Error('Local inference failed: HTTP '+r.status);const j=await r.json();if(j.done!==true||j.model!==verified||typeof j.response!=='string'||!j.response.trim()||j.response.length>16000)throw Error('Invalid or incomplete local model response');return {kind:'local_model_text',model:verified,text:j.response,scope:'metadata-only; no repository edits',at:new Date().toISOString()};
}
