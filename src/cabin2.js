/* KANAT 01 — detachable panoramic gondola. Metres, +Z is the valley view. */
(function(){
'use strict';
const TAU=2*Math.PI,HALF=Math.PI*.5;
window.buildReturnCabin=function buildCabin(number=1){
 const serial=String(number).padStart(2,'0');
 const T=window.THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),C=c=>new T.Color(c);
 const {sin,cos,abs,max,min}=Math,UP=V(0,1,0),X=V(1,0,0),Z=V(0,0,1),signs=[-1,1];
 const root=new T.Group(),suspension=new T.Group(),body=new T.Group(),doors=signs.map(()=>new T.Group());
 root.name='КАНАТ · '+serial;root.add(suspension);suspension.position.y=6.565;suspension.add(body);body.position.y=-6.565;
 body.name='Салон и подвес';doors.forEach((g,i)=>{g.name='Створка '+(i+1);body.add(g)});
 const std=(roughness,metalness,p={})=>new T.MeshStandardMaterial({roughness,metalness,side:T.DoubleSide,vertexColors:true,...p});
 const paint=std(.235,.21),rubber=std(.72,.025),metal=std(.32,.62),fabric=std(.78,0),timber=std(.51,.02);
 const lamp=new T.MeshBasicMaterial({color:0xffe4bd,side:T.DoubleSide,toneMapped:false});
 const glass=std(.1,.08,{transparent:true,opacity:.24,depthWrite:false});glass.forceSinglePass=true;
 const red=0xe33023,deep=0xa71915,vivid=0xf43a28,black=0x151e23,seal=0x101619,gun=0x35434b,steel=0x78868d,silver=0xd0d9d8,brass=0xbf9661,ivory=0xf6e9d3,hide=0xad6443,caramel=0xc9895e;
 const dusk={value:0};
 // Interior-facing windows remain clear. On the outside, the grazing reflection
 // picks up the sky and a low mountain horizon even without an environment map.
 glass.onBeforeCompile=shader=>{
   shader.uniforms.uCabinNight=dusk;
   shader.fragmentShader='uniform float uCabinNight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',[
    'vec3 eye=normalize(vViewPosition);vec3 r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);',
    'float f=pow(1.-clamp(abs(dot(eye,normal)),0.,1.),2.7);',
    'float skyline=.034+.049*sin(7.*r.x+2.*r.z)+.017*sin(16.*r.z+25.*r.x)+.013*sin(42.*r.x-29.*r.z);',
    'float sky=smoothstep(-.03,.03,r.y-skyline);',
    'vec3 env=mix(vec3(.032,.087,.106),vec3(.35,.59,.74),sky);',
    'env+=vec3(.1,.13,.128)*exp(-abs(r.y-skyline)*11.);',
    'env+=vec3(.27,.28,.3)*smoothstep(.994,.9998,cos(12.*r.x+2.6*r.y))*smoothstep(-.06,.58,r.y);',
    'env*=mix(vec3(1.),vec3(.14,.21,.34),uCabinNight);',
    'outgoingLight=gl_FrontFacing?outgoingLight*.33+env*(.87+f):vec3(.16,.25,.29)+env*.23;',
    'diffuseColor.a=gl_FrontFacing?clamp(.265+f*.425+sky*.065,.22,.77):(.052+.1*f);',
    '#include <opaque_fragment>'
   ].join('\n'));
 };
 for(const m of [paint,metal]){
   m.onBeforeCompile=shader=>{
     shader.uniforms.uCabinNight=dusk;shader.uniforms.uPainted={value:m===paint?1:0};
     shader.fragmentShader='uniform float uCabinNight,uPainted;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',[
      'vec3 eye=normalize(vViewPosition);vec3 r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);',
      'float sky=smoothstep(-.08,.44,r.y);float rail=exp(-abs(r.y-.12)*28.);',
      'float edge=pow(1.-clamp(abs(dot(eye,normal)),0.,1.),3.);',
      'float s=(.018+.195*rail+.13*sky+.073*edge)*(1.-.68*uCabinNight);',
      'outgoingLight+=s*mix(vec3(.7,.83,.92),vec3(.38,.32,.32),uPainted);',
      'outgoingLight+=diffuseColor.rgb*(.08+.13*uCabinNight)*uPainted;',
      '#include <opaque_fragment>'
     ].join('\n'));
   };
 }
 const batches=new Map(),colors=new Map();
 const tint=c=>{if(!colors.has(c))colors.set(c,C(c));return colors.get(c)};
 function get(g,m){
  const k=g.id+':'+m.id;
  if(!batches.has(k))batches.set(k,{g,m,p:[],n:[],c:[],i:[]});return batches.get(k)
 }
 const q=new T.Quaternion(),mv=new T.Matrix4(),normalMatrix=new T.Matrix3(),vec=V(),I=new T.Quaternion();
 function add(g,m,c,geo,pos,scale,rot=I){
  const b=get(g,m),id=b.p.length/3,K=tint(c),P=geo.attributes.position,N=geo.attributes.normal;
  mv.compose(pos,rot,scale);normalMatrix.getNormalMatrix(mv);
  for(let j=0;j<P.count;j++){
   vec.fromBufferAttribute(P,j).applyMatrix4(mv);b.p.push(vec.x,vec.y,vec.z);
   vec.fromBufferAttribute(N,j).applyMatrix3(normalMatrix).normalize();b.n.push(vec.x,vec.y,vec.z);b.c.push(K.r,K.g,K.b)
  }
  if(geo.index){for(const j of geo.index.array)b.i.push(id+j)}else for(let j=0;j<P.count;j++)b.i.push(id+j)
 }
 function face(g,m,c,A,B,D,E,norms){
  const b=get(g,m),id=b.p.length/3,K=tint(c),n=B.clone().sub(A).cross(E.clone().sub(A)).normalize();
  let i=0;for(const p of [A,B,D,E]){const h=norms?norms[i++]:n;b.p.push(p.x,p.y,p.z);b.n.push(h.x,h.y,h.z);b.c.push(K.r,K.g,K.b)}
  b.i.push(id,id+1,id+2,id,id+2,id+3)
 }
 const cube=new T.BoxGeometry(1,1,1),cylinders={},roundCache=new Map(),one=V(1,1,1);
 function box(g,m,c,x,y,z,w,h,d,rot=I){add(g,m,c,cube,V(x,y,z),V(w,h,d),rot)}
 function line(g,m,c,A,B,r,k=8){
  const d=B.clone().sub(A),L=d.length(),geo=cylinders[k]||(cylinders[k]=new T.CylinderGeometry(1,1,1,k));
  add(g,m,c,geo,A.clone().lerp(B,.5),V(r,L,r),q.setFromUnitVectors(UP,d.normalize()))
 }
 function tube(g,m,c,path,r,n=14,k=8){
  const geo=new T.TubeGeometry(new T.CatmullRomCurve3(path),n,r,k,false);add(g,m,c,geo,V(),one)
 }
 function bolt(g,x,y,z,axis,r=.019){
  const p=V(x,y,z),t=a=>p.clone().addScaledVector(axis,a*r);
  line(g,metal,steel,t(-.1),t(.25),r*1.33,10);line(g,metal,silver,t(.24),t(.98),r,6)
 }
 function softBox(g,m,c,x,y,z,w,h,d,r,angle=0){
  let k=[w,h,d,r].join('/'),geo=roundCache.get(k);
  if(!geo){
   const a=w/2-r,b=h/2-r,shape=new T.Shape(),R=r*.55;
   shape.moveTo(-a,-b-R);shape.lineTo(a,-b-R);shape.quadraticCurveTo(a+R,-b-R,a+R,-b);
   shape.lineTo(a+R,b);shape.quadraticCurveTo(a+R,b+R,a,b+R);shape.lineTo(-a,b+R);
   shape.quadraticCurveTo(-a-R,b+R,-a-R,b);shape.lineTo(-a-R,-b);shape.quadraticCurveTo(-a-R,-b-R,-a,-b-R);
   geo=new T.ExtrudeGeometry(shape,{depth:d-.9*r,bevelEnabled:true,bevelSegments:3,bevelSize:r*.45,bevelThickness:r*.45,curveSegments:3});
   geo.translate(0,0,-d/2+.45*r);roundCache.set(k,geo)
  }
  add(g,m,c,geo,V(x,y,z),one,angle?new T.Quaternion().setFromAxisAngle(Z,angle):I)
 }
 function flush(){
  for(const b of batches.values()){
   const geo=new T.BufferGeometry();
   for(const [name,data] of [['position',b.p],['normal',b.n],['color',b.c]])geo.setAttribute(name,new T.Float32BufferAttribute(data,3));
   geo.setIndex(b.i);geo.computeBoundingSphere();const mesh=new T.Mesh(geo,b.m);
   mesh.castShadow=mesh.receiveShadow=b.m!==lamp&&b.m!==glass;
   if(b.m===glass)mesh.renderOrder=4;b.g.add(mesh)
  }batches.clear()
 }
 // Rounded cross sections. The port side is deliberately interrupted at the
 // door reveal; transparent and opaque surfaces use the same profile.
 function ring(p){
  const [y,w,d,r]=p,points=[],normals=[];
  for(let i=0;i<4;i++){
   const sx=i<2?1:-1,sz=i===0||i===3?1:-1;
   for(let j=0;j<=8;j++){
    const a=i*HALF+j*HALF/8;
    points.push(V(sx*(w-r)+r*sin(a),y,sz*(d-r)+r*cos(a)));normals.push(V(sin(a),0,cos(a)))
   }
   if(i===2){points.push(V(-w,y,-.69),V(-w,y,.69));normals.push(V(-1,0,0),V(-1,0,0))}
  }
  return {points,normals}
 }
 function band(m,c,profiles,open=false,corner=false){
  const sections=profiles.map(ring);let low=sections[0];
  for(let step=1;step<profiles.length;step++){
   const hi=sections[step],n=low.points.length;
   for(let i=0;i<n;i++){
    if(open&&i===27)continue;
    const j=(i+1)%n,A=low.points[i],B=low.points[j],D=hi.points[j],E=hi.points[i],nx=low.normals[i],ny=low.normals[j];
    const r0=i<27?i%9:(i-2)%9;
    const mm=corner&&r0>=2&&r0<=5?(r0===2||r0===5?rubber:paint):m;
    const cc=mm===paint&&corner?red:mm===rubber&&corner?seal:c;
    const incline=(p,n,k)=>{const h=k.clone().sub(p);return V(n.x*h.y,-n.dot(h),n.z*h.y).normalize()};
    const na=incline(A,nx,E),nb=incline(B,ny,D);
    const normalAt=(norm,j,t)=>{
     const lo=sections[max(0,t-1)].points[j],hi=sections[min(sections.length-1,t+1)].points[j];
     return incline(lo,norm,hi);
    };
    face(body,mm,cc,A,B,D,E,profiles.length>2?[normalAt(nx,i,step-1),normalAt(ny,j,step-1),normalAt(ny,j,step),normalAt(nx,i,step)]:[na,nb,nb,na])
   }
   low=hi
  }
 }
 function cap(m,c,p,down=false){
  const loop=ring(p).points,center=V(0,p[0],0);
  for(let j=0;j<loop.length;j++){
    let a=loop[j],b=loop[(j+1)%loop.length];if(down)[a,b]=[b,a];
    face(body,m,c,a,b,center,center)
  }
 }
 // Scuff rail and rolled lower shell.
 const belly=[[-.227,1.124,1.358,.422],[-.213,1.193,1.418,.427],[-.149,1.287,1.518,.444],[-.081,1.345,1.584,.451],[-.031,1.36,1.606,.448]];
 cap(rubber,gun,belly[0],true);band(paint,deep,belly);
 band(rubber,black,[[-.107,1.33,1.571,.45],[-.087,1.373,1.609,.449],[-.054,1.382,1.616,.448],[-.018,1.372,1.613,.447],[.002,1.352,1.602,.45]]);
 band(paint,red,[[0,1.352,1.602,.45],[.063,1.36,1.61,.446],[.319,1.36,1.61,.446],[.365,1.345,1.595,.428],[.39,1.33,1.58,.422]],true);
 band(rubber,seal,[[.384,1.34,1.59,.424],[.414,1.347,1.597,.431],[.451,1.333,1.583,.426]],true);
 band(metal,steel,[[.405,1.348,1.598,.431],[.418,1.348,1.598,.431]],true);
 const glazing=[[.448,1.319,1.569,.424],[.763,1.338,1.588,.435],[1.28,1.351,1.601,.443],[1.815,1.34,1.59,.444],[2.133,1.309,1.559,.446],[2.247,1.281,1.531,.448]];
 band(glass,0x7ba6aa,glazing,true,true);
 // Deep glossy roof visor, continuous roof rim and inset equipment tray.
 band(rubber,black,[[2.235,1.294,1.544,.447],[2.262,1.339,1.581,.45],[2.314,1.379,1.62,.459],[2.35,1.387,1.624,.462]]);
 band(paint,red,[[2.324,1.386,1.624,.461],[2.36,1.413,1.646,.472],[2.404,1.42,1.65,.48],[2.485,1.404,1.63,.487],[2.554,1.358,1.584,.49],[2.611,1.28,1.498,.489],[2.657,1.142,1.342,.47],[2.68,.995,1.19,.425]]);
 cap(paint,red,[2.68,.995,1.19,.425]);
 cap(rubber,gun,[2.25,1.29,1.54,.446],true);
 band(metal,gun,[[2.638,1.222,1.428,.489],[2.651,1.2,1.395,.473],[2.666,1.142,1.342,.47]]);
 // The complete rounded window reveal is visible from the passenger seat.
 function interiorRing(y,w,d,r,H,m,c){
  band(m,c,[[y,w,d,r],[y+H,w,d,r]]);
 }
 interiorRing(2.182,1.255,1.506,.433,.073,rubber,black);
 interiorRing(2.187,1.246,1.497,.429,.027,lamp,ivory);
 band(rubber,black,[[.354,1.251,1.501,.403],[.433,1.26,1.51,.417],[.454,1.323,1.573,.425]],true);
 for(const s of signs){
  for(const t of signs){
   const path=glazing.map(([y,w,d,r])=>V(s*(w-r*.283),y,t*(d-r*.283)));
   tube(body,rubber,black,path,.061,12,8);
   tube(body,metal,steel,path.map(p=>V(p.x-s*.052,p.y,p.z-t*.052)),.024,10,7);
  }
  // Door jambs and mullions.
  box(body,rubber,black,-1.298,1.13,s*.703,.123,2.266,.074);
  box(body,metal,steel,-1.33,1.127,s*.68,.059,2.246,.018);
  const path=glazing.map(([y,w])=>V(w,y,s*.728));
  tube(body,rubber,seal,path,.033,11,8);
  // Segmented front and rear lamp blades.
  for(const t of signs){
   const x=t*.782;
   softBox(body,rubber,seal,x,.174,s*1.616,.188,.066,.027,.022);
   box(body,lamp,ivory,x,.176,s*1.631,.138,.022,.008);
   for(const a of [-1,1])bolt(body,x+a*.065,.093,s*1.609,V(0,0,s),.009);
  }
  box(body,metal,gun,s*.792,2.683,0,.095,.052,1.91);
  for(let k=-2;k<=2;k++)bolt(body,s*.793,2.713,k*.414,UP,.018);
  for(let j=0;j<7;j++)box(body,rubber,black,0,2.683,s*(.661+.064*j),1.08,.026,.033);
 }
 // Independent sliding leaves, full-height clear centre when open.
 doors.forEach((g,i)=>{
  const s=signs[i],z=.341*s,x=-1.389;
  box(g,paint,red,x,.183,z,.057,.366,.674);
  box(g,rubber,seal,x,.401,z,.06,.069,.677);
  box(g,metal,gun,x,2.212,z,.058,.107,.674);
  box(g,metal,gun,x,.018,z,.062,.036,.674);
  for(const edge of [s*.026,s*.661]){
   box(g,rubber,black,x,1.123,edge,.055,2.237,.046);
   box(g,metal,steel,x-.0285,1.112,edge,.004,2.205,.013)
  }
  const a=z-.30,b=z+.30;
  face(g,glass,0x82aab1,V(x,.435,a),V(x,.435,b),V(x,2.161,b),V(x,2.161,a));
  box(g,rubber,black,x-.012,1.063,s*.076,.022,.406,.055);
  box(g,metal,silver,x-.026,1.063,s*.076,.008,.321,.026);
  for(let y of [.075,.305])for(let zz of [.074,.598])bolt(g,x-.024,y,s*zz,V(-1,0,0),.007);
  box(g,paint,deep,x-.029,.055,z,.003,.013,.536);
 });
 box(body,metal,gun,-1.378,2.28,0,.077,.067,2.71);
 box(body,metal,silver,-1.34,-.001,0,.16,.022,1.427);
 for(let k=-2;k<=2;k++)box(body,rubber,seal,-1.333+.028*k,.011,0,.01,.006,1.335);
 // The passenger floor, open aisle and upholstered seats.
 cap(rubber,black,[-.013,1.345,1.592,.446]);
 for(let j=-11;j<=11;j++){
  const x=j*.109,L=abs(x)<.8?2.945:2.945-.75*pow2((abs(x)-.8)/.53);
  box(body,timber,[0x927053,0x846448,0x9b7758,0x8b684a][(j+12)%4],x,-.006,0,.106,.012,L)
 }
 function pow2(x){return x*x}
 function seat(s,z,w){
   const x=s*.98;
   softBox(body,rubber,gun,x,.295,z,.531,.122,w-.024,.045);
   softBox(body,fabric,hide,x,.394,z,.563,.153,w-.025,.068);
   softBox(body,fabric,caramel,x,.467,z,.476,.039,w-.078,.018);
   softBox(body,fabric,hide,s*1.185,.692,z,.151,.558,w-.033,.066,-.107*s);
   softBox(body,fabric,caramel,s*1.12,.762,z,.064,.374,w-.104,.03,-.108*s);
   for(const e of signs){
    const zz=z+e*(w/2-.054);
    line(body,fabric,ivory,V(s*.765,.457,zz),V(s*1.132,.457,zz),.005,6);
    line(body,fabric,brass,V(s*1.078,.556,zz),V(s*1.122,.9,zz),.006,6)
   }
   box(body,metal,gun,s*1.088,.153,z,.134,.299,.098);
   box(body,lamp,ivory,s*.725,.277,z,.018,.019,w-.075);
 }
 for(const z of [-.828,0,.828])seat(1,z,.815);
 for(const z of [-1.027,1.027])seat(-1,z,.571);
 for(const s of signs){
   const z=s*1.39;
   for(const d of signs){
    tube(body,metal,silver,[V(d*1.044,.385,z-.094*s),V(d*1.015,.587,z),V(d*.901,.655,z+.077*s),V(d*.72,.665,z+.087*s)],.023,10,10);
    line(body,metal,brass,V(d*.724,.665,z+.087*s),V(d*.754,.665,z+.087*s),.034,10);
   }
   softBox(body,rubber,gun,0,.196,s*1.535,1.89,.362,.058,.035);
   box(body,timber,0xc79d73,0,.32,s*1.501,1.775,.051,.015);
   box(body,lamp,ivory,0,.085,s*1.504,1.69,.012,.013);
   line(body,timber,0xb7804d,V(-.739,.665,z+.087*s),V(.739,.665,z+.087*s),.031,12);
   tube(body,metal,silver,[V(-1.247,.48,s*.731),V(-1.151,.66,s*.731),V(-1.151,1.921,s*.731),V(-1.244,2.213,s*.731)],.021,14,8);
   line(body,rubber,gun,V(-1.128,.966,s*.731),V(-1.128,1.4,s*.731),.025,10);
   box(body,lamp,ivory,s*.988,2.227,0,.065,.03,2.472);
   box(body,metal,black,s*.725,2.235,0,.11,.026,2.296);
   for(let j=0;j<17;j++)box(body,metal,steel,s*.725,2.212,(j-8)*.121,.082,.012,.028);
 }
 softBox(body,rubber,0x596267,0,2.232,0,1.32,.053,2.41,.024);
 // Printed enamel mark, kept well below the panoramic viewing area.
 function label(){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=160;
  const a=cv.getContext('2d',{willReadFrequently:true});a.lineJoin='round';a.lineCap='square';a.fillStyle=a.strokeStyle='#fffaf0';a.lineWidth=12;
  a.beginPath();a.moveTo(19,42);a.lineTo(70,61);a.lineTo(110,96);a.lineTo(153,61);a.lineTo(207,42);a.stroke();
  a.beginPath();a.moveTo(65,95);a.lineTo(110,128);a.lineTo(156,95);a.stroke();
  a.font='bold 112px Arial,sans-serif';a.textBaseline='middle';
  for(let j=0;j<5;j++)a.fillText('KANAT'[j],252+98*j,88);a.fillRect(771,30,4,104);
  a.font='500 112px Arial,sans-serif';a.fillText(serial,831,88);
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false})
 }
 const decal=label();
 for(const s of signs){
   let o=new T.Mesh(new T.PlaneGeometry(1.32,.20625),decal);
   o.position.set(0,.193,s*1.613);o.rotation.y=s>0?0:Math.PI;o.renderOrder=5;body.add(o)
 }
 const sideLabel=new T.Mesh(new T.PlaneGeometry(1.28,.2),decal);sideLabel.rotation.y=HALF;sideLabel.position.set(1.363,.19,0);sideLabel.renderOrder=5;body.add(sideLabel);
 // Isolated roof mounts, clevises and bent I-section hanger.
 for(const s of signs){
   const z=s*.407;
   box(body,rubber,seal,0,2.698,z,1.885,.05,.215);
   box(body,metal,steel,0,2.753,z,1.891,.102,.19);
   box(body,metal,gun,0,2.821,z,1.635,.046,.233);
   for(const x of [-.812,-.538,.538,.812])bolt(body,x,2.824,z,UP,.034);
   box(body,metal,black,0,2.876,z,.651,.081,.305);
   box(body,metal,gun,0,3.018,z,.474,.265,.114);
   line(body,metal,gun,V(0,3.146,z-.057),V(0,3.146,z+.057),.238,20);
   line(body,metal,steel,V(0,3.146,z+s*.053),V(0,3.146,z+s*.091),.162,18);
   bolt(body,0,3.146,z+s*.091,V(0,0,s),.092);
   for(const dx of signs)bolt(body,dx*.246,2.922,z,UP,.022);
 }
 line(body,metal,steel,V(0,3.146,-.48),V(0,3.146,.48),.12,16);
 line(body,metal,black,V(0,3.146,-.244),V(0,3.146,.244),.224,20);
 const arm=new T.CatmullRomCurve3([V(0,3.146,0),V(.084,3.43,0),V(.464,3.77,0),V(.725,4.12,0),V(.782,4.57,0),V(.773,5.492,0),V(.711,5.89,0),V(.536,6.101,0),V(.116,6.298,0)]);
 const path=arm.getPoints(30);
 function sweep(offset,width,z0,z1,c){
  let prev;
  for(let i=0;i<path.length;i++){
   const p=path[i],t=path[min(i+1,path.length-1)].clone().sub(path[max(i-1,0)]).normalize();
   const normal=V(-t.y,t.x,0),a=p.clone().addScaledVector(normal,offset-width/2),b=p.clone().addScaledVector(normal,offset+width/2);
   const pp=[V(a.x,a.y,z0),V(b.x,b.y,z0),V(b.x,b.y,z1),V(a.x,a.y,z1)];
   if(prev)for(let j=0;j<4;j++){const h=(j+1)%4;face(body,metal,c,prev[j],prev[h],pp[h],pp[j])}
   else face(body,metal,c,pp[3],pp[2],pp[1],pp[0]);
   if(i===path.length-1)face(body,metal,c,...pp);
   prev=pp;
  }
 }
 sweep(0,.198,-.064,.064,gun);
 for(const s of signs)sweep(s*.109,.039,-.141,.141,steel);
 for(const s of signs){
  tube(body,metal,black,[V(.017,3.21,s*.094),V(.144,3.48,s*.094),V(.493,3.826,s*.094),V(.739,4.14,s*.094),V(.792,5.31,s*.094),V(.707,5.855,s*.094),V(.52,6.075,s*.094),V(.099,6.28,s*.094)],.018,25,6);
  for(let y of [4.347,5.371]){
    box(body,metal,gun,.779,y,s*.094,.185,.117,.074);
    for(const dx of signs)bolt(body,.779+dx*.053,y,s*.133,V(0,0,s),.028)
  }
  box(body,paint,red,.779,4.837,s*.072,.13,.302,.021);
  for(let j=0;j<2;j++)box(body,metal,ivory,.779,4.757+.134*j,s*.085,.093,.027,.007);
 }
 // The clamp cradles the cable from below. No fictitious rope is added.
 box(body,metal,gun,.04,6.313,0,.357,.157,.496);
 line(body,metal,steel,V(.082,6.275,-.369),V(.082,6.275,.369),.116,16);
 box(body,metal,steel,0,6.421,0,.202,.126,.844);
 for(const s of signs){
  const z=s*.251;
  bolt(body,.082,6.275,s*.367,V(0,0,s),.074);
  box(body,metal,black,0,6.491,z,.174,.096,.232);
  for(const t of signs){
    box(body,metal,steel,t*.058,6.515,z,.042,.078,.201);
    line(body,metal,silver,V(t*.058,6.546,z-.1),V(t*.058,6.546,z+.1),.019,10)
  }
  bolt(body,.106,6.406,z,X,.043);bolt(body,-.105,6.406,z,V(-1,0,0),.043);
  for(let j=0;j<6;j++)line(body,metal,j%2?silver:gun,V(0,6.397,s*(.363+j*.039)),V(0,6.397,s*(.398+j*.039)),.062,10)
 }
 flush();
 const dayLight=C(0xfff1d6),nightLight=C(0xffcb86);
 function update(open,night,swing){
  const v=min(1,max(0,+open||0)),n=min(1,max(0,+night||0));
  for(let i=0;i<2;i++)doors[i].position.z=signs[i]*.683*v;
  suspension.rotation.z=min(.018,max(-.018,Number(swing)||0));
  dusk.value=n;lamp.color.copy(dayLight).lerp(nightLight,n).multiplyScalar(.69+2.6*n);
  fabric.emissive.setRGB(.123*n,.058*n,.027*n);
  timber.emissive.setRGB(.079*n,.045*n,.021*n);
  rubber.emissive.setRGB(.011*n,.011*n,.013*n);
 }
 update(0,0,0);return {root,update};
};
})();
