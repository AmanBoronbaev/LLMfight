/* Optional browser smoke test. Run npm ci --prefix research once. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const { chromium } = require(require.resolve('playwright-core', {
  paths: [path.resolve(__dirname, '../research'), __dirname]
}));
const local = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const url = process.argv[2] || local;
const bin = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const args = ['--disable-dev-shm-usage', '--disable-extensions', '--disable-background-networking'];
if (process.env.ANGLE_GL) args.push('--enable-gpu', '--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist', '--ozone-platform=x11');

async function test(browser, phone) {
  const viewport = phone ? {width:393,height:852} : {width:1280,height:800};
  const page = await browser.newPage({viewport, isMobile:phone, hasTouch:phone, offline:url.startsWith('file:')});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', e => { if (e.type()==='error') errors.push(e.text().slice(0,400)) });
  page.on('response', r => { if(r.status()>=400) errors.push(r.status()+' '+r.url()) });
  try {
    await page.goto(url, {timeout:90000});
    await page.waitForFunction(()=>window.KANAT || document.body.classList.contains('failed'), null, {timeout:90000});
    assert.deepEqual(errors, []);
    const stats = await page.evaluate(()=>{
      const k = window.KANAT;
      k.hold(); k.render(5);
      return {loadMs:Math.round(performance.now()), triangles:k.renderer.info.render.triangles, calls:k.renderer.info.render.calls,
        cars:k.world.cars.length, frame: k.camera.position.toArray()};
    });
    assert.ok(stats.triangles>150000 && stats.cars===3);
    const click = async selector => {
      const el = page.locator(selector);
      if (phone) await el.tap(); else await el.click();
    };
    const advance = (dt=.27)=>page.evaluate(dt=>KANAT.render(dt), dt);
    const mode = async s=>{
      await click('#modes [data-mode="'+s+'"]');
      await advance(.6);
      assert.equal(await page.locator('body').getAttribute('data-mode'),s);
      const clipped = await page.evaluate(()=>Array.from(document.querySelectorAll('button,a,input'))
        .filter(node=>{ const r=node.getBoundingClientRect();
          return r.width && r.height && (r.x< -2 || r.y< -2 || r.right>innerWidth+2 || r.bottom>innerHeight+2);
        }).map(node=>node.id||node.textContent.trim()));
      assert.deepEqual(clipped,[]);
    };
    await mode('overview');
    await click('#night'); await advance();
    assert.equal(await page.evaluate(()=>KANAT.state.night),1);
    await click('#night'); await advance();
    await click('#passport');
    assert.equal(await page.locator('#duration').textContent(),'62,7 с');
    await click('#dismiss');
    await mode('build');
    assert.equal(await page.evaluate(()=>KANAT.state.explode),1);
    await click('#explode'); await advance();
    assert.equal(await page.evaluate(()=>KANAT.state.explode),0);
    for(let n=1;n<=6;n++){
      await click('#steps button[data-index="'+n+'"]'); await advance();
      assert.equal(await page.evaluate(()=>KANAT.world.modules.filter(part=>part[0].visible).length),n);
    }
    await click('#focus'); await advance();
    for (const n of [1,2,3,4,5,6]) {
      await click('#steps button[data-index="'+n+'"]');await advance();
      assert.ok(await page.evaluate(()=>KANAT.state.detail && KANAT.camera.position.toArray().every(Number.isFinite)));
    }
    await click('#focus'); await advance();
    assert.equal(await page.locator('#measurements text').count(),2);
    await click('#measure'); await advance();
    assert.equal(await page.locator('#measurements').isVisible(),false);
    await mode('walk');
    if(phone) assert.ok(await page.locator('#joystick').isVisible());
    else {
      await page.keyboard.down('a'); await advance(3); await page.keyboard.up('a');
      assert.equal(await page.evaluate(()=>KANAT.walk.x),2.48);
      await page.keyboard.down('w'); await advance(.5); await page.keyboard.up('w');
      assert.ok(await page.evaluate(()=>KANAT.walk.z> -6));
    }
    await click('#board'); await advance(4.4);
    assert.ok(await page.evaluate(()=>KANAT.state.open>.95));
    await advance(4.2);
    assert.equal(await page.evaluate(()=>KANAT.state.mode+'-'+KANAT.state.cam),'ride-pov');
    await advance(1.26); await advance(2);
    assert.ok(await page.evaluate(()=>KANAT.state.open===0 && KANAT.state.distance>1));
    await mode('ride');
    for (const cam of ['side','pov','aerial']){
      await click('#cams [data-cam="'+cam+'"]');
      await advance();
      assert.equal(await page.evaluate(()=>KANAT.state.cam),cam);
    }
    await click('#go');await advance();
    const station=await page.evaluate(()=>[KANAT.state.distance,KANAT.state.variant]);
    await click('#rideTag');await advance();
    assert.deepEqual(await page.evaluate(()=>[KANAT.state.distance,KANAT.state.variant]),[station[0],1-station[1]]);
    await click('#rideTag');await click('#go');await advance(32);
    assert.ok(await page.evaluate(()=>!KANAT.state.run && KANAT.state.distance===KANAT.route.total));
    await click('#reverse'); await advance(1.4); await advance(32);
    assert.ok(await page.evaluate(()=>KANAT.state.distance===0 && !KANAT.state.run));
    await mode('overview'); await click('#film');
    const chapters=await page.evaluate(()=>{
      const res=new Set();
      for(const t of [0,7,14,19,23,30,34,38]){
        KANAT.jump(t);res.add(document.getElementById('caption').textContent);
        if(!KANAT.camera.matrixWorld.elements.every(Number.isFinite))throw Error('Invalid camera matrix');
      }
      return res.size
    });
    assert.equal(chapters,7);
    await click('#leaveFilm');await advance();
    assert.deepEqual(errors,[]);
    console.log(phone?'Touch':'Desktop',viewport,stats,'OK');
  } finally { await page.close() }
}

(async()=>{
  const browser=await chromium.launch({
    ...(fs.existsSync(bin)?{executablePath:bin}:{}),chromiumSandbox:true,headless:true,args
  });
  try{await test(browser,false);await test(browser,true)}
  finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
