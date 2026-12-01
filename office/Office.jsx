import React,{useEffect,useRef} from 'react';
import {W,H,stations,rest,objects,pathfind,outside} from './layout.mjs';
import {freshAgent,attendanceMode} from './infrastructure-state.mjs';
import {CHARACTER_ASSETS,CHARACTER_BY_ID} from './character-assets.js';
export default function Office({states,connected,tasks=[],infrastructure,ready=false}){const ref=useRef(null),latest=useRef({states,connected,tasks,infrastructure,ready});latest.current={states,connected,tasks,infrastructure,ready};useEffect(()=>{
 const c=ref.current,g=c.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const actors=stations.map(([id,x,y],i)=>({id,i,x:outside[0],y:outside[1],target:[x,y],route:[],phase:0,dir:[0,1],present:false,arrived:false}));
 const iso=(x,y,z=0)=>[465+(x-y)*26,112+(x+y)*13-z];
 const P=(x,y,z=0)=>iso(x,y,z);
 function poly(points,color,stroke){g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=color;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=.8;g.stroke()}}
 function line(a,b,col,w=1){g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke()}
 function prism(x,y,w,d,z,h,top,side='#a6aaa0',front='#c2c4bb'){poly([P(x,y+d,z+h),P(x+w,y+d,z+h),P(x+w,y+d,z),P(x,y+d,z)],front);poly([P(x+w,y,z+h),P(x+w,y+d,z+h),P(x+w,y+d,z),P(x+w,y,z)],side);poly([P(x,y,z+h),P(x+w,y,z+h),P(x+w,y+d,z+h),P(x,y+d,z+h)],top,'#48544920')}
 function shadow(x,y,w,d){poly([P(x+.14,y+.14),P(x+w+.18,y+.14),P(x+w+.18,y+d+.18),P(x+.14,y+d+.18)],'#26352b16')}
 function ellipse(x,y,rx,ry,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
 function rounded(x,y,w,h,r,col){g.fillStyle=col;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 function label(txt,x,y){g.save();const [lx,ly]=P(x,y);g.translate(lx,ly);g.transform(.9,.44,-.44,.9,0,0);g.font='600 11px system-ui';const width=g.measureText(txt).width;rounded(-width/2-8,-13,width+16,21,7,'#fffefaE8');g.fillStyle='#45574c';g.textAlign='center';g.fillText(txt,0,2);g.restore()}
 function desk(o){const{x,y,w}=o,d=.76;shadow(x+.04,y+.07,w-.08,d);for(const xx of [x+.10,x+w-.20])for(const yy of [y+.12,y+d-.18]){prism(xx,yy,.10,.10,0,27,'#6c7772','#404b48','#59645f');ellipse(P(xx+.05,yy+.05)[0],P(xx+.05,yy+.05)[1]+1,3,2,'#303a38')}prism(x,y,w,d,27,4,'#eceee9','#88938e','#c9d0ca');prism(x+.18,y+.10,w-.36,.53,31,1,'#3c4a4d','#273638','#324245');/* monitor stand and slim office display */prism(x+1.47,y+.57,.13,.12,32,12,'#71807b','#4a5753','#626f6a');prism(x+1.32,y+.58,.43,.09,44,1,'#34464a','#27383b','#34464a');poly([P(x+1.22,y+.60,45),P(x+1.79,y+.60,45),P(x+1.79,y+.60,68),P(x+1.22,y+.60,68)],'#263638','#aab9b3');poly([P(x+1.26,y+.60,48),P(x+1.75,y+.60,48),P(x+1.75,y+.60,64),P(x+1.26,y+.60,64)],'#94c6c0');line(P(x+1.30,y+.60,60),P(x+1.70,y+.60,60),'#c7e0d8',1);prism(x+1.26,y+.13,.48,.11,32,1,'#2d393a','#1f2d2e','#2b3839');for(let k=0;k<6;k++)line(P(x+1.30+k*.065,y+.16,33),P(x+1.30+k*.065,y+.21,33),'#87928a',.7);prism(x+.18,y+.18,.15,.16,32,2,'#f5f3eb','#c3c8be','#e2e4dc')}
 function chair(x,y){shadow(x+.15,y+.18,.65,.62);/* compact ergonomic swivel chair */prism(x+.47,y+.48,.10,.10,0,16,'#6f7a76','#48524f','#5d6864');for(let k=0;k<5;k++){const an=k*Math.PI*2/5;line(P(x+.52,y+.53,3),P(x+.52+Math.cos(an)*.27,y+.53+Math.sin(an)*.20,1),'#46514e',2);ellipse(...P(x+.52+Math.cos(an)*.27,y+.53+Math.sin(an)*.20,1),2.4,1.7,'#34403d')}prism(x+.23,y+.28,.59,.52,16,5,'#536560','#354540','#41534d');prism(x+.31,y+.19,.43,.15,21,23,'#61736d','#3d4d49','#50615b');prism(x+.25,y+.35,.07,.34,20,8,'#566863','#384943','#455953');prism(x+.73,y+.35,.07,.34,20,8,'#566863','#384943','#455953')}
 function plant(x,y){shadow(x+.18,y+.18,.62,.62);prism(x+.23,y+.25,.5,.5,0,12,'#d5cbb9','#9f9788','#b9b09f');const[a,b]=P(x+.48,y+.48,18);for(let k=0;k<8;k++){const an=k*2.4;g.save();g.translate(a+Math.cos(an)*7,b+Math.sin(an)*4);g.rotate(an);ellipse(0,-6,4.4,10,k%2?'#537565':'#79927a');g.restore()}}
 function furniture(o){const{x,y,w,h}=o;if(o.kind==='desk'||o.kind==='executive'){desk(o);return}if(o.kind==='plant'){plant(x,y);return}if(o.kind==='wall'){const vert=[5,11,17].includes(x)&&y<4,xx=vert?x+.46:x,yy=vert?y:y+.46,ww=vert?.08:1,dd=vert?1:.08;prism(xx,yy,ww,dd,0,8,'#d4d8cf','#b7beb6','#c6ccc4');prism(xx,yy,ww,dd,8,26,'#bfd4d180','#91adb080','#a6c6cf80');line(P(xx,yy,34),P(xx+ww,yy+dd,34),'#fbfcf6',1.5);return}shadow(x+.08,y+.08,w-.12,h-.12);if(o.kind==='sofa'){prism(x+.08,y+.08,w-.16,.77,0,12,'#8fa293','#647969','#758c7b');prism(x+.08,y+.08,w-.16,.18,12,17,'#9cad9d','#667c6b','#829886');for(let k=0;k<3;k++)prism(x+.16+k*.9,y+.29,.78,.48,12,3,k===1?'#c5c9b9':'#b5c1b0','#819083','#a0ad9e');return}if(o.kind==='table'){for(const a of [x+.15,x+w-.22])for(const b of [y+.15,y+.78])prism(a,b,.1,.1,0,12,'#90765c','#675744','#7f694f');prism(x+.08,y+.1,w-.16,.8,12,3,'#ded8c9','#a59b89','#c0b7a7');prism(x+.48,y+.25,.38,.24,15,1,'#f8f6ee','#d7d2c5','#e8e3d7');return}if(o.kind==='rack'){for(let k=0;k<h;k++){prism(x+.1,y+k+.08,.78,.82,0,52,'#3d4e4d','#293838','#344341');for(let n=0;n<5;n++){prism(x+.88,y+k+.15,.04,.65,5+n*8,3,'#273c3c','#1f3233','#314748');line(P(x+.92,y+k+.27,6+n*8),P(x+.92,y+k+.36,6+n*8),latest.current.ready?(reduced||Math.sin(frameTime/350+n*1.3+k*2.1)>-.25?'#84d3b3':'#497d69'):'#34454b',1.6)}}return}if(o.kind==='books'){prism(x+.06,y+.06,w-.12,.86,0,42,'#d8ded7','#949f98','#b7c1b8');for(let k=0;k<Math.max(2,Math.floor(w));k++){const xx=x+.13+k*((w-.28)/Math.max(1,Math.floor(w)));prism(xx,y+.12,.025,.78,5,35,'#9ca8a1','#7d8983','#8c9992');prism(xx+.08,y+.12,.025,.78,5,35,'#9ca8a1','#7d8983','#8c9992');prism(xx+.025,y+.12,.055,.78,7,2,'#e5e8e2','#afb8b1','#c9d0ca');prism(xx+.025,y+.12,.055,.78,18,2,'#e5e8e2','#afb8b1','#c9d0ca');prism(xx+.025,y+.12,.055,.78,29,2,'#e5e8e2','#afb8b1','#c9d0ca')}return}if(o.kind==='counter'){prism(x+.08,y+.08,.83,h-.16,0,27,'#ded7c9','#979082','#b5ad9d');prism(x+.04,y+.05,.92,h-.1,27,3,'#f5f0e5');prism(x+.2,y+.3,.45,.46,30,13,'#566a67','#374a48','#71817b')}}
 const modelImages=Object.fromEntries(Object.entries(CHARACTER_ASSETS).map(([name,src])=>{const img=new Image();img.src=src;return[name,img]}));
 function avatar(a,ms,seated,working,relax){
 const model=CHARACTER_BY_ID[a.id]||'male',sprite=modelImages[model],walk=a.route.length>0;
 const [px,py]=P(a.x+.52,a.y+.53);ellipse(px,py+1,11,4,'#26362c20');
 const atChair=seated||relax&&a.i%3!==2;
 if(!atChair){if(sprite.complete&&sprite.naturalWidth){const bob=walk?Math.abs(Math.sin(a.phase*13))*2:0;g.save();g.translate(px,py-bob);if(a.dir[0]-a.dir[1]<0)g.scale(-1,1);g.drawImage(sprite,-23,-77,46,77);g.restore()}return;}
 const skin={female:'#efc4aa',male:'#efc3a2',female2:'#dba681',male2:'#9b6348'}[model],jacket={female:'#ecebe8',male:'#234c75',female2:'#385b4d',male2:'#92503a'}[model],pants=model==='female'?'#343759':'#30383c';
 const x=a.x+.52,y=a.y+.53;
 // Hips are anchored to the chair cushion at z=21. Knees and shoes extend toward the desk.
 for(const side of [-1,1]){const dx=side*.13;line(P(x+dx,y,23),P(x+dx,y+.37,20),pants,7);line(P(x+dx,y+.37,20),P(x+dx,y+.40,4),pants,6);line(P(x+dx,y+.39,3),P(x+dx,y+.56,3),'#242b2b',5)}
 const [bx,by]=P(x,y,35);rounded(bx-9,by-13,18,25,6,jacket);rounded(bx-3,by-17,6,8,2,skin);
 const heads={female:[115,22,205,199],male:[117,18,181,180],female2:[105,0,186,185],male2:[122,0,151,167]};
 if(sprite.complete&&sprite.naturalWidth){const [sx,sy,sw,sh]=heads[model];g.save();g.translate(bx-3,by-16);g.rotate(-.10);g.drawImage(sprite,sx,sy,sw,sh,-15,-30,30,30);g.restore()}
 for(const side of [-1,1]){const shoulder=P(x+side*.20,y,43),elbow=P(x+side*.21,y+.22,34),hand=P(x+side*.17,y+(seated?.65:.43),33+(working?Math.sin(ms/95+side)*1.2:0));line(shoulder,elbow,jacket,6);line(elbow,hand,skin,4)}
 if(working){ellipse(px+18,py-56,3.5,3.5,'#55a77c')}
 if(relax&&a.i%3===1){poly([[bx-9,by+1],[bx,by+4],[bx+9,by+1],[bx+9,by+9],[bx,by+12],[bx-9,by+9]],'#fbf4df','#998775')}
 if(relax&&a.i%3===0)rounded(bx+8,by-3+Math.sin(ms/450)*3,5,8,2,'#e8ac49');
} let raf=0,last=0,frameTime=0,hasOpened=false,lastMode='closed';function draw(ms){const dt=Math.min(.05,(ms-last)/1000||.016);last=ms;frameTime=ms;g.clearRect(0,0,1100,720);
 // Warm architectural plinth and daylight, rather than tiled locker-room walls.
 prism(0,0,W,H,-10,10,'#eee6d8','#bcb3a6','#d4cbbf');
 poly([P(0,0),P(W,0),P(W,H),P(0,H)],'#f1e9dc');prism(22,18,1,1,-10,10,'#dfd7ca','#bcb3a6','#d4cbbf');
 for(let x=0;x<W;x++)for(let y=0;y<H;y++){const col=y<4?'#e8dccb':y>=13&&x>=7?'#eee8dd':(x+y)%2?'#f4efe6':'#f2ebe1';poly([P(x,y),P(x+1,y),P(x+1,y+1),P(x,y+1)],col,'#d9d0c540')}
 // Back glazing, sky and distant skyline.
 for(let x=0;x<W;x++){const hh=22+(x*17%42);poly([P(x+.13,0,0),P(x+.84,0,0),P(x+.84,0,hh),P(x+.13,0,hh)],x%4===0?'#9bb7c2aa':'#b2c6c7aa');for(let r=0;r<3;r++)line(P(x+.18,0,8+r*11),P(x+.78,0,8+r*11),'#8aa6ad65',.7);poly([P(x,0,0),P(x+1,0,0),P(x+1,0,75),P(x,0,75)],'#b9d7df88','#eef4ef');line(P(x,0,0),P(x,0,76),'#f8f9f4',2.5);line(P(x+.92,0,0),P(x+.92,0,75),'#91a9a7aa',.8)}line(P(0,0,75),P(W,0,75),'#f8f8f2',4)
 for(let y=0;y<H;y++){const hh=18+(y*13%35);poly([P(0,y+.1,0),P(0,y+.8,0),P(0,y+.8,hh),P(0,y+.1,hh)],'#9dbac0aa');poly([P(0,y,0),P(0,y+1,0),P(0,y+1,70),P(0,y,70)],'#b8d7df75','#edf5f3');line(P(0,y,0),P(0,y,70),'#f8f9f4',2.5)}line(P(0,0,70),P(0,H,70),'#f8f8f2',4)
 line(P(0,0,76),P(W,0,76),'#f5f3eb',5);line(P(0,0,71),P(0,H,71),'#f5f3eb',5);
 for(const o of objects.filter(o=>o.kind==='rug'))poly([P(o.x,o.y),P(o.x+o.w,o.y),P(o.x+o.w,o.y+o.h),P(o.x,o.y+o.h)],'#e5dac7','#cabcaa');
 for(const [t,x,y] of [['PM office',2.8,3.7],['Owner office',8.5,3.7],['External PM',14.5,3.7],['PM · restricted servers',1.8,3.3],['Planning',3.5,11.7],['Internal development',11,7.8],['External development',11,11.5],['Rest area',14,17.7],['Marketing',3,16.5],['Entrance / time-in',21,17.7]])label(t,x,y);
 const scene=objects.filter(o=>o.kind!=='rug').map(o=>({d:o.x+o.y+(o.w+o.h)/2,fn:()=>furniture(o)}));
 for(const [,x,y] of [...stations,['owner',8,1]])scene.push({d:x+y+.8,fn:()=>chair(x,y)});
 for(let i=0;i<rest.length;i++)if(i%3!==2){const [x,y]=rest[i];scene.push({d:x+y+.8,fn:()=>chair(x,y)});}
 const v=latest.current,mode=attendanceMode(v.infrastructure||{},v.connected,hasOpened);
 if(mode==='open'){hasOpened=true;if(lastMode!=='open')for(const a of actors)a.arrived=false;}lastMode=mode;
 // Serialize movement, reserve all other occupied tiles and finish each edge before replanning.
 const occupiedFor=a=>actors.filter(o=>o!==a&&o.present).map(o=>[Math.round(o.x),Math.round(o.y)]);
 let moving=actors.find(a=>a.present&&a.route.length);
 for(const a of actors){
  const s=v.states[a.id],fresh=v.connected&&freshAgent(s,v.infrastructure),working=mode==='open'&&fresh&&s.status==='working',queued=v.tasks.some(t=>t.agent===a.id&&t.status==='queued');
  const relaxing=mode==='break'||(mode==='open'&&a.arrived&&fresh&&['idle','completed','review'].includes(s.status)&&!queued);
  const dest=mode==='closed'?outside:relaxing?rest[a.i]:stations[a.i].slice(1);
  a.target=dest;
  if(!a.present){if(mode!=='open'||moving)continue;const p=pathfind(outside,dest,occupiedFor(a));if(!p?.length)continue;[a.x,a.y]=outside;a.present=true;a.arrived=false;a.route=p.slice(1);moving=a;}
  if(!moving&&(a.x!==dest[0]||a.y!==dest[1])){const p=pathfind([a.x,a.y],dest,occupiedFor(a));if(p?.length>1){a.route=p.slice(1);moving=a;}}
  if(a===moving&&a.route.length){const p=a.route[0],dx=p[0]-a.x,dy=p[1]-a.y,len=Math.hypot(dx,dy),step=reduced?len:dt*3.5;a.dir=[Math.sign(dx),Math.sign(dy)];a.phase+=dt;if(len<=step){[a.x,a.y]=p;a.route.shift();if(a.route.length&&(a.route.at(-1)[0]!==dest[0]||a.route.at(-1)[1]!==dest[1]))a.route=[];}else{a.x+=dx/len*step;a.y+=dy/len*step;}}
  if(!a.route.length&&a.x===outside[0]&&a.y===outside[1]&&mode==='closed'){a.present=false;a.arrived=false;continue;}
  const deskSeated=!a.route.length&&a.x===stations[a.i][1]&&a.y===stations[a.i][2];
  const atRest=!a.route.length&&a.x===rest[a.i][0]&&a.y===rest[a.i][1];
  if(deskSeated){a.arrived=true;a.dir=[0,1];}
  if(atRest){const colleague=actors.find(o=>o!==a&&o.present&&!o.route.length&&Math.abs(o.x-a.x)+Math.abs(o.y-a.y)<=2);a.dir=colleague?[Math.sign(colleague.x-a.x),Math.sign(colleague.y-a.y)]:[0,1];}
  scene.push({d:a.x+a.y+1,fn:()=>avatar(a,ms,deskSeated,working&&deskSeated,atRest)});
 }
 scene.sort((a,b)=>a.d-b.d).forEach(o=>o.fn());raf=requestAnimationFrame(draw)}
 raf=requestAnimationFrame(draw);return()=>cancelAnimationFrame(raf);

},[]);return <canvas ref={ref} width="1100" height="720" aria-label="Animated isometric virtual office; activity is illustrative"/>;}
