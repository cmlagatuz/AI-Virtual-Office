import test from 'node:test';import assert from 'node:assert/strict';
import {dependencyIndex,dependencyState,validateDependencies,dependenciesReady} from './task-dependencies.mjs';
const make=(id,status='queued',extra={})=>({id,project:'p',status,...extra});
import {approvedTask as accepted} from './local-evidence.fixture.mjs';
test('legacy tasks without prerequisites are ready; pending and review are not accepted; bound local metadata approval releases dependency',()=>{const a=make('a'),b=make('b','queued',{dependsOn:['a']});for(const status of ['queued','working','review','completed']){assert.equal(dependencyState(b,dependencyIndex([{...a,status},b])),'waiting');}assert.equal(dependencyState(b,dependencyIndex([accepted('a'),b])),'ready');assert.equal(dependenciesReady([a],a),true);});
test('multiple prerequisites and transitive ancestry must all be accepted',()=>{const a=accepted('a'),b={...accepted('b'),dependsOn:['a']},c=make('c','queued',{dependsOn:['a','b']});assert.equal(dependencyState(c,dependencyIndex([a,b,c])),'ready');assert.equal(dependencyState(c,dependencyIndex([make('a'),b,c])),'waiting');});
test('invalid, missing, foreign, duplicate, self and cyclic dependencies fail closed',()=>{const a=make('a'),b=make('b','queued',{dependsOn:['a']}),f={...make('f'),project:'q'};for(const ids of [null,'a',['a','a'],['missing'],['f'],['new'],Array.from({length:21},(_,i)=>String(i))])assert.throws(()=>validateDependencies([a,b,f],'p','new',ids));assert.deepEqual(validateDependencies([a,b,f],'p','new',['b']),['b']);assert.equal(dependencyState({...a,dependsOn:['b']},dependencyIndex([{...a,dependsOn:['b']},b])),'blocked');assert.equal(dependencyState({...b,dependsOn:['f']},dependencyIndex([f,b])),'blocked');assert.equal(dependencyState({...b,dependsOn:['missing']},dependencyIndex([b])),'blocked');});
test('cancelled, rejected, blocked, unverified approved and legacy GitHub approvals do not release work',()=>{const b=make('b','queued',{dependsOn:['a']});for(const a of [make('a','cancelled'),make('a','rejected'),make('a','blocked'),make('a','approved'),{...accepted('a'),evidence:{kind:'github_pr'}}]){assert.equal(dependencyState(b,dependencyIndex([a,b])),'blocked');assert.throws(()=>validateDependencies([a,b],'p','new',['a']));}});

test('AEGIS-01: kind-only and unbound legacy local result cannot release a dependency',()=>{
 const b=make('b','queued',{dependsOn:['a']});
 const a=make('a','approved',{decision:{decision:'approve',at:'2026-12-01T00:00:00Z'},result:{kind:'local_model_text'}});
 assert.equal(dependencyState(b,dependencyIndex([a,b])),'blocked');
 assert.equal(dependencyState(b,dependencyIndex([accepted('a'),b])),'ready');
});
test('AEGIS-06: shared suffix cannot bypass longest-path limit in either adjacency order',()=>{
 const suffix=Array.from({length:60},(_,i)=>make('s'+i,'queued',{dependsOn:i===59?[]:['s'+(i+1)]}));
 const prefix=Array.from({length:60},(_,i)=>make('p'+i,'queued',{dependsOn:i===59?['s0']:['p'+(i+1)]}));
 for(const dependsOn of [['s0','p0'],['p0','s0']]){
  const root=make('root','queued',{dependsOn});assert.equal(dependencyState(root,dependencyIndex([...suffix,...prefix,root])),'blocked');
 }
});
test('longest-path boundary counts root; 100 nodes allowed, 101 blocked',()=>{
 const chain=n=>Array.from({length:n},(_,i)=>make('n'+i,'queued',{dependsOn:i===n-1?[]:['n'+(i+1)]}));
 for(const [n,expected] of [[100,'waiting'],[101,'blocked']]){const a=chain(n);assert.equal(dependencyState(a[0],dependencyIndex(a)),expected);}
});
test('distinct prerequisite budget allows 1000 but blocks 1001',()=>{
 const nodes=[];for(let i=0;i<20;i++){const groups=['g'+i+'a','g'+i+'b','g'+i+'c'];nodes.push(make('b'+i,'queued',{dependsOn:groups}));for(let j=0;j<3;j++){const leaves=Array.from({length:j===2?4:20},(_,k)=>'l'+i+'-'+j+'-'+k);nodes.push(make(groups[j],'queued',{dependsOn:leaves}),...leaves.map(x=>make(x)));}}
 // 20 branches + 60 groups + 880 leaves = 960; add 40 leaves to third groups.
 for(let i=0;i<20;i++){const g=nodes.find(x=>x.id==='g'+i+'c');for(let j=0;j<2;j++){const id='extra'+i+'-'+j;g.dependsOn.push(id);nodes.push(make(id));}}
 const root=make('root','queued',{dependsOn:Array.from({length:20},(_,i)=>'b'+i)});
 assert.equal(nodes.length,1000);assert.equal(dependencyState(root,dependencyIndex([root,...nodes])),'waiting');
 nodes.find(x=>x.id==='g0c').dependsOn.push('extra-last');nodes.push(make('extra-last'));assert.equal(dependencyState(root,dependencyIndex([root,...nodes])),'blocked');
});
test('AEGIS-07: duplicate IDs poison all lookups even with no dependencies and either record order',()=>{
 const a=accepted('a'),foreign={...a,project:'q'},b=make('b','queued',{dependsOn:['a']}),free=make('free');
 for(const tasks of [[foreign,a,b,free],[a,foreign,b,free],[a,a,b,free]]){
  const index=dependencyIndex(tasks);assert.equal(dependencyState(b,index),'blocked');assert.equal(dependenciesReady(tasks,free),false);assert.throws(()=>validateDependencies(tasks,'p','new',[]),{statusCode:409});
 }
});
