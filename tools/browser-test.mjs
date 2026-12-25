import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {withBrowser,load} from './browser.mjs';

await mkdir('test-output',{recursive:true});
await withBrowser(async(browser,url)=>{
  const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await load(page,url);
  await page.getByRole('button',{name:'Pause animation'}).click();
  await page.getByRole('button',{name:'Slider–crank linkage'}).click();
  await page.locator('#view').selectOption('front');
  await page.locator('#aspect').selectOption('9:16');
  await page.evaluate(()=>window.cutawayLab.setOptions({explosion:.7,speed:1.25}));
  await page.evaluate(()=>window.cutawayLab.setFrame(1.25));
  const s=await page.evaluate(()=>window.cutawayLab.getState());
  assert.equal(s.mechanism,'piston');assert.equal(s.view,'front');assert.equal(s.explosion,.7);assert.equal(s.speed,1.25);assert.equal(s.time,1.25);assert.equal(s.playing,false);
  assert.ok(Math.abs(s.width/s.height-9/16)<.015);
  await page.screenshot({path:'test-output/portrait-ui.png'});
  await page.locator('#aspect').selectOption('free');
  await page.locator('#view').selectOption('iso');
  await page.evaluate(()=>window.cutawayLab.setOptions({explosion:0,speed:1,mechanism:'gears'}));
  await page.evaluate(()=>window.cutawayLab.setFrame(2.4));
  await page.screenshot({path:'test-output/desktop-ui.png'});
  // Actual render endpoint is deterministic at a fixed time.
  const shot=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1});
  shot.on('pageerror',e=>errors.push(e.message));
  await load(shot,url+'?render=1&mechanism=rack&view=front');
  assert.equal(await shot.evaluate(()=>window.cutawayLab.getState().playing),false);
  await shot.evaluate(()=>window.cutawayLab.setFrame(1.8));
  const a=await shot.screenshot({path:'test-output/rack-portrait.png'});
  await shot.evaluate(()=>window.cutawayLab.setFrame(4.3));
  const b=await shot.screenshot();
  assert.notDeepEqual(a,b,'animation must visibly change');
  await shot.evaluate(()=>window.cutawayLab.setFrame(1.8));
  const c=await shot.screenshot();
  assert.deepEqual(a,c,'identical timestamp and options should produce identical frames on same renderer');
  await shot.setViewportSize({width:1280,height:720});
  await shot.evaluate(()=>window.cutawayLab.setOptions({mechanism:'piston',view:'iso'}));
  await shot.evaluate(()=>window.cutawayLab.setFrame(2.4));
  await shot.screenshot({path:'test-output/piston-landscape.png'});
  assert.deepEqual(errors,[]);
  console.log('Browser test passed: interactive controls, portrait framing, actual motion, repeatable frame, multiple mechanisms, no page errors.');
});

await withBrowser(async(browser,url)=>{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url,{waitUntil:'networkidle'});
  await page.locator('.fallback-notice').waitFor();
  assert.equal(await page.locator('.controls').isVisible(),false);
  assert.equal(await page.evaluate(()=>window.cutawayLab.ready),false);
  for(const title of ['Spur gear pair','Slider–crank linkage','Rack and pinion']){
    await page.getByRole('button',{name:title}).click();
    assert.equal(await page.locator('#title').textContent(),title);
    assert.ok(await page.getByRole('img',{name:'Static schematic: '+title}).isVisible());
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(errors,[]);
  await page.screenshot({path:'test-output/static-mobile.png',fullPage:true});
  const render=await browser.newPage();
  await assert.rejects(load(render,url+'?render=1'),/WebGL unavailable/);
  console.log('Fallback test passed: all three selectable diagrams, no dead controls, mobile layout, explicit render failure.');
},['--disable-webgl']);
