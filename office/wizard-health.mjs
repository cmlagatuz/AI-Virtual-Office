// Skip only the initial prerequisite page, once, on verified healthy infrastructure.
export function prerequisiteView(h={},connected=true){
 if(!connected||h.docker==='checking'||h.checkedAt==null)return {ready:false,showDocker:false,showN8n:false,message:'Checking existing installation…'};
 if(h.ready&&h.docker==='online'&&h.n8n==='online')return {ready:true,showDocker:false,showN8n:false,message:'Docker and n8n are already installed and running. Installation skipped.'};
 return {ready:false,showDocker:h.dockerInstalled===false,showN8n:h.docker==='online'&&h.n8nInstalled===false,message:h.reason||'Start or check your existing services; no installation is performed automatically.'};
}
export function shouldSkipPrerequisites(view,step,alreadySkipped,userNavigated){return view.ready&&step===0&&!alreadySkipped&&!userNavigated;}
