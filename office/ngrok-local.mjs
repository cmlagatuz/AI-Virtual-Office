// Explicitly launched by the Owner. No downloads, installation, firewall changes or paid upgrades.
import {readFile,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
export function validatePolicy(text){
 const m=text.replace(/\r\n/g,'\n').trim().match(/^on_http_request:\n  - actions:\n      - type: oauth\n        config:\n          provider: google\n  - expressions:\n      - "!\(actions\.ngrok\.oauth\.identity\.email in \['([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})'\]\)"\n    actions:\n      - type: deny\n        config:\n          status_code: 403$/i);
 if(!m)throw Error('Use the exact Google OAuth policy generated in the setup wizard');
 return m[1];
}
export async function runNgrok({root=fileURLToPath(new URL('../',import.meta.url)),request=fetch,launch=spawn}={}){
 if(process.platform!=='win32')throw Error('This launcher is for Windows');
 const exe=resolve(root,'ngrok.exe'),policy=resolve(root,'policy.yml');
 if(!(await stat(exe).catch(()=>null))?.isFile())throw Error('Download the standalone ngrok.exe from https://ngrok.com/download/windows and place it in the application root');
 const email=validatePolicy(await readFile(policy,'utf8'));
 const response=await request('http://127.0.0.1:5174/',{redirect:'error',signal:AbortSignal.timeout(3000)}).catch(()=>null);
 if(response?.status!==401||!response.headers.get('www-authenticate')?.startsWith('Basic realm="AI Virtual Office private viewer"'))throw Error('Start the phone viewer first and verify that port 5174 requires the office password');
 console.log('Starting a public HTTPS endpoint restricted by Google OAuth and the office viewer password.');
 console.log('Allowed Google account: '+email+'; viewer only, port 5174. Keep the terminal open. Ctrl+C stops ngrok.');
 const child=launch(exe,['http','127.0.0.1:5174','--traffic-policy-file',policy,'--inspect=false'],{cwd:root,shell:false,stdio:'inherit'});
 await new Promise((done,fail)=>{child.once('error',fail);child.once('exit',(code,signal)=>{if(code===0||signal==='SIGINT')done();else fail(Error('ngrok exited. Check its message and account setup.'));})});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))runNgrok().catch(e=>{console.error(e.message);process.exitCode=1;});
