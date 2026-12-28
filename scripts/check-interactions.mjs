import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {freshState} from '../src/state.js';
import {concepts,CONCEPT_DURATION} from '../src/concept-data.js';
import {evidenceSites,observedSites,humanSites,scannedScenes,experimentLevels,relationCases} from '../src/activity-data.js';
import {recordChange,gradeRelation} from '../src/activity-rules.js';
import {waterAffected} from '../src/activity-core.js';
import {findAnswers} from '../src/stage-02-records.js';
import {SCANS} from '../src/stage-03-drone.js';
import {STORIES} from '../src/finale-news.js';
import {lookAgain} from './look-again.mjs';
const require=createRequire(import.meta.url);
let chromium;try{({chromium}=require('playwright-core'));}catch{({chromium}=require('../.tools/node_modules/playwright-core'));}
const out='.tmp/experience-check';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),headless:true,args:['--no-sandbox'],env:{...process.env,TEMP:process.cwd()+'/.tmp',TMP:process.cwd()+'/.tmp'}});
const context=await browser.newContext({viewport:{width:1280,height:800},hasTouch:true,serviceWorkers:'block'}),page=await context.newPage(),cdp=await context.newCDPSession(page),errors=[],checks=[];
page.on('pageerror',e=>errors.push(e.message));
const base=process.env.BASE_URL||'http://localhost:4175';await page.goto(base);
let fixture=null;
await page.route(base+'/',async route=>{const response=await route.fetch();let html=await response.text();if(fixture){const s=fixture;fixture=null;html=html.replace('<head>',`<head><script>localStorage.setItem('climate-future:v1',${JSON.stringify(JSON.stringify(s))});</script>`);}await route.fulfill({response,body:html});});
async function load(index,record={},extra={},preview=false){
 console.log('Checking activity '+index);
 const s=freshState();s.adminUnlocked=true;s.introSeen=true;
 if(!preview)for(let i=0;i<index;i++){s.records[i]={done:true,workComplete:true};s.completed.push(i);}
 s.records[index]={...([0,2].includes(index)&&!('guess' in record)?{guess:0}:{}),...record};Object.assign(s.records,extra);
 await page.goto('about:blank');fixture=s;await page.goto(base+'/#activity/'+index);
 // Saved admin flags are ignored on load (5e780e5), so teacher preview is opened through settings like a teacher would.
 if(preview){await page.locator('[data-settings]').click();await page.locator('#admin-unlock').waitFor({state:'attached'});await page.locator('.settings-dialog details').evaluateAll(items=>items.forEach(e=>e.open=true));await page.locator('#admin-unlock').click();await page.locator('#close-settings').click();await page.evaluate(i=>{location.hash='#activity/'+i;},index);}
 await page.locator('.guide-avatar').waitFor();await page.evaluate(()=>document.fonts.ready);
}
const record=async i=>page.evaluate(i=>JSON.parse(localStorage.getItem('climate-future:v1')).records[i],i);
const news=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('climate-future:v1')).news||0);
// The show of a step is over: nothing moves any more except the endless little motions.
const settle=()=>page.waitForFunction(()=>document.getAnimations().every(a=>a.playState!=='running'||a.effect.getComputedTiming().iterations===Infinity),null,{timeout:12000});
async function drag(source,target,touch=false,cancel=false){
 await settle();
 const a=await page.locator(source).boundingBox(),b=await page.locator(target).boundingBox();assert.ok(a&&b,source+' → '+target);const start={x:a.x+a.width/2,y:a.y+a.height/2},end={x:b.x+b.width/2,y:b.y+b.height/2};
 if(touch){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...start,id:1}]});for(let i=1;i<=12;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:start.x+(end.x-start.x)*i/12,y:start.y+(end.y-start.y)*i/12,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});}
 else{await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(end.x,end.y,{steps:12});await page.mouse.up();}
 assert.equal(await page.locator('.drag-ghost').count(),0,'drag ghost cleaned up');await page.waitForTimeout(150);
}
// 2026-12-24: 「새로 탐구하기」 stood alone in the middle of a finished stage and started the same stage again, while the way on
// waited in the corner. The way on is now the big button in the middle, and the other one says what it does.
async function wayOn(index){
 const end=await page.evaluate(()=>{const box=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {text:e.textContent.trim(),area:r.width*r.height,middle:!!e.closest('.st-kept-note')};};return {kept:!!document.querySelector('.st-kept'),on:box('.continue-activity'),again:box('.replay'),count:document.querySelectorAll('.continue-activity').length};});
 assert.equal(end.count,1,'activity '+index+': one way on');if(end.again)assert.equal(end.again.text,'이 활동 다시 하기','activity '+index);
 if(end.kept){assert.ok(end.on.middle,'activity '+index+': the way on stands in the middle');assert.ok(end.on.area>end.again.area,'activity '+index+': the way on is the bigger button');}
}
async function video(index,preview=false){
 await page.locator('.concept-dialog video').waitFor();await page.waitForFunction(()=>document.querySelector('.concept-dialog video')?.readyState>=2);
 const metadata=await (await page.waitForFunction(()=>{const v=document.querySelector('.concept-dialog video');return v?.readyState>=2&&Number.isFinite(v.duration)&&v.videoWidth>0?{duration:v.duration,w:v.videoWidth,h:v.videoHeight}:false;})).jsonValue();assert.deepEqual({...metadata,duration:Math.round(metadata.duration)},{duration:CONCEPT_DURATION,w:1280,h:720});
 if(!preview)assert.ok((await record(index)).done,'completion saved before media');
 await page.locator('.concept-dialog video').evaluate((v,d)=>{v.currentTime=d/3+.2;},CONCEPT_DURATION);await page.waitForFunction(cue=>document.querySelector('.concept-caption').textContent===cue,concepts[index].cues[1]);
 if(index===0){await page.locator('.concept-pause').click();assert.ok(await page.locator('video').evaluate(v=>v.paused));await page.screenshot({path:out+'/concept-observe.png'});await page.locator('.concept-pause').click();await page.locator('video').evaluate((v,d)=>{v.currentTime=d-.15;},CONCEPT_DURATION);await page.locator('.concept-play').waitFor();assert.equal(await page.locator('.concept-end').isVisible(),true);}
 if(index===8){await page.screenshot({path:out+'/concept-design.png'});}
 await page.locator('.dialog-close').click();await page.locator('video').waitFor({state:'detached'});await page.locator('.continue-activity').waitFor();await wayOn(index);checks.push('activity '+index+': completion + '+CONCEPT_DURATION+'s video + caption + cleanup + continue');
}
// 2026-12-24 (teacher: 「인증서 뜨고 나서 인쇄하기, 닫기 버튼이 없어」): in every window size the two buttons of a sheet to print are named
// that way, stand on screen without scrolling, and nothing lies over them.
async function sheetButtons(sheet){
 for(const [width,height] of [[1880,860],[1280,800],[1024,600],[800,1280],[844,390],[390,844],[480,440],[360,300]]){
  await page.setViewportSize({width,height});await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  for(const name of ['인쇄하기','닫기']){
   const button=page.locator(sheet).getByRole('button',{name,exact:true});assert.equal(await button.count(),1,`${sheet}: one 「${name}」`);
   assert.ok(await button.evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.height>=44&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),`${sheet}: 「${name}」 in view at ${width}x${height}`);
  }
 }
 await page.setViewportSize({width:1280,height:800});
}
// The last check of the judging room, 한파 한 번 beside 여러 해의 기록: the supporting card is found from the saved card order, never from its place.
// A teacher preview is not saved, so there the two cards are simply tried in turn.
async function sideBySide(){
 await page.locator('.contrast-grid').waitFor();const side=(await record(1))?.contrast?.order;
 if(side===undefined){for(const i of [0,1]){if(await page.locator('.submit').isEnabled())break;if(i)await lookAgain(page);await page.locator(`[data-pick="side:${i}"]`).click();}}
 else{await page.locator(`[data-pick="side:${side?0:1}"]`).click();assert.equal((await record(1)).contrast.firstTry,true);}
 await page.locator('.submit').click();
}
// 2026-12-25: the newspaper before the report. The first picture is dragged onto it, the second is tapped, the third is chosen with the keyboard.
async function newspaper(){
 for(const [i,story] of STORIES.entries()){
  const right=page.locator(`[data-photo="${story.right}"]`);await right.waitFor();await page.waitForTimeout(650);assert.equal(await page.locator('.news .st-board h2').evaluate(e=>e===document.activeElement),true,'the question has the focus: a ring on a picture would point at an answer');
  if(i===0){await drag('[data-photo="cold"]','.news-frame');assert.equal(await news(),0);assert.match(await page.locator('.news .st-board').innerText(),/사진은 어느 걸까요\?\s+지난주와.*얼마나 오래 봐야/s,'the question stays above the hint');await page.locator(`[data-photo="${story.right}"]`).click({force:true});assert.equal(await news(),0,'after a miss the right picture rests too');await lookAgain(page);await drag(`[data-photo="${story.right}"]`,'.news-frame');}
  else if(i===1)await right.click();else{await right.focus();await page.keyboard.press('Enter');}
  await page.locator('.news-next').waitFor();assert.equal(await news(),i+1);assert.equal(await page.locator('.news-next').evaluate(e=>e===document.activeElement),true,'keyboard focus goes on to the next button');await page.waitForTimeout(650);await page.locator('.news-next').click();
 }
 await page.locator('.news-done').waitFor();await page.waitForTimeout(650);await page.locator('.news-done').click();await page.locator('.ending-screen').waitFor();
}
// ONLY=0,1,media runs just those parts. Every part loads its own save, so several runs can share the work side by side.
const only=process.argv.includes('--media-only')?['media']:process.env.ONLY?.split(','),part=async(name,run)=>{if(!only||only.includes(String(name)))await run();};
try{
 await part(0,async()=>{
 // 2026-12-02: a fresh stage opens with its prediction; older progress is never asked.
 await load(0,{guess:undefined});assert.equal(await page.locator('.guess-done').isDisabled(),true);assert.equal(await page.locator('[data-meet]').count(),0);
 {const row=await page.locator('.s1-suns:has(.s1-fill)').boundingBox(),y=row.y+row.height/2,at=n=>row.x+(n-.5)*row.width/8;await page.mouse.click(at(1),y);assert.equal(await page.locator('.s1-fill').inputValue(),'1','a tap on the first sun means one');await page.mouse.move(at(1),y);await page.mouse.down();await page.mouse.move(at(5),y,{steps:6});await page.mouse.up();assert.equal(await page.locator('.s1-fill').inputValue(),'5','a drag to the fifth sun means five');}
 await page.locator('.s1-fill').press('ArrowRight');assert.equal(await page.locator('.s1-suns:has(.s1-fill) > .s1-lit').count(),6);await page.locator('.guess-done').click();assert.equal((await record(0)).guess,0);await page.locator('[data-meet]').waitFor();
 await load(2,{guess:undefined});for(const i of [0,1,2,0])await page.locator('[data-mark]').nth(i).click();assert.equal(await page.locator('[data-mark][aria-pressed=true]').count(),2,'a second press turns the light off');await page.locator('.guess-done').click();assert.equal((await record(2)).guess,1);await page.locator('[data-spot]').first().waitFor();
 await load(0,{guess:undefined,compared:['summer'],reveal:100});assert.equal(await page.locator('.guess-done').count(),0,'older progress is not asked to predict');
 await load(0);
 for(const [i,site] of observedSites.map(n=>evidenceSites[n]).entries()){
  assert.equal((await record(0)).open??0,observedSites[i]);
  // Four tools, four games: slider key, period tab, scarves for the two colder friends, a ribbon on the highest mark.
  if(i===0){await page.locator('.compare-slider').focus();await page.keyboard.press('End');}
  else{await page.locator('[data-meet]').click();if(i===1){await page.waitForTimeout(650);await page.locator('[data-period="1"]').click();}
   if(i===2){await page.locator('.s1-week').waitFor();await page.locator('[data-friend="0"]').click();assert.match(await page.locator('.activity-feedback').innerText(),/점선은 지난주 온도/);await page.locator('[data-friend="1"]').click();await page.locator('[data-friend="2"]').click();}
   if(i===3){await page.locator('.s1-tying').waitFor();await page.locator('[data-mark="3"]').click();}
  }
  await page.locator('[data-pick^="see:"]').first().waitFor({timeout:12000});await page.waitForTimeout(650); // the answers wait a moment after they come up
  assert.equal((await record(0)).collected.length,i,'a record is kept only after the learner says what changed');
  if(i===0){for(const hint of [/하나씩 짝지어/,/1991년 해 2개, 2021년 해 5개/,/서로 다른 짝은 네 짝/]){await page.locator('[data-pick="see:few"]').click();await page.locator('[data-pick="see:up"]').click({force:true});assert.equal((await record(0)).collected.length,0,'after a miss the right answer rests too');await lookAgain(page,'click',hint);}await page.reload();await page.locator('[data-pick="see:up"]').waitFor();}
  await page.locator(`[data-pick="see:${recordChange(site)}"]`).click();
  assert.equal((await record(0)).collected.length,i+1,'the right observation saves the record once');
  if(i===0){await page.locator('[data-period="0"]').click();assert.equal(await page.locator('.pc').getAttribute('data-focus'),'0');await page.locator('[data-period="1"]').click();assert.equal((await record(0)).collected.length,1);await page.reload();assert.equal((await record(0)).collected.length,1);}
  if(i<observedSites.length-1)await page.locator('.next-site').click();
 }
 assert.equal(await page.locator('.collect').count(),0);await page.locator('.submit').click();await video(0);
 await page.reload();assert.equal((await record(0)).collected.length,observedSites.length);assert.equal(await page.locator('.concept-dialog').count(),0);checks.push('observation answer with three-step hints, duplicate input, next site and refresh');
 });await part(1,async()=>{
 // 2026-12-25: a red pencil loop marks one place on the record first, then one stamp says whether the sentence may stand on it.
 await load(1);
 for(let i=0;i<observedSites.length;i++){
  const site=evidenceSites[observedSites[i]],place=`[data-find="${findAnswers(site)[0]}"]`,stamp=`[data-answer="${site.climate?0:1}"]`;
  assert.equal(await page.locator('.check').isDisabled(),true);assert.equal(await page.locator('[data-answer]').count(),0,'the stamps come after the place is found');
  if(site.id==='cold')await page.locator('[data-bell]').click();
  if(i===0){for(const hint of [/1991년은 해 2개예요/,/네 칸을 견줘요/,/네 칸만 봐요/]){await page.locator('[data-find="0"]').click();await page.locator(place).click({force:true});assert.equal((await record(1)).found,undefined,'after a miss the right place rests too');await lookAgain(page,'click',hint);}}
  if(i===1){await page.locator(place).focus();await page.keyboard.press('Enter');}else await page.locator(place).click();
  assert.equal((await record(1)).found,true);await page.locator(stamp).waitFor();await page.waitForTimeout(650);
  if(i===0){await page.locator('[data-answer="1"]').click();assert.equal(!!(await record(1)).checked,false);assert.equal((await record(1)).round,0);await lookAgain(page,'click',/그림 아래에 적힌 글자/);await drag(stamp,'.s2-note',true);}
  else if(i===1){await page.locator(stamp).focus();await page.keyboard.press('Enter');}else await page.locator(stamp).click();
  assert.equal((await record(1)).checked,true);assert.equal((await record(1)).round,i,'answer feedback stays until deliberate next');
  if(i===1)assert.equal(await page.locator('.check').evaluate(e=>e===document.activeElement),true,'keyboard focus follows the completed answer');
  await page.locator('.check').click();
 }
 await sideBySide();
 await video(1);assert.equal((await record(1)).answers.length,observedSites.length);await page.locator('.continue-activity').click();assert.equal(new URL(page.url()).hash,'#map','a finished chapter returns to the map to show the restored building (e83c991)');checks.push('instant judgment, wrong answer, keyboard/touch and chapter end back to the map');
 });await part(2,async()=>{
 await load(2);
 for(const [i,scene] of scannedScenes.entries()){
  assert.equal((await record(2)).open??0,scene);
  // The drone looks for what the question asks: another thing is only talked about; the light held still over the right one scans it.
  await page.locator('[data-spot="0"]').waitFor();
  if(i===0){const other=SCANS[scene].places.findIndex(p=>!p.ok);await page.locator(`[data-spot="${other}"]`).click();await page.locator('.s3-word:not([hidden])').waitFor();assert.equal((await record(2)).spotted?.length??0,0);}
  if(i===1){const box=await page.locator('[data-spot="0"]').boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2,{steps:8});}
  else if(i===2){await page.locator('[data-spot="0"]').focus();await page.keyboard.press('Enter');}
  else await page.locator('[data-spot="0"]').click();
  await page.locator('[data-resource]').first().waitFor();assert.deepEqual((await record(2)).spotted,scannedScenes.slice(0,i+1));await page.waitForTimeout(650);
  if(i===0){await page.reload();await page.locator('[data-resource="1"]').click();assert.equal((await record(2)).collected.length,0);await lookAgain(page);await drag('.s3-drone','[data-resource="0"]');}
  // On a tablet the tag stands above the car it tells to look at: only the empty corner of the drone's box reaches that place.
  if(i===1){await page.setViewportSize({width:1024,height:768});await page.waitForTimeout(400);await page.locator('[data-resource="3"]').click();await page.waitForTimeout(1500);assert.equal(await page.locator('.look-tag.look-in').count(),0,'the tag lies on the car');await lookAgain(page);await page.setViewportSize({width:1280,height:800});await page.waitForTimeout(400);}
  // The drone flies over the light on its way to a wrong capsule and back. A press there at that moment is for the light: asked by place, since click() would wait until the drone is gone.
  if(i===2){await page.locator('[data-resource="0"]').click();const r=await page.locator('.s3-again > .look-over').boundingBox();await page.waitForTimeout(400);await page.mouse.click(r.x+r.width/2,r.y+r.height/2);await page.locator('.s3-again > .look-over').waitFor({state:'detached',timeout:400});await page.locator('.st-shut').waitFor({state:'detached'});}
  if(i>0)await page.locator(`[data-resource="${humanSites[scene].answer}"]`).click();
  assert.equal((await record(2)).collected.length,i+1);if(i<scannedScenes.length-1)await page.locator('.next-site').click();
 }
 await page.locator('.submit').click();await video(2);checks.push('resource investigation follows remaining sites with immediate feedback');
 });await part(3,async()=>{
 await load(3,{round:3,links:[]});await page.locator('[data-link="1"]').click();assert.equal(!!(await record(3)).checked,false);/* 2026-12-26: a trip to the map does not open the planks */assert.equal(await page.locator('[data-voice="retry-3"]').count(),0,'the hint and its voice wait for the look');await page.evaluate(()=>{location.hash='#map';});await page.locator('#map-viewport').waitFor();await page.evaluate(()=>{location.hash='#activity/3';});await lookAgain(page,'click',/둘 다 이어 주는/);await page.locator('[data-voice="retry-3"]').waitFor();await drag('[data-link="0"]','.s4-gap');assert.equal((await record(3)).checked,true);await page.locator('.check').click();await video(3);
 });await part(4,async()=>{
 await load(4);assert.equal(await page.locator('.water-level').count(),0);
 for(let i=0;i<experimentLevels.length;i++){
  assert.equal(await page.locator('.run').isDisabled(),true);await page.locator(`[data-predict="${i===0?'school':'beach'}"]`).click();await page.locator('.run').click();
  assert.equal((await record(4)).ran,true);assert.equal((await record(4)).level,experimentLevels[i]);assert.equal(await page.locator('[data-reflect]').count(),0);
  if(i===0){await page.screenshot({path:out+'/water-result.png'});await page.reload();assert.equal((await record(4)).ran,true);}
  // The next button opens when the water is still, and waits a moment for the result to be read.
  await page.locator('.next:not(:disabled)').waitFor();await page.waitForTimeout(650);await page.locator('.next').click({force:true});assert.equal((await record(4)).ran,true,'the lands that came out otherwise are looked at first');await lookAgain(page);await page.locator('.next').click();
 }
 await video(4);assert.deepEqual((await record(4)).trials.map(t=>t.level),experimentLevels);assert.deepEqual((await record(4)).trials[0].prediction,['school']);checks.push('three preset experiments preserve predictions and result reading across refresh');
 });await part(5,async()=>{
 await load(5,{round:3,chains:[],order:[]});await page.locator('[data-part="2"]').click();assert.deepEqual((await record(5)).order,[2]);await page.locator('[data-remove="0"]').click();assert.deepEqual((await record(5)).order,[]);await drag('[data-part="1"]','[data-remove="0"]',true,true);assert.deepEqual((await record(5)).order,[]);await drag('[data-part="1"]','[data-remove="0"]',true);await drag('[data-part="0"]','[data-remove="1"]',true);await drag('[data-part="2"]','[data-remove="2"]',true);assert.equal(!!(await record(5)).checked,false);await page.locator('.s6-show').waitFor();await page.locator('.s6-desk').waitFor();await lookAgain(page);await drag('[data-remove="1"] .s6-film','[data-remove="0"]',true);assert.deepEqual((await record(5)).order,[0,1,2]);assert.equal((await record(5)).checked,true);await page.locator('.check').click();await video(5);checks.push('touch cancellation, wrong order and instant completion after reorder');
 });await part(6,async()=>{
 await load(6,{round:4,choices:[0,0,0,0,0,0]});await settle();await drag('.s7-hero','.s7-zone[data-to="2"]',true);assert.equal((await record(6)).picked,2,'the squirrel is carried to a place');await page.locator('.s7-ouch').waitFor();assert.equal(await page.locator('.next').isDisabled(),true);await lookAgain(page);await page.locator('[data-choice="1"]').click();assert.equal((await record(6)).round,4,'safe alternatives remain explorable');await page.locator('.next:enabled').waitFor();assert.equal(await page.locator('.st-shut').count(),0);assert.match(await page.locator('.activity-feedback').innerText(),/지구에 주는 부담이 커져요/);await page.locator('[data-choice="0"]').click();await page.locator('.next').click();await video(6);assert.equal((await record(6)).choices[6],0,'the answer is kept at the scene\'s own place');checks.push('unsafe choices blocked and shuffled choices retain semantic records');
 });await part(7,async()=>{
 await load(7,{round:3,comparisons:[]},{6:{done:true,workComplete:true,choices:Array(10).fill(1)}});await page.waitForTimeout(650);await page.getByRole('button',{name:'A의 선택',exact:true}).click();await page.locator('[data-pin]').click();await page.locator('.s8-result').first().waitFor();assert.equal(!!(await record(7)).checked,false);await lookAgain(page);await page.locator('[data-voice="retry-7"]').waitFor();await page.getByRole('button',{name:'B의 선택',exact:true}).click();await page.locator('[data-pin]').click();await page.locator('.s8-result').first().waitFor();assert.equal((await record(7)).checked,true);await page.locator('.check').click();await page.locator('[data-practice="1"]').click({force:true});assert.equal(await page.locator('.submit').isDisabled(),true,'a pledge needs its reason');await page.locator('[data-reason="electricity"]').click();assert.equal((await record(7)).practiceReason,'electricity');await page.locator('.pledge-card').waitFor();await page.locator('[data-practice="3"]').click({force:true});assert.equal((await record(7)).practiceReason,undefined,'another action asks for its own reason');await page.locator('[data-reason="things"]').click();await page.locator('.pledge-card').waitFor();await page.locator('.submit').click();await video(7);checks.push('the balance tips by the record, a wrong pan can be tried again, and the pledge keeps one reason');
 });const good=['shade','pond','shade','pond','trees','trees'];await part(8,async()=>{
 // 2026-12-26: a plan that leaves much heat or rain on a plot is looked at once before it is kept; the good one below is kept at once.
 await load(8,{plan:Array(6).fill('trees')});await page.locator('.submit').click();assert.equal((await record(8)).done,undefined);await lookAgain(page);await page.locator('.submit').click();await video(8);
 await load(8);await page.locator('[data-tool="pond"]').click();await page.locator('[data-district="0"]').click();assert.equal((await record(8)).plan[0],'pond');const version=(await record(8)).version;await page.waitForTimeout(500);/* two quick taps on a plot count as one */await page.locator('[data-district="0"]').click();assert.ok((await record(8)).version>version);assert.equal((await record(8)).plan[0],null,'tapping the same facility again takes it out');assert.equal(await page.locator('[data-tool="erase"]').count(),0);
 for(let i=0;i<6;i++)await drag(`[data-tool="${good[i]}"]`,`[data-district="${i}"]`,i===0);
 assert.deepEqual((await record(8)).plan,good);await page.locator('[data-tool="refuge"]').click();await page.locator('[data-district="0"]').click();assert.equal((await record(8)).plan[0],'refuge');await page.locator('[data-district="1"]').dblclick();assert.equal((await record(8)).plan[1],'pond','over-budget replacement leaves the original facility, a double tap too');
 // 2026-12-25: too few bricks: every facility says that a tap takes it out, and it does. The chosen one stays in the hand.
 assert.equal(await page.locator('.isl-out').count(),6);assert.equal(await page.locator('.st-board h2').innerText(),'무엇을 뺄까요?');await page.waitForTimeout(500);await page.locator('[data-district="1"]').click();{const r=await record(8);assert.deepEqual([r.plan[1],r.tool,await page.locator('.isl-out').count()],[null,'refuge',0]);}await page.locator('[data-tool="pond"]').click();await page.locator('[data-district="1"]').click();assert.equal((await record(8)).plan[1],'pond');await page.locator('[data-tool="shade"]').click();await page.locator('[data-district="0"]').click();
 await page.locator('[data-tool="trees"]').click();await page.locator('[data-district="4"]').click();await page.locator('[data-district="5"]').click();assert.deepEqual((await record(8)).plan.slice(4),[null,null]);assert.equal(await page.locator('.submit').isDisabled(),true);await drag('[data-tool="trees"]','[data-district="4"]',true);assert.equal((await record(8)).tool,'trees');await page.locator('[data-district="5"]').click();assert.deepEqual((await record(8)).plan,good);await page.screenshot({path:out+'/city-placed.png'});await page.locator('.submit').click();await video(8);checks.push('continuous placement, tap-again removal, drag placement, budget and a way out of it');
 });await part(9,async()=>{
 // 2026-12-25: while bricks are short the beaver stands on no plot, so any of them takes a cheaper plan, not only the one that was just tried.
 {const S=Array(6).fill('shade');await load(9,{phase:2,sourcePlan:S,baseline:S,plan:['refuge','refuge','refuge','shade','shade','shade'],before:{heat:{}},after:{}},{8:{done:true,workComplete:true,plan:S}});await page.locator('[data-district="3"]').click();await page.locator('[data-tool="refuge"]').click();assert.equal(await page.locator('.isl-out').count(),6);await drag('[data-tool="ground"]','[data-district="1"]',true);const r=await record(9);assert.deepEqual([r.plan[1],r.selected,await page.locator('.isl-out').count(),await page.locator('.isl-at').count()],['ground',1,0,1]);}
 await load(9,{}, {8:{done:true,workComplete:true,plan:Array(6).fill('shade')}});await page.locator('.run').click();assert.deepEqual(Object.keys((await record(9)).before).sort(),['heat','rain'],'one test runs both hazards');assert.equal((await record(9)).phase,0);await page.locator('.run').click();assert.equal((await record(9)).phase,2);
 await page.waitForTimeout(550);/* two quick taps on the same place count as one */await page.locator('.retest').click();assert.deepEqual(Object.keys((await record(9)).after).sort(),['heat','rain']);assert.equal((await record(9)).phase,4);await page.locator('.run').click();assert.equal((await record(9)).phase,2,'unsuitable plan returns to editing');assert.equal(!!(await record(9)).verified,false);
 // 2026-12-25: a plan without a plot only asks for one; the beaver is dragged or sent by a tap, then the plan is built where it stands: a plan carried anywhere else goes home, so this is not activity 9 again.
 await page.locator('[data-tool="pond"]').click();assert.deepEqual((await record(9)).plan,Array(6).fill('shade'));assert.match(await page.locator('.activity-feedback').innerText(),/비버를 고칠 땅으로 먼저 보내요/);
 await drag('[data-tool="pond"]','[data-district="1"]');assert.deepEqual((await record(9)).plan,Array(6).fill('shade'));assert.match(await page.locator('.activity-feedback').innerText(),/비버를 고칠 땅으로 먼저 보내요/);
 await drag('.isl-beaver','[data-district="1"]');assert.equal((await record(9)).selected,1);assert.equal(await page.locator('.isl-at').count(),1);
 // Once it is carried, only the beaver's plot is lit; let go anywhere else, it goes home and the screen says why.
 {const b=await page.locator('[data-tool="pond"] .isl-pic').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2,lit=()=>page.evaluate(()=>[[...document.querySelectorAll('.isl-plot.st-open')].map(p=>p.dataset.district).join(),getComputedStyle(document.querySelector('.st-art'),'::after').content!=='none']);await settle();await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y-24,{steps:4});assert.deepEqual(await lit(),['1',true]);await page.mouse.up();assert.deepEqual(await lit(),['',false]);}
 await page.locator('[data-district="1"]').click();await drag('[data-tool="pond"]','[data-district="2"]');assert.deepEqual([(await record(9)).plan,(await record(9)).selected],[Array(6).fill('shade'),1]);assert.match(await page.locator('.activity-feedback').innerText(),/비버가 있는 땅에 놓아요/);assert.equal(await page.locator('.st-board h2').innerText(),'다른 땅은 비버를 옮겨요');await drag('[data-tool="pond"]','[data-district="1"]',true);assert.equal((await record(9)).plan[1],'pond');
 await page.locator('[data-district="3"]').focus();await page.keyboard.press('Enter');await page.locator('[data-tool="pond"]').focus();await page.keyboard.press('Enter');assert.equal((await record(9)).plan[3],'pond');
 for(const i of [4,5]){await page.locator(`[data-district="${i}"]`).click();await page.locator(`[data-tool="${good[i]}"]`).click();}assert.deepEqual((await record(9)).plan,good);
 await page.locator('.retest').click();assert.ok((await record(9)).after.rain);await page.reload();assert.equal((await record(9)).phase,4);await page.locator('.run').click();
 // 2026-11-30 +1: school front + shade shelter eases heat; heat still remains. Pointer for the district, keyboard for the rest.
 assert.equal((await record(9)).phase,5);assert.equal(!!(await record(9)).verified,false);assert.equal((await record(9)).note.district,0,'the district the plan eased most (ties: the first)');assert.equal(await page.locator('[data-pick^="district:"]').count(),0);
 await page.locator('[data-pick="relief:heat"]').focus();await page.keyboard.press('Enter');await page.locator('[data-pick="limit:heat"]').focus();await page.keyboard.press('Enter');
 assert.equal((await record(9)).note.firstTry,true);assert.equal(await page.locator('.submit').evaluate(e=>e===document.activeElement),true,'keyboard focus reaches the submit button');await page.locator('.submit').click();await video(9);assert.equal((await record(9)).verified,true);assert.deepEqual(Object.keys((await record(9)).after).sort(),['heat','rain']);checks.push('combined test actions preserve both hazards, failed design retry and saved retest');
 await page.locator('.continue-activity').click();assert.equal(new URL(page.url()).hash,'#map','the last chapter also returns to the map first (e83c991)');await page.evaluate(()=>{location.hash='#ending';});await newspaper();assert.equal(new URL(page.url()).hash,'#ending','earned records open the final report');assert.equal(await page.locator('.report-record.connected').count(),5);assert.equal(await page.locator('#finalize').isEnabled(),true);await page.locator('#finalize').click();await page.locator('.story-film,.certificate-dialog').first().waitFor();for(let i=0;i<4&&!(await page.locator('.certificate-dialog').count());i++)await page.locator('.story-film .story-next').click();await page.locator('.cert-paper').waitFor();await page.screenshot({path:out+'/certificate.png'});assert.equal(await page.locator('.certificate-dialog').count(),1);await sheetButtons('.certificate-dialog');await page.locator('[data-certificate-close]').click();
 await page.evaluate(()=>{location.hash='#map';});await page.locator('[data-reward-album]').first().click();await page.locator('[data-achievement]').click();await page.locator('.achievement-dialog').waitFor();await sheetButtons('.achievement-dialog');await page.locator('.achievement-dialog').getByRole('button',{name:'닫기',exact:true}).click();await page.locator('.achievement-dialog').waitFor({state:'detached'});checks.push('earned records connect without five extra clicks and issue certificate');
 });await part('preview',async()=>{
 await load(1,{round:observedSites.length-1,answers:[]},{},true);await page.locator(`[data-find="${findAnswers(evidenceSites[observedSites.at(-1)])[0]}"]`).click();await page.locator('[data-answer="0"]').waitFor();await page.waitForTimeout(650);await page.locator('[data-answer="0"]').click();await page.locator('.check').click();await sideBySide();await video(1,true);assert.notEqual((await record(1))?.done,true,'teacher preview is never saved');assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('climate-future:v1')).completed),[]);await page.locator('.continue-activity').click();assert.equal(new URL(page.url()).hash,'#facility/0');await page.goto(base+'/#ending');await page.waitForURL('**/#map');checks.push('preview completion returns to facility and never earns a certificate');
 });await part('palm',async()=>{
 // 2026-12-26: a palm lies under the stage, slips a little and stays there. It used to be the only touch that counted, and no other finger could do anything.
 const mid=async s=>{const r=await page.locator(s).first().boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2};},way=(a,b)=>Array.from({length:13},(_,i)=>({x:a.x+(b.x-a.x)*i/12,y:a.y+(b.y-a.y)*i/12})),touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 const underPalm=async(path,rest=0,look)=>{
  const r=await page.locator('.activity-feedback').boundingBox(),palm={id:1,x:r.x+r.width*.8,y:r.y+r.height/2},finger={id:2,...path[0]};
  await touch('touchStart',palm);for(let i=0;i<10;i++){palm.x+=3;palm.y--;await touch('touchMove',palm);await page.waitForTimeout(16);}
  await touch('touchStart',palm,finger);for(const p of path){Object.assign(finger,p);await touch('touchMove',palm,finger);await page.waitForTimeout(16);}
  await page.waitForTimeout(rest);await look?.();await touch('touchEnd',finger);await touch('touchEnd');await page.waitForTimeout(300);
 };
 await load(0,{open:evidenceSites.findIndex(s=>s.id==='snow'),reveal:1});await page.locator('.s1-orb.s1-live').waitFor();await settle();const sun=await mid('.s1-orb');await underPalm(way(sun,{x:sun.x+300,y:sun.y}),1200);assert.ok((await record(0)).reveal>9,'the sun is pushed');
 await load(1);await settle();const r=await page.locator(`[data-find="${findAnswers(evidenceSites[observedSites[0]])[0]}"]`).boundingBox();await underPalm(Array.from({length:21},(_,i)=>({x:r.x+r.width/2+Math.cos(i/10*Math.PI)*r.width*.55,y:r.y+r.height/2+Math.sin(i/10*Math.PI)*r.height*.55})));assert.equal((await record(1)).found,true,'the pencil draws its loop');
 await load(2);await settle();const s=await page.locator('.stage').boundingBox(),end={x:s.x+s.width*.4,y:s.y+s.height*.55};await underPalm(way({x:s.x+s.width*.7,y:end.y},end),900,async()=>{const x=await page.locator('.s3-light').evaluate(e=>e.getBoundingClientRect().x);assert.ok(Math.abs(x-end.x)<45,`the drone follows the finger, not the palm: ${x} for ${end.x}`);});
 await load(3);await settle();const plank=`[data-reason-id="${relationCases[0].choices.find(id=>gradeRelation(relationCases[0],id).accepted)}"]`;await underPalm(way(await mid(plank),await mid('.s4-gap')));assert.equal((await record(3)).checked,true,'the plank is carried to its gap');
 // A tablet sends no click once a tap has slid about 8px, nor for a second touch: the game presses the button itself, once. The wrong plank rests the answers, and the light opens them again.
 const taps=async(p,palm)=>{const finger={id:2,...p};await page.evaluate(()=>{globalThis.clicks=0;document.querySelector('.stage').addEventListener('click',()=>globalThis.clicks++);});if(palm)await touch('touchStart',palm);await touch('touchStart',...palm?[palm]:[],finger);finger.x+=palm?0:10;await touch('touchMove',...palm?[palm]:[],finger);if(palm)await touch('touchEnd',finger);await touch('touchEnd');await page.waitForTimeout(400);assert.equal(await page.evaluate(()=>globalThis.clicks),1,'pressed once');};
 await load(3);await settle();await taps(await mid(plank));await page.waitForTimeout(300);assert.equal((await record(3)).checked,true,'a tap that slides 10px still counts');
 await load(3);await settle();const [wrong]=(await Promise.all(relationCases[0].choices.filter(id=>!gradeRelation(relationCases[0],id).accepted).map(id=>mid(`[data-reason-id="${id}"]`)))).sort((a,b)=>a.y-b.y);await taps(wrong,{id:1,x:wrong.x+90,y:Math.min(page.viewportSize().height-4,wrong.y+200)});await page.locator('.look-here').waitFor();await page.waitForTimeout(900);assert.equal(await page.locator('.stage.st-shut').count(),1);
 await taps(await mid('.look-here'));await page.locator('.stage:not(.st-shut)').waitFor({timeout:4000});
 // Such a press is a hand's: like any other it waits until the result can be read.
 await load(4,{prediction:waterAffected(experimentLevels[0])});await page.locator('.run').click();const early=()=>page.evaluate(()=>new Promise(ok=>{const look=()=>{const next=document.querySelector('.next:not(:disabled)');if(!next){requestAnimationFrame(look);return;}next.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,detail:1}));ok();};look();}));
 await early();assert.equal((await record(4)).round||0,0);await page.waitForTimeout(700);await early();assert.equal((await record(4)).round,1);
 checks.push('with a palm on the glass one finger still pushes, draws, leads and carries; a tap counts under a palm and when it slides a little');
 });await part('media',async()=>{
 // Failure and reduced-motion paths are tested in isolated contexts.
 await load(0,{done:true,workComplete:true,collected:observedSites.map(n=>evidenceSites[n].id)});await page.route('**/assets/concepts/*.{webm,mp4}',r=>r.abort());await page.locator('.guide-avatar').click();await page.locator('.concept-revisit').click();await page.locator('.concept-fallback').waitFor();await page.screenshot({path:out+'/concept-fallback.png'});assert.equal(await page.locator('.concept-next').isEnabled(),true);await page.locator('.dialog-close').click();await page.unroute('**/assets/concepts/*.{webm,mp4}');checks.push('media failure poster + all captions + continue');
 // Closing the film returns to the activity with the hint closed, so the hint is opened again first.
 await page.emulateMedia({reducedMotion:'reduce'});if(!(await page.locator('.concept-revisit').isVisible()))await page.locator('.guide-avatar').click();await page.locator('.concept-revisit').click();await page.waitForFunction(()=>document.querySelector('video')?.readyState>=2);assert.equal(await page.locator('video').evaluate(v=>v.paused),true);await page.locator('.concept-play').click();await page.waitForFunction(()=>!document.querySelector('video').paused);await page.locator('.dialog-close').click();checks.push('reduced motion waits for deliberate playback');
 });
 assert.deepEqual(errors,[]);await writeFile(out+'/interactions.json',JSON.stringify({checks,errors},null,2));console.log(JSON.stringify({passed:checks.length,checks,errors},null,2));
}catch(e){console.error('Interaction failure:',e);await page.screenshot({path:out+'/interaction-failure.png',timeout:5000}).catch(err=>console.warn(err.message));console.log('State on failure',await page.evaluate(()=>localStorage.getItem('climate-future:v1')).catch(()=>null));throw e;}finally{await browser.close();}
