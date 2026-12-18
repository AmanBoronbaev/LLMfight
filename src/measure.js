/* Project dimensions between actual world-space reference points.
   Only the height of the slab changes in the exploded view. */
window.makeDimensions=function(camera,world){
  const panel=document.getElementById('measurements'), button=document.getElementById('measure');
  let on=true,cache='';
  button.onclick=()=>{on=!on;button.setAttribute('aria-pressed',String(on));cache=''};
  function update(state) {
    const visible=on && !state.detail && state.mode==='build' && Math.abs(state.step-state.floor)<.25;
    if(!visible){panel.hidden=true;return}
    panel.hidden=false;
    const w=innerWidth,h=innerHeight,small=w<720;
    const key=[w,h,state.step,state.explode,camera.matrixWorld.elements].join('|');
    if(key===cache)return;
    cache=key;
    const slab=state.floor>1;
    const y=slab?world.deck.slab.position.y:-1.30;
    const x=slab?15:11,back=slab?-19:-16,front=slab?15:10;
    const side=camera.position.x<0?-1:1, face=camera.position.z<-2?-1:1;
    const z=face>0?front:back;
    const project=p=>{
      const q=p.clone().project(camera);
      return {x:(q.x+1)*w/2,y:(1-q.y)*h/2,z:q.z}
    };
    const vec=(x,y,z)=>new THREE.Vector3(x,y,z);
    let html='';
    function dimension(A,B,offset) {
      const a=project(A),b=project(B),u=project(A.clone().add(offset)),v=project(B.clone().add(offset));
      const cx=(u.x+v.x)/2, cy=(u.y+v.y)/2;
      if([a,b,u,v].some(p=>!(p.z>-1 && p.z<1))||cx<30||cx>w-30||cy<62||cy>h-65)return;
      const len=Math.hypot(v.x-u.x,v.y-u.y);
      if(len<(small?42:65))return;
      const text=Number(A.distanceTo(B).toFixed(2)).toLocaleString('ru-RU')+' м';
      const pt=q=>q.x.toFixed(1)+' '+q.y.toFixed(1);
      const dx=(v.x-u.x)/len,dy=(v.y-u.y)/len;
      const cut=p=>'M'+pt({x:p.x+4*(dy-dx),y:p.y-4*(dx+dy)})+'l'+(8*(dx-dy))+' '+(8*(dx+dy));
      const r=small?19:24,d=small?9:11;
      html+='<path d="M'+pt(a)+'L'+pt(u)+'L'+pt(v)+'L'+pt(b)+'"/>';
      html+='<path class="marks" d="'+cut(u)+cut(v)+'"/>';
      html+='<g transform="translate('+cx+' '+cy+')"><rect x="-'+r+'" y="-'+d+'" width="'+(2*r)+'" height="'+(2*d)+'" rx="4"/><text text-anchor="middle" dy=".34em">'+text+'</text></g>';
    }
    dimension(vec(-x,y,z),vec(x,y,z),vec(0,-1.2,face*3.85));
    dimension(vec(side*x,y,back),vec(side*x,y,front),vec(side*3.85,-1.2,0));
    panel.innerHTML='<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+html+'</svg>';
  }
  return update
};
