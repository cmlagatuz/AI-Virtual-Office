export const MAX_AGE=15000;
export function initialHealth(){return {docker:'checking',n8n:'checking',ready:false,checkedAt:null,readySince:null,reason:'Checking local infrastructure'};}
export function effectiveHealth(h,now=Date.now()){if(h.checkedAt===null||now-h.checkedAt>MAX_AGE)return {...h,docker:'checking',n8n:'checking',ready:false,readySince:null,reason:'Infrastructure check pending or expired'};return h;}
export function reconcileHealth(previous,result,now=Date.now()){const old=effectiveHealth(previous,now);return {...result,checkedAt:now,readySince:result.ready?(old.ready?old.readySince:now):null};}
export function freshAgent(agent,health,now=Date.now()){const h=effectiveHealth(health,now);return Boolean(h.ready&&agent&&Number.isFinite(agent.at)&&agent.at>=h.readySince&&now-agent.at>=0&&now-agent.at<90000);}

// Visual attendance only. Unknown evidence is not proof of shutdown.
export function attendanceMode(h,connected,hasOpened){if(connected&&h.ready)return 'open';if(!hasOpened)return 'closed';if(connected&&h.docker==='offline'&&h.n8n==='offline')return 'closed';return 'break';}
