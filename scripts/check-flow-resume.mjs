import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {freshState} from '../src/state.js';
import {relationCases,effectChains,dailyCases,dailyRounds,compareCaseIndices} from '../src/activity-data.js';
import {LIGHT_AT} from '../src/stage-08-scale.js';
import {lookAgain} from './look-again.mjs';

const require=createRequire(import.meta.url);
let chromium;try{({chromium}=require('playwright-core'));}catch{({chromium}=require('../.tools/node_modules/playwright-core'));}
const out='.tmp/experience-check';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),headless:true,args:['--no-sandbox'],env:{...process.env,TEMP:process.cwd()+'/.tmp',TMP:process.cwd()+'/.tmp'}});
const page=await browser.newPage({viewport:{width:1280,height:800},serviceWorkers:'block',reducedMotion:'reduce'/* what is saved, not the shows */}),errors=[],checks=[];
page.on('pageerror',e=>errors.push(e.message));
const base=process.env.BASE_URL||'http://localhost:4175';
let fixture=null;
await page.route(base+'/',async route=>{
 const response=await route.fetch();let html=await response.text();
 if(fixture){const s=fixture;fixture=null;html=html.replace('<head>',`<head><script>localStorage.setItem('climate-future:v1',${JSON.stringify(JSON.stringify(s))});</script>`);}
 await route.fulfill({response,body:html});
});
async function load(index,record={},extra={}){
 console.log('Checking resume/full flow '+index);
 const s=freshState();s.adminUnlocked=true;s.introSeen=true;
 for(let i=0;i<index;i++){s.records[i]={done:true,workComplete:true,example:false};s.completed.push(i);}
 s.records[index]={...([0,2].includes(index)&&!('guess' in record)?{guess:0}:{}),...record};Object.assign(s.records,extra);
 await page.goto('about:blank');fixture=s;await page.goto(base+'/#activity/'+index);
 await page.locator('.guide-avatar').waitFor();await page.evaluate(()=>document.fonts.ready);
}
const record=async index=>page.evaluate(index=>JSON.parse(localStorage.getItem('climate-future:v1')).records[index],index);
async function completed(index){
 // Completion must already be durable; media loading is covered separately.
 await page.locator('.concept-dialog').waitFor();
 const saved=await record(index);assert.equal(saved.done,true);assert.equal(saved.workComplete,true);assert.equal(saved.example,false);
 assert.equal(await page.evaluate(index=>JSON.parse(localStorage.getItem('climate-future:v1')).completed.includes(index),index),true);
 await page.locator('.concept-dialog .dialog-close').click();await page.locator('.continue-activity').waitFor();
 return saved;
}

