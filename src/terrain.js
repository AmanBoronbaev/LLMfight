/* KANAT • A high valley. Metres, Y up. All land, stone and trees are generated here. */
(() => {
'use strict';
window.buildTerrain = function buildTerrain(low = false) {
  const T = window.THREE, root = new T.Group();
  root.name = 'Склоны Тянь-Шаня';
  const {sin,cos,abs,floor,min,max,sqrt,pow,imul} = Math, tau = Math.PI*2;
  const sat = x => max(0,min(1,x)), mix = (a,b,k) => a + (b-a)*k;
  function s(a,b,x) { const u = sat((x-a)/(b-a)); return u*u*(3-2*u) }
  function sq(x) { return x*x }
  let seed = 1847803;
  const rand = () => ((seed=imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  const range = (a,b) => a+(b-a)*rand();
  const lut = new Float32Array(65536);
  for(let i=0;i<65536;i++)lut[i]=rand()*2-1;
  function noise(x,y,mask=255){
    const ix=floor(x),iy=floor(y),fx=x-ix,fy=y-iy;
    const a=ix&mask,b=(ix+1)&mask,c=(iy&mask)<<8,d=((iy+1)&mask)<<8;
    const f=fx*fx*(3-2*fx);
    return mix(mix(lut[a+c],lut[b+c],f),mix(lut[a+d],lut[b+d],f),fy*fy*(3-2*fy));
  }
  function fb(x,y) {
    return noise(x,y)*.62+noise(1.75*x+.89*y,1.75*y-.89*x)*.26+
      noise(4.26*y+13,-4.26*x-17)*.12;
  }
  // Nested ridges and erosion channels, slightly rotated at each octave.
  function ridge(x,y){
    let sum=0, amp=.54, weight=1;
    for(let k=0;k<5;k++){
      const n = 1-abs(noise(x,y));
      const v=n*n*weight; sum+=v*amp;
      const p=x*1.89-y*.76+32.4; y=x*.76+y*1.89+8.1; x=p;
      weight=.34+.66*sat(v*1.95);amp*=.52;
    }
    return sum;
  }
  // Increasing spacing concentrates the triangles at the platform and on the route.
  function axis(stops) {
    const list = [stops[0][0]];
    for(let i=1;i<stops.length;i++){
      const begin=stops[i-1][0], [end,dx]=stops[i], n=Math.ceil((end-begin)/(dx*(low?2.94:1.72)));
      for(let j=1;j<=n;j++)list.push(begin+(end-begin)*j/n);
    }
    return new Float32Array(list);
  }
  const X = axis([[-3450],[-1850,24],[-750,15],[-280,10],[-115,4.7],[-48,2.3],[-15,.82],[15,.8],[48,.82],[115,2.3],[280,4.7],[750,10],[1850,15],[3450,24]]);
  const Z = axis([[-3450],[-1850,24],[-760,16],[-270,9],[-100,4.8],[-45,2.15],[-19,.8],[-1,.85],[10,.57],[15,.45],[31,.62],[80,1.45],[270,3.55],[320,1.75],[600,5.7],[1120,10],[1850,15],[3450,22]]);
  const nx=X.length,nz=Z.length,N=nx*nz;
  const pos=new Float32Array(N*3),col=new Float32Array(N*3),rockK=new Float32Array(N);
  const indices=new Uint32Array((nx-1)*(nz-1)*6);
  const lakeY=-168, colors={};
  const color=h=>colors[h]||(colors[h]=new T.Color(h));
  function elevation(x,z){
    const ax=abs(x), r=sqrt(x*x+sq(z-35));
    const w=fb(x*.011+48,z*.011-57),t=fb(x*.034+29,z*.03+4);
    const b=r<262?fb(x*.144,z*.13+2.8):0;
    const f=r<254?fb(x*.48+.17*z,z*.44-.07*x):0;
    const edge=s(-3,20,z), flank=s(15,53,ax);
    // The excavated shelf is the same in both resolutions.
    const shelf=-2.52+.42*t+.34*b+.12*f;
    const front = s(.35,12.1,z), cut = s(8,21,z);
    let y=shelf-6.35*front-7.55*cut;
    if(z>=15) {
      const q=min(1,(z-15)/285);
      const lip=-16.7-.348*(z-15);
      const erosion=12*s(15,40,z)*(1-s(105,295,z))*(1+.35*t+.34*w);
      y=lip-erosion+1.55*t+.68*b+.2*f;
      y=min(y,-15.9-.335*(z-15));
      y=mix(y,-116+.40*t+.16*b,s(.935,1,q));
      y-=s(315,550,z)*82;
    } else if(z>8) {
      y=mix(y,-16.75+1.4*t+.64*b+.18*f,s(9.9,15,z));
    }
    if(z<=15 && ax<=15) y=min(y,-1.94);
    const closeOut=max(flank,s(19,56,-z));
    const pitch=sb(x,z);

    y+=closeOut*(6.1*t+1.55*b+.53*f+2.2*w+pitch);
    // The spur stops abruptly at the front of the summit station.
    const notch = s(15,52,ax)*s(1,31,z)*(1-s(52,130,z));
    y-=notch*(5.2+9.2*w);
    y+=edge*(2.1*t+b+.66*f)*(.11+closeOut*.85) * (1-s(282,300,z));
    if(z>=15 && ax<=15)y=min(y,-15.6-.334*(z-15));
    if(r<36 && ax<=15 || r<45 && z<16)return y;
    // Alpine trough, a lake beyond the bottom station and two nearer lateral spurs.
    const az=s(85,320,z), slope=s(19,290,ax);
    const valley=s(330,700,z)*(1-s(740,1090,z));
    const offset=az*(31*sin(z*.007)-50*valley);
    const dx=abs(x+offset);
    const basin=-116-82*s(300,590,z)+88*s(740,1210,z);
    const intermediate = mix(-31,basin,s(-160,400,z));
    const lip = 25*s(65,240,dx) + 72*s(170,610,dx) + 65*s(750,1260,z);
    const apron=15*fb(x*.0056-24,z*.0056+3)+7*t+1.4*b;
    const side=intermediate+lip+apron+23*w+15*sin(x*.009+z*.004)*slope;
    const lateral = max(s(32,242,ax),s(44,168,-z),s(333,545,z));
    y=mix(y,side,lateral);
    // Grade the lower terminal into the slope, extending the shoulder beyond
    // the edge of the clearing so that there is no hidden vertical step.
    const landing=s(248,293,z)*(1-s(326,421,z))*(1-s(15,89,ax));
    y=mix(y,-116-.135*(z-300)+.42*t+.10*b,landing);
    y-=s(34,112,ax)*(1-s(157,330,ax))*(1-s(150,275,z))*s(-70,30,z)*29;
    if(r<210)return y;
    const erode=fb(x*.0031-62,z*.0033+42), crags=fb(x*.0056+91,z*.0068-19);
    const u=x+58*noise(x*.0015-4.4,z*.0012+23)+12*erode;
    const v=z+63*noise(x*.0016+36,z*.0016-12)+13*erode;
    const d=sqrt(sq(x*.925)+sq((z-80)*.96));
    const wave=fb(u*.00168+14,v*.00168+21);
    const knolls=ridge(u*.0026,v*.0023-31);
    const split=abs(.89*noise(u*.003+22,v*.002-5)+.10*erode);
    const rangeA= 1-s(10,429,abs(d-(760+121*wave+23*w)));
    const rangeB= 1-s(4,540,abs(d-(1440+284*wave+28*erode)));
    const rangeC= 1-s(14,869,abs(d-(2430+304*wave+26*erode)));
    const nearHeights= -45+44*wave+4*t+rangeA*(52+66*knolls+6*w);
    const middleHeights= -58+44*wave+5*crags+rangeB*(69+105*knolls+96*wave+28*split);
    const peak= ridge(u*.0021+4.8,v*.00263+5.9);
    const divide=noise(u*.00083-9.37,v*.0011+18.2);
    const escarpment=max(0, 1-abs(divide))*.6+max(0,1-abs(erode))*.25;
    const mainHeights= 6+33*wave + 11*erode + rangeC*(28+214*peak+118*knolls+235*wave+46*split+130*escarpment);
    const closeKnoll = s(330,690,d)*(1-s(550,1100,d));
    const openBasin = s(165,600,dx) + (1-s(-140,253,z));
    y=mix(y,nearHeights,closeKnoll*min(1,openBasin));
    y=mix(y,middleHeights,s(630,1180,d));
    y=mix(y,mainHeights*(1-.209*s(100,1080,-z)),s(1380,1910,d));
    y+=min(1,s(870,1590,d))*(10*noise(x*.009,z*.008)+4*crags);
    return y;
  }
  function sb(x,z){
    return (x<0?-1:1)*3.4+.041*abs(x)-1.9*s(8,21,z)+1.2*sin(.1*x+.16*z);
  }
  let q=0;
  for(let j=0;j<nz;j++) for(let i=0;i<nx;i++){
    const k=j*nx+i;
    pos[3*k]=X[i];pos[3*k+1]=elevation(X[i],Z[j]);pos[3*k+2]=Z[j];
    if(i<nx-1&&j<nz-1){
      indices[q++]=k;indices[q++]=k+nx;indices[q++]=k+1;
      indices[q++]=k+1;indices[q++]=k+nx;indices[q++]=k+nx+1;
    }
  }
  function cell(a,v){
    let l=0,h=a.length-1;
    while(h-l>1){const i=(l+h)>>1;if(a[i]<=v)l=i;else h=i}
    return l;
  }
  function height(x,z){
    const i=cell(X,x),j=cell(Z,z),k=(j*nx+i)*3+1;
    const a=sat((x-X[i])/(X[i+1]-X[i])), b=sat((z-Z[j])/(Z[j+1]-Z[j]));
    const u=pos[k+3],v=pos[k+nx*3];
    return a+b<=1 ? (1-a-b)*pos[k]+a*u+b*v : (a+b-1)*pos[k+nx*3+3]+(1-a)*v+(1-b)*u;
  }
  const geom=new T.BufferGeometry();
  geom.setIndex(new T.BufferAttribute(indices,1));
  geom.setAttribute('position',new T.BufferAttribute(pos,3));
  geom.setAttribute('color',new T.BufferAttribute(col,3));
  geom.setAttribute('stone',new T.BufferAttribute(rockK,1));
  geom.computeVertexNormals();
  const norm=geom.attributes.normal.array;
  const soil=color(0x796f4c), grass=color(0x516c48), grass2=color(0x988646), cliff=color(0x72695e), limestone=color(0xa59a89);
  const blue=color(0x3c5066),winter=color(0xe0ebf4),woods=color(0x344936),dust=color(0xb5a582);
  const c=new T.Color(),tmp=new T.Color();
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const k=j*nx+i,p=k*3,x=pos[p],y=pos[p+1],z=pos[p+2],ny=norm[p+1];
    const r=sqrt(x*x+z*z), dry=fb(.052*x-31,.037*z+5),patch=fb(x*.006+5,z*.009-12);
    const streak=fb(x*.173+z*.090,y*.22-z*.025);
    const distant=s(390,1110,r);
    const rock=max(s(.914,.69,ny+streak*.12-.043),s(4,84,y)*distant, s(7,15,z)*(1-s(30,44,z))*(1-s(18,36,abs(x))));
    const snow=s(106,161,y+.2*(r-1460)*.19+patch*32+streak*32+78*(ny-.93))*s(.43,.90,ny+.24*streak)*distant;
    c.copy(grass).lerp(grass2,sat(.43+.63*patch+.44*dry)).lerp(soil,sat(.16+dry*.32));
    const forest=s(65,202,r)*(1-s(493,949,r))*(1-s(54,99,y))*(1-s(445,736,z));
    c.lerp(woods,forest*sat(.67+patch*1.1+.22*dry));
    c.lerp(dust,1-s(0,8,y-lakeY));
    tmp.copy(cliff).lerp(limestone,sat(.38+.6*patch+streak*.41+dry*.12));
    tmp.lerp(blue,distant*sat(.64-.20*dry));
    c.lerp(tmp,rock).lerp(winter,snow);
    // Mask ambient occlusion at gullies without darkening high crests.
    let shade=.96;
    if(i>=4&&j>=4&&i<nx-4&&j<nz-4){
      const h=(pos[p-11]+pos[p+13]+pos[p+1-12*nx]+pos[p+1+12*nx])*.25;
      const avg=(X[i+4]-X[i-4]+Z[j+4]-Z[j-4])*.25;
      shade=1-.46*sat((h-y)/(avg+.01)*2.15);
    }
    const m=shade*max(.45,1+streak*.22+dry*.16+patch*.15);
    col[p]=c.r*m;col[p+1]=c.g*m;col[p+2]=c.b*m;rockK[k]=rock;
  }
  // A small seamless material atlas. The R channel is layered mineral grain,
  // G is a softened ridge pattern, B is fine meadow detail.
  const S=low?256:512, bytes=new Uint8Array(S*S*4);
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){
    const u=i/S,v=j/S;
    let a=noise(u*4,v*4,3)*.45,b=0;
    for(let k=8;k<=256;k*=2){const n=noise(k*u,k*v,k-1);a+=n*(.145+1.6/k);b+=abs(n)*.17}
    const l=(j*S+i)*4;
    bytes[l]=255*sat(.52+.57*a+range(-.091,.091));bytes[l+1]=255*sat(.11+1.13*b);
    bytes[l+2]=255*sat(.5+.5*noise(u*128,v*128,127)+range(-.34,.34));bytes[l+3]=255;
  }
  // Near-field atmospheric scattering is linear over the first few hundred
  // metres and yields to the host scene's fog on the far ridgelines.
  function air(shader){
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
    #include <fog_fragment>
    #ifdef USE_FOG
      float valleyMist=.123*smoothstep(45.,650.,vFogDepth)*(1.-smoothstep(1040.,2400.,vFogDepth));
      gl_FragColor.rgb=mix(gl_FragColor.rgb, fogColor, valleyMist);
    #endif
    `);
  }
  const grain=new T.DataTexture(bytes,S,S,T.RGBAFormat);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.generateMipmaps=true;
  grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter;grain.anisotropy=2;grain.needsUpdate=true;
  function rockMat(land) {
    const mat=new T.MeshLambertMaterial({vertexColors:true});
    mat.customProgramCacheKey=()=>land?'kanat-hills-2':'kanat-shale-2';
    mat.onBeforeCompile=shader=>{
      air(shader);shader.uniforms.kanatGrain = {value:grain};
      shader.vertexShader='varying vec3 vTopo;varying float vStone;'+(land?'attribute float stone;':'')+'\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTopo='+ (land?'position; vStone = stone;':'(instanceMatrix*vec4(position,1.)).xyz; vStone=1.;'));
      shader.fragmentShader='uniform sampler2D kanatGrain; varying vec3 vTopo; varying float vStone;'+'\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 q = vec2(vTopo.x+.23*vTopo.y+.15*vTopo.z,vTopo.z-.16*vTopo.y-.27*vTopo.x);
        vec3 micro = texture2D(kanatGrain,q*.194).rgb;
        vec3 grit = texture2D(kanatGrain,q*.043).rgb;
        vec3 field = texture2D(kanatGrain,q*.0097).rgb;
        vec3 piste = texture2D(kanatGrain,q*.0025+grit.r*.004).rgb;
        vec3 chips = texture2D(kanatGrain,q*.49+micro.r*.012).rgb;
        vec2 layers = vec2(vTopo.x*.104+vTopo.z*.078,vTopo.y*.30+.031*vTopo.x-.065*vTopo.z);
        vec3 seam = texture2D(kanatGrain,layers+grit.r*.047).rgb;
        float tone = 1.+(grit.r-.51)*.51+(field.r-.51)*.44+(micro.r-.51)*.35;
        tone+=mix((micro.b-.5)*.40, (seam.r-.5)*.51+(micro.g-.5)*.29-.18*(1.-smoothstep(.12,.26,seam.r)),vStone);
        float distant=smoothstep(500.,1420.,length(vTopo.xz));
        float ledge=1.-smoothstep(70.,168.,length(vTopo.xz));
        float gritLine=1.-smoothstep(.02,.10,abs(.427-(seam.r*.69+.31*micro.g)));
        float rockStrata=sin(vTopo.y*10.-vTopo.x*1.17+vTopo.z*.43+grit.r*8.+field.g*4.);
        float fault=smoothstep(.72,.96,rockStrata)*smoothstep(.48,.82,grit.g);
        tone+=(chips.r-.5)*.25-ledge*vStone*(.24*gritLine+.23*fault);
        diffuseColor.rgb*=max(.25,tone);
        vec3 face=normalize(cross(dFdx(vTopo),dFdy(vTopo)));
        float up=abs(face.y);
        vec2 stratum=vec2(q.x*.0029+q.y*.0014,vTopo.y*.026+q.x*.0022);
        vec3 frost=texture2D(kanatGrain,stratum+piste.r*.056).rgb;
        float edge=frost.r*.27+grit.r*.16+field.g*.19+piste.r*.38;
        float glaze=smoothstep(66.,152.,vTopo.y+44.*(piste.r-.5)+(edge-.5)*174.);
        float drift=glaze*smoothstep(.47,.91,up+(edge-.48)*1.4);
        float grainTone=.58+(.56*field.r+.44*frost.g-.43)*1.56;
        vec3 stone=mix(vec3(.037,.049,.067),vec3(.203,.222,.24),grainTone*.7);
        vec3 powder=vec3(.78,.83,.87)*(.76+.34*field.r);
        vec3 alpine=mix(stone,powder,drift);
        float bluff=smoothstep(-19.,60.,vTopo.y+32.*(edge-.40));
        float farWood=(1.-smoothstep(-62.,43.,vTopo.y))*smoothstep(270.,650.,length(vTopo.xz))*(1.-smoothstep(652.,1030.,length(vTopo.xz)));
        float bough=field.g*.45+piste.r*.51+grit.g*.2;
        vec3 conifer=vec3(.021,.053,.033)*(1.12+grit.r*.6+.18*frost.g);
        diffuseColor.rgb=mix(diffuseColor.rgb,conifer,.74*farWood*smoothstep(.49,.69,bough));
        diffuseColor.rgb=mix(diffuseColor.rgb,alpine,bluff*distant*.94);
        // Height-to-normal conversion in screen space preserves texture on cliff faces.
        float relief=mix((chips.r-.5)*.006+(micro.b-.5)*.004,(seam.r-.5)*.041+(micro.r-.5)*.007+(grit.r-.5)*.094-gritLine*.003-fault*.005,vStone)+distant*(field.r*.49+frost.r*.37);

      `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        vec3 ux = dFdx(-vViewPosition), uy=dFdy(-vViewPosition);
        vec3 A=cross(uy,normal),B=cross(normal,ux);
        float deter=dot(ux,A);
        vec3 dip=sign(deter)*(dFdx(relief)*A+dFdy(relief)*B);
        normal=normalize(normal-dip/max(abs(deter),.0000001));
      `);
    };
    return mat;
  }
  const rockMaterial=rockMat(false);
  const land=new T.Mesh(geom,rockMat(true));land.receiveShadow=true;land.name='Скальный уступ и хребты';root.add(land);
  const bag=(geo,mat,items,name,shadow=false)=>{
    if(!items.length)return null;
    const m=new T.InstancedMesh(geo,mat,items.length),o=new T.Object3D();
    let i=0;for(const [x,y,z,w,h,d,rot,sh,ax=0,az=0] of items){
      o.position.set(x,y,z);o.rotation.set(ax,rot,az);o.scale.set(w,h,d);o.updateMatrix();
      m.setMatrixAt(i,o.matrix); m.setColorAt(i++,sh);
    }
    m.name=name;m.castShadow=shadow;m.receiveShadow=shadow;
    m.computeBoundingSphere();root.add(m);return m;
  };
  // Drowned cirque, far below the last span.
  const water=new T.MeshLambertMaterial({color:0x307b7c,side:T.FrontSide});
  const lake=new T.Mesh(new T.PlaneGeometry(2700,1930),water);
  lake.name='Ледниковое озеро';lake.rotation.x=-Math.PI/2;lake.position.set(0,lakeY,776);root.add(lake);
  const time={value:0};
  water.onBeforeCompile=shader=>{
    air(shader);shader.uniforms.kanatGrain={value:grain};shader.uniforms.kT=time;
    shader.vertexShader='varying vec2 vLake;'+'\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLake=position.xy;');
    shader.fragmentShader='uniform sampler2D kanatGrain; varying vec2 vLake;uniform float kT;'+'\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=vLake;
      float light=texture2D(kanatGrain,p*vec2(.007,.04)+kT*vec2(.00045,.002)).r;
      float ice=texture2D(kanatGrain,p*.003+vec2(.07*light,0.)).r;
      float head=pow(clamp(normalize(vViewPosition).y,0.,1.),2.);
      float bank=smoothstep(-60.,270.,p.y);
      diffuseColor.rgb=mix(vec3(.015,.082,.12),vec3(.044,.238,.214),bank*.86+head*.12);
      float wind=texture2D(kanatGrain,p*vec2(.016,.17)-kT*vec2(.001,.02)).r;
      float shallows=smoothstep(.40,.90,ice+.2*wind);
      diffuseColor.rgb*=.75+ice*.37+.17*light;
      diffuseColor.rgb+=vec3(.020,.049,.059)*shallows;
      diffuseColor.rgb+=vec3(.16,.16,.13)*smoothstep(.71,.91,wind)*smoothstep(.39,.77,light);
      diffuseColor.rgb+=vec3(.27,.31,.29)*smoothstep(.77,.98,light);
    `);
  };
  // Geometry helpers for irregular branch whorls and clumps of alpine grass.
  function brush(){
    const vertices=[],colors=[];
    return {
      tri(a,b,c,l,m=l,n=m){
        vertices.push(...a,...b,...c);colors.push(l,l,l,m,m,m,n,n,n);
      },
      finish(){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
        g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;
      }
    };
  }
  const foliage=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  foliage.shadowSide=T.FrontSide;
  // Draw the individual twigs of one radial section of a tree into an alpha
  // texture. Around the trunk we use bent fans with different rotations.
  function needleAtlas(){
    const canvas=document.createElement('canvas');
    const width=canvas.width=low?256:384,height=canvas.height=2*width;
    const g=canvas.getContext('2d');
    g.scale(width/384,width/384);
    function branch(x,y,x1,y1,w,l){
      g.strokeStyle='rgb('+l+','+l+','+l+')';g.lineWidth=w;
      g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.stroke();
    }
    g.lineCap='round';
    branch(192,768,192,135,8.2,98);branch(192,480,192,7,4.1,137);
    for(let j=0;j<23;j++){
      const b=j/22,sy=639-b*596;
      const long=(1-Math.pow(b,.80))*144+3.7;
      for(let i=0;i<8;i++){
        const luma=range(161,229)+b*36,theta=i*tau/8+j*2.4+range(-.16,.12);
        const length=long*range(.65,1.13), xEnd=sin(theta)*length;
        const yEnd=length*range(.02,.30)+cos(theta)*length*.12-13;
        const x=192+range(-3,3), y=sy+range(-6,8);
        branch(x,y,x+xEnd,y+yEnd,3.8-b*2,luma*.52);
        for(let s0=0;s0<24;s0++){
          const t=s0/24,ax=x+xEnd*t,ay=y+yEnd*t+Math.sin(t*3.1)*8;
          const dy=range(-14,23)*(1.17-t*.45-b*.48),dx=range(-.09,.16)*length+Math.sign(xEnd)*t*13;
          const l=luma*(.54+.36*t)+range(-18,18);
          branch(ax,ay,ax+dx,ay+dy,range(2.6,4.7),l);
          for(let k=0;k<4;k++){
            const px=ax+dx*(k+.2)*.25,py=ay+dy*k*.25;
            branch(px,py,px+range(-7,8),py+range(-9,12),range(1.15,3.15),l+range(2,46));
          }
        }
      }
    }
    const tex=new T.CanvasTexture(canvas);tex.anisotropy=2;
    tex.colorSpace=T.NoColorSpace;
    return tex;
  }
  function spruce(detail){
    const sn=detail===2?7:detail===1?5:4, levels=detail===2?4:1;
    const pts=[],uv=[],normal=[],ids=[],tone=[];
    for(let k=0;k<sn;k++){
      const dir=k/sn*tau;
      for(let j=0;j<=levels;j++){
        const y=j/levels,theta=dir+sin(k*9+j*2.5)*.10,
        w=(.25+.035*sin(k*1.6+j*2.3));
        const first=pts.length/3;
        const dx=sin(theta),dz=cos(theta);
        pts.push(-dx*.006,y-.025,-dz*.006,dx*w,y-.025,dz*w);
        uv.push(.50,y,(k%2?1:0),y);
        normal.push(.12*dx,.98,.12*dz,.66*dx,.72,.66*dz);
        tone.push(.72,.72,.72,1.26,1.26,1.26);
        if(j!==0)ids.push(first-2,first-1,first,first,first-1,first+1);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
    g.setAttribute('color',new T.Float32BufferAttribute(tone,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);return g;
  }
  const needleMat=new T.MeshLambertMaterial({side:T.DoubleSide,map:needleAtlas(),vertexColors:true,alphaTest:.38});
  needleMat.onBeforeCompile=shader=>{
    air(shader);
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nif (!gl_FrontFacing) normal=-normal;');
  };
  const trunks=[],pineBuckets=[[],[],[]],pineA=color(0x365241),pineB=color(0x687c50),pineC=color(0xb59b54);
  function tint(x,z,r,strength) {
    const i=cell(X,x),j=cell(Z,z);
    const rx=Math.min(13,Math.ceil((r+.3)/(X[i+1]-X[i]))+1);
    const ry=Math.min(13,Math.ceil((r+.3)/(Z[j+1]-Z[j]))+1);
    for(let a=max(0,i-rx);a<=min(nx-1,i+rx);a++)for(let b=max(0,j-ry);b<=min(nz-1,j+ry);b++){
      const k=(a+nx*b)*3;
      const d=(sq(X[a]-x)+sq(Z[b]-z))/(r*r);
      if(d<1){
        const q=1-(1-d)*(1-d)*strength;
        col[k]*=q;col[k+1]*=q;col[k+2]*=q;
      }
    }
  }
  function tree(x,z){
    const ax=abs(x),r=sqrt(x*x+z*z);
    if((ax<18.4&&z<21&&z>-27)||(ax<11.5&&z<=343&&z>-65)||(ax<23&&z>278&&z<326))return;
    const y=height(x,z);
    if(y<lakeY+1 ||y>80||abs(height(x+1.6,z)-y)>1.88||abs(height(x,z-1.65)-y)>1.89)return;
    const n=fb(x*.023+3,z*.025-8), patch=fb(x*.006+12,z*.007);
    if(rand()>sat(.59+.92*n+.49*patch-.16*s(7,87,y)))return;
    let h=range(4.4,13.8)*(1+.16*n);
    if(r<54)h*=.78;
    const w=range(.72,1.31)*h,sh=new T.Color().copy(pineA).lerp(pineB,rand()*.84);
    const gold=fb(x*.017+46,z*.02+36);
    if(gold>.29&&rand()<.32)sh.lerp(pineC,.77);
    sh.multiplyScalar(range(.68,1.30));
    const detail = r<70?2 : r<235 || (z>0&&z<355&&ax<67)?1:0;
    pineBuckets[detail].push([x,y-.24,z,w,h,w,range(0,tau),sh,range(-.038,.038),range(-.04,.04)]);
    if(r<480){tint(x-1.45,z-1.05,h*.49,.65);tint(x,z,h*.29,.48)}
    if(detail===2 || (detail===1 && abs(x)<33))trunks.push([x,y+h*.118,z,h*.010,h*.48,h*.010,0,color(0x564737)]);
  }
  for(let i=0;i<(low?11200:18000);i++){
    const a=rand()*tau,r=range(81,767);
    tree(sin(a)*r,cos(a)*r+103);
  }
  for(let i=0;i<(low?2430:3680);i++)tree(range(-215,215),range(-165,388));
  for(let i=0;i<(low?320:460);i++)tree(range(-72,72),range(-76,82));
  // Forest islands stand out against the sunnier steppe on the lower shore.
  for(let c=0;c<(low?38:64);c++){
    const x=range(-702,697),z=range(415,1031);
    for(let n=0;n<88;n++)tree(x+range(-67,67)+range(-31,31),z+range(-45,45));
  }
  for(let detail=0;detail<3;detail++) {
    const geo=spruce(low&&detail===2?1:detail);
    bag(geo,needleMat,pineBuckets[detail],['Хвойные леса','Еловый склон','Тянь-шаньские ели'][detail],detail===2&&!low);
  }
  bag(new T.CylinderGeometry(.56,1,.99,5,1,true),new T.MeshLambertMaterial(),trunks,'Стволы');
  function stone(seed){
    const g=new T.IcosahedronGeometry(1,seed===0?0:1),p=g.attributes.position;
    const tint=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const w=.94+.36*noise(x*4+seed*3+z,y*5-z*2+seed);
      const a=Math.sign(y)*pow(abs(y),.63);
      p.setXYZ(i,(x*w-.18*y)*(1-.13*y),a*w+.12*x,(z*w+.14*x)*(1-.21*y));
      const v=.85+.21*a+.18*noise(x*8-y*3,z*5+y*3);
      tint[i*3]=v;tint[i*3+1]=v;tint[i*3+2]=v;
    }
    g.setAttribute('color',new T.BufferAttribute(tint,3));g.computeVertexNormals();return g;
  }
  const stoneBuckets=[[],[],[]], sand=color(0xb4a58c),slate=color(0x5c5b55);
  function boulder(x,z,w,h,d,detail,tilt){
    const y=height(x,z);if(y<lakeY-.4)return;
    if(abs(x)<15.7+w*.8&&z>-20-d&&z<15.1+d && y+h>-1.7)return;
    if(abs(x)<15&&z<11&&z>-19)return;
    if(abs(x)<16.1&&abs(z-300)<22)return;
    if(abs(x)<14&&z>14&&z<294&&h>3.4)return;
    const sh=slate.clone().lerp(sand,range(.12,.87)).multiplyScalar(range(.75,1.12));
    stoneBuckets[detail].push([x,y-h*.35,z,w,h,d,tilt,sh,range(-.20,.25),range(-.27,.11)]);
    if(w>.6)tint(x-.26*w,z-.18*d,1.34*max(w,d),.5);
  }
  for(let i=0;i<(low?870:1590);i++){
    const z=range(-111,365),x=range(-141,141);
    const h=height(x,z),slope=abs(height(x+2,z)-h)+abs(height(x,z+2)-h);
    const w=range(.25,1.55)*(1+min(2.3,slope*.36));
    boulder(x,z,w,range(.42,1.14)*w,w*range(.61,1.21),0,rand()*tau);
  }
  // Fractured bedrock below the deck, with tilted layers and finer talus.
  for(let i=0;i<(low?218:427);i++){
    const x=range(-39,39),z=range(5,26);
    if(abs(x)<15.5&&z<9.8)continue;
    const w=.16+sq(rand())*2.91;
    boulder(x,z,w,w*range(.91,2.18),w*range(.47,.84),i%2+1,range(-.4,.35));
  }
  for(let i=0;i<(low?420:796);i++){
    const x=range(-66,63),z=range(-53,56);
    const w=.08+sq(rand())*.85;
    boulder(x,z,w,w*range(.34,.91),w*range(.5,1.1),0,range(0,tau));
  }
  // Weathered fins of tilted strata along the lip of the summit shelf.
  for(let i=0;i<124;i++){
    const x=range(-23,22),z=range(8.6,18.5);
    if(abs(x)<14.9&&z<12.9)continue;
    const w=range(.59,1.55);
    boulder(x,z,w,range(.68,2.8),.57*w,1,.2);
  }
  for(let n=0;n<3;n++)bag(stone(n),rockMaterial,stoneBuckets[n],'Сланец и осыпь '+n,n>0&&!low);
  const tuft=brush(),blades=[];
  for(let i=0;i<10;i++){
    const x=range(-.34,.34),z=range(-.34,.34),h=range(.40,1.44),dx=range(-.16,.23),dz=range(-.18,.22);
    tuft.tri([x-.052,0,z-.032],[x+.055,0,z+.035],[x+dx,h,z+dz],.38,.57,range(.92,1.33));
  }
  for(let i=0;i<(low?1150:3260);i++){
    const x=range(-35,35),z=range(-31,34),y=height(x,z);
    if(abs(x)<15 && z<16 && z>-21||abs(height(x+.6,z)-y)>.44 || abs(height(x,z+.6)-y)>.42)continue;
    const w=range(.34,1.1),h=range(.20,.52);
    const c=grass.clone().lerp(color(0xc6ab5d),sat(rand()*.8+noise(x*.2,z*.2)*.43));
    blades.push([x,y-.07,z,w,h,w,tau*rand(),c]);
  }
  const tuftGeo=tuft.finish();
  for(let j=0;j<(low?35:72);j++){
    const x0=(rand()<.5?-1:1)*range(15.3,27.5),z0=range(-24,17.5);
    for(let n=0;n<21;n++){
      const x=x0+range(-1.28,1.42),z=z0+range(-1.05,1.43);
      const y=height(x,z),h=range(.22,.55);
      if(abs(x)<15.1 || abs(y-height(x,z+.4))>.41)continue;
      const tint=grass.clone().lerp(color(0xe3b661),range(.3,.97));
      blades.push([x,y-.08,z,.44,h,.56,tau*rand(),tint]);
    }
  }
  bag(tuftGeo,foliage,blades,'Высокогорные злаки');
  const flutter={value:0};
  foliage.onBeforeCompile=shader=>{
    shader.uniforms.nightBreeze=flutter;
    shader.vertexShader='uniform float nightBreeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    transformed.x+=.12*position.y*position.y*sin(nightBreeze*1.4+instanceMatrix[3].x*.52+instanceMatrix[3].z*.83);
    `);
  };
  const blossoms=[],petals=brush();
  for(let j=0;j<6;j++){
    const x=range(-.46,.46),z=range(-.5,.5),h=range(.27,.43);
    for(let i=0;i<5;i++){
      const a=i*tau/5,b=(i+1)*tau/5;
      petals.tri([x,h,z],[x+.051*sin(a),h+.036,z+.051*cos(a)],[x+.05*sin(b),h+.037,z+.05*cos(b)],.56,1.35,1.12);
    }
  }
  for(let i=0;i<blades.length;i+=7){
    const [x,y,z]=blades[i];
    if(abs(x)<15.3 || abs(z)>25 || abs(x)>28)continue;
    blossoms.push([x,y,z,1,range(.71,1.45),1,range(0,tau),color(rand()>.45?0xe9c36d:0xe4dfca)]);
  }
  bag(petals.finish(),foliage,blossoms,'Травянистые склоны');

  const update=(night,seconds)=>{time.value=flutter.value=seconds||0};
  return {root,height,update};
};
})();
