import {writeFile} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
const path=new URL('./.env',import.meta.url);
const token=()=>randomBytes(32).toString('hex');
try{await writeFile(path,'OFFICE_OWNER_TOKEN='+token()+'\nOFFICE_RUNNER_TOKEN='+token()+'\nOFFICE_N8N_PORT=5678\nOFFICE_N8N_CONTAINER=auto\nOFFICE_LOCAL_INFERENCE=0\nPORT=5173\n',{flag:'wx',mode:0o600});console.log('Created local office/.env. Open it privately to copy the Owner and runner tokens for setup.');}catch(e){if(e.code!=='EEXIST')throw e;console.log('Existing office/.env preserved.');}

if(process.env.OFFICE_PHONE_VIEW==='1'){try{await writeFile(new URL('./.viewer-token',import.meta.url),token()+'\n',{flag:'wx',mode:0o600});console.log('Created private office/.viewer-token. Open privately in Notepad for phone login.');}catch(e){if(e.code!=='EEXIST')throw e;console.log('Existing phone viewer token preserved.');}}

try{await writeFile(new URL('./.automation-token',import.meta.url),token()+'\n',{flag:'wx',mode:0o600});}catch(e){if(e.code!=='EEXIST')throw e;}
