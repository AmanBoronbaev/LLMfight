const assert=require('node:assert/strict');global.window={};require('./experts/kimi/calc.js');const calc=window.orderPanels;
for(let step=0;step<=3000;step++){
  const reserve=step/100,r=calc(reserve),spare=Math.floor((step*96+9999)/10000);
  assert.deepStrictEqual(r,{area:192,base:96,order:96+spare,spare,perBay:12});
}
for(let bad of [-1,30.01,NaN,null,Infinity,'12.5',undefined])assert.throws(()=>calc(bad),RangeError);
const h=require('./experts/neon/hangers.json');
assert.equal(h.rows.length,7);h.rows.forEach(({x,y},i)=>{assert.equal(x,6*(i+1));assert.equal(y,10*(1-(x-24)**2/576));assert.equal(h.rows[6-i].y,y)});assert.equal(h.oneSide,h.rows.reduce((s,v)=>s+v.y,0));assert.equal(h.bothSides,2*h.oneSide);console.log('3001 reserve values + 7 invalid inputs ✓;',calc(12.5),'hanger axis total',h.bothSides);
