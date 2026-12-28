import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {STORIES,NEWS_ASK,storyOf} from '../src/finale-news.js';
import {evidenceSites,observedSites,humanSites,scannedScenes,relationCases,relationReasons,effectChains,dailyRounds,compareCaseIndices,experimentLevels} from '../src/activity-data.js';
import {voiceLines} from '../src/voice-lines.js';
import {recordChange} from '../src/activity-rules.js';
import {findAnswers} from '../src/stage-02-records.js';
import {SCANS} from '../src/stage-03-drone.js';
import {LIGHT_AT} from '../src/stage-08-scale.js';
import {lookAgain} from './look-again.mjs';

const require=createRequire(import.meta.url);
const {chromium}=require('../.tools/node_modules/playwright-core');
const base=(process.env.BASE_URL||'http://127.0.0.1:5357').replace(/\/$/,'');
const out='.tmp/full-journey';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),headless:true,args:['--mute-audio']});
const context=await browser.newContext({viewport:{width:1280,height:800},hasTouch:true,acceptDownloads:true});
const page=await context.newPage(),errors=[],checks=[],boundaries=[];
page.on('pageerror',error=>errors.push(error.message));
const saved=(p=page)=>p.evaluate(()=>JSON.parse(localStorage.getItem('climate-future:v1')));
let units=0;
async function capture(p,name){
 await p.screenshot({path:out+'/'+name+'.png'});
 await writeFile(out+'/'+name+'.json',JSON.stringify({url:p.url(),text:await p.locator('body').innerText(),state:await saved(p)},null,2));
}
async function inViewport(p,selector){
 const measured=await p.locator(selector).evaluate(e=>{const r=e.getBoundingClientRect(),f=document.querySelector('.activity-footer')?.getBoundingClientRect();return {shown:getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden',x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height,footer:f?.top,scroll:e.scrollHeight,client:e.clientHeight,vw:innerWidth,vh:innerHeight};});
 assert.ok(measured.shown&&measured.w>0&&measured.h>0,selector+' must be shown');
 assert.ok(measured.x>=-1&&measured.y>=-1&&measured.right<=measured.vw+1&&measured.bottom<=measured.vh+1,JSON.stringify(measured));
 if(measured.footer)assert.ok(measured.bottom<=measured.footer+1,selector+' must stay above the footer');
 return measured;
}
async function done(index){
 await page.locator('.concept-dialog').waitFor();
 const s=await saved();
 assert.deepEqual(s.completed,Array.from({length:index+1},(_,i)=>i));
 assert.equal(s.records[index].example,false);assert.equal(s.records[index].workComplete,true);assert.equal(s.adminUnlocked,false);
 await page.locator('.concept-dialog .dialog-close').tap();
 await page.locator('.continue-activity').tap();
 if(index%2===1&&index<9){
  await page.locator('.map-action').waitFor({timeout:30000});
  await page.locator('.map-action').tap();
  await page.locator(`[data-activity="${index+1}"]`).tap({timeout:90000});
  // 2026-12-02: stage 2 opens with one prediction (any choice), said back after the evidence.
if(index+1===2){await page.locator('[data-mark]').first().waitFor();assert.equal(await page.locator('.guess-done').isDisabled(),true);for(const n of scannedScenes.slice(0,2))await page.locator(`[data-mark="${n}"]`).tap();await page.locator('.guess-done').tap();assert.equal((await saved()).records[2].guess,1);}
 }
 checks.push(`activity ${index+1}: actual cumulative completion, ${units} units`);
 console.log(checks.at(-1));
}
async function voiceRegression(id){
 const button=page.locator(`[data-voice="${id}"]`);
 await button.waitFor();
 assert.equal(await button.getAttribute('aria-label'),voiceLines[id].text+' 음성 듣기');
 await page.waitForFunction(key=>document.querySelector(`[data-voice="${key}"]`)?.getAttribute('aria-pressed')==='true',id);
 const response=await page.request.get(base+'/'+voiceLines[id].target);
 assert.equal(response.status(),200);
 const local=await readFile(new URL('../'+voiceLines[id].target,import.meta.url));
 assert.equal(createHash('sha256').update(await response.body()).digest('hex'),createHash('sha256').update(local).digest('hex'));
 assert.match(voiceLines[id].target,/-v\d+\.mp3$/);
 checks.push(id+': current v2 file, matching visible line and actual playing state; human listening not performed');
}
async function touchDrag(p,from,to){
 const a=await from.boundingBox(),b=await to.boundingBox(),cdp=await p.context().newCDPSession(p);
 const x=a.x+a.width/2,y=a.y+a.height/2,X=b.x+b.width/2,Y=b.y+b.height/2;
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
 for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(X-x)*i/8,y:y+(Y-y)*i/8,id:1}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await cdp.detach();await p.waitForTimeout(450);
}
try{
 // Begin on the actual home screen with empty storage, including story, walking and facility entry.
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.locator('#start').waitFor();
 const initial=await saved();assert.deepEqual(initial.completed,[]);assert.equal(initial.introSeen,false);assert.equal(initial.adminUnlocked,false);
 await page.locator('#start').tap();await page.locator('dialog[open] .story-next').waitFor();
 for(let i=0;i<3;i++)await page.locator('dialog[open] .story-next').tap();
 await page.locator('.map-action').waitFor({timeout:30000});await page.locator('.map-action').tap();
 await page.locator('[data-activity="0"]').tap({timeout:90000});
 // 2026-12-25: the guess is drawn with suns. As many as in 1991 means "about the same".
 await page.locator('.s1-fill').waitFor();assert.equal(await page.locator('.guess-done').isDisabled(),true);await page.locator('.s1-fill').fill('2');assert.equal(await page.locator('.s1-lit').count(),4);await page.locator('.guess-done').tap();assert.equal((await saved()).records[0].guess,2);
 for(const [i,site] of observedSites.map(n=>evidenceSites[n]).entries()){
  // 2026-12-24: four tools, four games. Suns by the slider key, snow by the 나중 기간 보기 tab, scarves and a ribbon by touch.
  // Every note is kept only after the learner says what changed.
  if(i===0)await page.locator('.compare-slider').press('End');
  else await page.locator('[data-meet]').tap();
  if(i===1){
   await page.waitForTimeout(650);
   assert.equal(await page.locator('[data-period="0"]').getAttribute('aria-pressed'),'true');
   await page.locator('[data-period="1"]').tap();await page.locator('[data-pick^="see:"]').first().waitFor();
   const kept=JSON.stringify((await saved()).records[0]);assert.ok((await saved()).records[0].compared.includes(site.id));
   await page.locator('[data-period="0"]').tap();assert.equal(await page.locator('.pc').getAttribute('data-focus'),'0');assert.equal(await page.locator('[data-period="0"]').getAttribute('aria-pressed'),'true');
   await page.locator('[data-period="1"]').tap();assert.equal(await page.locator('.pc').getAttribute('data-focus'),'1');
   assert.equal(JSON.stringify((await saved()).records[0]),kept,'switching the period under the question saves nothing');
  }
  if(i===2){
   await page.locator('.s1-week').waitFor();await page.waitForTimeout(600);
   for(const [w,h] of [[844,390],[915,412],[1024,768],[1280,800],[1920,1080]]){
    await page.setViewportSize({width:w,height:h});await page.waitForTimeout(700);
    for(const part of ['.st-board h2','.s1-note .pc-badge b','[data-period="1"]','[data-friend="3"]'])await inViewport(page,part);
    assert.match(await page.locator('.pc-badge').innerText(),/가상 자료[\s\S]*상대 단계 0~8/,'badge and axis stay visible at '+w+'x'+h);
    await capture(page,`observe-${site.id}-${w}x${h}`);
   }
   await page.setViewportSize({width:1280,height:800});
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('.s1-week').waitFor();assert.equal((await saved()).records[0].collected.length,2);
   await touchDrag(page,page.locator('[data-scarf]'),page.locator('[data-friend="1"]'));await page.locator('[data-friend="2"]').tap();
  }
  if(i===3){await page.locator('.s1-tying').waitFor();await page.locator('[data-mark="3"]').tap();}
  await page.locator('[data-pick^="see:"]').first().waitFor({timeout:12000});await page.waitForTimeout(650); // answers wait a moment after the game has opened the question
  assert.equal((await saved()).records[0].collected.length,i);
  if(i===0){await page.locator('[data-pick="see:down"]').tap();assert.equal(await page.locator('.next-site').isDisabled(),true);await lookAgain(page,'tap',/하나씩 짝지어/);}
  await page.locator(`[data-pick="see:${recordChange(site)}"]`).tap();
  assert.equal((await saved()).records[0].collected.length,i+1);units++;
  if(i<observedSites.length-1)await page.locator('.next-site').tap();
 }
 await page.locator('.submit').tap();await done(0);
 for(const [i,site] of observedSites.map(n=>evidenceSites[n]).entries()){
  // 2026-12-25: a red pencil loop (or a tap) marks one place on the record, then one stamp says whether the sentence may stand on it. A miss and a refresh keep the step.
  const place=findAnswers(site)[0],feedback=page.locator('.activity-feedback');
  if(site.id==='cold'){assert.equal(await page.locator('[data-find="7"]').isVisible(),false,'the second page comes with the bell');await page.locator('[data-bell]').tap();await page.locator('[data-bell]').waitFor({state:'detached'});}
  if(i===0){await page.locator('[data-find="0"]').tap();assert.match(await feedback.innerText(),/빛나는 곳/);assert.equal((await saved()).records[1].found,undefined);
   await page.reload({waitUntil:'domcontentloaded'});}
  await page.locator(`[data-find="${place}"]`).tap();assert.equal((await saved()).records[1].found,true);
  await page.locator('[data-answer="0"]').waitFor();await page.waitForTimeout(650);
  if(site.id==='snow'){await page.locator('[data-answer="0"]').tap();assert.equal(await page.locator('.check').isDisabled(),true);await lookAgain(page,'tap',/그림 아래에 적힌 글자/);}
  if(i===0){await page.locator('[data-answer="1"]').tap();assert.equal(await page.locator('.check').isDisabled(),true);
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-answer="0"]').waitFor();await capture(page,'judge-retry-after-reload');}
  if(i===1)await touchDrag(page,page.locator('[data-answer="1"]'),page.locator('.s2-note'));
  else await page.locator(`[data-answer="${site.climate?0:1}"]`).tap();
  assert.equal((await saved()).records[1].checked,true);
  await page.locator('.check').tap();units++;
 }
 // 2026-12-22 side-by-side check: one cold snap beside a multi-year record. Wrong card first, reload, then the right one.
 {const order=(await saved()).records[1].contrast.order,right=order?0:1;
  await page.locator('.contrast-grid').waitFor();assert.equal(await page.locator('.contrast-grid .pc-badge').count(),2,'both papers say they are made-up data on one scale');assert.match(await page.locator('.contrast-grid').innerText(),/한파[\s\S]*여러 해의 기록|여러 해의 기록[\s\S]*한파/);
  await page.locator(`[data-pick="side:${1-right}"]`).tap();assert.equal(await page.locator('.submit').isDisabled(),true);assert.match(await page.locator('.activity-feedback').innerText(),/빛나는 곳/);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('.contrast-grid').waitFor();assert.equal((await saved()).records[1].contrast.order,order,'card order survives a refresh');
  for(const [w,h] of [[800,1280],[844,390],[1280,800]]){await page.setViewportSize({width:w,height:h});await page.waitForTimeout(250);for(const i of [0,1])await inViewport(page,`[data-pick="side:${i}"]`);await capture(page,`side-by-side-${w}x${h}`);}
  await page.locator(`[data-pick="side:${right}"]`).tap();const side=(await saved()).records[1].contrast;assert.equal(side.ok,true);assert.equal(side.firstTry,false);assert.equal(side.tries,2);
  assert.match(await page.locator('.activity-feedback').innerText(),/며칠 동안의 날씨/);
  await page.locator('.submit').tap();assert.equal((await saved()).records[1].contrast.done,true);}
 await done(1);
 for(const [i,scene] of scannedScenes.entries()){
  // 2026-12-24: the drone uncovers the picture and finds what the question asks for; then one capsule says what it is.
  await page.locator('[data-spot="0"]').waitFor();
  if(i===0){
   await page.locator(`[data-spot="${SCANS[scene].places.findIndex(p=>!p.ok)}"]`).tap();await page.locator('.s3-word:not([hidden])').waitFor();
   assert.equal((await saved()).records[2].spotted?.length??0,0,'another thing is only talked about');await capture(page,'drone-search');
  }
  await page.locator('[data-spot="0"]').tap();await page.locator('[data-resource]').first().waitFor();await page.waitForTimeout(650);
  if(i===0){
   await page.locator('[data-resource-id="production"]').tap();assert.equal(await page.locator('.next-site').isDisabled(),true);
   assert.match(await page.locator('.st-board').innerText(),/아끼거나 지켜야/);
   await capture(page,'classification-retry');await lookAgain(page,'tap',/한 번 더 읽어요/);
  }
  await page.locator(`[data-resource-id="${humanSites[scene].categoryId}"]`).press('Enter');units++;
  if(i<scannedScenes.length-1)await page.locator('.next-site').tap();
 }
 await page.locator('.submit').tap();await done(2);
 for(const [i,item] of relationCases.entries()){
  // 2026-12-24: the reason is the missing plank of the bridge. A wrong plank drops into the canyon and comes back.
  await page.locator('[data-link]').first().waitFor();await page.waitForTimeout(450);
  if(i===0){
   await page.locator('[data-reason-id="production-inputs"]').tap();assert.equal(await page.locator('.check').isDisabled(),true);
   await lookAgain(page,'tap',/둘 다 이어 주는/);await page.locator('[data-voice="retry-3"]').waitFor();
  }
  if(i===3){
   await page.locator(`[data-reason-id="${item.choices[1]}"]`).tap();assert.equal(await page.locator('.check').isDisabled(),true);await lookAgain(page,'tap');await page.locator('[data-voice="retry-3"]').waitFor();
   assert.equal(await page.locator('[data-voice="retry-3"]').getAttribute('aria-label'),voiceLines['retry-3'].text+' 음성 듣기');
   await page.locator('.guide-avatar').tap();await page.locator('.activity-help[open]').waitFor();await page.locator('.help-close').tap();
   await capture(page,`relation-${item.id}-clear-wrong`);
  }
  const id=item.middleId;
  if(i===3)await touchDrag(page,page.locator(`[data-reason-id="${id}"]`),page.locator('.s4-gap'));
  else await page.locator(`[data-reason-id="${id}"]`).press('Enter');
  assert.equal((await saved()).records[3].checked,true);
  await page.locator('.check:not(:disabled)').waitFor();
  assert.ok((await page.locator('.s4-gap').innerText()).includes(relationReasons[id]),'the reason lies in the bridge');
  if(i===3){await page.reload({waitUntil:'domcontentloaded'});await page.locator('.check:not(:disabled)').waitFor();assert.equal((await saved()).records[3].selectedId,id);}
  if(i===3)await capture(page,`relation-${item.id}-linked`);
  await page.locator('.check').tap();assert.equal((await saved()).records[3].links[i].middle,relationReasons[id]);units++;
 }
 await done(3);
 for(const [i,level] of experimentLevels.entries()){
  await page.locator(`[data-predict="${i===0?'school':'beach'}"]`).tap();await page.locator('.run').tap();
  // The next button opens once the water is still, and waits a moment so the result is read.
  assert.equal((await saved()).records[4].level,level);await page.locator('.next:not(:disabled)').waitFor();await page.waitForTimeout(650);
  assert.ok(await page.locator('.s5-wet').isVisible(),'the lands the water reached are marked');if(i===1)await capture(page,'water-second');await lookAgain(page,'tap');
  await page.locator('.next').tap();units++;
 }
 await done(4);
 for(const [i] of effectChains.entries()){
  if(i===0){
   for(const part of [2,1,0])await page.locator(`[data-part="${part}"]`).tap();
   // 2026-12-24: the cinema plays the learner's own order first; the verdict and its voice come after the last picture.
   assert.equal(await page.locator('.check').isDisabled(),true);await lookAgain(page,'tap');await voiceRegression('retry-5');await capture(page,'retry-5-v2');
   for(const j of [0,1,2])await page.locator(`[data-remove="${j}"]`).press('Enter');
  }
  for(const part of [0,1,2])await page.locator(`[data-part="${part}"]`).press('Enter');
  await page.locator('.check').tap();units++;
 }
 await done(5);
 for(const [i] of dailyRounds.entries()){
  if(i===0){await page.locator('[data-choice="2"]').tap();assert.equal(await page.locator('.next').isDisabled(),true);await lookAgain(page,'tap');}
  await page.locator('[data-choice="0"]').tap();await page.locator('.next').tap();units++;
 }
 await done(6);
 for(const [i] of compareCaseIndices.entries()){
  await page.locator('[data-compare]').first().waitFor();await page.waitForTimeout(650);
  const pan=side=>page.getByRole('button',{name:'AB'[side]+'의 선택',exact:true});/* 2026-12-26: the lighter pan changes places */
  if(i===0){await pan(1-LIGHT_AT[i]).tap();await page.locator('[data-pin]').tap();await page.locator('.s8-result').first().waitFor();assert.equal(await page.locator('.check').isDisabled(),true);await lookAgain(page,'tap');await voiceRegression('retry-7');await capture(page,'retry-7-v2');}
  await pan(LIGHT_AT[i]).press('Space');await page.locator('[data-pin]').tap();await page.locator('.s8-result').first().waitFor();assert.equal((await saved()).records[7].checked,true);await page.locator('.check').tap();units++;
 }
 // 2026-12-22: the pledge keeps one action and one reason. A reason that belongs to another action is not kept.
 await page.locator('[data-practice="1"]').tap({force:true});assert.equal(await page.locator('.submit').isDisabled(),true);
 await page.locator('[data-reason="food"]').tap();assert.equal((await saved()).records[7].practiceReason,undefined);await lookAgain(page,'tap',/고른 행동을 다시 읽어요/);
 await page.locator('[data-reason="electricity"]').tap();{const pledge=(await saved()).records[7];assert.equal(pledge.practiceReason,'electricity');assert.equal(pledge.practiceReasonText,'전기를 덜 써요.');}
 await page.locator('.pledge-card').waitFor();assert.match(await page.locator('.pledge-card').innerText(),/행동[\s\S]*쓰지 않는 조명 확인하기[\s\S]*까닭[\s\S]*전기를 덜 써요/);
 await page.locator('.submit').tap();await done(7);
 const plan=['trees','pond','shade','refuge','shade','ground'];
 for(const [i,id] of plan.entries()){
  await page.locator('[data-district="'+i+'"]').tap();
  if(!i){await page.locator('[data-tool="ground"]').tap();assert.equal((await saved()).records[8].plan[0],null);}
  await page.locator('[data-tool="'+id+'"]').tap();await page.locator('.compare-scene').waitFor();
  await page.locator('.back-town').tap();units++;
 }
 assert.deepEqual((await saved()).records[8].plan,plan);await page.locator('.submit').tap();await done(8);
 for(const [k,i,id] of [['heat',5,'shade'],['rain',2,'ground']]){
  await page.locator('[data-weather="'+k+'"]').tap();await page.locator('[data-district="'+i+'"]').tap();
  await page.locator('[data-tool="'+id+'"]').tap();await page.locator('.retest').waitFor();
  await page.reload({waitUntil:'domcontentloaded'});assert.equal((await saved()).records[9].checked[k],undefined);
  await page.locator('.retest').tap();await page.locator('.compare-scene').tap();await page.locator('.back-town').tap();
  assert.equal((await saved()).records[9].checked[k],id);assert.deepEqual((await saved()).records[8].plan,plan);
  boundaries.push({weather:k,addition:id});units++;
 }
 await page.locator('.submit').tap();
 await done(9);
 assert.equal(units,41);
 await page.locator('.map-action').waitFor({timeout:30000});await page.locator('.map-action').tap();await page.waitForURL(/#ending$/,{timeout:90000});
 // 2026-12-25: three wrong headlines are put right with the pictures of this learner's own records. A wrong picture and a refresh keep the headline.
 for(const [i,story] of STORIES.entries()){
  const board=page.locator('.news .st-board'),flat=s=>s.trim().replace(/\s+/g,' '),wrong=story.cards.find(c=>c.hint);await page.locator('.news-card').first().waitFor();assert.equal(flat(await board.innerText()),flat(NEWS_ASK));assert.equal(await page.locator('.news-card').count(),3);
  await page.waitForTimeout(650);await page.locator(`[data-photo="${wrong.id}"]`).tap();assert.equal(flat(await board.innerText()),flat(NEWS_ASK+' '+wrong.hint),'the question stays above the hint');assert.equal((await saved()).news||0,i,'a picture that does not fit keeps the headline');
  if(i===0){await page.reload({waitUntil:'domcontentloaded'});await page.locator('.news-card').first().waitFor();}
  await page.waitForTimeout(700);/* the last card is up after 0.66 s */
  for(const [w,h] of [[1024,768],[1180,820],[915,412],[800,1280],[1280,800]]){await page.setViewportSize({width:w,height:h});await page.waitForTimeout(250);for(const c of story.cards)await inViewport(page,`[data-photo="${c.id}"]`);await capture(page,`news-${i+1}-${w}x${h}`);}
  if(i)await lookAgain(page,'tap');/* a refresh has opened the first one */
  const right=page.locator(`[data-photo="${story.right}"]`);if(i===1)await touchDrag(page,right,page.locator('.news-frame'));else await right.tap();
  await page.locator('.news-next').waitFor();assert.equal((await saved()).news,i+1);assert.equal(await page.locator('.news-title').innerText(),story.title);assert.equal(await page.locator('.news-line').innerText(),storyOf(i,await saved()).line);
  await page.waitForTimeout(650);await capture(page,`news-${i+1}-fixed`);await page.locator('.news-next').tap();
 }
 await page.locator('.news-done').waitFor();assert.deepEqual(await page.locator('.news-article > h3').allInnerTexts(),STORIES.map(s=>s.title));await page.waitForTimeout(1300);await capture(page,'news-front');
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('.ending-screen').waitFor();assert.equal((await saved()).finalized,false,'the certificate still waits for its own button');
 await page.locator('#finalize').tap();await page.locator('.story-film,.certificate-dialog').first().waitFor();
 for(let i=0;i<4&&!(await page.locator('.certificate-dialog').count());i++)await page.locator('.story-film .story-next').tap();
 await page.locator('.cert-paper').waitFor();await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(1000);
 assert.equal((await saved()).finalized,true);assert.equal(await page.locator('.cert-paper input').count(),0);
 assert.match(await page.locator('.cert-practice').innerText(),/쓰지 않는 조명 확인하기/);
 const downloaded=page.waitForEvent('download');await page.locator('#download-certificate').tap();const file=await downloaded;
 assert.match(file.suggestedFilename(),/인증서\.png$/);await file.saveAs(out+'/certificate-download.png');
 const png=await readFile(out+'/certificate-download.png');assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(png.readUInt32BE(16),2400);assert.equal(png.readUInt32BE(20),1697);
 await page.pdf({path:out+'/certificate.pdf',preferCSSPageSize:true,printBackground:true});
 const pdf=await readFile(out+'/certificate.pdf');assert.ok(pdf.subarray(0,5).equals(Buffer.from('%PDF-')));assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,1);
 await capture(page,'certificate-screen');
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('#finalize').waitFor();
 assert.equal((await saved()).completed.length,10);assert.equal((await saved()).finalized,true);
 await page.locator('[data-settings]').tap();await page.locator('#get-certificate').tap();await page.locator('.cert-paper').waitFor();await page.waitForTimeout(900);
 await capture(page,'certificate-settings-reentry');
 const final=await saved();assert.ok(Object.values(final.records).every(record=>record.done&&record.workComplete&&!record.example));assert.equal(final.adminUnlocked,false);
 assert.deepEqual(errors,[]);
 await writeFile(out+'/result.json',JSON.stringify({units,checks,boundaries,certificate:true,certificatePng:{bytes:png.length,width:2400,height:1697},certificatePdf:{bytes:pdf.length,pages:1,headlessPrintCss:true,nativeSafariPrint:false},reload:true,errors,state:final},null,2));
 console.log('PASS: empty student save → 41 actual units → ending → PNG/PDF; weather checks on earned town; no teacher unlock or injected completion');
}catch(error){
 await capture(page,'failure').catch(()=>{});await writeFile(out+'/failure.json',JSON.stringify({units,checks,boundaries,errors,state:await saved().catch(()=>null),error:String(error)},null,2));throw error;
}finally{await browser.close();}
