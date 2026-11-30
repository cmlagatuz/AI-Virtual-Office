import React,{useEffect,useRef} from 'react';
import {W,H,stations,rest,objects,pathfind,entrance,outside} from './layout.mjs';
import {people} from './people.mjs';
import {freshAgent,attendanceMode} from './infrastructure-state.mjs';
const palette=['#314b65','#a35f6e','#386d9a','#4e806b','#756598'];
export default function Office({states,connected,tasks=[],infrastructure,ready=false}){
 const ref=useRef(null),latest=useRef({states,connected,tasks,infrastructure,ready});latest.current={states,connected,tasks,infrastructure,ready};
 useEffect(()=>{
 const c=ref.current,g=c.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const actors=stations.map(([id,x,y],i)=>({id,i,x:outside[0],y:outside[1],target:[x,y],route:[],phase:0,dir:[0,-1],present:false,arrived:false}));
 const iso=(x,y,z=0)=>[465+(x-y)*26,112+(x+y)*13-z];
 const P=(x,y,z=0)=>iso(x,y,z);
 function poly(points,color,stroke){g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=color;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=.7;g.stroke()}}
 function line(a,b,col,w=1){g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke()}
 function prism(x,y,w,d,z,h,top,side='#a99178',front='#bca68b'){poly([P(x,y+d,z+h),P(x+w,y+d,z+h),P(x+w,y+d,z),P(x,y+d,z)],front);poly([P(x+w,y,z+h),P(x+w,y+d,z+h),P(x+w,y+d,z),P(x+w,y,z)],side);poly([P(x,y,z+h),P(x+w,y,z+h),P(x+w,y+d,z+h),P(x,y+d,z+h)],top,'#0000000c')}
 function shadow(x,y,w,d){poly([P(x+.12,y+.13),P(x+w+.15,y+.13),P(x+w+.15,y+d+.15),P(x+.12,y+d+.15)],'#352e2217')}
 function ellipse(x,y,rx,ry,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
 function rounded(x,y,w,h,r,col){g.fillStyle=col;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 function label(txt,x,y){g.save();g.translate(...P(x,y));g.transform(.89,.45,-.45,.89,0,0);g.fillStyle='#827c70';g.font='600 12px system-ui';g.textAlign='center';g.fillText(txt,0,0);g.restore()}
 function desk(o){let {x,y,w}=o; x+=.10;y+=.14;w-=.20;const d=.76;shadow(x,y,w,d);
 for(const a of [x+.08,x+w-.16])for(const b of [y+.06,y+d-.12])prism(a,b,.09,.09,0,22,'#ae8054','#745037','#99724c');
 prism(x,y,w,d,22,4,'#d9ad80','#95623e','#b78153');
 for(let i=0;i<4;i++)line(P(x+.08,y+.13+i*.13,26),P(x+w-.08,y+.13+i*.13,26),'#bb936b55');
 // Open laptop: base, dark keyboard and tilted screen, mug and notebook.
 prism(x+1.02,y+.07,.55,.36,26,1.4,'#c3cbd0','#71818c','#9ba8ae');
 poly([P(x+1.02,y+.37,27),P(x+1.57,y+.37,27),P(x+1.57,y+.44,42),P(x+1.02,y+.44,42)],'#47535b','#829098');
 poly([P(x+1.06,y+.37,29),P(x+1.53,y+.37,29),P(x+1.53,y+.43,39),P(x+1.06,y+.43,39)],'#a6c3ce');
 prism(x+1.06,y+.10,.45,.16,28,.4,'#59666d');
 prism(x+.70,y+.42,.18,.19,26,5,'#fffef5','#d4d4c9','#e6e2d7');
 prism(x+.18,y+.2,.31,.33,26,1,'#f6eed6','#cabfa6','#d6ccbb');
 }
 function chair(x,y){shadow(x+.20,y+.24,.6,.55);prism(x+.43,y+.44,.13,.13,0,14,'#667074','#3b4448','#555f62');prism(x+.18,y+.20,.65,.61,14,4,'#53646b','#3e4a51','#42535b');prism(x+.19,y+.19,.65,.10,17,18,'#64757c','#3f4c54','#52616a')}
 function plant(x,y){shadow(x+.18,y+.18,.62,.62);prism(x+.21,y+.24,.55,.55,0,12,'#e1d9c6','#b0a28d','#c6bba7');const [a,b]=P(x+.48,y+.48,17);for(let k=0;k<9;k++){let ang=k*2.4;g.save();g.translate(a+Math.cos(ang)*8,b+Math.sin(ang)*5);g.rotate(ang);ellipse(0,-6,5,12,k%2?'#54834c':'#83a46b');g.restore()} }
 function furniture(o){let{x,y,w,h}=o;if(o.kind==='desk'||o.kind==='executive'){desk(o);return}if(o.kind==='plant'){plant(x,y);return}if(o.kind==='wall'){const vertical=[5,11,17].includes(x)&&y<4;const xx=vertical?x+.45:x,yy=vertical?y:y+.45,ww=vertical?.10:1,dd=vertical?1:.10;prism(xx,yy,ww,dd,0,8,'#f4f3ed','#c4cbca','#d5dcd9');prism(xx,yy,ww,dd,8,27,'#d7e7e9a0','#8eb4c168','#b1d1da80');prism(xx,yy,ww,dd,35,2,'#f8faf7','#b9c8c7','#d4e1de');return}
 shadow(x+.08,y+.08,w-.1,h-.1);
 if(o.kind==='sofa'){prism(x+.08,y+.08,w-.16,.85,0,13,'#b1c0a9','#7d907e','#92a58d');prism(x+.08,y+.08,w-.16,.20,13,18,'#a5b6a1','#70866f','#899e86');for(let k=0;k<3;k++)prism(x+.16+k*.9,y+.30,.81,.53,13,4,'#bccab2','#879d84','#a5b69d');for(const k of [x+.08,x+w-.23])prism(k,y+.15,.16,.75,13,9,'#9cae97','#758b76','#8b9d86');return}
 if(o.kind==='table'){for(const a of [x+.15,x+w-.22])for(const b of [y+.15,y+.78])prism(a,b,.10,.10,0,12,'#a9805a');prism(x+.08,y+.1,w-.16,.80,12,3,'#dbb286','#a67c52','#bc936c');prism(x+.45,y+.22,.4,.3,15,1,'#fffaf0');prism(x+1.6,y+.3,.19,.19,15,5,'#f6c779');return}
 if(o.kind==='rack'){for(let k=0;k<h;k++){prism(x+.1,y+k+.08,.78,.82,0,52,'#47555a','#202d33','#2d3b42');for(let n=0;n<6;n++){prism(x+.88,y+k+.15,.04,.65,5+n*7,3,'#31424b','#24343c','#31424b');line(P(x+.92,y+k+.27,6+n*7),P(x+.92,y+k+.36,6+n*7),latest.current.ready?(reduced||Math.sin(frameTime/350+n*1.3+k*2.1)>-.25?'#6ed9da':'#397c80'):'#34454b',1.6)}}return}
 if(o.kind==='books'){prism(x+.06,y+.06,w-.12,.86,0,43,'#b7895d','#805d40','#9d734f');for(let shelf=0;shelf<3;shelf++){prism(x+.12,y+.12,w-.24,.9,5+shelf*12,1.7,'#dbba8e');for(let k=0;k<Math.floor(w*5);k++)prism(x+.16+k*.17,y+.68,.12,.24,7+shelf*12,7+(k%3),['#65988b','#c5a16c','#e4d5b6','#8795aa'][k%4],'#a58b6d','#786f62')}return}
 if(o.kind==='counter'){prism(x+.08,y+.08,.83,h-.16,0,27,'#ece1d2','#a69987','#c1b29d');prism(x+.04,y+.05,.92,h-.1,27,3,'#fff5e7');prism(x+.2,y+.3,.45,.46,30,13,'#59696c','#344449','#758283');prism(x+.22,y+1.5,.35,.38,30,6,'#e9bb6b');}
 }
 function avatar(a,ms,seated,working,relax){const t=ms/1000,walk=a.route.length>0,cycle=walk?Math.sin(a.phase*11):0, [px,py]=P(a.x+.5,a.y+.5);const bob=walk?Math.abs(cycle)*2:0;
 ellipse(px,py+1,12,5,'#312d2221');g.save();g.translate(px,py-bob);if(!seated&&a.dir[0]-a.dir[1]<0)g.scale(-1,1);
 const loungeSeated=relax&&(a.i%3!==2||a.i%2===1);const base=seated||loungeSeated?13:0;g.translate(0,-base);
 const {skin,shirt,hair,style}=people[a.id];
 // Articulated trouser legs, shoes, torso, shoulders, sleeves, hands.
 g.lineCap='round';g.lineWidth=5;g.strokeStyle='#344651';
 for(const s of [-1,1]){g.beginPath();g.moveTo(s*4,-13);g.lineTo(s*4+(walk?s*cycle*6:seated?-5:0),(seated||loungeSeated)?2:-5);g.lineTo(s*5+(walk?s*cycle*8:seated?-8:0),(seated||loungeSeated)?8:0);g.stroke();ellipse(s*5+(walk?s*cycle*8:seated?-8:0),seated?8:0,4,2.7,'#293235')}
 const grad=g.createLinearGradient(-12,-30,12,-12);grad.addColorStop(0,shirt);grad.addColorStop(1,'#243a45');rounded(-11,-32,22,22,7,grad);rounded(-4,-36,8,8,3,skin);
 let arm=working?Math.sin(t*9+a.i)*2:walk?cycle*7:0;
 for(const s of [-1,1]){g.strokeStyle=shirt;g.lineWidth=7;g.beginPath();g.moveTo(s*8,-28);g.lineTo(seated?-7+s*4:s*11,-20);g.stroke();g.strokeStyle=skin;g.lineWidth=5;g.beginPath();g.moveTo(seated?-7+s*4:s*11,-20);g.lineTo(seated?-23+s*4:s*9+(walk?s*arm:0),seated?-13+s*arm:-15+(s*arm));g.stroke()}
 if(style==='long')rounded(-12,-51,24,28,9,hair);ellipse(0,-43,11,13,skin);ellipse(-10,-42,2.6,3.7,skin);ellipse(10,-42,2.6,3.7,skin);
 g.fillStyle=hair;g.beginPath();g.moveTo(-11,-43);g.quadraticCurveTo(-15,-59,0,-58);g.quadraticCurveTo(14,-57,11,-41);g.lineTo(7,-48);g.quadraticCurveTo(-1,-45,-4,-51);g.quadraticCurveTo(-8,-44,-11,-43);g.fill();
 if(style==='bun')ellipse(-5,-58,5,4,hair);const eyeY=-42;if(seated){ellipse(-6,eyeY,1.3,1.8,'#302e29');ellipse(-11,-39,2.7,2,skin);ellipse(-7,-35,2,.7,'#a66d59');}else if(a.dir[0]+a.dir[1]<0){ellipse(0,-43,11,13,hair);}else{ellipse(-4,eyeY,1.2,1.7,'#302e29');ellipse(4,eyeY,1.2,1.7,'#302e29');ellipse(0,-37,2.2,.8,'#a66d59');}if(style==='glasses'&&!seated&&a.dir[0]+a.dir[1]>=0){g.strokeStyle='#4c4741';g.lineWidth=.85;g.strokeRect(-7,-45,6,5);g.strokeRect(1,-45,6,5);line([-1,-43],[1,-43],'#4c4741')}
 if(relax&&!walk){if(a.i%3===0){rounded(9,-20+Math.sin(t*2)*3,7,10,2,'#e5a64d');line([13,-20],[15,-25],'#fff7df')}else if(a.i%3===1){poly([[-14,-18],[0,-15],[14,-18],[14,-8],[0,-5],[-14,-8]],'#f7edda','#8d7659');line([0,-15],[0,-5],'#8d7659')}else{rounded(9,-70,25,13,6,'#fffefa');g.fillStyle='#6e8273';g.font='10px system-ui';g.fillText('···',15,-61)}}
 g.restore();}
 let raf=0,last=0,frameTime=0,hasOpened=false,lastMode='closed';function draw(ms){const dt=Math.min(.05,(ms-last)/1000||.016);last=ms;frameTime=ms;g.clearRect(0,0,1100,720);
 // Warm architectural plinth and daylight, rather than tiled locker-room walls.
 prism(0,0,W,H,-10,10,'#eee6d8','#bcb3a6','#d4cbbf');
 poly([P(0,0),P(W,0),P(W,H),P(0,H)],'#f1e9dc');prism(22,18,1,1,-10,10,'#dfd7ca','#bcb3a6','#d4cbbf');
 for(let x=0;x<W;x++)for(let y=0;y<H;y++){const col=y<4?'#e8dccb':y>=13&&x>=7?'#eee8dd':(x+y)%2?'#f4efe6':'#f2ebe1';poly([P(x,y),P(x+1,y),P(x+1,y+1),P(x,y+1)],col,'#d9d0c540')}
 // Back glazing, sky and distant skyline.
 for(let x=0;x<W;x++){poly([P(x,0,0),P(x+1,0,0),P(x+1,0,75),P(x,0,75)],'#cee5ef','#f7f9f8');const hh=15+(x*19%37);poly([P(x+.15,0,0),P(x+.70,0,0),P(x+.70,0,hh),P(x+.15,0,hh)],'#accbdc88');line(P(x,0,0),P(x,0,76),'#f5f7f3',3)}
 for(let y=0;y<H;y++){poly([P(0,y,0),P(0,y+1,0),P(0,y+1,70),P(0,y,70)],'#d2e5eb','#f8faf8');line(P(0,y,0),P(0,y,70),'#f5f7f4',3)}
 line(P(0,0,76),P(W,0,76),'#f5f3eb',5);line(P(0,0,71),P(0,H,71),'#f5f3eb',5);
 for(const o of objects.filter(o=>o.kind==='rug'))poly([P(o.x,o.y),P(o.x+o.w,o.y),P(o.x+o.w,o.y+o.h),P(o.x,o.y+o.h)],'#e5dac7','#cabcaa');
 for(const [t,x,y] of [['PM office',2.8,3.7],['Owner office',8.5,3.7],['External PM',14.5,3.7],['PM · restricted servers',1.8,3.3],['Planning',3.5,11.7],['Internal development',11,7.8],['External development',11,11.5],['Rest area',14,17.7],['Marketing',3,16.5],['Entrance / time-in',21,17.7]])label(t,x,y);
 const scene=objects.filter(o=>o.kind!=='rug').map(o=>({d:o.x+o.y+(o.w+o.h)/2,fn:()=>furniture(o)}));
 for(const [,x,y] of [...stations,['owner',8,1]])scene.push({d:x+y+.8,fn:()=>chair(x,y)});
 for(let i=0;i<rest.length;i++)if(i%3!==2||i%2===1){const [x,y]=rest[i];scene.push({d:x+y+.8,fn:()=>chair(x,y)});}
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
 },[]);
 return <canvas ref={ref} width="1100" height="720" aria-label="Isometric virtual office; status cards provide authoritative agent activity."/>;
}
