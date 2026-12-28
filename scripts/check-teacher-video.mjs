// Touch regression for the teacher-only panel, video controls and both activity exits.
// Run against a build served locally or supply BASE_URL. Each run has its own browser storage.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)('../.tools/node_modules/playwright-core');
const out='.tmp/teacher-video';
await mkdir(out,{recursive:true});
const base=process.env.BASE_URL||'http://127.0.0.1:5368';
const plan=['trees','pond','shade','refuge','shade','ground'];
async function run(b,width,height,reduce=false){
 const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,locale:'ko-KR',reducedMotion:reduce?'reduce':'no-preference',serviceWorkers:base.includes('127.0')?'block':'allow'});
 const p=await c.newPage(),messages=[],bad=[],errors=[];
 p.setDefaultTimeout(33000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.status()>=400&&r.status()!=416)errors.push(r.status()+r.url().slice(-38))});
 const l=s=>p.locator(s).first(),wait=s=>l(s).waitFor(),tap=s=>l(s).tap(),pause=t=>p.waitForTimeout(t);
 const snap=async name=>{await pause(160);await p.screenshot({path:out+'/'+width+'-'+name+'.jpg',quality:81})};
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('climate-future:v1')));
 const check=async (sel,name)=>{
  await pause(130);
  const issues=await p.evaluate(sel=>{
   const targets=[...document.querySelectorAll(sel)].filter(el=>el.getBoundingClientRect().width>0&&getComputedStyle(el).visibility==='visible');
   const issues=[];
   for (let i=0;i<targets.length;i++){
    const e=targets[i],r=e.getBoundingClientRect(),name=(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,16);
    if(r.width<43||r.height<43||r.top<0||r.left<0||r.bottom>innerHeight+1||r.right>innerWidth+1||e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2)issues.push([name,'bounds',Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height),e.scrollWidth,e.scrollHeight]);
    if(!e.disabled&& !e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push([name,'covered']);
    for(let j=0;j<i;j++){
     const a=targets[j].getBoundingClientRect();
     if(Math.min(r.right,a.right)-Math.max(r.left,a.left)>1&&Math.min(r.bottom,a.bottom)-Math.max(r.top,a.top)>1)issues.push([name,'overlap',targets[j].className]);
    }
   }
   return issues;
  },sel);if(issues.length)bad.push([name,issues]);
 };
 const film='.concept-dialog .concept-actions button,.concept-dialog button.dialog-close,.concept-dialog [data-science-step]';
 try{
  const seed={version:1,introSeen:true,records:{8:{plan:[...plan]}},completed:[],mapRepairs:[0,1,2,3]};
  for(let i=0;i<8;i++){seed.records[i]={done:true,workComplete:true};seed.completed.push(i)}
  await c.addInitScript(seed=>{if(!localStorage.getItem('climate-future:v1'))localStorage.setItem('climate-future:v1',JSON.stringify(seed))},seed);
  const r=await p.goto(base+'/#activity/8',{waitUntil:'domcontentloaded',timeout:60000});
  messages.push(r.status(),await p.locator('script[type=module]').first().getAttribute('src'));
  await wait('.activity-8 .submit');await p.evaluate(()=>document.fonts.ready);assert.equal(await p.locator('[data-playback],.playback-speed').count(),0);
  async function settings(){
   await tap('[data-settings]');await tap('.teacher-tools > summary');await pause(300);
   await check('.teacher-tools [data-playback],.teacher-tools select,#close-settings,#reset-progress','settings');
  }
  await settings();await snap('settings');assert.equal(await l('[data-playback]').getAttribute('aria-pressed'),'false');
  await l('.playback-speed select').selectOption('2');await tap('[data-playback]');await tap('#close-settings');await pause(170);
  assert.equal(await p.locator('.activity-page [data-playback]').count(),0);
  await tap('.submit');await wait('.concept-skip');await check(film,'start');await snap('clip');
  assert.ok((await saved()).completed.includes(8));
  if(reduce){await tap('.concept-play')}
  await wait('.concept-pause');await pause(350);await check(film,'playing');
  await tap('.concept-pause');await check(film,'paused');await tap('.concept-pause');
  await tap('.concept-skip');await wait('.activity-9 .town');await wait('[data-district="5"]');messages.push('9 skip + 10 auto');
  assert.deepEqual((await saved()).records[9].checked,{});assert.equal(await p.locator('[data-playback]').count(),0);
  await settings();assert.equal(await l('[data-playback]').getAttribute('aria-pressed'),'true');assert.equal(await l('.playback-speed select').inputValue(),'2');await tap('[data-playback]');await tap('#close-settings');
  for(const [k,i,id] of [['heat',5,'shade'],['rain',2,'ground']]){
   if(k==='rain')await tap('[data-weather="rain"]');
   await tap('[data-district="'+i+'"]');await tap('[data-tool="'+id+'"]');await tap('.retest');await wait('.compare-scene');await tap('.back-town');
  }
  await tap('.submit');await wait('.concept-skip');await check(film,'badge');await snap('badge');
  await tap('.concept-skip');await wait('.map-action');
  assert.equal((await saved()).completed.length,10);assert.ok((await saved()).records[9].workComplete);
  assert.equal(await p.locator('.concept-dialog').count(),0);messages.push('10 skip + map');
  await p.goto(base+'/#facility/4');await tap('[data-clip="8"]');await wait('.concept-skip');
  await tap('.concept-skip');await wait('[data-clip="8"]');assert.ok(p.url().endsWith('#facility/4'));messages.push('replay return');
  {
   await tap('[data-clip="9"]');await wait('.concept-skip');
   if(reduce)await tap('.concept-play');await wait('.concept-pause');
   await p.waitForFunction(()=>document.querySelector('.concept-dialog video')?.readyState>=2);
   await p.evaluate(()=>{let v=document.querySelector('.concept-dialog video');v.currentTime=v.duration-.12});
   await wait('.concept-next.next-action');await check(film,'ended');await snap('ended');await tap('.concept-play');await wait('.concept-skip');await check(film,'again');await tap('.concept-skip');messages.push('end+replay');
  }
  messages.push('pass');
 }catch(e){messages.push(String(e.stack).slice(0,360),p.url(),(await l('body').innerText()).slice(-140));await snap('error').catch(()=>{});}
 finally{console.log(JSON.stringify({width,height,messages,bad:bad.slice(0,4),errors:errors.slice(0,4)}));if(errors.length||bad.length||!messages.includes('pass'))process.exitCode=1;await c.close()}
}
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')});try{await Promise.all([run(b,1280,800),run(b,800,1280,true)]);await Promise.all([run(b,1024,768),run(b,844,390,true),run(b,390,844,true)])}finally{await b.close()}})()
