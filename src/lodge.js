/* KANAT | ӨРӨӨН — downhill terminal. All local lengths are in metres. */
(function () {
  'use strict';
  window.buildLodge = function buildLodge(height) {
    const T=window.THREE, root=new T.Group(), PI=Math.PI;
    const V=(x,y,z)=>new T.Vector3(x,y,z), UP=V(0,1,0), dirs=[-1,1];
    root.name='ӨРӨӨН · Долина'; root.position.set(0,-108,300);
    const standard=(r,m,opt={})=>new T.MeshStandardMaterial({vertexColors:true,roughness:r,metalness:m,...opt});
    const steel=standard(.45,.37), cement=standard(.82,.02), wood=standard(.64,.01,{emissive:0xffae56});
    // A small repeatable grain texture. Stretch the grain with each lamella.
    const timber=document.createElement('canvas'); timber.width=512;timber.height=128;
    const tx=timber.getContext('2d');tx.fillStyle='#fffaf0';tx.fillRect(0,0,512,128);
    for(let j=0;j<170;j++){
      const f=.5+.5*Math.cos(j*81.1);
      tx.beginPath();tx.moveTo(0,j*.76);
      tx.bezierCurveTo(115,j*.76+2*f,342,j*.76-1.1*f,512,j*.76);
      tx.strokeStyle='rgba(122,64,29,'+(.06+.15*f)+')';tx.lineWidth=.44+.63*f;tx.stroke();
    }
    wood.map=new T.CanvasTexture(timber);wood.map.colorSpace=T.SRGBColorSpace;wood.map.anisotropy=4;
    wood.side=T.DoubleSide;
    const glass=standard(.17,.13,{side:T.DoubleSide,opacity:.24,transparent:true,depthWrite:false});
    glass.forceSinglePass=true;
    const lit=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide});
    const coil=0x252e31, iron=0x48545a, silver=0xa1a9a5, zinc=0x46565a, ink=0x122328;
    const pine=0xdba86c, ash=0xedc28c, oak=0xbb7d44, concrete=0xcec8b9, pale=0xdedacf, amber=0xffce7a;
    const batches=new Map(), colors=new Map();
    const box=new T.BoxGeometry(), cylinder=new T.CylinderGeometry(1,1,1,14);
    const qt=new T.Quaternion(), unit=V(1,1,1), temp=new T.Vector3(), mat4=new T.Matrix4(), norm3=new T.Matrix3();
    function add(material,geometry,tint,p,scale=unit,rotation=null){
      let b=batches.get(material);
      if(!b){b={p:[],n:[],c:[],uv:[],i:[]};batches.set(material,b)}
      if(!colors.has(tint)) colors.set(tint,new T.Color(tint));
      const color=colors.get(tint),off=b.p.length/3;
      mat4.compose(p, rotation||qt.identity(),scale); norm3.getNormalMatrix(mat4);
      const a=geometry.attributes, idx=geometry.index;
      for(let j=0;j<a.position.count;j++){
        temp.fromBufferAttribute(a.position,j).applyMatrix4(mat4); b.p.push(temp.x,temp.y,temp.z);
        temp.fromBufferAttribute(a.normal,j).applyNormalMatrix(norm3); b.n.push(temp.x,temp.y,temp.z);
        b.c.push(color.r,color.g,color.b);b.uv.push(a.uv.getX(j),a.uv.getY(j));
      }
      for(let j=0;j<(idx?idx.count:a.position.count);j++)b.i.push(off+(idx?idx.getX(j):j));
    }
    function B(m,c,x,y,z,w,h,d){add(m,box,c,V(x,y,z),V(w,h,d))}
    function C(m,c,x,y,z,r,h){add(m,cylinder,c,V(x,y,z),V(r,h,r))}
    function beam(m,c,a,b,w,d=w) {
      const axis=b.clone().sub(a), len=axis.length();
      if(len<.001) return;
      add(m,box,c,a.clone().lerp(b,.5),V(w,len,d),qt.setFromUnitVectors(UP,axis.normalize()));
    }
    function rod(m,c,a,b,r){
      const axis=b.clone().sub(a),len=axis.length();
      if(len<.001)return;
      add(m,cylinder,c,a.clone().lerp(b,.5),V(r,len,r),qt.setFromUnitVectors(UP,axis.normalize()));
    }
    // Continuous skin of the folded wing. Each patch uses the same sampled surface
    // for its soffit, fascia, grain and rib attachment points.
    function face(m,c,a,b,d,e){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute([a,b,d,e].flatMap(k=>k.toArray()),3));
      g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
      g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();add(m,g,c,V(0,0,0));g.dispose();
    }
    const half=13.25;
    function edge(x,back){const t=x/half;return back ? 12.5+1.12*t*t-.28*t : -6.92-2.24*t*t-.32*t}
    function yAt(x,z) {
      const u=x/half,t=(z-3)/10;
      return 10.04+2.15*u*u+1.18*t*t+.95*u*t+.18*Math.abs(u);
    }
    function roofPoint(x,j,dy=0){
      const z=edge(x,false)*(1-j)+edge(x,true)*j;return V(x,yAt(x,z)+dy,z);
    }
    const M=32,N=12;
    for(let i=0;i<M;i++){
      const x=half*(i/M*2-1),xx=half*((i+1)/M*2-1);
      for(let j=0;j<N;j++){
        const a=j/N,b=(j+1)/N;
        face(steel,i%4===1?0x525f62:zinc,roofPoint(x,a),roofPoint(x,b),roofPoint(xx,b),roofPoint(xx,a));
        face(wood,(i+j)%4===0?0xe7b178:ash,roofPoint(x,a,-.29),roofPoint(xx,a,-.29),roofPoint(xx,b,-.29),roofPoint(x,b,-.29));
        // Standing seams on top. Dark joints below describe the lamellae.
        beam(steel,iron,roofPoint(x,a,.023),roofPoint(x,b,.023),.042,.068);
        if(i%2===0)beam(wood,oak,roofPoint(x,a,-.316),roofPoint(x,b,-.316),.082,.108);
      }
      for(const j of [0,1]){
        const a=roofPoint(x,j),b=roofPoint(xx,j);
        face(wood,pine,a,b,b.clone().add(V(0,-.33,0)),a.clone().add(V(0,-.33,0)));
        beam(steel,coil,roofPoint(x,j,.018),roofPoint(xx,j,.018),.10,.12);
        beam(lit,amber,roofPoint(x,j,-.33),roofPoint(xx,j,-.33),.054,.063);
      }
    }
    for(const s of dirs)for(let j=0;j<N;j++){
      const a=roofPoint(s*half,j/N),b=roofPoint(s*half,(j+1)/N);
      face(wood,pine,a,b,b.clone().add(V(0,-.34,0)),a.clone().add(V(0,-.34,0)));
      beam(steel,coil,a,b,.09,.115);
      beam(lit,amber,roofPoint(s*half,j/N,-.34),roofPoint(s*half,(j+1)/N,-.34),.04,.055);
    }
    // High transverse ribs. The cable and grip envelope stays free below them.
    const bays=[-5.1,-1.3,2.5,6.3,10.1];
    for(const z of bays){
      for(let j=0;j<24;j++){
        let ax=-12.8+j*(25.6/24),bx=ax+25.6/24;
        const a=V(ax,yAt(ax,z)-.56,z),b=V(bx,yAt(bx,z)-.56,z);
        beam(wood,pine,a,b,.55,.28);
        beam(wood,oak,a.clone().add(V(0,-.274,0)),b.clone().add(V(0,-.274,0)),.045,.275);
      }
    }
    // A clear centre island flanked by two recessed channels.
    // Beyond the unloading bay the maintenance grating gives way to a
    // glazed strip, preserving the line of sight toward the glacial lake.
    for(const s of dirs){
      B(cement,concrete,s*4.5,-.86,-1.8,3.1,.61,8.4);
      const span=s>0?1.6:9.6;
      B(glass,0xaff2f7,s*4.5,-.576,2.4+span/2,3.08,.05,span);
      for(const q of dirs)B(steel,iron,s*4.5+q*1.505,-.71,2.4+span/2,.077,.25,span);
      for(let i=0;i<=(s>0?1:4);i++)B(steel,coil,s*4.5,-.638,2.4+i*(s>0?1.6:2.4),3.08,.072,.042);
    }
    for(const x of [-8.65,0,8.65]){
      const w=x===0?5.9:5.2,run=x>0?10:18;
      B(cement,concrete,x,-.86,run/2-6,w,.61,run);
      B(cement,concrete,x,-.31,run/2-6,w,.50,run);
      for(let j=0;j<run;j++)B(cement,j%4===1?0xc9c3b5:pale,x,-.033,-5.5+j,w-.012,.065,.99);
      B(steel,iron,x,-.497,-6.015,w,.14,.042);
    }
    for(const s of dirs){
      const x=s*4.5;
      B(steel,ink,x,-.55,-1.8,3.08,.024,8.40);
      for(let j=0;j<21;j++)B(steel,iron,x,-.519,-5.82+j*.40,2.97,.047,.11);
      for(const r of [2.78,6.22]){
        const length=s*r>5?10:18;
        B(steel,ink,s*r,.006,length/2-6,.196,.014,length-.08);
        B(lit,0xffdf9d,s*r,.018,length/2-6,.055,.011,length-.1);
      }
      for(let j=0;j<40;j++)B(steel,0xffbd4e,s*2.5,.006,-5.7+.44*j,.131,.015,.21);
    }
    for(const z of [-4.4,2.9,10.3]) {
      if(z<2.4) B(steel,iron,0,-1.42,z,22,.53,.68);
      else {
        B(steel,iron,0,-1.42,z,5.82,.53,.68);
        for(const s of dirs) if(s<0||z<4)B(steel,iron,s*8.65,-1.42,z,5.04,.53,.68);
      }
      for(const x of [-9.25,-2.36,2.36,9.25]){
        if(x>5&&z>4)continue;
        const h=typeof height==='function'?height(x,300+z)+108:-8;
        const y=Math.min(-2.15,Number.isFinite(h)?h:-8);
        B(cement,concrete,x,y-.06,z,1.95,1.05,1.95);
        C(cement,0xb3ad9f,x,(y-1.5)/2,z,.52,-1.5-y);
        C(steel,iron,x,-1.70,z,.63,.25);
      }
    }
    for(const x of [-10.2,-2.6,2.6,10.2])B(steel,coil,x,-1.18,x>5?-1:3,.33,.44,x>5?10:18);
    // Paired Y piers and bolted steel shoes, outside the boarding zones.
    for(const s of dirs)for(const z of [-5.1,2.5,10.1]){
      const x=s*7.10;
      if(s>0 && z>4){
        // The eastern gallery stops short of the lake. The last rib is cantilevered.
        beam(wood,pine,V(x,4.85,2.5),V(x,yAt(x,z)-.72,z),.42,.63);
        beam(wood,pine,V(x,7.18,6.3),V(x-2.35,yAt(x-2.35,6.3)-.64,6.3),.30,.42);
        beam(steel,iron,V(x,6.18,4.4),V(x,9.68,4.4),.14,.14);
        continue;
      }
      B(cement,concrete,x,.25,z,.84,.5,.86);
      B(steel,coil,x,.52,z,.86,.09,.82);
      B(wood,pine,x,3.32,z,.45,5.66,.61);
      for(const f of dirs){
        B(steel,iron,x,.97,z+f*.316,.43,1.03,.043);
        for(const a of dirs)for(const y of [.71,1.23])B(steel,silver,x+a*.129,y,z+f*.348,.064,.064,.049);
        const tip=x+f*2.94;
        beam(wood,pine,V(x,5.72,z),V(tip,yAt(tip,z)-.66,z),.438,.59);
        B(steel,iron,tip,yAt(tip,z)-.75,z,.56,.22,.65);
        const zz=z+f*1.89;
        beam(wood,pine,V(x,5.91,z),V(x,yAt(x,zz)-.5,zz),.285,.38);
        B(steel,coil,x,5.81,z,.50,.15,.68);
      }
    }
    for(const s of dirs)for(let j=0;j<4;j++){
      const x=s*7.1,z=bays[j],t=bays[j+1];
      beam(wood,oak,V(x,yAt(x,z)-.91,z),V(x,yAt(x,t)-.91,t),.41,.43);
    }
    // The track continues around a horizontal bullwheel with a 4.5 m pitch radius.
    function ring(radius,tube,y,material,tint){
      const geom=new T.TorusGeometry(radius,tube,6,80);
      add(material,geom,tint,V(0,y,7),unit,qt.setFromAxisAngle(V(1,0,0),PI/2));geom.dispose();
    }
    const hub=V(0,6.60,7);
    ring(4.33,.145,6.60,steel,coil); ring(4.442,.061,6.745,steel,silver);
    ring(4.442,.061,6.455,steel,iron);ring(4.30,.076,6.39,steel,0xb14424);
    for(const s of dirs)rod(steel,ink,V(s*4.5,6.60,-.014),V(s*4.5,6.60,7),.026);
    const returnArc=new T.TorusGeometry(4.50,.026,6,48,PI);
    add(steel,returnArc,ink,hub,unit,qt.setFromAxisAngle(V(1,0,0),PI/2));returnArc.dispose();
    for(let j=0;j<14;j++) {
      const a=2*PI*j/14, x=Math.cos(a),z=Math.sin(a);
      beam(steel,iron,hub,V(x*4.26,6.6,7+z*4.26),.175,.22);
      C(steel,silver,x*.61,6.35,7+z*.61,.048,.095);
    }
    C(steel,iron,0,6.61,7,.78,.49);C(steel,coil,0,6.32,7,.44,.11);
    C(steel,silver,0,7.44,7,.297,1.35);C(steel,iron,0,7.88,7,.67,.53);
    for(const z of [6.33,7.67]){
      B(steel,iron,0,8.33,z,14.24,.57,.42);
      for(const s of dirs){
        beam(steel,iron,V(0,8.38,z),V(s*6.98,9.32,6.3),.20,.19);
        B(steel,coil,s*7.1,8.97,z,.34,1.36,.31);
      }
    }
    B(steel,coil,0,8.13,7,1.66,.23,1.86);
    // Fine rail and slim safety glass. Keep the central cabin's downhill cone open.
    function rail(x,z,xx,zz){
      const dx=xx-x,dz=zz-z,k=Math.ceil(Math.hypot(dx,dz)/1.65);
      for(let i=0;i<=k;i++){
        const px=x+dx*i/k,pz=z+dz*i/k;
        B(steel,coil,px,.51,pz,.054,1.02,.054);
        B(steel,iron,px,.05,pz,.117,.09,.117);
      }
      beam(wood,pine,V(x,1.043,z),V(xx,1.043,zz),.083,.087);
      beam(steel,iron,V(x,.135,z),V(xx,.135,zz),.044,.045);
      B(glass,0x83b5bf,(x+xx)*.5,.575,(z+zz)*.5,Math.max(.022,Math.abs(dx)),.83,Math.max(.022,Math.abs(dz)));
    }
    rail(-2.83,-5.86,2.83,-5.86);rail(-2.83,11.89,2.83,11.89);
    for(const s of dirs){
      if(s<0)rail(s*11.12,-5.86,s*11.12,11.89);
      else rail(s*11.12,-3.95,s*11.12,3.89);
      for(const z of [-5.86,s>0?3.89:11.89])rail(s*6.24,z,s*11.12,z);
      for(const x of [s*2.83,s*6.17]){
        rail(x,-5.86,x,-1.76);rail(x,1.76,x,x>5?3.89:11.89);
      }
    }
    // Exterior return stair to the footpath, with two stringers per flight.
    const tailZ=-3.97;
    let ground=(typeof height==='function'?height(14.42,300+tailZ)+108:-8);
    if(!Number.isFinite(ground)||ground>-2)ground=-8;
    const count=Math.max(14,Math.min(37,Math.ceil(-ground/.346)));
    const run=Math.min(12.5,count*.295),rise=-ground/(2*count),step=run/count;
    B(cement,pale,12.11,-.151,-4.96,1.9,.3,1.98);
    rail(11.12,-5.86,13.02,-5.86);
    B(steel,iron,13.03,-.5*rise*2*count-.15,tailZ+run+.93,3.66,.30,1.86);
    railLanding(11.29,14.77,tailZ+run+1.76,-count*rise);
    function railLanding(xa,xb,z,y) {
      for(const x of [xa,(xa+xb)/2,xb])B(steel,iron,x,y+.5,z,.053,1,.053);
      B(wood,pine,(xa+xb)/2,y+1.025,z,xb-xa,.064,.08);
    }
    for(const f of [0,1]){
      const sign=f===0?1:-1, x=f===0?12.11:13.95, z=tailZ+(f===0?0:run);
      const sy=-f*count*rise;
      for(let j=0;j<count;j++){
        const zz=z+sign*(j+.5)*step, yy=sy-(j+1)*rise;
        B(wood,j%2?oak:pine,x,yy-.052,zz,1.78,.105,step-.009);
        B(steel,iron,x,yy-.011,zz+sign*(step*.5-.025),1.75,.025,.035);
      }
      for(const s of dirs) {
        const sx=x+s*.817;
        beam(steel,iron,V(sx,sy-.19,z),V(sx,sy-rise*count-.19,z+sign*run),.119,.25);
        beam(wood,pine,V(sx,sy+1,z),V(sx,sy-rise*count+1,z+sign*run),.066,.074);
        for(let j=0;j<=6;j++)B(steel,coil,sx,sy-j*count*rise/6+.43,z+sign*run*j/6,.05,1.19,.05);
        const zz=tailZ+run+.90, yy=typeof height==='function'?height(sx,300+zz)+108:-8;
        if(Number.isFinite(yy)&&yy<-rise*count-.12)C(steel,iron,sx,(yy-rise*count)/2-.13,zz,.108,-rise*count-yy+.2);

      }
    }
    B(cement,concrete,13.95,ground-.18,tailZ-.80,1.92,.36,1.68);
    // Waiting room with transparent facades, vertical fins, seats and edge lighting.
    const cx=-9.18;
    B(wood,pine,cx,3.96,2.8,3.98,.24,11.1);
    B(steel,coil,cx,4.115,2.8,4.07,.095,11.2);
    for(const s of dirs){
      const x=cx+s*1.66;
      for(let i=0;i<9;i++)B(steel,ink,x,1.93,-2.2+i*1.25,.064,3.86,.064);
      B(steel,iron,x,.115,2.8,.09,.23,10.1);
      B(lit,amber,x,3.818,2.8,.085,.055,10.4);
      for(let j=0;j<8;j++)if(s===-1||j!==1)B(glass,0x68b7c3,x,1.96,-1.575+j*1.25,.022,3.64,1.18);
      B(glass,0x65bdd1,cx,1.96,2.8+s*5,3.24,3.74,.025);
      B(steel,ink,cx,1.93,2.8+s*5,.07,3.86,.065);
    }
    for(let j=0;j<25;j++)B(wood,j%2?ash:pine,-10.94,1.88,-2.04+j*.4,.15,3.75,.083);
    for(let j=0;j<4;j++)B(wood,oak,-10.1+j*.128,.503,2.8,.112,.062,7.65);
    for(const z of [-.74,1.61,3.96,6.31])B(steel,iron,-9.9,.246,z,.51,.46,.11);
    for(let j=0;j<3;j++)B(lit,0xffefc0,cx,3.83,-.55+3.25*j,1.73,.034,.097);
    // Secondary timber sun screen along the eastern gallery.
    for(const z of [-1.8,2.52]){
      for(let j=0;j<7;j++)B(wood,j%2?ash:pine,10.46,2.62,z+.18*j,.24,5.24,.091);
      B(steel,iron,10.46,5.18,z+.54,.31,.14,1.3);
      beam(wood,pine,V(10.46,5.18,z+.54),V(8.87,5.18,z+.54),.18,.18);
      B(lit,amber,9.63,5.065,z+.54,1.27,.045,.078);
      B(wood,oak,9.75,.44,z+.54,.62,.12,1.97);
      for(const k of [-.23,1.31])B(steel,iron,9.75,.2,z+k,.48,.4,.12);
    }
    // Wayfinding is drawn directly on sign faces, never on the mountain view.
    const signs=[];
    function sign(x,y,z,w,h,heading,caption,angle=PI){
      const cv=document.createElement('canvas');cv.width=1024;cv.height=192;
      const g=cv.getContext('2d');g.fillStyle='#17252a';g.fillRect(0,0,1024,192);
      g.fillStyle='#ee6440';g.fillRect(28,22,12,148);g.textBaseline='middle';
      g.fillStyle='#fff2d8';g.font='600 103px Arial,sans-serif';g.fillText(heading,75,102,574);
      g.fillStyle='#dcbe91';g.font='600 51px Arial,sans-serif';g.fillText(caption,670,101,327);
      const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      const mat=new T.MeshBasicMaterial({map,toneMapped:false});
      const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);
      mesh.position.set(x,y,z);mesh.rotation.y=angle;root.add(mesh);signs.push(mat);
      B(steel,ink,x,y,z+.060,w+.095,h+.085,.096);
    }
    sign(0,8.86,-6.46,5.87,1.10,'ӨРӨӨН','/ ДОЛИНА');
    for(const x of [-2.56,2.56])B(steel,coil,x,10.02,-6.40,.061,1.44,.058);
    sign(-9.14,3.34,-2.33,2.87,.53,'КҮТҮҮ','/ ЗАЛ');
    B(steel,coil,.42,1.2,3.13,.087,2.4,.087);
    sign(.42,2.37,3.08,1.91,.37,'ЧЫГУУ','/ ВЫХОД');
    for(const [m,b] of batches){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
      g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.setIndex(b.i);g.computeBoundingSphere();
      const obj=new T.Mesh(g,m); obj.receiveShadow=m!==glass&&m!==lit;obj.castShadow=m!==glass&&m!==lit;root.add(obj);
    }
    box.dispose();cylinder.dispose();batches.clear();
    const daylight=new T.Color(0xfff3d8),dusk=new T.Color(0xffbe73);
    function update(night){
      const n=Math.max(0,Math.min(1,Number(night)||0));
      lit.color.copy(daylight).lerp(dusk,n).multiplyScalar(.88+2.12*n);
      wood.emissiveIntensity=.006+.051*n;
      for(const m of signs)m.color.setScalar(.91-.09*n);
    }
    update(0);return {root,update};
  };
})();
