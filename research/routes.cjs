const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
const original=fs.readFileSync('audit.cjs','utf8');
const init=eval('('+original.slice(original.indexOf('const init=')+11,original.indexOf('async function sample')).trim().replace(/;$/,'')+')');
(async()=>{let b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:true,chromiumSandbox:true,args:['--enable-gpu','--use-gl=angle','--use-angle=gl','--ignore-gpu-blocklist','--ozone-platform=x11','--disable-background-networking','--disable-extensions']});
 try{for(let id of process.argv.slice(2)){
 let page=await b.newPage({offline:true,viewport:{width:1440,height:900}});await page.addInitScript(init);await page.goto(pathToFileURL(path.resolve('entries',id,'index.html')).href,{timeout:65000});
 await page.waitForFunction(()=>window.__audit?.frames>0 && !!window.ARQ,undefined,{timeout:40000});await page.waitForTimeout(1200);
 let x=await page.evaluate(async()=>{
 let a=window.__audit,sleep=ms=>new Promise(r=>setTimeout(r,ms)),stages=[],route=[];
 function pos(){return a.camera.position.toArray().map(x=>+x.toFixed(3))}
 function geo(){let n=0;a.scene.traverseVisible(o=>{if((o.isMesh||o.isLine||o.isPoints)&&o.material?.visible!==false)n+=o.count||1});return n}
 for(let j of [5,4,3,2,1,2,3,4,5]){let time=performance.now();ARQ.stage(j);await sleep(1100);stages.push({stage:j,count:geo(),elapsed:Math.round(performance.now()-time)})}
 ARQ.view('walk');ARQ.walk(0);await sleep(1300);
 for(let j=0;j<=8;j++){ARQ.walk(j/8);await sleep(1150);route.push({t:j/8,pos:pos()})}
 return {stages,route}
 });fs.mkdirSync('qa/'+id,{recursive:true});fs.writeFileSync('qa/'+id+'/route.json',JSON.stringify(x,null,2));console.log(id,x.stages.map(m=>m.count),x.route.map(m=>m.pos));await page.close();
 }}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
