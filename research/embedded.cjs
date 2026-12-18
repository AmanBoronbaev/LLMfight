const {chromium}=require("playwright-core"),{pathToFileURL}=require('url'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
const file=process.argv[2]||'gallery-demo.html';const ids=process.argv.slice(3);
(async()=>{let b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:true,chromiumSandbox:true,args:['--enable-gpu','--use-gl=angle','--use-angle=gl','--ignore-gpu-blocklist','--ozone-platform=x11','--disable-background-networking','--disable-extensions']});
try{
let p=await b.newPage({viewport:{width:1455,height:1010},offline:true,deviceScaleFactor:1});p.setDefaultTimeout(30000);let errs=[];
p.on('pageerror',e=>errs.push(e.message.slice(0,250)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,250))});
await p.goto(pathToFileURL(path.resolve(file)).href,{timeout:60000});await p.evaluate(()=>document.fonts.ready);
let ls=await p.locator('[data-id]').evaluateAll(es=>es.map(e=>e.dataset.id));let target=ids.length?ids:ls;
console.log(ls.length,'вариантов. Проверяем',target.length);
for(let i of target){
 try{errs=[];await p.locator('#grid .shot[data-open="'+i+'"]').click();
 const fr=p.frames()[1]; await fr.waitForFunction(()=>!!window.ARQ && !!document.querySelector('canvas'),undefined,{timeout:50000});
 let [w,h]=await fr.evaluate(()=>[innerWidth,innerHeight]);if(w!==1440||h!==900)await p.setViewportSize({width:1455+(1440-w),height:1010+(900-h)});
 await p.waitForTimeout(450);
 await fr.evaluate(()=>{window.__calls=[];let orig=window.ARQ.stage;try{window.ARQ.stage=function(n){window.__calls.push(n);return orig.call(this,n)}}catch{}});
 const dir='qa/'+i;fs.mkdirSync(dir,{recursive:true});
 for(let t of [2,4]){await p.locator('#controls [data-act="s'+t+'"]').click();await p.waitForTimeout(1700);let box=await p.locator('#stage iframe').boundingBox();
 await p.screenshot({path:dir+'/s'+t+'.jpg',clip:box,quality:85,timeout:50000})}
 let details=await fr.evaluate(()=>({w:innerWidth,h:innerHeight,commands:window.__calls,canvas:document.querySelectorAll('canvas').length,interface:['stage','night','view','walk'].every(k=>typeof ARQ[k]==='function')}));details.errors=errs;fs.writeFileSync(dir+'/embedded.json',JSON.stringify(details,null,2));console.log(i,details.w,details.h,details.commands,details.interface,errs);
 }catch(e){console.log('FAIL:',i,e.message.slice(0,250))}finally{await p.evaluate(()=>{if(document.querySelector('#viewer').open)document.querySelector('#viewer').close()});await p.waitForTimeout(250);await p.setViewportSize({width:1455,height:1010})}
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
