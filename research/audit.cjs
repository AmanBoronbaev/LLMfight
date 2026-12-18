const {chromium}=require("playwright-core"),{pathToFileURL}=require('url'),path=require('path'),fs=require('fs'),crypto=require('crypto');
const out=process.env.OUT||'qa';
const init=()=>{
  const v=window.__audit={frames:0};
  Object.defineProperty(window,"THREE",{configurable:true,set(lib){
    Object.defineProperty(window,"THREE",{configurable:true,writable:true,value:lib});
    if(!lib.WebGLRenderer)return;
    const R=lib.WebGLRenderer;
    lib.WebGLRenderer=class extends R{constructor(...args){super(...args);let fn=this.render;this.render=function(s,c,...a){let ret=fn.call(this,s,c,...a);if(c?.isPerspectiveCamera&&s?.isScene&&!c.isCubeCamera){v.scene=s;v.camera=c;v.renderer=this;v.frames++;v.time=performance.now();if(!v.first)v.first=v.time;}return ret}}};
  }});
};
async function sample(p){return await p.evaluate(()=>{
 const x=window.__audit,c=x.camera,r=x.renderer,s=x.scene;const st={};
 if(s)s.traverseVisible(n=>{if(n.isMesh||n.isLine||n.isPoints){let k=n.geometry?.type||'?';if(!n.material?.visible&&n.material?.visible!==undefined)return;st[k]=(st[k]||0)+(n.count||1)}});
 const n=a=>a?.toArray()?.map(l=>+l.toFixed(2));
 const geo=Object.values(st).reduce((sum,n)=>sum+n,0),ctr=[...document.querySelectorAll('button,a,input,[role="button"]')].filter(el=>{const r=el.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(el).visibility!=='hidden'});const bad=ctr.filter(el=>{let b=el.getBoundingClientRect();return b.top < -3||b.left < -3||b.right>innerWidth+3||b.bottom>innerHeight+3}).map(el=>el.title||el.textContent.slice(0,36)||el.id);
 return {arq:['stage','view','night','walk'].filter(k=>typeof window.ARQ?.[k]==='function'),canvas:document.querySelectorAll('canvas').length,geo,st,frames:x.frames,first:x.first|0,pos:n(c?.position),dir:n(c?.getWorldDirection(new THREE.Vector3())),calls:r?.info.render.calls,tris:r?.info.render.triangles,scroll:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],buttons:ctr.length,bad,text:document.body.innerText.slice(0,1550)};
})}
async function run(id,browser){
 const d=path.resolve('entries',id),src=path.join(d,'index.html'),dest=path.resolve(out,id);
 if(!fs.existsSync(src))return;
 fs.mkdirSync(dest,{recursive:true});let info={id,engine:'Chrome/WebGL2',sha:crypto.createHash('sha256').update(fs.readFileSync(src)).digest('hex'),shots:{},errors:[],network:[]};
 let start=Date.now(),ctx=await browser.newContext({viewport:{width:1440,height:900},offline:true,deviceScaleFactor:1});
 await ctx.addInitScript(init);
 await ctx.route('**/*',rt=>{let u=rt.request().url();if(u.startsWith(pathToFileURL(d).href+'/')||/^(data|blob):/.test(u))return rt.continue();if(!info.network.includes(u))info.network.push(u.slice(0,160));return rt.abort()});
 try{
 const open=async(p)=>{p.on('pageerror',e=>info.errors.push(e.message.slice(0,270)));p.on('console',m=>{if(m.type()==='error')info.errors.push(m.text().slice(0,300))}); p.on('dialog',a=>a.dismiss()); await p.goto(pathToFileURL(src).href,{waitUntil:'load',timeout:82000});};
 let p=await ctx.newPage();await open(p);
 const shot=async(name,action,save=true,delay=1120)=>{
    if(action)try{await p.evaluate(action)}catch(e){info.errors.push(name+': '+e.message.slice(0,160))}
    await p.waitForTimeout(delay);
    const data=await sample(p);info.shots[name]=data;
    if(save)try{await p.screenshot({path:dest+'/'+name+'.jpg',quality:87,timeout:48000})}catch(e){info.errors.push(name+' shot '+e.message.slice(0,150))}
    fs.writeFileSync(dest+'/partial.json',JSON.stringify(info));
 };
 await shot('hero',null,true,1450);
 if(info.shots.hero.arq.length===4){
    for(let j=1;j<=5;j++){await p.evaluate(n=>window.ARQ.stage(n),j);await p.waitForTimeout(1090);info.shots['s'+j]=await sample(p);if(j===1||j===3||j===5)await p.screenshot({path:dest+'/s'+j+'.jpg',quality:83,timeout:48000})};
    await shot('night',()=>ARQ.night(true));
    await shot('joint',()=>{ARQ.night(false);ARQ.view('joint')});
    await shot('walk0',()=>{ARQ.view('walk');ARQ.walk(0)},true);
    await shot('walk5',()=>ARQ.walk(.5));
    await shot('walk1',()=>ARQ.walk(1),true);
    await shot('reset',()=>{ARQ.view('hero');ARQ.stage(5);ARQ.night(false)},false);
    await p.mouse.move(705,407);await p.mouse.down();await p.mouse.move(855,439,{steps:6});await p.mouse.up();
    await shot('drag',null,false,550);await p.mouse.wheel(0,-275);await shot('zoom',null,false,550);
 }
 await p.close();p=await ctx.newPage();await p.setViewportSize({width:390,height:844});await open(p);
 await shot('mobile',null,true,1500);
 if(info.shots.mobile.arq.length===4)await shot('mobilewalk',()=>{ARQ.view('walk');ARQ.walk(.35)},true);
 }catch(e){info.errors.push(String(e).slice(0,500))}finally{
 await ctx.close();info.errors=[...new Set(info.errors)].slice(0,16);info.sec=(Date.now()-start)/1000;fs.writeFileSync(dest+'/check.json',JSON.stringify(info,null,1));let f=info.shots.hero;console.log('done',id,info.sec,info.errors.slice(0,1),f?.geo,f?.calls,f?.tris,f?.arq,info.shots.mobile?.bad);
 }
}
(async()=>{let browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',chromiumSandbox:true,headless:true,args:['--disable-dev-shm-usage','--enable-gpu','--use-gl=angle','--use-angle=gl','--ignore-gpu-blocklist','--ozone-platform=x11','--disable-background-networking','--disable-extensions','--disable-sync','--disable-component-update']});try{for(const i of process.argv.slice(2))await run(i,browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
