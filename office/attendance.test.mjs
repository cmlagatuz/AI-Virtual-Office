import test from 'node:test';
import assert from 'node:assert/strict';
import {stations,rest,outside,pathfind} from './layout.mjs';
import {attendanceMode} from './infrastructure-state.mjs';
for(let i=0;i<stations.length;i++){
 const [id,x,y]=stations[i],desk=[x,y],lounge=rest[i];
 for(const [from,to] of [[outside,desk],[desk,lounge],[lounge,desk],[desk,outside],[lounge,outside]])test(id+' '+from+' → '+to,()=>{const p=pathfind(from,to);assert.ok(p);assert.deepEqual(p[0],from);assert.deepEqual(p.at(-1),to);for(let j=1;j<p.length;j++)assert.equal(Math.abs(p[j][0]-p[j-1][0])+Math.abs(p[j][1]-p[j-1][1]),1)});
}
for(const [h,c,o,expected] of [[{ready:false},true,false,'closed'],[{ready:true},true,false,'open'],[{docker:'online',n8n:'offline'},true,true,'break'],[{docker:'offline',n8n:'offline'},true,true,'closed'],[{docker:'offline',n8n:'unconfirmed'},true,true,'break'],[{ready:true},false,true,'break']])test('attendance '+JSON.stringify([h,c,o]),()=>assert.equal(attendanceMode(h,c,o),expected));
