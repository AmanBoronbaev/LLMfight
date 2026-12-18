/* Geometry-only integration checks. No WebGL renderer, network or remote assets. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(require.resolve('playwright-core',{paths:[path.resolve(__dirname,'../research'),__dirname]}));
const bin=process.env.CHROME_PATH||'/usr/bin/google-chrome';
(async()=>{
 const b=await chromium.launch({...(fs.existsSync(bin)?{executablePath:bin}:{}),headless:true,chromiumSandbox:true});
 try{
  const p=await b.newPage({offline:true});
  for(const pathName of ['assets/three','src/travel','src/terrain','src/station','src/deck','src/tower','src/drive','src/lodge']){
   await p.addScriptTag({path:path.resolve(__dirname,'../'+pathName+'.js')});
  }
  const v=await p.evaluate(()=>{
   const land=buildTerrain(true),route=makeRoute(),deck=buildDeck(land.height),station=buildStation();
   const box=g=>new THREE.Box3().setFromObject(g);
   const dims=g=>box(g).getSize(new THREE.Vector3()).toArray().map(x=>+x.toFixed(3));
   const anchors=route.stations.slice(2,5).map((p,i)=>{
    let y=land.height(0,p.z)-.92;
    const tower=buildTower(p.y-y,i+1),bounds=box(tower.root);
    return {z:p.z,ground:y+.92,sheaveHeight:p.y-y,top:bounds.max.y+y};
   });
   let minGroundGap=Infinity;
   for(let i=0;i<=2000;i++){
    const p=route.atDistance(i/2000*route.total);
    for(const x of [-5.92,-4.5,-3.08,3.08,4.5,5.92])for(const dz of [-1.65,0,1.65])
      minGroundGap=Math.min(minGroundGap,p.y-6.565-land.height(x,p.z+dz));
   }
   const gates=deck.rails.children.filter(g=>g.isGroup&&Math.abs(g.position.x)>2&&Math.abs(g.position.x)<3);
   const old=gates.map(g=>g.position.z);deck.update(1,0);
   const moves=gates.map((g,i)=>[g.position.x,g.position.z-old[i]]);
   let maxHeightError=0;
   const terrain=land.root.children.find(g=>g.name==='Скальный уступ и хребты');
   const ray=new THREE.Raycaster();
   for(let i=0;i<32;i++){
    const x=Math.sin(i*5.7)*30,z=i*10.23-11;
    ray.set(new THREE.Vector3(x,130,z),new THREE.Vector3(0,-1,0));
    const hit=ray.intersectObject(terrain,false)[0];if(!hit)throw Error('missing terrain');
    maxHeightError=Math.max(maxHeightError,Math.abs(land.height(x,z)-hit.point.y));
   }
   return {slab:dims(deck.slab),roof:dims(station.roof),baseTop:box(deck.base).max.y,
     slabBottom:box(deck.slab).min.y,anchors,minGroundGap,maxHeightError,moves};
  });
  console.log(JSON.stringify(v,null,2));
  assert.ok(v.maxHeightError<1e-6);
  assert.ok(Math.abs(v.slab[0]-30)<.1 && Math.abs(v.slab[2]-34)<.1);
  assert.ok(Math.abs(v.baseTop-v.slabBottom)<.02);
  assert.ok(v.minGroundGap>0);
  assert.ok(v.anchors.every(a=>a.sheaveHeight>=14));
  assert.equal(v.moves.length,4);
  for(const [x,d] of v.moves)assert.ok(x<0?d===0:Math.abs(Math.abs(d)-.96)<1e-6);
  console.log('OK: deck, terrain interpolation, route footprint and platform gates');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
