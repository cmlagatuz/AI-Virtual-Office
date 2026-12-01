import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {liveHTML} from './live-html.mjs';
import {viewerHTML,viewerSnapshot} from './viewer.mjs';
import {freshAgent} from './infrastructure-state.mjs';

const original=await readFile(new URL('../demo.html',import.meta.url),'utf8');
const live=liveHTML(original),viewer=viewerHTML(original);
const inline=html=>html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'));
const project='private-project',agent='if',now=Date.now();
const infrastructure={ready:true,checkedAt:now,readySince:now-100,docker:'online',n8n:'online'};
const make=(id,status,dependencyState='ready',extra={})=>({id,project,agent,title:id,status,dependencyState,...extra});
function fixture(tasks=[],opts={}){
 const latest={current:{tasks,states:opts.states||{},teams:{},connected:opts.connected??true,ready:opts.ready??true,infrastructure}};
 const select={value:opts.project||project},people={if:{name:'Frontend'}},actors=[{id:agent,present:true}];
 const source=inline(opts.viewer?viewer:live);
 const code=source.slice(source.indexOf('function esc(v)'),source.indexOf(opts.viewer?"$('view-all').onclick":"async function post(url,data,token)"));
 const $=id=>id==='project'?select:opts.panels?.[id];
 return new Function('latest','$','actors','people','portrait','activity','freshAgent','document',code+';return {boardHTML,boardGroup,taskState,dependencyDetails,task,card,projectTasks,renderPanel,renderApprovals};')(latest,$,actors,people,()=>'',()=> 'at desk',freshAgent,opts.document||{});
}
test('live and viewer inline scripts compile; exact original PNG payloads retained',()=>{
 new Function(inline(live));new Function(inline(viewer));
 const png=s=>s.match(/data:image\/png;base64,[A-Za-z0-9+/=]+/g);
 assert.deepEqual(png(live),png(original));assert.deepEqual(png(viewer),png(original));
 assert.match(live,/@media\(max-width:500px\)\{\.task-kanban\{grid-template-columns:1fr\}/);
});
test('derived dependency states group correctly; missing state is unconfirmed',()=>{
 const records=[make('ready','queued'),make('waiting','queued','waiting'),make('blocked','queued','blocked'),make('unknown','queued',null),make('explicit','blocked')];
 const ui=fixture(records);
 assert.deepEqual(records.map(ui.boardGroup),['queued','waiting','blocked','unconfirmed','blocked']);
 assert.match(ui.boardHTML(records),/Waiting for dependency \(1\)/);assert.match(ui.boardHTML(records),/Blocked \(2\)/);
});
test('prerequisite labels are escaped and project-scoped',()=>{
 const p=make('prereq','approved','ready',{title:'<img src=x onerror=alert(1)>'}),x=make('foreign-id','approved','ready',{project:'other',title:'FOREIGN SECRET'}),t=make('dependent','queued','blocked',{dependsOn:[p.id,x.id,'missing-id']});
 const ui=fixture([p,x,t]),html=ui.dependencyDetails(t);
 assert.match(html,/Blocked dependency/);assert.match(html,/&lt;img/);assert.match(html,/Owner approved record/);assert.match(html,/Prerequisite unavailable in this project/);
 assert.doesNotMatch(html,/FOREIGN SECRET|foreign-id|missing-id|<img/);assert.match(ui.card(agent),/dependent/);assert.doesNotMatch(ui.card(agent),/FOREIGN SECRET/);
});
test('working requires matching fresh report; stale or disconnected is unconfirmed',()=>{
 const t=make('work','working'),states={if:{status:'working',task:t.id,at:now}};
 assert.match(fixture([t],{states}).taskState(t),/authenticated report/);
 for(const options of [{states,connected:false},{states:{if:{...states.if,task:'different'}}},{states:{if:{...states.if,at:now-100000}}}])assert.equal(fixture([t],options).taskState(t),'Execution unconfirmed');
 assert.match(fixture([t],{connected:false}).boardHTML([t]),/last recorded task and dependency states/);
});
test('PR identity and receipt are not acceptance; only canonical links render',()=>{
 const t=make('review','review','ready',{receipt:true,evidence:{kind:'github_pr',url:'javascript:alert(1)',number:7,headSha:'abc'},handoff:{state:'created',issue:{url:'https://evil.example/a/b/issues/7',number:7}}});
 const ui=fixture([t]),html=ui.task(t);
 assert.match(html,/not execution/);assert.match(html,/QA\/PM acceptance not established/);assert.match(html,/Owner decision pending/);assert.doesNotMatch(html,/href=|javascript:|evil.example/);
 for(const url of ['https://github.com.evil/org/repo/pull/7','https://github.com/org/repo/pull/7?secret=x','https://github.com/org/repo/pull/7\n'])assert.doesNotMatch(ui.task({...t,evidence:{...t.evidence,url}}),/href=/);
 assert.match(ui.task({...t,evidence:{...t.evidence,url:'https://github.com/org/repo/pull/7'}}),/href="https:\/\/github.com\/org\/repo\/pull\/7"/);
});
test('closed and explicit superseded records are collapsed but retained',()=>{
 const records=[make('historical','cancelled'),make('superseded','superseded'),make('current','queued','waiting')],ui=fixture(records),html=ui.boardHTML(records),split=html.indexOf('<details class="task-history"');
 assert.ok(split>0);assert.doesNotMatch(html.slice(0,split),/historical|Superseded/);assert.match(html.slice(split),/Closed and historical tasks \(2\)/);assert.match(html.slice(split),/historical/);assert.match(html.slice(split),/superseded/);assert.doesNotMatch(html.slice(split).split('>')[0],/\sopen(?:\s|=|$)/);
 assert.match(ui.card(agent),/current/);assert.doesNotMatch(ui.card(agent),/historical|superseded/);
});
test('refresh preserves expanded history and keyboard focus; identical markup not replaced',()=>{
 const previous={dataset:{detailKey:'history'},open:true},next={dataset:{detailKey:'history'},open:false};
 const oldSummary={tagName:'SUMMARY',parentElement:previous},newSummary={tagName:'SUMMARY',parentElement:next,focus(){this.focused=true;}};
 let writes=0;const panel={contains:n=>n===oldSummary,querySelectorAll(q){if(q.includes('[open]'))return writes?[]:[previous];if(q==='details[data-detail-key]')return [next];return [newSummary];},set innerHTML(v){writes++;}};
 const ui=fixture([],{panels:{test:panel},document:{activeElement:oldSummary}});
 ui.renderPanel('test','new markup');ui.renderPanel('test','new markup');
 assert.equal(writes,1);assert.equal(next.open,true);assert.equal(newSummary.focused,true);
});
test('redacted phone viewer retains dependency state without private identifiers, evidence or controls',()=>{
 const t=make('private-task','review','blocked',{dependsOn:['private-prereq'],title:'PRIVATE TITLE',evidence:{kind:'github_pr',url:'https://github.com/private/repo/pull/7'},result:{text:'SECRET RESULT'}});
 const snapshot=viewerSnapshot({projects:[{id:project,name:'PRIVATE PROJECT'}],verifiedProjects:{[project]:true},teams:{[project]:{}},tasks:[t],agents:{},infrastructure});
 const redacted=snapshot.tasks[0],ui=fixture(snapshot.tasks,{viewer:true,project:redacted.project}),html=ui.boardHTML(snapshot.tasks);
 assert.match(html,/Blocked dependency/);assert.match(html,/evidence private/);assert.doesNotMatch(html,/PRIVATE|private-task|private-prereq|SECRET|github.com|data-close-task|data-select-approval|data-decision/);
 assert.doesNotMatch(viewer,/post\('\/api\/|id="assign"/);
 const forged={...redacted,dependsOn:['private-prereq'],result:{text:'SECRET RESULT'},evidence:t.evidence,closure:{reason:'SECRET CLOSURE'}};
 assert.doesNotMatch(ui.task(forged),/SECRET|private-prereq|github.com|data-close-task/);
});
