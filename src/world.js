/* KANAT • common scene and lighting. Distances are in metres. */
(function(){
'use strict';
const T=THREE,V=(...p)=>new T.Vector3(...p),C=x=>new T.Color(x);
const clamp=(a,x=0,y=1)=>Math.max(x,Math.min(a,y)),mix=(a,b,n)=>a+n*(b-a);
function skyDome(scene){
 const u={dusk:{value:0},sec:{value:0}};
 const material=new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,toneMapped:false,
 vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',
 fragmentShader:`varying vec3 p;uniform float dusk,sec;
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 v){vec2 i=floor(v), f=fract(v);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
 float clouds(vec2 p){float n=0.;float w=.55;for(int i=0;i<5;i++){n+=w*noise(p);p=mat2(1.7,-1.25,1.25,1.7)*p+14.;w*=.48;}return n;}
 void main(){vec3 d=normalize(p);float y=max(0.,d.y);float a=pow(smoothstep(-.035,.75,y),.4);
 vec3 sun=normalize(vec3(.84,.34,.9));float s=max(0.,dot(sun,d));float halo=pow(s,10.);
 vec3 day=mix(vec3(.86,.91,.93),vec3(.16,.48,.73),a);
 vec3 night=mix(vec3(.7,.49,.46),vec3(.035,.082,.185),pow(smoothstep(-.035,.5,y),.46));
 vec3 color=mix(day,night,dusk)+vec3(.23,.14,.055)*halo;
 if(y>.012){vec2 uv=d.xz/(y+.035)*.73;uv.x+=sec*.003;
 float n=clouds(uv*vec2(.74,1.52));float m=smoothstep(.51,.79,n)*smoothstep(.03,.19,y);
 vec3 w=mix(vec3(1.,.992,.95),vec3(.37,.366,.49),dusk);color=mix(color,w,m*.81);
 vec2 star=d.xz/max(y,.08)*320.;float b=hash(floor(star));
 color+=dusk*dusk*dusk*(1.-m)*smoothstep(.997,1.,b)*(.65-smoothstep(.04,.43,length(fract(star)-.5))*.65)*smoothstep(.12,.52,y);}
 color+=vec3(1.,.82,.6)*(pow(s,120.)*.64+pow(s,1750.)*.93+smoothstep(.99976,.99995,s))*(1.-dusk);
 color+=(hash(gl_FragCoord.xy)-.5)*.004;gl_FragColor=vec4(color,1.);}`});
 const mesh=new T.Mesh(new T.SphereGeometry(3300,36,22),material);
 mesh.frustumCulled=false;mesh.renderOrder=-1000;scene.add(mesh);
 return (camera,n,t)=>{mesh.position.copy(camera.position);u.dusk.value=n;u.sec.value=t}
}
function environment(scene,renderer){
 const n=128,w=n*2,pixels=new Float32Array(n*w*4);
 for(let i=0;i<n;i++)for(let j=0;j<w;j++){
  const y=(i/n-.5)*Math.PI, a=j/w*2*Math.PI, b=Math.max(0,Math.sin(y)),d=Math.max(0,Math.cos(y)*Math.cos(a-3.95)*.925+.38*Math.sin(y));
  const sky=y>0?[.73-.44*b,.86-.28*b,1.03-.1*b]:[.2,.21,.14];
  const sun=15*Math.pow(d,180)+1.1*Math.pow(d,15);
  for(let k=0;k<3;k++)pixels[(i*w+j)*4+k]=sky[k]+[1,.9,.72][k]*sun;
  pixels[(i*w+j)*4+3]=1;
 }
 const texture=new T.DataTexture(pixels,w,n,T.RGBAFormat,T.FloatType);
 texture.mapping=T.EquirectangularReflectionMapping;texture.needsUpdate=true;
 const gen=new T.PMREMGenerator(renderer);const rt=gen.fromEquirectangular(texture);scene.environment=rt.texture;
 texture.dispose();gen.dispose();
}
function details(){
 const g=new T.Group();g.name='Пассажирский перрон';const boxes=new Map();
 function box(c,x,y,z,w,h,d){if(!boxes.has(c))boxes.set(c,[]);boxes.get(c).push([x,y,z,w,h,d])}
 const graphite=0x30363a, timber=0xaa7140, ivory=0xf6ebcf;
 function bench(x,z,side=1){
  for(const k of [-1,1]){box(graphite,x,.194,z+k*1.04,.53,.35,.068);box(graphite,x,.034,z+k*1.04,.63,.07,.14)}
  for(let i=-2;i<=2;i++)box(timber,x+i*.12,.428,z,.107,.077,2.67);
  for(let i=0;i<3;i++)box(timber,x+side*.27,.58+i*.13,z,.059,.102,2.67);
  for(const k of [-1,1])box(graphite,x+side*.31,.471,z+k*1.04,.052,.85,.055);
 }
 for(const x of [-1,1]){for(const z of [-6,1,9])bench(x*10.6,z,x)}
 for(const x of [-1,1]){
  for(const z of [-8.2,4.8,12.5]){
   box(0x555e5c,x*9.7,.235,z,1.95,.47,1.92);box(0x3e372e,x*9.7,.49,z,1.78,.04,1.76);
   box(0x58442e,x*9.7,1.02,z,.1,1.2,.1);
  }
 }
 let leaf=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:0x3f5e35,roughness:.85}),108);
 let obj=new T.Object3D(),i=0;
 for(const x of [-1,1])for(const z of [-8.2,4.8,12.5])for(let k=0;k<18;k++){
  const r=.19+(k%6)*.102,ang=k*2.39996;
  obj.position.set(x*9.7+r*Math.cos(ang),.65+(k%5)*.045,z+r*Math.sin(ang));obj.scale.set(.21,.27+(k%3)*.21,.22);obj.rotation.set(.22*Math.cos(ang),ang,.24*Math.sin(ang));obj.updateMatrix();leaf.setMatrixAt(i,obj.matrix);leaf.setColorAt(i,C(0xb4d999).multiplyScalar(.51+(i%5)*.11));i++
 }
 leaf.castShadow=leaf.receiveShadow=true;g.add(leaf);
 const texture=(label)=>{
  const c=document.createElement('canvas');c.width=1024;c.height=192;
  const a=c.getContext('2d');a.fillStyle='#202729';a.fillRect(0,0,1024,192);a.fillStyle='#e44829';a.fillRect(10,10,172,172);
  a.font='bold 105px Arial';a.fillStyle='#fff';a.textAlign='center';a.fillText('01',96,134);a.textAlign='left';
  a.font='bold 75px Arial';a.fillText(label,215,96);a.font='32px Arial';a.fillText('VALLEY    /    BOARDING',219,151);
  a.font='bold 102px Arial';a.fillText('←',860,134);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 };
 const signMat=new T.MeshBasicMaterial({map:texture('В долину'),toneMapped:false});
 for(const z of [-7.55,6.5]){
  for(const x of [-1.4,1.4])box(graphite,x,5,z,.036,3.62,.036);
  box(graphite,0,3.25,z,3.85,.76,.117);
  const s=new T.Mesh(new T.PlaneGeometry(3.81,.713),signMat);s.position.set(0,3.25,z-.061);s.rotation.y=Math.PI;g.add(s)
 }
 for(const [c,items] of boxes){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:c,roughness:.64}),items.length);
  items.forEach(([x,y,z,w,h,d],i)=>{obj.rotation.set(0,0,0);obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix)});
  mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);
 }
 return g
}
function birds(scene){
 const wings=new T.BufferGeometry(),a=new Float32Array(9*18);
 const att=new T.BufferAttribute(a,3);wings.setAttribute('position',att);
 const m=new T.Mesh(wings,new T.MeshBasicMaterial({color:0x242f31,side:T.DoubleSide}));m.frustumCulled=false;scene.add(m);
 return t=>{
  for(let i=0;i<9;i++){
   const q=t*.097+i*.29, x=Math.cos(q)*(40+2.8*i)-36,y=12+Math.sin(i*13.33)*5+Math.sin(t*.3+i)*1.1,z=74+Math.sin(q)*39+i*3.4;
   const dx=Math.cos(q)*.7,dz=Math.sin(q)*.7,b=.07+Math.pow(Math.max(0,Math.sin(t*.96+i)),3)*.34*Math.sin(t*6+i);
   const p=i*18;a.set([x-dz*.34,y,z+dx*.34,x-dx,y+b,z-dz,x+dz*.26,y,z-dx*.26,x-dz*.34,y,z+dx*.34,x+dx,y+b,z+dz,x+dz*.26,y,z-dx*.26],p)
  }att.needsUpdate=true
 };
}
window.kanatWorld=function(renderer,camera,low){
 const scene=new T.Scene();const route=window.makeRoute();const fog=scene.fog=new T.FogExp2(0xcbdce6,.000435);
 const sky=skyDome(scene),flock=birds(scene);environment(scene,renderer);
 const fill=new T.HemisphereLight(0xe7f6ff,0xd4af84,1.5),sun=new T.DirectionalLight(0xffe3be,2.75);
 scene.add(fill,sun,sun.target);sun.position.set(47,35,31);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:127});sun.shadow.mapSize.setScalar(low?1024:2048);sun.shadow.normalBias=.028;sun.shadow.bias=-.00018;sun.shadow.radius=2;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 const land=buildTerrain(low),station=buildStation(),deck=buildDeck(land.height),drive=buildDrive(),lodge=buildLodge(land.height),extra=details();
 const line=new T.Group(), towers=[];line.name='Три промежуточные опоры';
 for(const p of route.stations.slice(2,5)){
  let foot=land.height(0,p.z)-.92;
  const tower=buildTower(p.y-foot,towers.length+1);tower.root.position.set(0,foot,p.z);towers.push(tower);line.add(tower.root);
 }
 const rope=new T.Group();rope.name='Два плеча линии';
 const ropeMat=new T.MeshStandardMaterial({color:0x24282a,metalness:.48,roughness:.49});
 for(const x of [-4.5,4.5]){
  class Cable extends T.Curve{constructor(){super();this.arcLengthDivisions=1200}getPoint(t,v=new T.Vector3()){const z=mix(-12.8,300,t);return v.set(x,route.atZ(z).y,z)}}
  const m=new T.Mesh(new T.TubeGeometry(new Cable(),980,.026,8,false),ropeMat);rope.add(m)
 }
 const cars=[buildCabin({number:1}),buildReturnCabin(2),buildReturnCabin(3)];const group=new T.Group();
 for(const c of cars){group.add(c.root)}
 const lightA=new T.PointLight(0xffb962,0,24,2),lightB=new T.PointLight(0xffcb88,0,22,2);
 lightA.position.set(1,4.8,10.5);lightB.position.set(-1,5,-4);scene.add(lightA,lightB);
 const modules=[ [deck.base], [deck.slab], [station.frame,line], [drive.root,rope], [station.skin,deck.rails,extra], [station.roof,station.trim,group] ];
 const lifts=[0,3.3,6.65,9.3,11.3,18.2];
 scene.add(land.root,lodge.root);for(const list of modules)scene.add(...list);
 const daySky=C(0xcbdce6),darkSky=C(0x635670),sd=C(0xffe6c0),sn=C(0x88a8f3),hd=C(0xe5f4ff),hn=C(0x83a1e5),gd=C(0xc4a883),gn=C(0x554964);
 let lastShadow=-30,lastLight=-1,lastStep=-1,lastExplode=-1;
 function update(s,t){
  const n=s.night;sky(camera,n,t);flock(t);land.update(n,t);
  if(lastLight!==n){
   sun.color.copy(sd).lerp(sn,n);sun.intensity=mix(2.95,.38,n);
   fill.color.copy(hd).lerp(hn,n);fill.groundColor.copy(gd).lerp(gn,n);fill.intensity=mix(1.61,.69,n);
   scene.environmentIntensity=mix(.29,.115,n);fog.color.copy(daySky).lerp(darkSky,n);
   renderer.toneMappingExposure=mix(1.045,1.07,n);lightA.intensity=n*80;lightB.intensity=n*59;
   station.update(n);lodge.update(n);towers.forEach(o=>o.update(n));lastLight=n
  }
  const p=route.atDistance(s.distance);
  cars.forEach((car,index)=>{
   const i=index===2?2:(index^s.variant);
   car.root.rotation.y=i?Math.PI:0;
   const k=i===0?p:i===1?route.atDistance(route.total-s.distance):{y:6.6,z:-2};
   car.root.position.set(i? -4.5:4.5,k.y-6.565,k.z);
   const swing=s.moving&&k.z>23&&k.z<289?Math.sin(t*1.65+i*1.3)*.011:0;
   car.update(i?0:s.open,n,swing);
  });
  deck.update(s.distance<.03?s.open:0,n);drive.update(s.detail&&s.floor===4?t*2.25:s.distance,n);
  const b=s.step,e=s.explode;
  if(lastStep!==b||lastExplode!==e){
   for(let i=0;i<6;i++){
    let v=clamp(b-i); v=v*v*(3-2*v);
    for(const o of modules[i]){
     o.visible=v>.01;
     o.position.y=(o===group?0:lifts[i]*e)+(o===group?0:1-v)*(i===0?-4:5.2);
     if(o===station.trim)o.position.y=station.roof.position.y;
     if(o===line||o===rope||o===group)o.visible=v>.82&&e<.05;
     if(o===extra||o===deck.rails)o.position.y=(1-v)*3.4+3.3*e;
    }
   }
   renderer.shadowMap.needsUpdate=true;lastStep=b;lastExplode=e
  }
  if(t-lastShadow>(low?.32:.15)||t<lastShadow){if(s.moving||s.open>0&&s.open<1)renderer.shadowMap.needsUpdate=true;lastShadow=t}
 }
 return {scene,route,land,update,cars,modules,station,deck,lodge};
};
})();