try{
 await load(0,{open:0,compared:['summer'],collected:[],reveal:100});
 assert.deepEqual((await record(0)).collected,[],'a compared record waits for the learner\'s own observation');
 await page.locator('[data-pick="see:up"]').click();
 assert.deepEqual((await record(0)).collected,['summer']);
 assert.equal(await page.locator('.next-site').isEnabled(),true);
 await page.locator('.next-site').click();
 assert.equal(await page.locator('[data-meet]').evaluate(el=>el===document.activeElement),true,'the next tool takes the focus');
 await page.keyboard.press('Enter');await page.locator('.compare-slider').focus();await page.keyboard.press('End');
 assert.equal(await page.locator('[data-pick="see:up"]').evaluate(el=>el===document.activeElement),true,'keyboard comparison hands focus to the observation answers');
 await page.waitForTimeout(650);await page.locator('[data-pick="see:few"]').focus();await page.keyboard.press('Enter'); // the answers wait a moment after they come up
 assert.deepEqual((await record(0)).collected,['summer','snow']);
 assert.equal(await page.locator('.next-site').evaluate(el=>el===document.activeElement),true,'the answered record hands focus to the next site');
 checks.push('legacy compared evidence asks for the observation and keyboard focus follows it');

 await load(5,{round:0,chains:[],order:[0,1,2],checked:false});
 assert.equal((await record(5)).checked,true,'old complete order is recognized without another check');
 assert.equal(await page.locator('.check').isEnabled(),true);await page.locator('.check').click();
 assert.equal((await record(5)).round,1);assert.equal((await record(5)).chains.length,1);
 checks.push('legacy completed order resumes at the next round');

 const good=['shade','pond','shade','pond','trees','trees'];
 // 2026-12-18: a save left between the old heat and rain tests opens the one combined result.
 await load(9,{phase:1,sourcePlan:good,baseline:good,plan:good,before:{heat:{}},after:{}},{8:{done:true,workComplete:true,example:false,plan:good}});
 assert.equal((await record(9)).phase,0);assert.deepEqual(Object.keys((await record(9)).before).sort(),['heat','rain']);
 assert.equal(await page.locator('.run').textContent(),'설계 고치기 →');
 await page.locator('.run').click();assert.equal((await record(9)).phase,2);
 await load(9,{phase:3,sourcePlan:good,baseline:good,plan:good,before:{heat:{}},after:{heat:{}}},{8:{done:true,workComplete:true,example:false,plan:good}});
 assert.equal((await record(9)).phase,4);assert.deepEqual(Object.keys((await record(9)).after).sort(),['heat','rain']);
 checks.push('legacy half-finished tests open the combined result and keep both hazards');

 await load(3);
 for(let round=0;round<relationCases.length;round++){
  assert.equal((await record(3)).round??0,round);await page.waitForTimeout(450);await page.locator('[data-link="0"]').click();
  assert.equal((await record(3)).checked,true);await page.locator('.check').click();
  assert.equal((await record(3)).links.length,round+1);
 }
 const links=await completed(3);
 assert.deepEqual(links.links,relationCases.map(({site,middle,end})=>({site,middle,end})));
 checks.push('all four relationship rounds save the selected semantic links and complete');

 await load(5);
 for(let round=0;round<effectChains.length;round++){
  assert.equal((await record(5)).round??0,round);
  for(const part of [0,1,2])await page.locator(`[data-part="${part}"]`).click();
  assert.equal((await record(5)).checked,true);await page.locator('.check').click();
  assert.equal((await record(5)).chains.length,round+1);
 }
 const chains=await completed(5);
 assert.deepEqual(chains.chains,effectChains.map(({source,kind,parts})=>({source,kind,parts})));
 checks.push('all four impact chains complete and retain their source, kind and order');

 // Each answer is kept at its scene's own place in the full list, so the comparison room reads the same scene.
 const choices=dailyCases.map((_,i)=>i%2);
 await load(6);
 for(let round=0;round<dailyRounds.length;round++){
  assert.equal((await record(6)).round??0,round);await page.locator(`[data-choice="${choices[dailyRounds[round]]}"]`).click();
  await page.locator('.next:not(:disabled)').waitFor(); // it opens when the squirrel has arrived
  if(choices[dailyRounds[round]])await lookAgain(page); // what a wasteful choice adds is pressed first
  await page.locator('.next').click();
  assert.equal((await record(6)).choices[dailyRounds[round]],choices[dailyRounds[round]]);
 }
 const daily=await completed(6);assert.deepEqual(dailyRounds.map(i=>daily.choices[i]),dailyRounds.map(i=>choices[i]));
 checks.push('all five daily scenes preserve safe choice identities despite shuffled display');

 await load(7,{}, {6:daily});
 for(let round=0;round<compareCaseIndices.length;round++){
  assert.equal((await record(7)).round??0,round);
  const chosen='AB'[LIGHT_AT[round]]+'의 선택'; // 2026-12-26: the lighter pan changes places whatever was done in activity 7
  if(!round)for(const kind of ['smoke','smoke','crate','crate'])await page.locator(`[data-load="${kind}"]`).click(); // the first pans are loaded by hand
  await page.locator('[data-compare]').first().waitFor();await page.waitForTimeout(650);
  await page.getByRole('button',{name:chosen,exact:true}).click();assert.equal((await record(7)).checked,true);
  await page.locator('.check').click();assert.equal((await record(7)).comparisons.length,round+1);
 }
 const practice=page.locator('[data-practice="2"]'),practiceText=await practice.textContent();
 await practice.click({force:true});assert.equal(await page.locator('.submit').isDisabled(),true);await page.locator('[data-reason="food"]').click();await page.locator('.submit').click();
 const comparisons=await completed(7);
 assert.deepEqual(comparisons.comparisons,compareCaseIndices.map(caseIndex=>({caseIndex,baseline:choices[caseIndex],alternative:1-choices[caseIndex],better:0})));
 assert.equal(comparisons.practice,2);assert.equal(comparisons.practiceText,practiceText);assert.equal(comparisons.practiceReason,'food');assert.equal(comparisons.practiceReasonText,'버리는 음식이 줄어요.');
 checks.push('all four comparisons reuse actual daily records and finish with a saved practice');

 assert.deepEqual(errors,[]);
 await writeFile(out+'/flow-resume.json',JSON.stringify({checks,errors},null,2));
 console.log(JSON.stringify({passed:checks.length,checks,errors},null,2));
}catch(error){
 await page.screenshot({path:out+'/flow-resume-failure.png'});
 console.log('State on failure',await page.evaluate(()=>localStorage.getItem('climate-future:v1')));
 throw error;
}finally{await browser.close();}
