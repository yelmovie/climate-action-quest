// Android tablet check, landscape 1280x800 and portrait 800x1280 (Android UA, touch only, sound off).
// What it reproduces on the first screens of every activity (2026-12-24) and in the newspaper at the end (10, 2026-12-25): no cut or covered button, rapid taps (three raw taps
// on one spot), the system back gesture (history back) with and without the help open, and tap input in place of every drag.
//   BASE_URL=http://127.0.0.1:5368 node scripts/check-android-tablet.mjs   (ONLY=0,7 runs only those activities)
// Both screens and all parts run side by side; one failing part does not hide the others.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {freshState} from '../src/state.js';
import {observedSites,evidenceSites,relationCases} from '../src/activity-data.js';
import {findAnswers} from '../src/stage-02-records.js';
import {SCANS} from '../src/stage-03-drone.js';
import {STORIES} from '../src/finale-news.js';
import {cutText} from './cut-text.mjs';
import {lookAgain} from './look-again.mjs';
const require=createRequire(import.meta.url),{chromium}=require('../.tools/node_modules/playwright-core');
const base=(process.env.BASE_URL||'http://127.0.0.1:5368').replace(/\/$/,''),out='.tmp/android-tablet';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-crash-reporter','--disable-breakpad','--mute-audio']});
const checks=[],errors=[];
const only=process.env.ONLY?.split(',').map(Number),jobs=[];
const part=(activity,name,run)=>{if(!only||only.includes(activity))jobs.push(run().catch(error=>errors.push(`${name}: ${error.stack||error}`)));};
try{
 for(const [width,height] of [[1280,800],[800,1280]]){
  const tag=`${width}x${height}`,first=evidenceSites[observedSites[0]].id;
  // One fresh browser profile per activity: every other activity is already finished, the one under test holds `record`.
  // 10 is the ending; its record is the number of headlines put right.
  async function open(activity,record,motion='reduce'){
   const hash=activity<10?'#activity/'+activity:'#ending';
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:motion,serviceWorkers:'block',userAgent:'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'});
   const page=await context.newPage(),touch=await context.newCDPSession(page);page.on('pageerror',e=>errors.push(`${tag} activity ${activity}: ${e.message}`));
   const state=freshState();state.introSeen=true;
   for(let i=0;i<10;i++){state.records[i]={done:true,workComplete:true};state.completed.push(i);}
   if(activity<10)state.records[activity]=record;state.completed=state.completed.filter(i=>i!==activity);
   await page.addInitScript(`window.cutText=${cutText}`);
   await page.addInitScript(s=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('climate-future:v1',s);sessionStorage.setItem('seeded','1');}},JSON.stringify(state));
   // The map comes first so that "back" has somewhere to go, as it does for a learner.
   await page.goto(base+'/#map');await page.locator('.screen').waitFor();
   await page.goto(base+'/'+hash);await page.locator(activity<10?'.activity-page h1':'.news-card >> nth=0').waitFor();
   const saved=async()=>JSON.parse(await page.evaluate(()=>localStorage.getItem('climate-future:v1')));
   const rec=async()=>activity<10?(await saved()).records[activity]:(await saved()).news||0;
   // Three raw taps on the spot where the control is now, 0.12 s apart: what a child's rapid tapping sends, whatever the screen draws in between.
   // Each touch carries its own time, as a finger's does, so a busy computer cannot turn them into three slow ones.
   const mash=async(selector,times=3)=>{const box=await page.locator(selector).first().boundingBox();assert.ok(box,`${tag}: ${selector} is on screen`);const x=box.x+box.width/2,y=box.y+box.height/2,from=Date.now(),taps=[];for(let i=0;i<times;i++){await new Promise(r=>setTimeout(r,from+i*120+30-Date.now()));const at=(from+i*120)/1000;taps.push(touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}],timestamp:at}),touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[],timestamp:at+.03}));}await Promise.all(taps);await page.waitForTimeout(600);};
   // The show of a step is over: nothing moves any more except the endless little motions.
   const settle=async()=>{await page.waitForTimeout(650);await page.waitForFunction(()=>document.getAnimations().every(a=>a.playState!=='running'||a.effect.getComputedTiming().iterations===Infinity),null,{timeout:12000});};
   // Every listed control lies inside the screen, is at least 44px, shows all its text, and nothing lies over it.
   const reach=async(selector,name)=>{
    const bad=await page.evaluate(sel=>[...document.querySelectorAll(sel)].filter(el=>el.getClientRects().length).flatMap(el=>{
     const r=el.getBoundingClientRect(),inside=r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,words=!cutText(el);
     const cx=r.left+r.width/2,cy=r.top+r.height/2,free=[[cx,cy],[r.left+8,cy],[r.right-8,cy],[cx,r.top+6],[cx,r.bottom-6]].every(([x,y])=>{const top=document.elementFromPoint(x,y);return top&&(top===el||el.contains(top)||top.matches('button')&&top.contains(el));/* a sign inside the button that takes the tap */});
     return inside&&words&&free&&r.width>=44&&r.height>=44?[]:[`${(el.textContent.trim()||el.getAttribute('aria-label')||'').slice(0,18)} ${Math.round(r.width)}x${Math.round(r.height)}${inside?'':' outside'}${words?'':' cut'}${free?'':' covered'}`];
    }),selector);
    assert.deepEqual(bad,[],`${tag} ${name}`);await page.screenshot({path:`${out}/${name}-${tag}.png`});
   };
   const back=async(name,again)=>{
    const before=JSON.stringify(await rec());await page.goBack();await page.waitForFunction(()=>location.hash==='#map');await page.locator('.screen').waitFor();
    assert.equal(await page.locator('dialog[open]').count(),0,`${tag} ${name}: no dialog is left open after back`);
    assert.equal(JSON.stringify(await rec()),before,`${tag} ${name}: back keeps the record`);
    await page.goForward();await page.waitForFunction(h=>location.hash===h,hash);await page.locator(again).first().waitFor();
    assert.equal(JSON.stringify(await rec()),before,`${tag} ${name}: coming back shows the same step`);
   };
   return {page,context,rec,mash,reach,back,saved,settle};
  }

  // 1. Meet the tool, then the period tabs: nothing is dragged.
  part(0,`${tag} observation tools`,async()=>{const {page,context,rec,mash,reach,back}=await open(0,{guess:0});
   await reach('[data-meet],[data-site],.next-site,.playback-toggle','scan-tool');
   await mash('[data-meet]');await page.waitForTimeout(650);assert.deepEqual((await rec()).compared??[],[],`${tag}: three taps on the tool only open it`);
   await reach('[data-period],[data-site],.next-site,.playback-toggle','scan-play');
   assert.equal(await page.locator('[data-period="0"]').getAttribute('aria-pressed'),'true');
   // Upright, the answers come up where the tab was: the extra taps must not answer the question.
   await mash('[data-period="1"]');await page.locator('[data-pick^="see:"]').first().waitFor();
   assert.deepEqual((await rec()).compared,[first],`${tag}: three taps on the tab compare the note once`);
   assert.deepEqual((await rec()).collected??[],[],`${tag}: three taps on the tab do not answer the question`);
   assert.equal((await rec()).tries?.['see:'+first],undefined,`${tag}: three taps on the tab use up no hint`);
   await page.waitForTimeout(650);
   await reach('[data-period],[data-pick],.next-site','scan-question');
   const kept=JSON.stringify(await rec());await mash('[data-period="0"]');
   assert.equal(await page.locator('.pc').getAttribute('data-focus'),'0');await page.screenshot({path:`${out}/scan-earlier-${tag}.png`});
   await mash('[data-period="1"]');assert.equal(await page.locator('.pc').getAttribute('data-focus'),'1');
   assert.equal(JSON.stringify(await rec()),kept,`${tag}: the tabs under the question save nothing`);
   await back('scan question','[data-pick^="see:"]');
   // Back with the help bubble open.
   await page.locator('.guide-avatar').tap();await page.locator('.activity-help[open]').waitFor();await back('scan help open','[data-pick^="see:"]');
   assert.equal(await page.locator('.activity-help[open]').count(),0);
   await mash('[data-pick="see:up"]');assert.deepEqual((await rec()).collected,[first],`${tag}: three taps on the answer keep the note once`);
   await mash('.next-site');{const r=await rec();assert.equal(r.open,observedSites[1],`${tag}: three taps on next move one site`);assert.deepEqual(r.collected,[first]);}
   checks.push(`${tag}: meeting the tool and the period tabs replace every drag; rapid taps and back keep the scan record`);await context.close();});

  // 2. The pencil marks a place, one stamp answers; then the side-by-side check and the last check.
  part(1,`${tag} pencil and stamp`,async()=>{const {page,context,rec,mash,reach,back,settle}=await open(1,{},'no-preference');
   const best=findAnswers(evidenceSites[observedSites[0]])[0];await settle();await reach('[data-find],.check','record-pencil');
   await mash(`[data-find="${best}"]`);{const r=await rec();assert.equal(r.found,true);assert.notEqual(r.checked,true,`${tag}: extra taps on the place do not stamp the note`);assert.equal(r.tries,undefined,`${tag}: extra taps use up no hint`);}
   await page.locator('[data-answer="0"]').waitFor();await settle();await reach('[data-answer],.check','record-stamp');await back('stamp','[data-answer]');await settle();
   await mash('[data-answer="0"]');{const r=await rec();assert.equal(r.checked,true);assert.equal(r.round,0);}
   await settle();await reach('.check','record-why');await mash('.check');{const r=await rec();assert.equal(r.round,1,`${tag}: three taps on next move one record`);assert.equal(r.answers.length,1);assert.equal(r.found,undefined);}
   checks.push(`${tag}: a tap on the record and a tap on a stamp replace the drawn loop and the drag; rapid taps answer once`);await context.close();});
  part(1,`${tag} records`,async()=>{const {page,context,rec,mash,reach,back}=await open(1,{round:observedSites.length});
   await page.locator('.contrast-grid').waitFor();await reach('[data-pick],.check','side-by-side');
   const right=(await rec()).contrast.order?0:1;
   await mash(`[data-pick="side:${right}"]`);{const side=(await rec()).contrast;assert.equal(side.ok,true);assert.equal(side.tries,1,`${tag}: three taps on the right record count once`);}
   await back('side-by-side','.contrast-grid');
   await mash('.submit');await page.waitForTimeout(600);{const r=await rec();assert.equal(r.contrast.done,true);assert.equal(r.workComplete,true);}assert.equal(await page.locator('.concept-dialog[open]').count(),1,`${tag}: the concept film is still up`);
   checks.push(`${tag}: side-by-side check survives rapid taps and back, and hands the record in once`);await context.close();});

  // 3. The drone: a tap sends it to a thing; another thing is only talked about; a capsule is tapped instead of dragged.
  part(2,`${tag} drone`,async()=>{const {page,context,rec,mash,reach,back,settle}=await open(2,{guess:0,open:0,collected:[],spotted:[]},'no-preference');
   await settle();await reach('[data-spot="0"]','drone');
   const other=await page.evaluate(ids=>ids.find(i=>!document.querySelector(`[data-spot="${i}"]`).hidden),SCANS[0].places.flatMap((p,i)=>p.ok?[]:[i]));
   await mash(`[data-spot="${other}"]`);await page.locator('.s3-word:not([hidden])').waitFor();assert.deepEqual((await rec()).spotted??[],[],`${tag}: another thing is not the answer`);await back('drone','[data-spot="0"]');
   await settle();await mash('[data-spot="0"]');await page.locator('[data-resource]').first().waitFor();await settle();{const r=await rec();assert.deepEqual(r.spotted,[0]);assert.deepEqual(r.collected??[],[],`${tag}: extra taps pick no capsule`);}
   await reach('[data-resource]','capsules');await back('capsules','[data-resource]');await settle();
   await mash('[data-resource="0"]');assert.deepEqual((await rec()).collected,[0],`${tag}: three taps keep one capsule`);await settle();await reach('.next-site','drone-got');
   await mash('.next-site');{const r=await rec();assert.equal(r.open,1);assert.deepEqual(r.spotted,[0],`${tag}: extra taps find nothing in the next place`);}
   checks.push(`${tag}: taps fly the drone and hand over the capsule in place of the drag; rapid taps move one step`);await context.close();});

  // 4. The plank for the bridge: a tap lays it, a wrong one comes back once.
  part(3,`${tag} bridge`,async()=>{const {page,context,rec,mash,reach,back,settle}=await open(3,{},'no-preference');
   const {middleId,choices}=relationCases[0],wrong=choices.find(id=>id!==middleId);await settle();await reach('[data-link],.check','bridge');
   await mash(`[data-reason-id="${wrong}"]`);assert.equal((await rec()).tries['link:0'],1,`${tag}: three taps on a wrong plank count once`);await page.locator('.try-again').waitFor();await settle();await reach('.look-here','bridge-look');await lookAgain(page,'tap');await settle();
   await mash(`[data-reason-id="${middleId}"]`);assert.equal((await rec()).checked,true);await page.locator('.check:not(:disabled)').waitFor();await settle();
   await reach('.check','bridge-joined');await back('bridge','.check:not(:disabled)');await mash('.check');{const r=await rec();assert.equal(r.round,1);assert.equal(r.links.length,1);assert.equal(r.selectedId,undefined,`${tag}: extra taps lay no plank in the next round`);}
   checks.push(`${tag}: tapping a plank replaces the drag; rapid taps and back keep the bridge record`);await context.close();});

  // 5. The tank: a tap plants a flag, a tap on the lamp melts the ice.
  part(4,`${tag} tank`,async()=>{const {page,context,rec,mash,reach,back,settle}=await open(4,{},'no-preference');
   await settle();await reach('[data-predict],.s5-lamp,.playback-toggle','tank');
   await mash('.s5-lamp');assert.equal(!!(await rec()).ran,false,`${tag}: the lamp waits for a flag`);
   await mash('[data-predict="beach"]');assert.deepEqual((await rec()).prediction,['beach'],`${tag}: three taps leave one flag`);await settle();
   await mash('.s5-lamp');{const r=await rec();assert.equal(r.ran,true);assert.equal(r.round??0,0,`${tag}: taps during the show skip nothing`);}
   await page.locator('.next:not(:disabled)').waitFor({timeout:15000});await settle();await reach('.next,.playback-toggle','tank-result');await back('tank','.next:not(:disabled)');
   await mash('.next');{const r=await rec();assert.equal(r.round,1);assert.equal(r.trials.length,1);assert.equal(!!r.ran,false);assert.deepEqual(r.prediction,[],`${tag}: extra taps plant no flag in the next round`);}
   checks.push(`${tag}: taps plant the flag and light the lamp in place of drags; rapid taps run one experiment and move one round`);await context.close();});

  // 6. Films into the projector: taps fill the strip, a tap takes one out again.
  part(5,`${tag} cinema`,async()=>{const {page,context,rec,mash,reach,back,settle}=await open(5,{},'no-preference');
   await settle();await reach('[data-part],[data-remove],.check','cinema');
   await mash('[data-part="0"]');assert.deepEqual((await rec()).order,[0],`${tag}: three taps put one film in`);await mash('[data-remove="0"]');assert.deepEqual((await rec()).order,[],`${tag}: a tap takes it out`);
   for(const n of [0,1])await mash(`[data-part="${n}"]`);await back('cinema','[data-part="2"]');await settle();await mash('[data-part="2"]');assert.equal((await rec()).checked,true);
   await page.locator('.check:not(:disabled)').waitFor({timeout:15000});await settle();await reach('.check','cinema-end');await mash('.check');{const r=await rec();assert.equal(r.round,1);assert.equal(r.chains.length,1);assert.deepEqual(r.order,[]);}
   checks.push(`${tag}: taps fill and empty the film strip; rapid taps keep one film per tap and one story per show`);await context.close();});

  // 7. The squirrel's day: a tap on a sign sends it there; the unsafe place never opens the next scene.
  part(6,`${tag} day`,async()=>{const {page,context,rec,mash,reach,back,settle}=await open(6,{},'no-preference');
   await settle();await reach('.s7-tag','day');
   await mash('[data-choice="2"] .s7-tag');{const r=await rec();assert.equal(r.picked,2);assert.equal(r.tries['safe:0'],1,`${tag}: three taps on one place count once`);}await settle();await reach('.look-here,.next','day-unsafe');assert.equal(await page.locator('.next').isDisabled(),true);await lookAgain(page,'tap');await settle();
   await mash('[data-choice="0"] .s7-tag');assert.equal((await rec()).picked,0);await page.locator('.next:not(:disabled)').waitFor();await settle();await reach('.s7-tag,.next','day-kept');await back('day','.next:not(:disabled)');
   await mash('.next');{const r=await rec();assert.equal(r.round,1);assert.equal(r.choices[0],0);assert.equal(r.picked,undefined,`${tag}: extra taps choose nothing in the next scene`);}
   checks.push(`${tag}: taps send the squirrel in place of the drag; rapid taps keep one choice and move one scene`);await context.close();});

  // 8. The balance: pick a side, then pull the pin. Then the pledge: one action, one reason.
  part(7,`${tag} balance`,async()=>{const {page,context,rec,mash,reach,back,settle}=await open(7,{},'no-preference');
   await page.locator('[data-compare]').first().waitFor();await settle();await reach('[data-compare],.check','balance-ask');await back('balance','[data-compare]');await settle();
   await mash('[data-compare="1"]');assert.equal((await rec()).forecast,1);await back('forecast','[data-pin]:enabled');assert.equal((await rec()).forecast,1);await settle();const pin=await page.locator('[data-pin]').boundingBox();assert.ok(pin.width>=44&&pin.height>=44);await mash('[data-pin]');await page.locator('.s8-result').first().waitFor();{const r=await rec();assert.equal(r.checked,true);assert.equal(r.tries,undefined);}
   await page.locator('.check:not(:disabled)').waitFor();await settle();await reach('.check','balance-tipped');await mash('.check');{const r=await rec();assert.equal(r.round,1);assert.equal(r.comparisons.length,1);assert.equal(r.picked,undefined,`${tag}: extra taps pick nothing in the next round`);}
   checks.push(`${tag}: the pin accepts a tap in place of a drag; rapid taps move one comparison`);await context.close();});
  part(7,`${tag} pledge`,async()=>{const {page,context,rec,mash,reach,back,saved}=await open(7,{round:4});
   await mash('[data-practice="1"]');assert.equal((await rec()).practice,1);
   await reach('[data-practice],[data-reason],.submit','pledge-reason');assert.equal(await page.locator('.submit').isDisabled(),true);
   await mash('[data-reason="electricity"]');assert.equal((await rec()).practiceReason,'electricity');
   await mash('[data-practice="1"]');assert.equal((await rec()).practiceReason,'electricity',`${tag}: tapping the chosen action again keeps its reason`);
   await reach('[data-practice]:not(.selected),.submit','pledge-kept');await back('pledge','.pledge-card');
   await mash('.submit');await page.waitForTimeout(600);
   const state=await saved();assert.ok(state.completed.includes(7),`${tag}: the pledge is kept once`);
   // Extra taps on the same spot must not carry the learner past the completion screen.
   assert.equal(await page.evaluate(()=>location.hash),'#activity/7',`${tag}: rapid taps on submit stay on the completion`);assert.equal(await page.locator('.concept-dialog[open]').count(),1,`${tag}: the concept film is still up`);
   await page.screenshot({path:`${out}/pledge-done-${tag}.png`});
   checks.push(`${tag}: pledge keeps one action and one reason; rapid taps on submit do not skip the completion`);await context.close();});

  // 9. The island: a tap picks a facility, a tap builds it.
  part(8,`${tag} island`,async()=>{const {page,context,rec,mash,reach,back,settle}=await open(8,{},'no-preference');
   await settle();await reach('[data-tool],[data-district],.submit','island');
   await mash('[data-tool="shade"]');for(let i=0;i<6;i++)await mash(`[data-district="${i}"]`);assert.deepEqual((await rec()).plan,Array(6).fill('shade'),`${tag}: three taps on a plot build one facility`);
   await settle();await reach('[data-tool],[data-district],.submit','island-built');await back('island','.submit:not(:disabled)');
   await mash('.submit');assert.notEqual((await rec()).done,true,`${tag}: the plots with much rain left are looked at first`);await settle();await reach('.look-here','island-look');await lookAgain(page,'tap');await settle();await mash('.submit');await page.waitForTimeout(600);assert.equal(await page.evaluate(()=>location.hash),'#activity/8');assert.equal(await page.locator('.concept-dialog[open]').count(),1,`${tag}: the concept film is still up`);
   checks.push(`${tag}: taps build the island in place of drags; rapid taps on a plot and on submit count once`);await context.close();});

  // 10. The storm: one button sends the weather, the same place then opens the repair, never two steps at once.
  part(9,`${tag} storm`,async()=>{const {page,context,rec,mash,reach,back,settle}=await open(9,{},'no-preference');
   await settle();await reach('[data-weather],.run,.playback-toggle','storm');
   await mash('.run');{const r=await rec();assert.ok(r.before.heat&&r.before.rain);assert.equal(r.phase,0);}
   await page.locator('.run:not(:disabled)').waitFor({timeout:15000});await settle();await reach('.run,.playback-toggle','storm-result');await mash('.run');assert.equal((await rec()).phase,2,`${tag}: three taps open the repair and do not test again`);
   await settle();await reach('[data-tool],[data-district],.retest,.isl-beaver','storm-repair');/* 2026-12-25: upright, the paper lay over the beaver that is to be sent */await back('storm repair','.retest');await mash('.retest');assert.equal((await rec()).phase,4);
   await page.locator('.run:not(:disabled)').waitFor({timeout:15000});await settle();await reach('.run','storm-again');
   checks.push(`${tag}: weather, repair and second test each take one tap; back keeps the step`);await context.close();});

  // The ending. A newspaper takes one photograph at a time: quick taps never answer the next headline or skip the printed page.
  part(10,`${tag} newspaper`,async()=>{const {page,context,rec,mash,reach,back,settle}=await open(10,0,'no-preference');
   await settle();await reach('[data-photo]','news');await mash('[data-photo="cold"]');assert.equal(await rec(),0,`${tag}: a picture that does not fit keeps the headline`);await settle();await reach('.look-here','news-look');await lookAgain(page,'tap');await back('newspaper','.news-card');
   for(const [i,story] of STORIES.entries()){
    await settle();await mash(`[data-photo="${story.right}"]`);assert.equal(await rec(),i+1,`${tag}: three taps put one headline right`);await settle();await reach('.news-next','news-fixed-'+(i+1));
    await mash('.news-next');assert.equal(await rec(),i+1,`${tag}: three taps on next do not answer the next headline`);await page.locator(i<2?'.news-card':'.news-done').first().waitFor();
   }
   await settle();await reach('.news-done','news-front');await mash('.news-done');await page.locator('.ending-screen').waitFor();assert.equal(await page.locator('dialog[open]').count(),0,`${tag}: extra taps do not start the final film`);
   checks.push(`${tag}: taps stick the photographs in place of drags; rapid taps put one headline right and never skip a page`);await context.close();});
 }
 await Promise.all(jobs);
}catch(error){errors.push(error.stack||String(error));}
finally{await browser.close();}
console.log(JSON.stringify({checks,errors},null,2));
if(errors.length)process.exit(1);
