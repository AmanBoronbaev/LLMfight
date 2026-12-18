/* KANAT • Upper terminal
   Coordinates in metres. The attachment faces between layers are kept in
   station space so the four assemblies can be inspected independently. */
(function () {
  'use strict';
  window.buildStation = function buildStation() {
    const T=window.THREE, V=(x,y,z)=>new T.Vector3(x,y,z), col=c=>new T.Color(c);
    const {sin,cos,PI,abs,min,max,sqrt,pow}=Math, U=V(0,1,0), X=V(1,0,0), Z=V(0,0,1);
    const signs=[-1,1], frame=new T.Group(), skin=new T.Group(), roof=new T.Group(), trim=new T.Group();
    frame.name='KANAT · Опорные рамы и ядра';skin.name='KANAT · Витражи и солнцезащита';
    roof.name='KANAT · Кровля и стропила';trim.name='KANAT · Свет и типографика';
    let seed=87139;
    function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}

    function grain(){
      const cv=document.createElement('canvas');cv.width=1024;cv.height=256;
      const ctx=cv.getContext('2d',{willReadFrequently:true}),image=ctx.createImageData(cv.width,cv.height);
      const bands=Array.from({length:16},()=>random()*12),TAU=2*PI;
      for(let y=0;y<256;y++)for(let x=0;x<1024;x++){
        let u=x/1024,v=y/256,j=y%16;
        // Fine summerwood bands, interrupted knots, and the glue line of each lamella.
        let k0=(u-.32)**2*13+(v-.345)**2*146,k1=(u-.766)**2*16+(v-.732)**2*142;
        let knot=Math.exp(-k0*5)+Math.exp(-k1*5);
        let curl=v*94+sin(TAU*(2*u+3*v))*.14+sin(TAU*(u-5*v))*.3+1.25*knot;
        let summer=pow(.5+.5*sin(TAU*curl),4.4);
        let ray=sin(TAU*(v*32+sin(TAU*u)*.29+v*1.5))*.5+.5;
        let grain=4+bands[y>>4]+summer*12+ray*5+random()*9+44*knot**3+(j===0?18:j===1?-5:0);
        let i=(y*1024+x)*4;image.data[i]=255-grain*.63;image.data[i+1]=255-grain*.92;
        image.data[i+2]=255-grain*1.23;image.data[i+3]=255;
      }
      ctx.putImageData(image,0,0);
      const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
      tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex;
    }
    const std=(roughness,metalness,props={})=>new T.MeshStandardMaterial({
      roughness,metalness,side:T.DoubleSide,vertexColors:true,...props
    });
    const wood=std(.61,.015,{map:grain(),emissive:0xffa453,emissiveIntensity:.015}),
          metal=std(.415,.35),zinc=std(.53,.40),mineral=std(.79,.02),
          alloy=std(.30,.49),signFace=std(.36,.4,{emissive:0xffd39a,emissiveIntensity:.05});
    const emit=new T.MeshBasicMaterial({color:0xffe9bd,side:T.DoubleSide,toneMapped:false});
    const glass=std(.14,.18,{color:0xffffff,transparent:true,opacity:.34,depthWrite:false});
    glass.forceSinglePass=true;
    const twilight={value:0};
    // A grazing-angle sky reflection keeps the glazed corners legible without
    // requiring a scene environment or downloading an environment texture.
    glass.onBeforeCompile=function(shader){
      shader.uniforms.uTerminalDusk=twilight;
      shader.fragmentShader='uniform float uTerminalDusk;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',[
          'vec3 eyeDir=normalize(vViewPosition);',
          'vec3 rr=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);',
          'float edge=pow(1.-clamp(abs(dot(normal,eyeDir)),0.,1.),3.);',
          'float skyline=.044+.045*sin(9.*rr.x+2.*rr.z)+.02*sin(22.*rr.x+19.*rr.z)+.014*sin(49.*rr.z);float skyMix=smoothstep(-.06,.15,rr.y-skyline);',
          'vec3 env=mix(vec3(.046,.116,.119),vec3(.41,.61,.75),skyMix);',
          'env=mix(env,env*vec3(.19,.24,.38)+vec3(.018,.025,.04),uTerminalDusk);',
          'outgoingLight=outgoingLight*.39+env*(.92+.48*edge)+vec3(.035,.021,.009)*uTerminalDusk;',
          'diffuseColor.a=clamp(opacity+edge*.41+.065*skyMix,0.,.84);',
          '#include <opaque_fragment>'
        ].join('\n'));
    };
    // A diffuse occlusion term deepens the junction of the glulam ribs. The
    // indirect evening wash is evaluated in local coordinates, so it travels
    // with the roof when the model is separated into construction layers.
    wood.onBeforeCompile=function(shader){
      shader.uniforms.uTerminalDusk=twilight;
      shader.vertexShader='varying vec3 vTerminalP;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nvTerminalP=position;');
      shader.fragmentShader='uniform float uTerminalDusk; varying vec3 vTerminalP;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',[
          'vec3 q=vTerminalP;',
          'float x=abs(q.x), z=q.z, v=(z+1.4)/20.8, u=x/18.6;',
          'float drop=10.32+.32*v*v+(2.82+3.28*v*v)*u*u+.28*u*u*u*u-q.y;',
          'float rib=abs(mod(z,3.)-1.5);',
          'float joist=min(x,min(abs(x-7.58),abs(x-13.04)));',
          'float corner=1.-smoothstep(.02,.73,drop);',
          'float ribShadow=exp(-rib*4.3);',
          'float canopy=smoothstep(7.,10.,q.y);',
          'float face=1.-smoothstep(.045,.14,abs(x-13.96));',
          'float edgeOccl=(1.-smoothstep(.02,.68,abs(drop-.89)))*.09;',
          'float ao=1.-corner*(.47*ribShadow+.26*exp(-joist*2.54))-edgeOccl;',
          'ao*=.8+.20*smoothstep(.30,1.25,q.y);',
          'ao*=1.-.21*face*smoothstep(.42,.70,q.y);',
          'ao*=1.-.085*exp(-abs(q.y-4.74)*2.5);',
          'float interlace=.5+.5*cos((z-1.5)*1.04719755);',
          'float dx0=(x-10.4)*.66;float pools=pow(max(interlace,0.),6.)*exp(-dx0*dx0);',
          'float wash=.12*exp(-joist*.88)+.13*exp(-rib*1.94)+.16*pools;',
          'float ground=.23*exp(-max(q.y-.44,0.)*.91);',
          'float exterior=exp(-abs(x-13.73)*.95);',
          'float crown=.25*exp(-abs(drop-1.17)*1.65)*exterior;',
          'float lum=ground+crown+wash*canopy+.034*(.4+interlace)*(1.-canopy);',
          'outgoingLight=outgoingLight*ao+vec3(1.,.48,.13)*lum*uTerminalDusk*(.33+diffuseColor.rgb*.85);',
          '#include <opaque_fragment>'
        ].join('\n'));
    };
    // Soft sky and horizon reflections on unfinished and powder-coated steel.
    for(const mat of [metal,alloy,zinc]){
      mat.onBeforeCompile=function(shader){
        shader.uniforms.uTerminalDusk=twilight;
        shader.uniforms.uMetalScale={value:mat===alloy?.76:mat===zinc?.32:.196};
        shader.fragmentShader='uniform float uMetalScale,uTerminalDusk;\n'+shader.fragmentShader.replace(
          '#include <opaque_fragment>',[
            'vec3 lookDir=normalize(vViewPosition);',
            'vec3 rr=inverseTransformDirection(reflect(-lookDir,normal),viewMatrix);',
            'float horizon=.15*exp(-abs(rr.y-.114)*18.)+.06*smoothstep(-.12,.23,rr.y)+.02;',
            'float sideGlint=pow(max(0.,1.-abs(dot(normal,lookDir))),3.)*.051;',
            'outgoingLight+=uMetalScale*(horizon+sideGlint)*vec3(.79,.914,1.)*(1.-.73*uTerminalDusk);',
            '#include <opaque_fragment>'
          ].join('\n'));
      };
    }
    const ash=0xe8c698,honey=0xdcae79,pine=0xf7d7ab,cedar=0xbf8f5c,
          graphite=0x354349,slate=0x4f5c61,steel=0x758387,ink=0x202a2f,brass=0xb78954,
          inox=0xcbd1ce,cement=0xdbd8cd,smoke=0x7fa7ac;
    const rows=[-16.5,-10.5,-4.5,1.5,7.5,13.5];
    // Batched geometry. UV.x follows the length of each glulam member.
    const batches=new Map(),palette=new Map();
    function buffer(g,m){
      const k=g.id+':'+m.id;
      if(!batches.has(k))batches.set(k,{g,m,p:[],uv:[],c:[],indices:[]});
      return batches.get(k);
    }
    function tint(c){
      if(c.isColor)return c;
      if(!palette.has(c))palette.set(c,col(c));
      return palette.get(c);
    }
    function face(b,A,B,C,D,c,u=0,v=0,w=1,h=1){
      const n=b.p.length/3,k=tint(c);
      b.p.push(A.x,A.y,A.z,B.x,B.y,B.z,C.x,C.y,C.z,D.x,D.y,D.z);
      b.uv.push(u,v,u+w,v,u+w,v+h,u,v+h);
      for(let i=0;i<4;i++)b.c.push(k.r,k.g,k.b);
      b.indices.push(n,n+1,n+2,n,n+2,n+3);
    }
    function finish(){
      for(let b of batches.values()){
        const geo=new T.BufferGeometry();
        for(const [key,arr,k] of [['position',b.p,3],['color',b.c,3],['uv',b.uv,2]])
          geo.setAttribute(key,new T.Float32BufferAttribute(arr,k));
        geo.setIndex(b.indices);geo.computeVertexNormals();geo.computeBoundingSphere();
        const o=new T.Mesh(geo,b.m);o.name=b.g.name+' / '+(b.m===wood?'дерево':b.m===glass?'стекло':b.m===emit?'подсветка':'детали');
        o.castShadow=b.m!==glass&&b.m!==emit;o.receiveShadow=b.m!==emit&&b.m!==glass;
        if(b.m===glass)o.renderOrder=2;b.g.add(o);
      }
      batches.clear();
    }
    function triangle(b,a,d,e,c){
      const n=b.p.length/3,k=tint(c);
      b.p.push(a.x,a.y,a.z,d.x,d.y,d.z,e.x,e.y,e.z);
      b.uv.push(.5,.5,1,0,0,1);
      for(let i=0;i<3;i++)b.c.push(k.r,k.g,k.b);
      b.indices.push(n,n+1,n+2);
    }
    function beam(g,m,c,A,B,w,h,ref=U){
      const d=B.clone().sub(A),L=d.length();d.normalize();
      if(abs(d.dot(ref))>.999)ref=Z;
      const r=V(0,0,0).crossVectors(d,ref).normalize().multiplyScalar(w/2);
      const t=V(0,0,0).crossVectors(r,d).normalize().multiplyScalar(h/2);
      const corners=p=>[p.clone().sub(t).sub(r),p.clone().sub(t).add(r),p.clone().add(t).add(r),p.clone().add(t).sub(r)];
      const a=corners(A),b=corners(B),buf=buffer(g,m);
      for(let i=0;i<4;i++){let j=(i+1)%4;face(buf,a[i],b[i],b[j],a[j],c,0,0,L/3.2,(i%2?h:w)/.68)}
      face(buf,a[0],a[1],a[2],a[3],c);face(buf,b[3],b[2],b[1],b[0],c);
    }
    function box(g,m,c,x,y,z,w,h,d){beam(g,m,c,V(x-w/2,y,z),V(x+w/2,y,z),d,h)}
    function upright(g,m,c,x,y0,z,y1,w,d){beam(g,m,c,V(x,y0,z),V(x,y1,z),w,d,Z)}
    function tube(g,m,c,A,B,r,k=8){
      const d=B.clone().sub(A).normalize(),v=abs(d.y)>.96?Z:U;
      const a=V(0,0,0).crossVectors(d,v).normalize().multiplyScalar(r),b=V(0,0,0).crossVectors(d,a);
      const ring=(p,i)=>p.clone().addScaledVector(a,cos(2*PI*i/k)).addScaledVector(b,sin(2*PI*i/k)),buf=buffer(g,m);
      let q=ring(A,0),t=ring(B,0);
      for(let i=1;i<=k;i++){
        const h=ring(A,i),l=ring(B,i);
        face(buf,q,h,l,t,c);triangle(buf,A,h,q,c);triangle(buf,B,t,l,c);q=h;t=l;
      }
    }
    function pin(g,x,y,z,axis,r,detail){
      const p=V(x,y,z),at=s=>p.clone().addScaledVector(axis,s*r);
      tube(g,alloy,steel,at(-.12),at(.22),r*1.34,detail?14:8);
      tube(g,alloy,inox,at(.18),at(.92),r,6);
      if(detail)tube(g,metal,graphite,at(.88),at(1.01),r*.48,8);
    }
    function strip(g,m,c,path,width,depth,perp){
      // Perpendicular cross-sections produce a continuous curved laminate.
      const b=buffer(g,m),pts=path.length;let last,run=0;
      for(let i=0;i<pts;i++){
        let p=path[i],t=i/(pts-1),d=path[min(i+1,pts-1)].clone().sub(path[max(0,i-1)]).normalize(),
            a=perp.clone().addScaledVector(d,-perp.dot(d)).normalize(),n=V(0,0,0).crossVectors(d,a).normalize();
        let W=typeof width==='function'?width(t):width,H=typeof depth==='function'?depth(t):depth;
        a.multiplyScalar(W/2);n.multiplyScalar(H/2);
        let q=[p.clone().sub(a).sub(n),p.clone().add(a).sub(n),p.clone().add(a).add(n),p.clone().sub(a).add(n)];
        if(i){
          let l=p.distanceTo(path[i-1]);for(let j=0;j<4;j++){let k=(j+1)%4;
            face(b,last[j],last[k],q[k],q[j],c,0,run/3.2,(j%2?H:W)/.68,l/3.2);
            // Remap along the tangent so the wood fibres follow the curve.
            if(m===wood){let uv=b.uv,x=run/3.2,y=(run+l)/3.2,o=(j%2?H:W)/.68;
              uv.splice(uv.length-8,8,x,0,x,o,y,o,y,0)}
          }run+=l;
        }else face(b,q[3],q[2],q[1],q[0],c);
        if(i===pts-1)face(b,q[0],q[1],q[2],q[3],c);
        last=q;
      }
    }
    const sample=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
    const spline=(a,b,c,d,n=10)=>new T.CubicBezierCurve3(a,b,c,d).getPoints(n);
    const offset=(path,dx,dy,dz)=>path.map(p=>V(p.x+dx,p.y+dy,p.z+dz));
    const lerp=(a,b,t)=>a+(b-a)*t;

    // The eagles' wings share one doubly-curved surface. Its underside is the
    // datum used by the roof ribs, the curtain wall heads and the timber forks.
    function soffit(x,z){
      let q=(z+1.4)/20.8,r=x/18.6;
      return 10.32+.32*q*q+(2.82+3.28*q*q)*r*r+.28*r**4;
    }
    const width=v=>16.15+(v>0?2.55:1.73)*v*v;
    function point(u,v,h=0){
      const x=u*width(v),z=v*(v>0?17.5+2.75*u*u:19.45+1.8*u*u);
      return V(x,soffit(x,z)+h,z)
    }
    const at=(x,z,dy=0)=>V(x,soffit(x,z)+dy,z);
    const endZ=(x,s)=>s>0?17.5+2.75*(x/18.7)**2:-19.45-1.8*(x/17.88)**2;
    const sideX=z=>width(z>0?z/20.25:z/21.25);
    // Zinc pans, raised longitudinal locks and the recessed wood ceiling.
    const ceiling=buffer(roof,wood),top=buffer(roof,zinc),pans=58,N=18;
    for(let i=0;i<pans;i++){
      const a=-1+2*i/pans,b=a+2/pans;
      const timber=col(pine).multiplyScalar(.82+.17*random()),pan=col(0x526267).multiplyScalar(.83+.15*random());
      for(let j=0;j<N;j++){
        const v=-1+2*j/N,t=v+2/N;
        face(top,point(a,v,.25),point(a,t,.25),point(b,t,.25),point(b,v,.25),pan);
        face(ceiling,point(b,v),point(b,t),point(a,t),point(a,v),timber,j*.64,0,.64,.87);
      }
      if(i){
        strip(roof,zinc,0x748184,sample(N,t=>point(a,t*2-1,.278)),.034,.072,X);
        strip(roof,wood,cedar,sample(N,t=>point(a,t*2-1,-.022)),.027,.042,X);
      }
    }
    for(const s of signs){
      const front=sample(56,t=>point(2*t-1,s)),side=sample(32,t=>point(s,2*t-1));
      for(const [path,dir] of [[front,Z],[side,X]]){
        strip(roof,metal,graphite,offset(path,0,.129,0),.24,.324,dir);
        strip(roof,alloy,0x667277,offset(path,0,.301,0),.283,.056,dir);
        strip(roof,metal,ink,offset(path,0,-.084,0),.194,.127,dir);
        strip(roof,alloy,brass,offset(path,0,-.165,0),.212,.047,dir);
        strip(trim,emit,0xffffff,offset(path,dir.x*s*.106,-.092,dir.z*s*.106),.026,.046,dir);
      }
      // The lower shadow gap exposes the smooth timber leading edge.
      const lip=front.map(p=>V(p.x,p.y-.314,p.z-s*.145));
      strip(roof,wood,honey,lip,.32,.282,Z);
      strip(roof,metal,ink,offset(lip,0,-.155,0),.34,.036,Z);
    }
    // Primary and intermediate bent glulam ribs, with steel splice plates.
    for(let j=0;j<12;j++){
      const z=-16.5+j*3,primary=j%2===0,w=sideX(z)-.14;
      const depth=t=>(primary?.74:.435)*(.99-.52*abs(t*2-1)**4);
      const path=sample(32,t=>at(w*(2*t-1),z,-.5*depth(t)-.025));
      if(primary){
        for(const v of signs)strip(roof,wood,ash,offset(path,0,0,v*.185),.28,depth,Z);
        strip(roof,metal,graphite,path,.138,t=>depth(t)*.58,Z);
        for(const s of signs)for(const x0 of [7.58,13.04]){
          let x=s*x0,h=soffit(x,z);
          box(roof,metal,slate,x,h-.66,z,.57,.263,.72);
          box(roof,alloy,steel,x,h-.792,z,.68,.05,.79);
          for(const v of signs)for(const dx of [-.18,.18])pin(roof,x+dx,h-.625,z+v*.36,V(0,0,v),.037,false);
        }
      }else strip(roof,wood,ash,path,.22,depth,Z);
    }
    for(const x of [-13.04,-7.58,0,7.58,13.04]){
      const start=endZ(x,-1)+.22,end=endZ(x,1)-.22;
      const path=sample(32,t=>{
        const f=min(1,min(t,1-t)*12);return at(x,lerp(start,end,t),-.36-.50*f*f*(3-2*f));
      });
      strip(roof,wood,x===0?honey:ash,path,x===0?.54:.462,.388,X);
      strip(roof,metal,graphite,offset(path,0,-.208,0),.33,.048,X);
      strip(trim,emit,0xffffff,offset(path,0,-.238,0),.083,.018,X);
    }
    // Pinned shoes and bifurcated glulam bents. Both clevis plates and the
    // transverse pin are modelled, including the bearing rings and hex nuts.
    for(const s of signs)for(const z of rows){
      const x=s*11.4,k=s*11.18;
      box(frame,mineral,cement,x,.246,z,1.13,.492,1.13);
      box(frame,mineral,0xb7b3a6,x,.51,z,1.035,.042,1.035);
      box(frame,metal,graphite,x,.574,z,.96,.098,.96);
      for(const dx of signs)for(const dz of signs)
        pin(frame,x+.379*dx,.625,z+.388*dz,U,.045,true);
      for(const v of signs){
        const zf=z+v*.21;
        const stem=spline(V(x,.754,zf),V(x,2.2,zf),V(k,3.66,zf),V(k,5.05,zf));
        strip(frame,wood,ash,stem,.314,t=>.591+.129*t,Z);
        const inner=spline(V(k,4.14,zf),V(k,6.87,zf),V(s*9.72,8.23,zf),at(7.58*s,z,-1.04).add(V(0,0,v*.21)),14);
        const outer=spline(V(k,4.36,zf),V(k,6.82,zf),V(s*11.85,8.6,zf),at(13.04*s,z,-1.035).add(V(0,0,v*.21)),14);
        strip(frame,wood,honey,inner,.294,t=>.614-.213*t,Z);
        strip(frame,wood,ash,outer,.296,t=>.583-.205*t,Z);
        // Brushed cheek plates sit proud of the timber on both faces.
        const q=z+v*.405,D=V(0,0,v);
        box(frame,metal,graphite,x,.916,q,.61,.55,.078);
        tube(frame,metal,graphite,V(x,1.19,q-.04),V(x,1.19,q+.04),.305,18);
        pin(frame,x,1.17,q+v*.038,D,.13,true);
        for(let u of signs)pin(frame,x+u*.19,.797,q+v*.04,D,.041,false);
        box(frame,metal,slate,k,4.712,q,.548,1.055,.073);
        tube(frame,metal,slate,V(k,5.235,q-.037),V(k,5.235,q+.037),.274,14);
        pin(frame,k,5.172,q+.035*v,D,.121,true);
        for(const dx of [-.156,.156])for(const yy of [4.36,4.72])pin(frame,k+dx,yy,q+.035*v,D,.04,false);
        for(const xx of [7.58,13.04]){
          const xx1=s*xx,yy=soffit(xx1,z)-1.16;
          box(frame,metal,graphite,xx1,yy,q,.48,.39,.07);
          pin(frame,xx1,yy,q+v*.034,D,.088,true);
        }
        // Longitudinal haunch, terminating at the next half-bay.
        const arm=spline(V(k,5.44,zf),V(k,6.94,z+v*.59),V(s*11.46,8.45,z+v*1.62),at(s*11.73,z+v*2.91,-.654));
        strip(frame,wood,pine,arm,.328,t=>.395-.145*t,X);
        const x1=s*11.73,z1=z+v*2.91,h=soffit(x1,z1);
        box(frame,metal,slate,x1,h-.601,z1,.408,.28,.34);
        pin(frame,x1+s*.206,h-.61,z1,V(s,0,0),.064,false);
      }
      box(frame,metal,graphite,x,.837,z,.45,.41,.14);
      beam(frame,metal,ink,V(x,1.17,z),V(k,4.91,z),.102,.31,Z);
      tube(frame,alloy,steel,V(k,5.18,z-.472),V(k,5.18,z+.472),.087,12);
      for(const xx of [7.58,13.04])box(frame,metal,graphite,s*xx,soffit(xx,z)-1.045,z,.62,.09,.873);
    }
    // Edges of two utility rooms set back from the boarding zone.
    for(const s of signs){
      const x=11.996*s,z=-14.25;
      // The rear support passes through a square opening in the utility roof.
      for(const d of signs){
        box(frame,mineral,0xd2d1c8,x+d*1.472,2.1,z,.18,4.2,6.18);
        box(frame,mineral,0xd2d1c8,x,2.1,z+d*3.005,2.76,4.2,.17);
        box(frame,mineral,0xbfbdb2,x+d*1.51,.159,z,.186,.318,6.245);
        box(frame,mineral,0xbfbdb2,x,.159,z+d*3.04,2.84,.318,.165);
      }
      for(const [a,b,c,d] of [[10.384,13.608,-17.4,-17.09],[10.384,13.608,-15.91,-11.1],
                             [10.384,10.65,-17.09,-15.91],[11.91,13.608,-17.09,-15.91]])
        box(frame,metal,graphite,s*(a+b)/2,4.253,(c+d)/2,b-a,.176,d-c);
      for(let i=0;i<8;i++){
        let zz=z-2.67+i*.765;
        box(skin,metal,i%2?0x485357:0x424e54,s*10.409,2.175,zz,.08,3.71,.737);
      }
      for(let i=0;i<18;i++){
        const xx=x+(i-8.5)*.17;
        upright(skin,wood,i%3?honey:ash,xx,.34,-11.11,4.12,.119,.108);
      }
      const cx=x-s*.47;
      box(skin,metal,ink,cx,1.365,-11.033,1.19,2.73,.099);
      box(skin,metal,slate,cx,1.337,-10.971,1.06,2.65,.054);
      for(let h of [.964,1.406])tube(trim,alloy,steel,V(cx+s*.38,h,-10.957),V(cx+s*.38,h,-10.899),.018);
      tube(trim,alloy,inox,V(cx+s*.38,.92,-10.899),V(cx+s*.38,1.45,-10.899),.024,10);
      box(skin,metal,ink,x+s*.79,2.49,-11.025,1.02,.81,.109);
      for(let j=0;j<9;j++)box(skin,metal,steel,x+s*.79,2.154+j*.084,-10.953,.947,.029,.125);
      box(trim,emit,0xffffff,x,4.103,-11.036,3.08,.045,.037);
    }

    // Full-height glazed screen along each long elevation. Slim pressure
    // caps outside, deep mullions inside, with a fin at every intermediate bay.
    const wall=buffer(skin,glass);
    const head=(x,z)=>soffit(x,z)-.872;
    for(const s of signs){
      const x=13.6*s,front=14.89,back=-17.61,bays=20,pitch=(front-back)/bays;
      const headPath=sample(28,t=>{let z=lerp(back,front,t);return V(x,head(x,z),z)});
      strip(skin,metal,graphite,headPath,.277,.217,X);
      strip(skin,wood,cedar,offset(headPath,0,.427,0),.145,.704,X);
      for(let h of [.24,.49,.724])strip(skin,metal,slate,offset(headPath,s*.09,h,0),.068,.054,X);
      box(trim,alloy,brass,x+s*.13,.35,(front+back)/2,.085,.062,front-back);
      box(trim,emit,0xffffff,x+s*.157,.414,(front+back)/2,.029,.031,front-back);
      strip(skin,wood,honey,offset(headPath,0,-.204,0),.255,.192,X);
      strip(trim,emit,0xffffff,offset(headPath,s*.143,-.219,0),.025,.047,X);
      for(const h of [.19,3.46,7.21]){
        box(skin,metal,h<1?graphite:slate,x,h,(front+back)/2,.172,h<1?.38:.092,front-back);
        box(skin,alloy,h<1?steel:graphite,x+s*.103,h,(front+back)/2,.036,.042,front-back);
      }
      for(let j=0;j<=bays;j++){
        let a=back+j*pitch,b=a+pitch,ya=head(x,a)-.235,yb=head(x,b)-.235;
        upright(skin,metal,graphite,x,0,a,ya+.28,.204,.103);
        upright(skin,alloy,steel,x+s*.118,.39,a,ya,.043,.041);
        if(j===bays)break;
        const tone=col(smoke).multiplyScalar(.78+.247*random());
        for(const [lo,l,r] of [[.36,3.45,3.45],[3.5,7.18,7.18],[7.24,ya,yb]])
          face(wall,V(x,lo,a+.03),V(x,l,a+.03),V(x,r,b-.03),V(x,lo,b-.03),tone);
        if(j%4===1||j%4===2){
          // Rotated deep louvres filter the sun while preserving long views.
          for(let n=0;n<3;n++){
            const z=a+(n+.5)*pitch/3,h=head(x,z)-.38,xx=x+s*.35;
            const normal=V(-.67*s,0,.74236);
            beam(skin,wood,n%2?ash:honey,V(xx,.47,z),V(xx,h,z),.265,.087,normal);
            for(const y of [.63,3.46,7.21,h-.15]){
              box(skin,metal,graphite,x+s*.24,y,z,.296,.066,.083);
            }
            for(const y of [.67,h-.18])pin(skin,xx+s*.098,y,z+.089,V(s,0,0),.027,false);
          }
        }
      }
      for(let i=0;i<6;i++){
        const z=rows[i],x1=s*13.34;
        upright(skin,wood,cedar,x1,.367,z,head(x,z)-.11,.198,.176);
        for(let h of [3.45,7.17])box(skin,metal,ink,x1,h,z,.31,.136,.247);
      }
      // Clear central portal, 14.4 m wide, at both ends.
      for(const e of signs){
        const z=e===1?front:back,span=6.4,ax=7.2;
        const portalPath=sample(14,t=>{let x=s*(ax+t*span);return V(x,head(x,z),z)});
        strip(skin,metal,graphite,portalPath,.32,.28,Z);
        strip(skin,wood,cedar,offset(portalPath,0,.453,0),.171,.672,Z);
        for(let h of [.25,.50,.725])strip(skin,metal,slate,offset(portalPath,0,h,e*.093),.063,.056,Z);
        strip(skin,wood,honey,offset(portalPath,0,-.3,0),.283,.323,Z);
        strip(trim,emit,0xffffff,offset(portalPath,0,-.485,e*.096),.055,.031,Z);
        for(let j=0;j<=5;j++){
          const x0=s*(ax+j*span/5),x1=x0+s*span/5;
          let y0=head(x0,z)-.425,y1=head(x1,z)-.425;
          upright(skin,metal,graphite,x0,0,z,y0+.48,j===0?.25:.097,.225);
          if(j===0){
            upright(skin,wood,ash,x0+s*.128,.36,z+e*.178,y0,.174,.225);
            upright(trim,emit,0xffffff,x0+s*.235,.572,z+e*.291,y0-.284,.024,.023);
          }
          if(j===5)break;
          face(wall,V(x0,.33,z),V(x1,.33,z),V(x1,y1,z),V(x0,y0,z),smoke);
        }
        for(let h of [.184,3.46,7.21])box(skin,metal,graphite,10.4*s,h,z,span,h<1?.368:.102,.221);
        for(let i=0;i<6;i++){
          const x0=s*(13.26-i*.33),h=head(x0,z)-.5;
          upright(skin,wood,i%2?ash:honey,x0,.39,z+e*.29,h,.112,.316);
          for(let hy of [.5,3.465,7.21,h-.1])box(skin,metal,graphite,x0,hy,z+e*.26,.14,.069,.362);
        }
      }
    }

    // Narrow front nameplate, raised metal lettering and a flying-wing mark.
    const ySign=9.954,zSign=17.893;
    box(trim,metal,ink,0,ySign,zSign-.137,6.158,1.128,.32);
    box(trim,metal,graphite,0,ySign,zSign+.036,6.073,1.043,.062);
    box(trim,alloy,brass,0,ySign-.536,zSign+.05,6.14,.028,.043);
    box(trim,alloy,brass,0,ySign+.536,zSign+.05,6.14,.028,.043);
    for(let v of signs)box(trim,alloy,brass,v*3.057,ySign,zSign+.05,.024,1.08,.04);
    for(let x of [-2.5,-1.18,1.18,2.5]){
      box(trim,metal,graphite,x,ySign+.55,17.561,.109,.49,.44);
      pin(trim,x,ySign-.43,zSign+.066,Z,.024,false);
    }
    const strokes={
      K:[[0,0,0,1],[.028,.44,.69,1],[.26,.642,.741,0]],
      A:[[0,0,.36,1],[.36,1,.742,0],[.134,.39,.603,.39]],
      N:[[0,0,0,1],[0,1,.687,0],[.687,0,.687,1]],
      T:[[-.045,1,.733,1],[.344,1,.344,0]]
    };
    function letter(x1,y1,x2,y2,w=.069){
      const a=V(x1,ySign+y1,zSign+.126),b=V(x2,ySign+y2,zSign+.126);
      const d=b.clone().sub(a).normalize().multiplyScalar(.018);
      beam(trim,signFace,0xffedcf,a.sub(d),b.add(d),w,.081,Z);
    }
    for(let i=0;i<5;i++){
      const x=-1.323+i*.861;
      for(const [a,b,c,d] of strokes['KANAT'[i]])letter(x+a*.715,b*.657-.326,x+c*.715,d*.657-.326,.072);
    }
    for(let s of signs){
      letter(-2.19,-.12,-2.19+s*.292,.13,.088);
      letter(-2.19+s*.292,.13,-2.19+s*.616,.252,.088);
      letter(-2.19,-.309,-2.19+s*.33,-.045,.053);
    }
    for(const x of [-9.45,9.45,-3.2,3.2])for(const z of [-15,-9,-3,3,9,15]){
      const y=soffit(x,z);
      tube(trim,metal,graphite,V(x,y-.158,z),V(x,y-.024,z),.134,12);
      tube(trim,emit,0xffffff,V(x,y-.178,z),V(x,y-.157,z),.106,12);
    }
    finish();
    const dayLight=col(0xffebbd),nightLight=col(0xffbd66),dayWood=col(0xffb878),nightWood=col(0xff9d44);
    function update(night){
      const n=min(1,max(0,Number(night)||0));twilight.value=n;
      emit.color.copy(dayLight).lerp(nightLight,n).multiplyScalar(.75+n*2.19);
      wood.emissive.copy(dayWood).lerp(nightWood,n);wood.emissiveIntensity=.009+.025*n;
      signFace.emissiveIntensity=.115+1.61*n;glass.opacity=.40-.074*n;
    }
    update(0);
    return {frame,skin,roof,trim,update};
  };
})();
