import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {freshState} from '../src/state.js';
import {evidenceSites,observedSites,experimentLevels} from '../src/activity-data.js';
import {recordChange} from '../src/activity-rules.js';
import {lookAgain} from './look-again.mjs';
const require=createRequire(import.meta.url),{chromium}=require('../.tools/node_modules/playwright-core');
const out='.tmp/activity-playback';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),headless:true});
const page=await browser.newPage({viewport:{width:1280,height:800},serviceWorkers:'block'}),errors=[],checks=[];
page.on('pageerror',e=>errors.push(e.message));
const base=process.env.BASE_URL||'http://127.0.0.1:5368';let fixture;
await page.route('**/',async route=>{const response=await route.fetch();let html=await response.text();if(fixture){html=html.replace('<head>',`<head><script>localStorage.setItem('climate-future:v1',${JSON.stringify(JSON.stringify(fixture))});</script>`);fixture=null;}await route.fulfill({response,body:html});});
async function load(index,record={}){fixture=freshState();fixture.introSeen=true;for(let i=0;i<index;i++){fixture.records[i]={done:true,workComplete:true};fixture.completed.push(i);}if(index===9)fixture.records[8].plan=['trees','pond','shade','refuge','shade','ground'];fixture.records[index]={...([0,2,6,8].includes(index)&&!('guess' in record)?{guess:0}:{}),...record};await page.goto('about:blank');await page.goto(base+'/#activity/'+index);await page.locator('.guide-avatar').waitFor();}
const record=i=>page.evaluate(i=>JSON.parse(localStorage.getItem('climate-future:v1')).records[i],i);
async function playback(speed,toggle=true){
 const control=page.locator('.teacher-tools [data-playback]');
 assert.equal(await page.locator('[data-playback],.playback-speed').count(),0);
 await page.locator('[data-settings]').click();
 await page.locator('.teacher-tools > summary').click();
 const select=page.locator('.teacher-tools .playback-speed select');
 if(toggle){
  if(speed)await select.selectOption(speed);
  const before=await control.getAttribute('aria-pressed');
  await control.click();
  assert.equal(await control.getAttribute('aria-pressed'),String(before==='false'));
 }else{
  assert.equal(await control.getAttribute('aria-pressed'),'true');
  assert.equal(await select.inputValue(),speed,'speed survives the redraw');
 }
 await page.locator('#close-settings').click();
 await page.locator('.settings-dialog').waitFor({state:'detached'});
}
try{
 for(const index of [1,2,3,5,6,7,8]){await load(index);assert.equal(await page.locator('[data-playback]').count(),0);}
 checks.push('answer selection and city design have no automatic answer control');
 await load(0);await playback();await page.waitForFunction(()=>Number(document.querySelector('.compare-slider').value)>5);
 await playback();const paused=(await record(0)).reveal;await page.waitForTimeout(250);assert.equal((await record(0)).reveal,paused);
 await playback('2');
 // 2026-12-01: the handle plays by itself; saying what changed is always the learner's own answer.
 for(const [i,site] of observedSites.map(n=>evidenceSites[n]).entries()){
  const pick=page.locator(`[data-pick="see:${recordChange(site)}"]`);await pick.waitFor({timeout:8000});
  if(i===0){await page.waitForTimeout(700);assert.equal((await record(0)).collected?.length||0,0,'autoplay never answers');await playback('2',false);}
  if(i===1)await playback('2',false);
  await page.waitForTimeout(650);await pick.click(); // answers wait a moment after they come up
 }
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('climate-future:v1')).records[0].collected?.length===4,{},{timeout:25000});
 assert.equal((await record(0)).done,undefined);assert.equal(await page.locator('.submit').isEnabled(),true);await page.reload();assert.equal((await record(0)).collected.length,observedSites.length);
 checks.push('observation plays the handle and waits for each answer, pause holds, 2x persists across DOM redraw, final submission stays manual, refresh preserves evidence');
 await load(4);assert.equal(await page.locator('.run').isDisabled(),true);await playback('2');
 // 2026-12-26: it waits for the learner's own flag in every round, and for the lands that came out otherwise to be pressed.
 await page.waitForTimeout(6000);assert.notEqual((await record(4)).ran,true,'no flag, no experiment');await playback('2',false);
 const last=experimentLevels.length-1,tank=(round,ran)=>page.waitForFunction(([round,ran])=>{const r=JSON.parse(localStorage.getItem('climate-future:v1')).records[4];return (r.round||0)===round&&!!r.ran===ran;},[round,ran],{timeout:15000});
 for(let round=0;round<=last;round++){
  await tank(round,false);await page.waitForTimeout(650);await page.locator('[data-predict="beach"]').click();await tank(round,true);
  if(round){await page.waitForTimeout(6000);assert.equal((await record(4)).round,round,'the show waits for the look');await lookAgain(page);}
 }
 assert.deepEqual((await record(4)).trials.map(t=>t.prediction),Array(last).fill(['beach']));
 assert.equal((await record(4)).done,undefined);assert.equal(await page.locator('[data-playback]').count(),0);assert.equal(await page.locator('.next').isEnabled(),true);
 checks.push('water autoplay waits for a flag and for the look in every round, keeps the learner predictions, and leaves final submission manual');
 await load(9);await playback('2');
 await page.locator('[data-district="5"]').waitFor();assert.equal((await record(9)).weather,'heat');
 assert.deepEqual((await record(9)).checked,{});assert.equal(await page.locator('[data-tool]').count(),0);
 await page.locator('[data-district="5"]').click();await page.locator('[data-tool="shade"]').click();
 await page.locator('.retest').click();await page.locator('.compare-scene').waitFor();
 assert.deepEqual((await record(9)).checked,{heat:'shade'});
 checks.push('weather starts automatically but finding the resident, helping and retesting stay manual');
 await load(0);await playback();await page.getByRole('button',{name:'홈',exact:true}).click();const left=await record(0);await page.waitForTimeout(300);assert.deepEqual(await record(0),left);
 checks.push('leaving an activity disposes playback without a late save');
 assert.deepEqual(errors,[]);await writeFile(out+'/result.json',JSON.stringify({checks,errors},null,2));console.log(JSON.stringify({passed:checks.length,checks,errors},null,2));
}catch(error){await page.screenshot({path:out+'/failure.png'});throw error;}finally{await browser.close();}
