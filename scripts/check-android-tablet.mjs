// 2026-12-22 Android tablet check, landscape 1280x800 and portrait 800x1280 (Android UA, touch only, sound off).
// What it reproduces on the screens changed that day: no cut or covered button, rapid taps (three raw taps on one spot),
// the system back gesture (history back) with and without the help open, and tap input in place of dragging the clock.
//   BASE_URL=http://127.0.0.1:5368 node scripts/check-android-tablet.mjs
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {freshState} from '../src/state.js';
import {observedSites,evidenceSites} from '../src/activity-data.js';
const require=createRequire(import.meta.url),{chromium}=require('../.tools/node_modules/playwright-core');
const base=(process.env.BASE_URL||'http://127.0.0.1:5368').replace(/\/$/,''),out='.tmp/android-tablet';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-crash-reporter','--disable-breakpad','--mute-audio']});
const checks=[],errors=[];
try{
 for(const [width,height] of [[1280,800],[800,1280]]){
  const tag=`${width}x${height}`,first=evidenceSites[observedSites[0]].id;
  // One fresh browser profile per activity: every other activity is already finished, the one under test holds `record`.
  async function open(activity,record){
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block',userAgent:'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'});
   const page=await context.newPage();page.on('pageerror',e=>errors.push(`${tag} activity ${activity}: ${e.message}`));
   const state=freshState();state.introSeen=true;
   for(let i=0;i<10;i++){state.records[i]={done:true,workComplete:true};state.completed.push(i);}
   state.records[activity]=record;state.completed=state.completed.filter(i=>i!==activity);
   await page.addInitScript(s=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('climate-future:v1',s);sessionStorage.setItem('seeded','1');}},JSON.stringify(state));
   // The map comes first so that "back" has somewhere to go, as it does for a learner.
   await page.goto(base+'/#map');await page.locator('.screen').waitFor();
   await page.goto(base+'/#activity/'+activity);await page.locator('.activity-page h1').waitFor();
   const saved=async()=>JSON.parse(await page.evaluate(()=>localStorage.getItem('climate-future:v1')));
   const rec=async()=>(await saved()).records[activity];
   // Three raw taps on the spot where the control is now: what a child's rapid tapping sends, whatever the screen draws in between.
   const mash=async(selector,times=3)=>{const box=await page.locator(selector).first().boundingBox();assert.ok(box,`${tag}: ${selector} is on screen`);for(let i=0;i<times;i++)await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);await page.waitForTimeout(200);};
   // Every listed control lies inside the screen, is at least 44px, shows all its text, and nothing lies over it.
   const reach=async(selector,name)=>{
    const bad=await page.evaluate(sel=>[...document.querySelectorAll(sel)].filter(el=>el.getClientRects().length).flatMap(el=>{
     const r=el.getBoundingClientRect(),inside=r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,whole=el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1;
     const cx=r.left+r.width/2,cy=r.top+r.height/2,free=[[cx,cy],[r.left+8,cy],[r.right-8,cy],[cx,r.top+6],[cx,r.bottom-6]].every(([x,y])=>{const top=document.elementFromPoint(x,y);return top&&(top===el||el.contains(top));});
     return inside&&whole&&free&&r.width>=44&&r.height>=44?[]:[`${el.textContent.trim().slice(0,18)} ${Math.round(r.width)}x${Math.round(r.height)}${inside?'':' outside'}${whole?'':' cut'}${free?'':' covered'}`];
    }),selector);
    assert.deepEqual(bad,[],`${tag} ${name}`);await page.screenshot({path:`${out}/${name}-${tag}.png`});
   };
   const back=async(name,again)=>{
    const before=JSON.stringify(await rec());await page.goBack();await page.waitForFunction(()=>location.hash==='#map');await page.locator('.screen').waitFor();
    assert.equal(await page.locator('dialog[open]').count(),0,`${tag} ${name}: no dialog is left open after back`);
    assert.equal(JSON.stringify(await rec()),before,`${tag} ${name}: back keeps the record`);
    await page.goForward();await page.waitForFunction(n=>location.hash==='#activity/'+n,activity);await page.locator(again).first().waitFor();
    assert.equal(JSON.stringify(await rec()),before,`${tag} ${name}: coming back shows the same step`);
   };
   return {page,context,rec,mash,reach,back,saved};
  }

  // 1. Period tabs: the clock is never dragged.
  {const {page,context,rec,mash,reach,back}=await open(0,{guess:0});
   await reach('[data-period],.next-site,.playback-toggle','scan-clock');
   assert.equal(await page.locator('[data-period="0"]').getAttribute('aria-pressed'),'true');
   // Upright, the answers come up where the tab was: the extra taps must not answer the question.
   await mash('[data-period="1"]');await page.locator('[data-pick^="see:"]').first().waitFor();
   assert.deepEqual((await rec()).compared,[first],`${tag}: three taps on the tab compare the note once`);
   assert.deepEqual((await rec()).collected??[],[],`${tag}: three taps on the tab do not answer the question`);
   assert.equal((await rec()).tries?.['see:'+first],undefined,`${tag}: three taps on the tab use up no hint`);
   await page.waitForTimeout(650);
   await reach('[data-period],[data-pick],.next-site','scan-question');
   const kept=JSON.stringify(await rec());await mash('[data-period="0"]');
   assert.equal(await page.locator('.ov-now').first().getAttribute('aria-hidden'),'true');await page.screenshot({path:`${out}/scan-earlier-${tag}.png`});
   await mash('[data-period="1"]');assert.equal(await page.locator('.ov-now').first().getAttribute('aria-hidden'),'false');
   assert.equal(JSON.stringify(await rec()),kept,`${tag}: the tabs under the question save nothing`);
   await back('scan question','[data-pick^="see:"]');
   // Back with the help bubble open.
   await page.locator('.guide-avatar').tap();await page.locator('.activity-help[open]').waitFor();await back('scan help open','[data-pick^="see:"]');
   assert.equal(await page.locator('.activity-help[open]').count(),0);
   await mash('[data-pick="see:up"]');assert.deepEqual((await rec()).collected,[first],`${tag}: three taps on the answer keep the note once`);
   await mash('.next-site');{const r=await rec();assert.equal(r.open,observedSites[1],`${tag}: three taps on next move one site`);assert.deepEqual(r.collected,[first]);}
   checks.push(`${tag}: period tabs replace the clock drag; rapid taps and back keep the scan record`);await context.close();}

  // 2. Side-by-side check, then the last check.
  {const {page,context,rec,mash,reach,back}=await open(1,{round:observedSites.length});
   await page.locator('.contrast-grid').waitFor();await reach('[data-pick],.check','side-by-side');
   const right=(await rec()).contrast.order?0:1;
   await mash(`[data-pick="side:${right}"]`);{const side=(await rec()).contrast;assert.equal(side.ok,true);assert.equal(side.tries,1,`${tag}: three taps on the right record count once`);}
   await back('side-by-side','.contrast-grid');
   await mash('.check');await page.locator('.plus-grid:not(.contrast-grid)').waitFor();
   {const r=await rec();assert.equal(r.contrast.done,true);assert.notEqual(r.plus?.ok,true,`${tag}: extra taps do not answer the last check`);assert.notEqual(r.workComplete,true);}
   await reach('[data-pick],.submit','last-check');await back('last check','.plus-grid:not(.contrast-grid)');
   checks.push(`${tag}: side-by-side check survives rapid taps and back, and never skips the last check`);await context.close();}

  // 3. Pledge: one action, one reason.
  {const {page,context,rec,mash,reach,back,saved}=await open(7,{round:4});
   await mash('[data-practice="1"]');assert.equal((await rec()).practice,1);
   await reach('[data-practice],[data-reason],.submit','pledge-reason');assert.equal(await page.locator('.submit').isDisabled(),true);
   await mash('[data-reason="electricity"]');assert.equal((await rec()).practiceReason,'electricity');
   await mash('[data-practice="1"]');assert.equal((await rec()).practiceReason,'electricity',`${tag}: tapping the chosen action again keeps its reason`);
   await reach('[data-practice],.submit','pledge-kept');await back('pledge','.pledge-card');
   await mash('.submit');await page.waitForTimeout(600);
   const state=await saved();assert.ok(state.completed.includes(7),`${tag}: the pledge is kept once`);
   // Extra taps on the same spot must not carry the learner past the completion screen.
   assert.equal(await page.evaluate(()=>location.hash),'#activity/7',`${tag}: rapid taps on submit stay on the completion`);assert.equal(await page.locator('.concept-dialog[open]').count(),1,`${tag}: the concept film is still up`);
   await page.screenshot({path:`${out}/pledge-done-${tag}.png`});
   checks.push(`${tag}: pledge keeps one action and one reason; rapid taps on submit do not skip the completion`);await context.close();}
 }
}catch(error){errors.push(error.stack||String(error));}
finally{await browser.close();}
console.log(JSON.stringify({checks,errors},null,2));
if(errors.length)process.exit(1);
