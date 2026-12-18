/* Biamino — viewer, camera choreography and interaction state. */
(() => {
'use strict';
const $=id=>document.getElementById(id), all=q=>Array.from(document.querySelectorAll(q));
const body=document.body,screen=$('view'),narrow=()=>innerWidth/innerHeight<.92;
const params=new URLSearchParams(location.search), clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,x)=>a+(b-a)*x;
const smooth=x=>(x=clamp(x),x*x*(3-2*x)),lerp=(x,y,t)=>mix(x,y,smooth(t)),fnum=(n,k=0)=>n.toLocaleString('ru-RU',{maximumFractionDigits:k,minimumFractionDigits:k});
const icon=(id,v)=>$(id).querySelector('use').setAttribute('href','#'+v);
function tip(text){$('notice').textContent=text;$('notice').classList.add('active');clearTimeout(tip.timer);tip.timer=setTimeout(()=>$('notice').classList.remove('active'),2600)}
const low=params.get('quality')==='low'||(params.get('quality')!=='high'&&(matchMedia('(pointer:coarse)').matches||innerWidth<760||navigator.hardwareConcurrency<=4));
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const album=['kanat','evening','layers','platform','valley','flight'];let frameNo=0;
function poster(){let name=album[frameNo];$('poster').style.backgroundImage='url("assets/'+name+'.jpg")'}
poster();
function fallback(error){
 console.error(error);body.classList.add('failed');body.classList.remove('waiting');$('fallback').hidden=false;
 $('album').onclick=()=>{frameNo=(frameNo+1)%album.length;poster();$('fallText').textContent=(frameNo+1)+' / 6    ·    '+['Верхняя станция','Вечер','Архитектурные слои','Перрон','Из кабины','Над долиной'][frameNo];$('album').firstChild.textContent='Следующий кадр '}
}
function main(){
 const T=THREE,V=(...a)=>new T.Vector3(...a),camera=new T.PerspectiveCamera(48,1,.065,4800);
 const renderer=new T.WebGLRenderer({canvas:screen,antialias:!low,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const w=kanatWorld(renderer,camera,low),route=w.route,scene=w.scene,audio=makeAudio(),measure=makeDimensions(camera,w);
 const S={mode:'overview',detail:false,variant:params.get('car')==='2'?1:0,night:0,dark:0,step:6,floor:6,explode:0,spread:0,open:0,distance:0,moving:false,cam:'side',direction:1,speed:1,run:false,auto:0,tour:0,filmrun:false,tm:0};
 const R=route.total,trip=29,film=38;
 const F={x:0,z:-11,yaw:0,pitch:-.015,steps:0,walked:0,boarding:0,px:0,pz:0,oyaw:0},axis={x:0,z:0},keys=new Set();
 let orb={yaw:.5,pitch:.2,r:56,target:V()},panX=0,panY=0,rideYaw=0,ridePitch=0,tap=false;
 let time=0,before=0,lastZoom=0,gesture=null,curChapter=-1,animating=false,started=performance.now(),frozen=false,still=false;
 let dpr=1, initialDpr, frameDt=0,lastAdapt=0,activeDrag=false;
 const stages=[
 ['Опоры','Фундамент','12 железобетонных пилонов опираются на скалу. Крайние оси образуют прямоугольник 22 × 26 м.'],
 ['Подиум','Подиум','Платформа 30 × 34 м с двумя углублёнными каналами для кабин.'],
 ['Рамы','Несущий каркас','Разветвлённые стойки передают нагрузку на подиум. Вдоль трассы встают три опоры.'],
 ['Привод','Канатная линия','Тросы огибают возвратное колесо и опираются на ролики промежуточных опор.'],
 ['Фасад','Остекление','Панорамные витражи и деревянные ламели закрывают боковые галереи.'],
 ['Крыша','Два крыла','Гнутоклеёные балки формируют навес шириной 37,7 м. В центре остаётся проём для кабин.']
 ];
 const P=(el,x)=>{el.value=Math.round(clamp(x)*1000);el.style.setProperty('--at',100*clamp(x)+'%')};
 function resize(){
  camera.aspect=innerWidth/innerHeight;
  initialDpr=dpr=Math.min(devicePixelRatio||1,low?1.5:1.7,Math.sqrt((low?980000:2200000)/(innerWidth*innerHeight)));
  renderer.setPixelRatio(dpr);renderer.setSize(innerWidth,innerHeight,false);camera.updateProjectionMatrix()
 }
 resize();window.addEventListener('resize',resize);
 function profile(){
  $('length').textContent=fnum(R,1);$('detailLen').textContent=fnum(R,2)+' м';
  for(const small of [true,false]){
   const x=z=>small?5+(z-9)*270/291:23+(z-9)*514/291,y=y=>small?11+(6.6-y)*46/108:44+(6.6-y)*116/108;
   const points=route.profile.map(p=>x(p.z).toFixed(2)+','+y(p.y).toFixed(2)).join(' ');
   let content='',line=small?'#fbf9ee':'#222922';
   if(!small){
    for(let i=0;i<4;i++)content+='<path d="M21 '+(44+i*38.66)+'H539" stroke="#222922" stroke-opacity=".18" stroke-dasharray="3 4" stroke-width="1"/>';
    content+='<g fill="#273229" stroke="none" font-size="15" font-family="Onest,Arial"><text x="20" y="25">2 840 м</text><text x="540" y="143" text-anchor="end">2 732 м</text><text x="22" y="202">Верхняя станция</text><text x="540" y="202" text-anchor="end">Долина</text></g>'
   }
   let base=route.profile.map(p=>x(p.z).toFixed(2)+','+(y(p.y)+(small?4:9)+(small?.27:.64)*clamp(p.y-6.6-w.land.height(0,p.z),0,38)).toFixed(2)).join(' ');
   content+='<polygon points="'+base+' '+(small?'275,70 5,70':'537,181 23,181')+'" stroke="none" fill="'+line+'" opacity=".12"/>';
   content+='<polyline points="'+points+'" stroke="'+line+'" stroke-width="'+(small?1.3:2.1)+'" fill="none"/>';
   route.stations.forEach((p,i)=>{
    const a=x(p.z),b=y(p.y);if(i===1||i===5)return;
    if(i>0&&i<6){const d=small?8:17;
     content+='<path d="M'+a+' '+(b-2)+'v'+(d+2)+'m-3 -'+d+'h6" stroke="'+line+'" stroke-width="'+(small?1:2)+'"/>';
     if(!small)content+='<text x="'+a+'" y="'+(b-12)+'" font-family="monospace" font-size="13" stroke="none" fill="#48574b" text-anchor="middle">0'+(i-1)+'</text>'
    }else content+='<circle cx="'+a+'" cy="'+b+'" r="'+(small?3.4:5.2)+'" stroke="'+line+'" stroke-width="1.5" fill="#eb492a"/>';
   });
   (small?document.querySelector('.profileSvg'):$('elevation')).innerHTML=content
  }
  const calculate=()=>{let v=+$('velocity').value;$('vel').textContent=fnum(v,1)+' м/с';$('duration').textContent=fnum(R/v,1)+' с';$('velocity').style.setProperty('--at',(v-1)*100/7+'%')};
  $('velocity').oninput=calculate;calculate()
 }
 profile();
 function aim(pos,target,fov=49){
  camera.position.copy(pos);camera.up.set(0,1,0);camera.lookAt(target);
  if(Math.abs(camera.fov-fov)>.002){camera.fov=fov;camera.updateProjectionMatrix()}
 }
 function resetOrbit(){
  const assembly=S.mode==='build';orb.yaw=assembly?.58:.49;orb.pitch=assembly?.325:.16;
  orb.r=assembly?65:54;orb.target.set(0,assembly?3.3:3.6,3);panX=panY=0
 }
 resetOrbit();
 function orbit(){
  const b=S.mode==='build',mobile=narrow(),aspect=camera.aspect;
  const lift=b?S.explode:0;
  let angle=orb.yaw,angleY=orb.pitch,r=orb.r;
  const shape=clamp((1.65-aspect)/1.2);
  r*=mix(1,S.detail?1.37:1.715,shape)*(1+.22*lift);
  const target=orb.target.clone();if(b&&!S.detail){target.y+=lift*8.1-(6-S.step)*1.7}
  const pitch=angleY;
  let off=V(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(r);
  let pos=target.clone().add(off);pos.y=Math.max(pos.y,w.land.height(pos.x,pos.z)+1.6);
  const right=V(Math.cos(angle),0,-Math.sin(angle)),delta=right.multiplyScalar(panX).add(V(0,panY,0));
  target.add(delta);pos.add(delta);
  const vf=mix(47.5,64,shape);aim(pos,target,vf)
 }
 function poke(){animating=false;lastZoom=time}
 const closeViews=[[[17,-2.55,18.8],[10.45,-4.7,9.5]],[[7.4,4.6,19.4],[4.2,-0.25,8.2]],[[4.8,7.9,17.4],[11.4,6.85,7.2]],[[6,12.85,-5],[0,6.5,-12.8]],[[19,6.1,20.2],[12.3,5.7,10.1]],[[10,8.5,26.6],[4.35,9,13.2]]];
 function detail(on){
  S.detail=on;S.auto=0;S.spread=0;S.explode=0;S.step=S.floor;
  resetOrbit();
  if(on){
   const [a,b]=closeViews[S.floor-1],offset=V(...a).sub(V(...b));
   orb.target.set(...b);orb.r=offset.length();orb.pitch=Math.asin(offset.y/orb.r);orb.yaw=Math.atan2(offset.x,offset.z)
  }
  $('focus').setAttribute('aria-pressed',on);$('focus').querySelector('span').textContent=on?'Общий план':'Крупный план';
  $('measure').hidden=on;renderer.shadowMap.needsUpdate=true;buildControls()
 }
 $('focus').onclick=()=>detail(!S.detail);
 const pointers=new Map();
 function metrics(){
  let a=[...pointers.values()];return {x:a.reduce((s,p)=>s+p.x,0)/a.length,y:a.reduce((s,p)=>s+p.y,0)/a.length,d:a.length>=2?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):0}
 }
 screen.oncontextmenu=e=>e.preventDefault();
 screen.addEventListener('pointerdown',e=>{
  if(S.mode==='tour')return;
  screen.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});gesture=metrics();activeDrag=true;poke()
 });
 screen.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});let next=metrics(),dx=next.x-gesture.x,dy=next.y-gesture.y;
  if(S.mode==='overview'||S.mode==='build'){
   if(e.buttons===2||e.shiftKey||pointers.size>1){
    panX=clamp(panX-dx*orb.r/innerHeight,-24,24);panY=clamp(panY+dy*orb.r/innerHeight,-16,25);
    if(gesture.d&&next.d)orb.r=clamp(orb.r*gesture.d/next.d,8,210)
   }else{orb.yaw-=dx*.0052;orb.pitch=clamp(orb.pitch+dy*.0048,-.17,1.47)}
  }else if(S.mode==='walk'&&!F.boarding){
   F.yaw+=dx*.0045;F.pitch=clamp(F.pitch+dy*.0042,-1.23,1.24)
  }else if(S.mode==='ride'){
   rideYaw+=dx*.0048;ridePitch=clamp(ridePitch+dy*.004,-.66,.73)
  }
  gesture=next
 });
 const up=e=>{pointers.delete(e.pointerId);if(pointers.size)gesture=metrics();else{gesture=null;activeDrag=false}};
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])screen.addEventListener(ev,up);
 function zoom(f){poke();orb.r=clamp(orb.r*f,S.detail?2.4:8,210)}
 screen.addEventListener('wheel',e=>{e.preventDefault();if(['overview','build'].includes(S.mode))zoom(Math.exp(clamp(e.deltaY,-200,200)*.0014))},{passive:false});
 $('zoomin').onclick=()=>zoom(.78);$('zoomout').onclick=()=>zoom(1.28);$('resetCam').onclick=()=>{if(S.detail)detail(true);else resetOrbit();poke()};
 function setStage(index){
  S.floor=clamp(index,1,6);let info=stages[S.floor-1];
  $('stepIndex').textContent='Монтаж  /  0'+S.floor+'  из  06';$('stepTitle').textContent=info[1];$('stepDesc').textContent=info[2];
  all('#steps button').forEach((b,i)=>{b.classList.toggle('past',i<S.floor);b.classList.toggle('active',i===S.floor-1);b.setAttribute('aria-pressed',i===S.floor-1)})
 }
 $('steps').innerHTML=stages.map((s,i)=>'<button data-index="'+(i+1)+'"><span>0'+(i+1)+'</span>'+s[0]+'</button>').join('');
 all('#steps button').forEach(b=>b.onclick=()=>{S.auto=0;S.spread=0;setStage(+b.dataset.index);if(S.detail)detail(true);buildControls()});
 function buildControls(){
  $('explode').querySelector('span').textContent=S.spread?'Свести слои':'Разнести слои';
  $('explode').setAttribute('aria-pressed',!!S.spread);
  $('autoBuild').querySelector('span').textContent=S.auto?'Пауза':'Собрать';icon('autoBuild',S.auto?'pause':'play')
 }
 $('explode').onclick=()=>{if(S.detail)detail(false);S.spread=S.spread?0:1;S.auto=0;setStage(6);buildControls()};
 $('autoBuild').onclick=()=>{
  if(S.detail)detail(false);
  if(S.auto)S.auto=0;else{if(S.floor===6){setStage(1);S.step=1}S.spread=0;S.auto=time+1.35}
  buildControls()
 };
 function setView(view){S.cam=view;rideYaw=ridePitch=0;all('[data-cam]').forEach(b=>{b.classList.toggle('chosen',b.dataset.cam===view);b.setAttribute('aria-pressed',b.dataset.cam===view)})}
 all('[data-cam]').forEach(b=>b.onclick=()=>setView(b.dataset.cam));
 function play(yes){
  S.run=yes;icon('go',yes?'pause':'play');$('go').setAttribute('aria-label',yes?'Пауза':'Продолжить')
 }
 function rideRestart(){if(S.open>.05)S.depart=time+1.25;if(S.distance>=R-.001&&S.direction>0)S.direction=-1;if(S.distance<=.001&&S.direction<0)S.direction=1;play(true)}
 $('go').onclick=()=>S.run?play(false):rideRestart();
 $('reverse').onclick=()=>{S.direction*=-1;rideRestart()};
 $('speed').onclick=()=>{S.speed=S.speed===1?2:S.speed===2?.5:1;$('speed').textContent=fnum(S.speed,S.speed===.5?1:0)+'×'};
 $('seek').oninput=e=>{S.distance=+e.target.value*R/1000;play(false);S.open=0};
 function filmPlay(r){S.filmrun=r;icon('tourPlay',r?'pause':'play');$('tourPlay').setAttribute('aria-label',r?'Пауза':'Продолжить')}
 $('tourPlay').onclick=()=>{if(S.tour>=film)S.tour=0;filmPlay(!S.filmrun)};
 $('scrub').oninput=e=>{S.tour=+e.target.value/1000*film;filmPlay(false)};
 $('leaveFilm').onclick=()=>mode('overview');
 function darkMode(d){
  S.dark=d?1:0;icon('night',d?'moon':'sun');
  $('night').setAttribute('aria-label',d?'Переключить на день':'Переключить на вечер');$('night').setAttribute('aria-pressed',!!d)
 }
 $('night').onclick=()=>{if(S.mode==='tour')mode('overview');darkMode(!S.dark)};
 function mode(name,options={}){
  if(!['overview','build','walk','ride','tour'].includes(name))name='overview';
  if(S.detail)detail(false);
  const from=S.mode;S.speed=1;$('speed').textContent='1×';
  S.mode=body.dataset.mode=name;S.auto=0;S.step=S.floor=6;S.spread=S.explode=0;S.moving=false;S.direction=1;
  play(false);keys.clear();axis.x=axis.z=0;$('joystick').firstElementChild.style.transform='';
  F.boarding=0;F.walked=0;F.steps=0;$('board').textContent='Пройти в кабину →';$('walkTitle').textContent='Путь к кабине';
  if(name!=='tour'){S.filmrun=false;$('cut').style.opacity=0}
  S.distance=0;S.open=0;tap=false;
  all('#modes button').forEach(b=>{b.classList.toggle('chosen',b.dataset.mode===name);b.setAttribute('aria-pressed',b.dataset.mode===name)});
  if(name==='overview'||name==='build'){
   resetOrbit();S.distance=name==='overview'?15.6:10;animating=name==='overview'&&!reduced;started=time;
   if(name==='build'){setStage(6);S.spread=1;buildControls()}
  }else if(name==='walk'){
   Object.assign(F,{x:0,z:-6.3,yaw:0,pitch:-.018});
   $('walkHint').textContent=matchMedia('(pointer:coarse)').matches||innerWidth<741?'Джойстик слева для движения. Потяни по экрану, чтобы осмотреться.':'WASD или стрелки для движения · Потяни, чтобы осмотреться';
  }else if(name==='ride'){
   S.distance=options.s??0;S.open=options.boarded?1:0;S.depart=time+(options.boarded?1.24:.25);setView(options.cam||'side');play(options.run!==false)
  }else if(name==='tour'){S.tour=0;curChapter=-1;filmPlay(true);darkMode(false)}
  try{history.replaceState(null,'','#'+name)}catch{}
  if(from!==name){renderer.shadowMap.needsUpdate=true}
 }
 all('#modes button').forEach(b=>b.onclick=()=>mode(b.dataset.mode));
 $('film').onclick=()=>mode('tour');$('profile').onclick=()=>mode('ride');
 function stopMove(){keys.clear();axis.x=axis.z=0;activeDrag=false}
 function move(dx,dz){
  const nx=clamp(F.x+dx,-2.48,4.9),nz=clamp(F.z+dz,-17.6,14.38);
  if(F.x>2.48){F.z=clamp(nz,8.5,9.5);F.x=nx}
  else{F.z=nz;F.x=nx>2.48&&!(S.open>.95&&Math.abs(nz-9)<.51)?2.48:nx}
 }
 function board(){
  if(F.boarding){F.boarding=0;$('board').textContent='Пройти в кабину →';return}
  if(F.x>3.35){mode('ride',{boarded:true,cam:'pov'});return}
  F.px=F.x;F.pz=F.z;F.oyaw=Math.atan2(Math.sin(F.yaw),Math.cos(F.yaw));F.boarding=Math.max(.001,time);F.segment=clamp(Math.abs(9-F.z)/3.9,.92,6.3);
  $('board').textContent='Остановиться'
 }
 $('board').onclick=board;
 function walk(dt){
  let amp=0;
  if(F.boarding){
   const t=time-F.boarding,q=smooth(t/F.segment),side=smooth((t-F.segment-.35)/1.9);
   F.z=mix(F.pz,9,q);F.x=mix(mix(F.px,0,q),4.5,side);
   F.yaw=mix(mix(F.oyaw,F.pz>9?Math.PI:0,smooth(t/.9)),Math.PI/2,smooth((t-F.segment+.88)/1.1))*(1-smooth((t-F.segment-1.61)/1.16));
   F.pitch=mix(F.pitch,-.035,Math.min(1,dt*6));amp=t<F.segment+2.1?.8:0;
   if(t>F.segment+2.95){mode('ride',{boarded:true,cam:'pov'});return}
  }else{
   const held=(a,b)=>+(keys.has(a)||keys.has(b));
   const fx=held('KeyW','ArrowUp')-held('KeyS','ArrowDown')+axis.z;
   const sx=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+axis.x;
   const l=Math.max(1,Math.hypot(fx,sx)),v=dt*(keys.has('ShiftLeft')?4.65:2.85)/l;
   const dx=v*(Math.sin(F.yaw)*fx-Math.cos(F.yaw)*sx),dz=v*(Math.cos(F.yaw)*fx+Math.sin(F.yaw)*sx);
   move(dx,dz);amp=Math.min(1,Math.hypot(fx,sx));
   if(F.x>3.35){$('board').textContent='Отправиться →';$('walkTitle').textContent='В кабине'}
   else if(F.x<=2.48&&$('walkTitle').textContent==='В кабине'){$('board').textContent='Пройти в кабину →';$('walkTitle').textContent='Путь к кабине'}
  }
  const near=Math.abs(F.z-9)<2.85;S.open=mix(S.open,near?1:0,Math.min(1,dt*5.1));
  F.steps+=amp*dt*8;const eye=1.65+Math.sin(F.steps)*amp*.026+smooth((F.x-2.5)/1.1)*(-.125);
  const pos=V(F.x,eye,F.z),target=V(Math.sin(F.yaw)*Math.cos(F.pitch),Math.sin(F.pitch),Math.cos(F.yaw)*Math.cos(F.pitch));
  aim(pos,target.add(pos),narrow()?77:67)
 }
 function viewRide(s,type,manual=true){
  // Smooth the camera over each change of cable gradient. The hanger stays exactly on the cable.
  const p=route.atDistance(s),x=4.5,ny=narrow(),d=1.35;
  const prev=route.atDistance(s-d),next=route.atDistance(s+d);
  const y=(prev.y+next.y+2*p.y)*.25-6.565,z=(prev.z+next.z+2*p.z)*.25;
  const q=smooth((z-28)/46),finish=smooth((z-264)/30),cx=manual?rideYaw:0,cy=manual?ridePitch:0;
  const vibration=manual&&S.run?Math.sin(time*1.6)*.008:0;
  if(type==='pov'){
   const pos=V(x,1.55+y+vibration,z-.18),a=(S.direction===-1&&manual?Math.PI:0)+cx;
   const pitch=clamp(cy-.055-.185*q*(1-finish),-1.1,.88);
   aim(pos,V(Math.sin(a)*Math.cos(pitch),Math.sin(pitch),Math.cos(a)*Math.cos(pitch)).add(pos),ny?86:72)
  }else if(type==='aerial'){
   const a=.52+cx,rr=ny?63:49;
   aim(V(x+Math.cos(a)*rr,y+clamp(44+cy*30,21,75),z+Math.sin(a)*rr),V(0,y-3,z-9),ny?63:53);
  }else{
   const radius=(ny?17:12.5)*(1-.34*(1-smooth((z-15)/18))),angle=mix(.16,2.2,q)+cx;
   let pos=V(x+radius*Math.sin(angle),y+mix(2.2,5.5,smooth((z-21)/19))+cy*8,z+radius*Math.cos(angle));
   const at=V(x,y+2.4-vibration,z+mix(-1.1,1.3,q));
   if(finish>0){
    // Blend on a circular arc, even when the visitor has orbited behind the car.
    const azimuth=Math.atan2(.32+2.35*Math.sin(cx),-8.25);
    const a=angle+finish*Math.atan2(Math.sin(azimuth-angle),Math.cos(azimuth-angle));
    const r=mix(radius,Math.hypot(.32+2.35*Math.sin(cx),8.25),finish);
    pos.set(x+r*Math.sin(a),mix(pos.y,y+2.42+cy*3,finish),z+r*Math.cos(a));
    at.lerp(V(x,y+2.32,z),finish)
   }
   pos.y=Math.max(pos.y,w.land.height(pos.x,pos.z)+2);aim(pos,at,ny?61:49)
  }
 }
 function ride(dt){
  if(S.run&&time>=S.depart && S.open<.01){
   const progress=Math.min(dt,time-S.depart);
   S.distance=clamp(S.distance+progress*S.direction*S.speed*R/trip,0,R);S.moving=true;
   if(S.distance===R||S.distance===0){play(false);S.moving=false}
  }else S.moving=false;
  const end=S.distance===R||S.distance===0;
  S.open=mix(S.open,!S.run&&end?1:0,Math.min(1,dt*5.9));
  if(S.open<.005)S.open=0;
  const p=route.atDistance(S.distance);P($('seek'),S.distance/R);
  $('height').textContent=fnum(2840+p.y-6.6)+' м';
  $('runM').textContent=fnum(S.distance)+' м';
  $('remaining').textContent=(!S.run&&end)?(S.distance===R?'Нижняя станция · Долина':'Верхняя станция · Канат'):'До станции '+fnum(S.direction>0?R-S.distance:S.distance)+' м';
  $('rideLabel').textContent='Кабина 0'+(S.variant+1)+'   /   '+(S.direction>0?'Спуск':'Подъём');viewRide(S.distance,S.cam)
 }
 $('rideTag').onclick=()=>{
   S.variant=1-S.variant;renderer.shadowMap.needsUpdate=true;
   tip(S.variant?'02   /   Astra · Codex':'01   /   Opus · Devin')
 };
 const joy=$('joystick');
 function joyMove(e){let b=joy.getBoundingClientRect(),x=e.clientX-(b.left+b.width/2),y=e.clientY-(b.top+b.height/2);let r=Math.max(32,Math.hypot(x,y));axis.x=x/r;axis.z=-y/r;joy.firstElementChild.style.transform='translate('+axis.x*27+'px,'+(-axis.z*27)+'px)'}
 joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);joyMove(e)};
 joy.onpointermove=e=>{if(joy.hasPointerCapture(e.pointerId))joyMove(e)};
 joy.onlostpointercapture=()=>{axis.x=axis.z=0;joy.firstElementChild.style.transform=''};
 function tour(dt){
  if(S.filmrun){S.tour=Math.min(film,S.tour+dt);if(S.tour>=film)filmPlay(false)}
  const t=S.tour,starts=[0,6.8,13.4,18.1,22.6,29.4,33.6,38.01],words=['Над Тянь-Шанем','От скалы до кровли','Верхняя станция','Посадка','Вдоль склона','Долина','Синий час'];
  const j=starts.findIndex(x=>x>t)-1,q=clamp((t-starts[j])/(starts[j+1]-starts[j])),m=narrow();
  if(j!==curChapter){curChapter=j;$('chapter').textContent='КАНАТ   /   0'+(j+1)+'   —   07';$('caption').textContent=words[j];renderer.shadowMap.needsUpdate=true}
  S.explode=0;S.step=6;S.open=0;S.night=0;S.moving=false;S.distance=0;
  $('cut').style.opacity=Math.max(0,1-Math.min(t-starts[j],starts[j+1]-t)/.18)*(t>.2&&t<film-.2?.84:0);
  if(j===0){
   S.distance=19-q*3;
   const a=mix(-.63,.37,q),r=mix(98,53,smooth(q))*(m?1.39:1);aim(V(r*Math.sin(a),mix(32,10,q),r*Math.cos(a)),V(0,3.7,4),m?64:45)
  }else if(j===1){
   S.step=clamp(1+q*6.1,1,6);S.explode=.7*(1-smooth((q-.64)/.35));const a=.8-q*.64,r=m?103:65;aim(V(Math.sin(a)*r,26-q*6,Math.cos(a)*r),V(0,mix(-6,4,q),3),m?57:48)
  }else if(j===2){
   const cut=15.25;
   $('cut').style.opacity=Math.max(+$('cut').style.opacity,.8*clamp(1-Math.abs(t-cut)/.14));
   if(t<cut){
    const f=(t-13.4)/(cut-13.4);S.step=4;S.distance=f*5;
    aim(V(6.8-f*2.9,12.8+.85*f,-4.6-.48*f),V(0,6.5,-12.8),m?68:48)
   }else{
    const f=(t-cut)/(18.1-cut),pos=V(.5*Math.sin(f*3),1.65,-2.05+f*9.95);
    aim(pos,V(.55+3.5*f,3.4-f,13.7-3*f),m?77:62)
   }
  }else if(j===3){
   S.open=1-smooth((q-.40)/.27);S.distance=18*clamp((q-.67)/.33)**2;S.moving=q>.67;
   const pos=V(.12+q*1.3,1.48+q*.36,6+q*6.4);aim(pos,V(4.5,1.65,9+S.distance),m?74:58)
  }else if(j===4){S.distance=mix(18,R*.59,q);S.moving=true;viewRide(S.distance,'side',false)}
  else if(j===5){S.distance=mix(R*.59,R*.87,q);S.moving=true;viewRide(S.distance,'pov',false)}
  else{S.night=.93+.07*q;S.distance=15.8;const a=.47+q*.37,r=mix(44,63,q)*(m?1.46:1);aim(V(Math.sin(a)*r,8+q*12,Math.cos(a)*r),V(0,4,6),m?67:50)}
  P($('scrub'),t/film);$('clock').textContent='0:'+String(Math.floor(t)).padStart(2,'0')+' / 0:38';
 }
 function loop(dt){
  time+=dt;
  if(S.mode!=='tour'){
   S.night=mix(S.night,S.dark,Math.min(1,dt*4));if(Math.abs(S.night-S.dark)<.002)S.night=S.dark;
   if(S.mode==='overview'||S.mode==='build'){
    if(S.mode==='build'){
     if(S.auto&&time>=S.auto){setStage(Math.min(6,S.floor+1));S.auto=S.floor>=6?0:time+1.4;buildControls()}
     S.step=mix(S.step,S.floor,Math.min(1,dt*6));if(Math.abs(S.step-S.floor)<.002)S.step=S.floor;
     S.explode=mix(S.explode,S.spread,Math.min(1,dt*4));if(Math.abs(S.explode-S.spread)<.002)S.explode=S.spread;
    }else if(animating){const f=smooth((time-started)/4.3);orb.yaw=mix(.555,.49,f);orb.r=mix(56,54,f);if(f===1)animating=false}
    orbit()
   }
   else if(S.mode==='walk')walk(dt);
   else ride(dt)
  }else tour(dt);
  w.update(S,time);audio.update(S.moving,time);renderer.render(scene,camera);measure(S)
 }
 function animate(ms){
  requestAnimationFrame(animate);
  if(frozen||document.hidden||$('infoPanel').open){before=ms;return}
  if(ms-before<((S.mode==='overview'&&!activeDrag&&!animating&&S.night===S.dark)?45:12))return;
  let delta=before?(ms-before)*.001:.016;before=ms;let dt=Math.min(delta,S.mode==='tour'||S.mode==='ride'?.45:.15);
  if(delta<.5&&S.mode!=='overview'){frameDt=frameDt*.88+delta*.12;if(time-lastAdapt>2.7){
   let next=frameDt>.064?dpr*.84:frameDt<.033?dpr*1.09:dpr;
   next=clamp(next,Math.min(initialDpr,.67),initialDpr);if(Math.abs(next-dpr)>.035){dpr=next;renderer.setPixelRatio(dpr)}lastAdapt=time
  }}
  loop(dt)
 }
 document.addEventListener('visibilitychange',()=>{audio.hide(document.hidden);stopMove()});
 window.addEventListener('blur',stopMove);
 $('sound').onclick=async()=>{try{const on=await audio.toggle();icon('sound',on?'audio':'muted');$('sound').setAttribute('aria-label',on?'Выключить звук':'Включить звук');$('sound').setAttribute('aria-pressed',on)}catch{tip('Звук недоступен в этом браузере')}};
 $('wide').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{tip('Полный экран недоступен')}};
 const about=()=>{$('infoPanel').showModal();$('infoPanel').scrollTop=0;stopMove()};$('passport').onclick=$('about').onclick=about;
 $('dismiss').onclick=()=>$('infoPanel').close();
 $('infoPanel').addEventListener('click',e=>{if(e.clientX<$('infoPanel').getBoundingClientRect().left)$('infoPanel').close()});
 $('snap').onclick=()=>{
  try{renderer.render(scene,camera);screen.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='KANAT-'+S.mode+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);tip('Кадр сохранён без интерфейса')},'image/png')}catch{tip('Не удалось сохранить кадр')}
 };
 window.addEventListener('keydown',e=>{
  if($('infoPanel').open||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.code==='Escape'){if(S.mode!=='overview')mode('overview');return}
  if(e.target.tagName==='INPUT'&&!e.code.startsWith('Key'))return;
  if(e.code==='Space'&&(S.mode==='ride'||S.mode==='tour')){e.preventDefault();if(!e.repeat)$(S.mode==='tour'?'tourPlay':'go').click();return}
  if(S.mode==='walk'){if(e.code.startsWith('Arrow'))e.preventDefault();if(e.code==='KeyE'&&!e.repeat)board();keys.add(e.code)}
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 screen.addEventListener('webglcontextlost',e=>{e.preventDefault();frozen=true;fallback(new Error('WebGL context lost'))});
 darkMode(params.get('light')==='night');S.night=S.dark;
 mode(location.hash.slice(1)||params.get('mode')||'overview');
 const close=Number(params.get('detail'));
 if(S.mode==='build'&&Number.isInteger(close)&&close>=1&&close<=6){setStage(close);detail(true)}
 loop(.016);requestAnimationFrame(()=>{body.classList.remove('waiting');window.kanatStart?.click();window.kanatStart=null;requestAnimationFrame(animate)});
 // Reproducible poses used by the offline smoke tests and the scene's own photo album.
 window.KANAT={mode,state:S,world:w,renderer,camera,walk:F,route,night:v=>{darkMode(v);S.night=+!!v},stage:i=>{setStage(i);S.step=S.floor},view:setView,
   hold(v=true){frozen=v;before=0},render(dt=.016){loop(dt)},look(pos,at,fov){aim(V(...pos),V(...at),fov);w.update(S,time);renderer.render(scene,camera)},
   jump(t){S.tour=clamp(t,0,film);S.filmrun=false;time=S.tour;loop(0)},position(s){S.distance=clamp(s,0,R);play(false);S.open=0;loop(0)}};
}
requestAnimationFrame(()=>requestAnimationFrame(()=>{try{main()}catch(e){fallback(e)}}))
})();
