/* A quiet, locally synthesised soundscape. No samples or microphone input. */
window.makeAudio=function(){
 let ctx,bus,wind,hum,master,timer,seq=0,moving=false,playing=false;
 let cursor;
 const ac=()=>cursor??ctx.currentTime;
 function tone(hz,life,vol,offset=0,wave='sine'){
  const osc=ctx.createOscillator(),g=ctx.createGain(),t=ac()+offset;
  osc.type=wave;osc.frequency.value=hz;g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.3,life*.12));
  g.gain.exponentialRampToValueAtTime(.00001,t+life);osc.connect(g).connect(bus);osc.start(t);osc.stop(t+life+.1)
 }
 function music(){
  if(!playing)return;
  const keys=[[146.83,220,277.18,329.63],[110,220,293.66,369.99],[123.47,185,246.94,329.63],[98,146.83,220,293.66]][Math.floor(seq/4)%4];
  if(seq%4===0){tone(keys[0],7,.071);tone(keys[1],6.5,.052)}
  const n=[0,2,3,1,2,1,3,2][seq%8];tone(keys[n]*2,3.5,.035);tone(keys[n]*3,1.6,.006,.21);
  if(seq%8===2)tone(keys[2]*2,2.8,.024,.52);seq++
 }
 function start(offline){
  ctx=offline||new (window.AudioContext||window.webkitAudioContext)();bus=ctx.createGain();master=ctx.createGain();master.gain.value=0;bus.connect(master);master.connect(ctx.destination);
  const delay=ctx.createDelay(1),feedback=ctx.createGain();delay.delayTime.value=.442;feedback.gain.value=.29;bus.connect(delay).connect(feedback).connect(delay);feedback.connect(master);
  const buf=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate),a=buf.getChannelData(0);let last=0,seed=177;
  for(let i=0;i<a.length;i++){last=(last+(.06*((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)-.03))/1.018;a[i]=last}
  let src=ctx.createBufferSource();src.buffer=buf;src.loop=true;const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=680;wind=ctx.createGain();wind.gain.value=.17;src.connect(f).connect(wind).connect(master);src.start();
  const motor=ctx.createOscillator();motor.type='triangle';motor.frequency.value=54.3;hum=ctx.createGain();hum.gain.value=.0001;motor.connect(hum).connect(master);motor.start();
 }
 return {async record(seconds=38){
  if(ctx)throw Error('Use a fresh sound engine to export the film.');
  const hz=44100;
  cursor=0;start(new OfflineAudioContext(1,hz*seconds,hz));playing=true;
  master.gain.setValueAtTime(0,0);master.gain.linearRampToValueAtTime(.86,1);
  master.gain.setValueAtTime(.86,seconds-2);master.gain.linearRampToValueAtTime(0,seconds);
  for(cursor=.17;cursor<seconds-1;cursor+=1.58)music();
  for(let i=0;i<seconds*5;i++){cursor=i/5;this.update(cursor>=21&&cursor<33.6,cursor)}
  const mix=await ctx.startRendering();return mix.getChannelData(0)
 },async toggle(){
  if(!ctx)start();await ctx.resume();playing=!playing;master.gain.setTargetAtTime(playing?.73:0,ac(),.22);
  clearInterval(timer);if(playing){music();timer=setInterval(music,1580)}
  return playing
 },update(ride,time){
  if(!playing||!ctx)return;wind.gain.setTargetAtTime(.14+.04*Math.sin(time*.55)+(ride?.19:0),ac(),.5);
  if(moving!==ride){moving=ride;hum.gain.setTargetAtTime(ride?.034:0,ac(),.5);if(ride){tone(587,1.45,.055);tone(740,1.6,.05,.24)}}
 },hide(hidden){if(!ctx)return;if(hidden)ctx.suspend();else if(playing)ctx.resume()}}
};
