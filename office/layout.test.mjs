import test from 'node:test';
import assert from 'node:assert/strict';
import {W,H,stations,rest,objects,seats,pathfind} from './layout.mjs';
for(let i=0;i<stations.length;i++)for(const [from,to] of [[seats[i],rest[i]],[rest[i],seats[i]]])test(stations[i][0]+' '+from+' to '+to,()=>{const p=pathfind(from,to);assert.ok(p);assert.deepEqual(p[0],from);assert.deepEqual(p.at(-1),to);for(let j=0;j<p.length;j++){const [x,y]=p[j];assert.ok(x>=0&&x<W&&y>=0&&y<H);assert.ok(!objects.some(o=>o.kind!=='rug'&&x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.h));if(j)assert.equal(Math.abs(x-p[j-1][0])+Math.abs(y-p[j-1][1]),1)}});
test('invalid or blocked destinations rejected',()=>{assert.equal(pathfind([2,1],[-1,0]),null);assert.equal(pathfind([2,1],[5,1]),null)});
