/* Render the 38-second tour and its own synthesised score with local Chromium and FFmpeg. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright-core',{paths:[path.resolve(__dirname,'../research'),__dirname]}));
const bin=process.env.CHROME_PATH||'/usr/bin/google-chrome';
const args=['--disable-dev-shm-usage','--disable-background-networking','--disable-extensions'];
if(process.env.ANGLE_GL)args.push('--enable-gpu','--use-gl=angle','--use-angle=gl','--ignore-gpu-blocklist','--ozone-platform=x11');
const width=Number(process.env.WIDTH||1600),height=width*9/16,fps=24;
const output=path.resolve(process.argv[2]||'KANAT.mp4');

async function run(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'kanat-'));
 const b=await chromium.launch({...(fs.existsSync(bin)?{executablePath:bin}:{}),chromiumSandbox:true,headless:true,args});
 let writer;
 try{
  const p=await b.newPage({offline:true,viewport:{width,height}});
  p.on('pageerror',err=>console.error(err));
  const root=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  await p.goto(root+'?quality=high#tour',{timeout:90000});
  await p.waitForFunction(()=>window.KANAT || document.body.classList.contains('failed'),null,{timeout:90000});
  const soundtrack=await p.evaluate(async()=>{
    const k=window.KANAT;
    k.hold();k.renderer.setPixelRatio(1);k.renderer.setSize(innerWidth,innerHeight,false);
    const a=await makeAudio().record(),data=new Uint8Array(a.buffer);let raw='';
    for(let i=0;i<data.length;i+=32768)raw+=String.fromCharCode(...data.subarray(i,i+32768));
    await document.fonts.ready;
    const canvas=document.createElement('canvas');canvas.width=innerWidth;canvas.height=innerHeight;
    const g=canvas.getContext('2d',{alpha:false});
    const logo=new Path2D(document.querySelector('#symbol path').getAttribute('d'));
    const sat=t=>Math.max(0,Math.min(1,t));
    const fade=(t,a,b)=>sat((t-a)/.58)*sat((b-t)/.58);
    const shade=g.createLinearGradient(0,540,0,900);
    shade.addColorStop(0,'rgba(6,14,18,0)');shade.addColorStop(1,'rgba(6,14,18,.66)');
    window.exportFrame=t=>{
      k.jump(t);g.save();g.drawImage(k.renderer.domElement,0,0,innerWidth,innerHeight);
      g.scale(innerWidth/1600,innerHeight/900);
      g.globalAlpha=.9;g.fillStyle=shade;g.fillRect(0,540,1600,360);
      g.fillStyle='#fff';g.font='700 23px Onest';g.letterSpacing='-.6px';g.shadowColor='#11202577';g.shadowBlur=6;
      g.save();g.translate(62,49);g.scale(.85,.85);g.fill(logo);g.restore();g.fillText('BIAMINO',114,76);
      g.shadowBlur=0;
      if(t<6.8){
        g.globalAlpha=fade(t,0,6.4);g.font='640 114px Onest';g.letterSpacing='-5px';g.fillText('КАНАТ',60,786);
        g.font='480 23px Onest';g.letterSpacing='0px';g.fillText('Горная станция    /    Тянь-Шань, Кыргызстан',68,834);
      }else if(t>=33.6){
        g.globalAlpha=fade(t,33.7,38);g.font='550 62px Onest';g.letterSpacing='-2.2px';g.fillText('КАНАТ',65,788);
        g.font='480 24px Onest';g.letterSpacing='0px';g.fillText('biamino.tech',68,833);
      }else{
        const starts=[6.8,13.4,18.1,22.6,29.4,33.6];
        const j=starts.findIndex(v=>v>t)-1;
        g.globalAlpha=fade(t,starts[j]+.05,Math.min(starts[j]+4,starts[j+1]));
        const label=['Шесть этапов монтажа','Верхняя станция   /   2 840 м','Посадка','313,6 м по канату','Долина   /   перепад 108 м'][j];
        g.fillStyle='#ff5b35';g.fillRect(65,796,5,32);g.fillStyle='#fff';g.font='540 33px Onest';g.letterSpacing='-.8px';g.fillText(label,88,824);
      }
      const cut=Number(document.getElementById('cut').style.opacity);
      g.globalAlpha=Math.max(cut,sat(1-t/.52),sat(1-(38-t)/.78));g.fillStyle='#08110f';g.fillRect(0,0,1600,900);g.restore();
      return canvas.toDataURL('image/jpeg',.952).split(',')[1];
    };
    return btoa(raw);
  });
  const pcm=path.join(dir,'sound.f32le');
  fs.writeFileSync(pcm,Buffer.from(soundtrack,'base64'));
  writer=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0',
    '-f','f32le','-ar','44100','-ac','1','-i',pcm,'-map','0:v','-map','1:a','-filter:a','volume=2.7',
    '-c:a','aac','-b:a','128k','-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p',
    '-c:v','libx264','-threads','4','-preset','fast','-crf','21','-maxrate','6800k','-bufsize','12500k','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
    '-movflags','+faststart','-metadata','title=КАНАТ · Biamino','-metadata','artist=Biamino Lab',output],{stdio:['pipe','ignore','inherit']});
  const ended=once(writer,'exit');
  const start=Date.now();
  for(let i=0;i<38*fps;i++){
    let data=await p.evaluate(t=>window.exportFrame(t),i/fps);
    if(!writer.stdin.write(Buffer.from(data,'base64')))await once(writer.stdin,'drain');
    if(i%48===0)console.log(i+'/'+38*fps,((Date.now()-start)/1000).toFixed(1)+' s');
  }
  writer.stdin.end();
  const [code]=await ended;if(code!==0)throw Error('FFmpeg exited with '+code);
  console.log(output,fs.statSync(output).size,'bytes');
 }finally{
  if(writer&&writer.exitCode===null)writer.kill();
  await b.close();fs.rmSync(dir,{recursive:true,force:true})
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
