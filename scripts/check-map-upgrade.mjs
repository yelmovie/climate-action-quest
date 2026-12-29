// Map upgrade check (2026-11-30): place dots, weather + climate band, future-city props, villains, workbench.
// Three saves (fresh, mid, finished), three screen sizes, reduced motion; console errors and 4xx/5xx responses fail.
// Run against a server: BASE_URL=http://127.0.0.1:5357 node scripts/check-map-upgrade.mjs
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {world,nodePoint} from '../src/world.js';
import {stages} from '../src/state.js';
import {encounterStage} from '../src/map-encounter-theme.js';
const {chromium}=createRequire(import.meta.url)('../.tools/node_modules/playwright-core');
const base=(process.env.BASE_URL||'http://127.0.0.1:5357').replace(/\/$/,''),out='.tmp/map-upgrade-20261130/check';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--mute-audio']});
const problems=[],requested=new Set();
const done=n=>Object.fromEntries(Array.from({length:n},(_,i)=>[i,{done:true}]));
const saves={
 fresh:{version:1,introSeen:true,route:'map',position:{x:500,y:603}},
 mid:{version:1,introSeen:true,route:'map',completed:[0,1,2,3],records:done(4),mapHits:{1:2},position:{x:500,y:603}},
 finished:{version:1,introSeen:true,route:'map',completed:[0,1,2,3,4,5,6,7,8,9],records:done(10),finalized:true,finalizedAt:1,mapHits:{0:3,1:3,2:3,3:3,4:3},position:{x:500,y:603}},
};
// Within attack range on the first road from a stage's door.
const villainSpot=(id=0)=>{const b=world.buildings.find(b=>b.stage===id),anchor=nodePoint(b.node),n=world.edges.find(e=>e.includes(b.node)).find(i=>i!==b.node),q=nodePoint(n),d=Math.hypot(q.x-anchor.x,q.y-anchor.y);
 return {x:anchor.x+(q.x-anchor.x)*Math.min(1,72/d)+12,y:anchor.y+(q.y-anchor.y)*Math.min(1,72/d)};};
async function open(save,{width=1280,height=800,reduced=false,shot}={}){
 const context=await browser.newContext({viewport:{width,height},hasTouch:true,reducedMotion:reduced?'reduce':'no-preference'});
 const page=await context.newPage();
 page.on('pageerror',e=>problems.push('pageerror '+e.message));
 page.on('console',m=>{if(m.type()==='error')problems.push('console '+m.text());});
 page.on('response',r=>{requested.add(new URL(r.url()).pathname.replace(/^\/app-[a-f0-9]{12}\//,'/src/'));if(r.status()>=400)problems.push(r.status()+' '+r.url());});
 await page.addInitScript(s=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('climate-future:v1',JSON.stringify(s));sessionStorage.setItem('seeded','1');}},save);
 await page.goto(base+'/#map');await page.locator('.map-node').first().waitFor({timeout:30000});await page.waitForTimeout(900);
 if(shot)await page.screenshot({path:`${out}/${shot}.png`});
 return {page,context};
}
// 2026-12-24: the beaten villain says goodbye in view, head down, for as long as the line is on screen, and the card comes after it.
// It used to vanish after 0.66 s (the line then hung over the child's head), and with the sound off the card covered the line after 0.76 s.
const watchGoodbye=page=>page.evaluate(()=>{const from=performance.now(),seen=window.goodbye=[];(function look(){
 const say=[...document.querySelectorAll('.map-encounter-foe:not([hidden]) .map-encounter-say:not([hidden])')].find(e=>e.textContent.startsWith('내가 졌어!')),body=say?.parentElement.querySelector('.map-encounter-body');
 if(body){const s=getComputedStyle(body);seen.push({at:performance.now()-from,text:say.textContent,body:s.visibility!=='hidden'&&Number(s.opacity)>.6&&body.getBoundingClientRect().height>25});}
 if(!document.querySelector('.rc-take')&&performance.now()-from<20000)requestAnimationFrame(look);
})();});
const goodbye=async(page,label)=>{const seen=await page.evaluate(()=>window.goodbye);assert.ok(seen.length,label+': the villain left without a goodbye');
 assert.deepEqual(seen.filter(s=>!s.body).length,0,label+': the goodbye goes on without the villain');
 const time=seen.at(-1).at-seen[0].at;assert.ok(time>=seen[0].text.length*100,`${label}: ${seen[0].text.length} letters shown for ${Math.round(time)} ms`);};
// Every input should save one hit and show the matching line directly on the map.
async function fight(page,id,input){
 const stage=stages[id],foe=encounterStage(id,id,stage.name,{x:0,y:0});
 const attack=page.locator('[data-map-attack-dock]:not([hidden])');
 const bubble=page.locator(`[data-encounter="${id}"] .map-encounter-say`);
 for(const [i,line] of [...foe.hit,foe.finish].entries()){
  await attack.waitFor({timeout:10000});
  assert.equal(await attack.getAttribute('aria-label'),`${stage.name}의 악당 공격, ${3-i}번 남음`);
  if(i===2)await watchGoodbye(page);
  await input(attack,i);
  assert.equal(await page.locator('dialog[open],.map-encounter-quiz').count(),0,stage.name);
  assert.equal(await bubble.isVisible(),true,stage.name);
  assert.equal(await bubble.textContent(),line,stage.name);
  assert.equal(await page.evaluate(i=>JSON.parse(localStorage.getItem('climate-future:v1')).mapHits[i],id),i+1,stage.name);
  if(i<2)await page.waitForTimeout(450); // Hit cooldown is 380 ms.
 }
 assert.equal(await attack.count(),0,stage.name);
 assert.equal(await page.locator('[data-map-hand]').getAttribute('aria-pressed'),'false',stage.name+': last tap toggled the hand tool');
}
const states=page=>page.locator('.map-node').evaluateAll(d=>d.map(e=>e.dataset.state));
// The board stays on screen and nothing visible sits on top of anything else (HUD, signs, speech, tools).
async function layout(page,label){
 const r=await page.evaluate(()=>{const seen=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>2&&r.height>2&&c.visibility!=='hidden'&&c.display!=='none'&&!e.closest('[hidden]')&&[e,...(function*(){for(let n=e.parentElement;n;n=n.parentElement)yield n;})()].every(n=>getComputedStyle(n).opacity!=='0');};
  const boxes=[];for(const [kind,selector] of [['board','.climate-board:not([data-folded]) .board-face,.climate-board .board-tag'],['zone','.screen-hud .hud-left,.screen-hud .hud-right'],['hud','.screen-hud button,.screen-hud .rc-slots,.screen-hud [class*=slot]'],['tool','.map-bottom button,.map-repair summary,[data-map-attack-dock]'],['sign','.map-label'],['speech','.map-encounter-say,.map-encounter-clear'],['meter','.map-encounter-foe:not([hidden]) .map-encounter-meter']])for(const e of document.querySelectorAll(selector))if(seen(e)){const b=e.getBoundingClientRect();boxes.push({kind,name:(e.getAttribute('aria-label')||e.textContent||e.className).trim().slice(0,18),l:b.left,t:b.top,r:b.right,b:b.bottom});}
  const hits=[];for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];if(a.kind===b.kind&&a.kind!=='sign'&&a.kind!=='speech')continue;if((a.kind==='zone')!==(b.kind==='zone')&&a.kind!=='meter'&&b.kind!=='meter')continue;const w=Math.min(a.r,b.r)-Math.max(a.l,b.l),h=Math.min(a.b,b.b)-Math.max(a.t,b.t);if(w>3&&h>3)hits.push(`${a.kind}:${a.name} × ${b.kind}:${b.name}`);}
  const board=document.querySelector('.climate-board').getBoundingClientRect();
  return {inside:board.left>=0&&board.top>=0&&board.right<=innerWidth&&board.bottom<=innerHeight,hits,dpad:document.querySelectorAll('.dpad,[data-key],.map-place-dot').length,weather:document.querySelector('.map-light-layer').dataset.weather,text:document.querySelector('.board-tag-today').textContent,medals:[...document.querySelectorAll('.medal-face')].filter(i=>i.complete&&i.naturalWidth).length,size:Math.min(...[...document.querySelectorAll('.map-medal')].map(e=>e.getBoundingClientRect().width))};});
 assert.ok(r.inside,label+': board off screen');assert.deepEqual(r.hits,[],label+': overlapping pieces');assert.equal(r.dpad,0,label+': direction pad or old dots still shown');
 assert.match(r.text,/오늘 날씨 · (맑음|흐림|비|눈|바람)/);assert.ok(r.weather,label+': no weather');assert.equal(r.medals,6,label+': medal pictures missing');
 return r;
}
// Fresh: one open dot, a weather that changes between visits, a dot tap walks in.
{
 const {page,context}=await open(saves.fresh,{shot:'fresh-1280'});
 assert.deepEqual(await states(page),['open','locked','locked','locked','locked','locked']);
 const first=(await layout(page,'fresh')).weather;
 await page.reload();await page.locator('.map-node').first().waitFor();await page.waitForTimeout(500);
 assert.notEqual((await layout(page,'fresh reload')).weather,first,'weather must change on a new visit');
 assert.match(await page.locator('.board-trend').getAttribute('aria-label'),/아직 모은 기록이 없어요/);
 await page.locator('[data-building="2"]').tap();await page.waitForTimeout(600);assert.match(page.url(),/#map$/,'locked dot must not open');
 // Keyboard walking stays after the direction pad left the screen.
 const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('climate-future:v1')).position);
 await page.locator('#map-viewport').focus();await page.keyboard.down('ArrowUp');await page.waitForTimeout(1500);await page.keyboard.up('ArrowUp');await page.waitForTimeout(200);
 const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('climate-future:v1')).position);
 assert.ok(Math.hypot(after.x-before.x,after.y-before.y)>40,'arrow keys must still walk');
 await page.locator('[data-building="0"]').tap();await page.waitForURL(/#facility\/0$/,{timeout:20000});
 await context.close();
}
// Mid: two cleared districts, one villain fight to the end, the card leaves the band, then the workbench builds props.
{
 const {page,context}=await open(saves.mid,{shot:'mid-1280'});
 assert.deepEqual(await states(page),['done','done','open','locked','locked','locked']);
 assert.match(await page.locator('.board-trend').getAttribute('aria-label'),/눈송이 카드가 2곳/);
 assert.equal(await page.locator('.trend-seg[data-kind=covered]').count(),2);await layout(page,'mid');
 // Stand by the stage-0 villain and attack three times.
 await page.evaluate(p=>{const s=JSON.parse(localStorage.getItem('climate-future:v1'));s.position=p;localStorage.setItem('climate-future:v1',JSON.stringify(s));},villainSpot());
 await page.reload();await page.locator('.map-node').first().waitFor();await page.mouse.click(5,400);
 await page.locator('[data-map-attack-dock]:not([hidden])').waitFor({timeout:15000});
 await page.waitForTimeout(900);await layout(page,'mid with villain speech');await page.screenshot({path:`${out}/mid-villain-speech.png`});
 await fight(page,0,attack=>attack.click());
 assert.match(await page.locator('.board-trend').getAttribute('aria-label'),/눈송이 카드가 1곳/);
 // Tap the card button where it stands (a locator click scrolls the 1px-taller page and lands on the scrim).
 await page.locator('.rc-take.is-ready').waitFor({timeout:40000});await goodbye(page,'sound on');await page.waitForTimeout(600);
 assert.equal(await page.evaluate(()=>[...document.querySelectorAll('.climate-board,.map-node,.map-repair')].every(e=>getComputedStyle(e).opacity==='0')),true,'map signs and HUD pieces show through the card');
 {const r=await page.locator('.rc-take').boundingBox();assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('.rc-take')!==null,[r.x+r.width/2,r.y+r.height/2]),true,'card button covered');await page.mouse.click(r.x+r.width/2,r.y+r.height/2);}
 await page.locator('.rc-take').waitFor({state:'detached',timeout:10000});await page.waitForTimeout(1200);
 await page.screenshot({path:`${out}/mid-after-villain.png`});
 await page.locator('.map-repair summary').click();
 const zone=page.locator('.map-repair select');await zone.selectOption('1');
 for(let i=0;i<3;i++){await page.locator('.repair-items button').nth(2-i).click();await page.locator('.repair-slots button').nth(i).click();}
 await page.waitForFunction(()=>Object.keys(JSON.parse(localStorage.getItem('climate-future:v1')).mapRepairLayouts?.['1']||{}).length===3);
 await page.locator('.map-repair summary').click();await page.locator('[data-map-overview]').click();await page.waitForTimeout(1300);
 await page.screenshot({path:`${out}/mid-workbench-overview.png`});
 await context.close();
}
// The same goodbye in a quiet classroom: sound off, one mark left.
{
 const {page,context}=await open({...saves.mid,mapHits:{0:2,1:2},position:villainSpot()});
 await page.evaluate(()=>localStorage.setItem('climate-future:sound:v1','{"bgm":false,"sfx":false,"voice":false}'));await page.reload();
 await page.locator('[data-map-attack-dock]:not([hidden])').waitFor({timeout:15000});
 await watchGoodbye(page);
 // Pressed by a finger while a palm lies on the map: the browser makes no click of the second touch.
 {const cdp=await context.newCDPSession(page),r=await page.locator('[data-map-attack-dock]').boundingBox(),finger={id:2,x:r.x+r.width/2,y:r.y+r.height/2},touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const palm={id:1,...await page.evaluate(()=>{for(let y=innerHeight*.5;y<innerHeight;y+=20)for(let x=innerWidth*.3;x<innerWidth*.7;x+=20)if(document.elementFromPoint(x,y)?.closest('#map-viewport')&&!document.elementFromPoint(x,y).closest('button,a'))return {x,y};})};
  await touch('touchStart',palm);await touch('touchStart',palm,finger);await touch('touchEnd',finger);await touch('touchEnd');}
 assert.equal(await page.locator('dialog[open],.map-encounter-quiz').count(),0);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('climate-future:v1')).mapHits[0]),3);
 await page.locator('.rc-take').waitFor({timeout:20000});await goodbye(page,'sound off');
 await context.close();
}
// Revisit the other four facilities with just their own villain left.
for(const {id,name} of stages.slice(1)){
 const count=(id+1)*2;
 const {page,context}=await open({...saves.mid,position:villainSpot(id),records:done(count),
  completed:Array.from({length:count},(_,i)=>i),mapHits:Object.fromEntries(stages.slice(0,id).map(s=>[s.id,3]))},
  {width:1024,height:768});
 await fight(page,id,(attack,i)=>id===2&&i===1?page.keyboard.press('j'):attack.tap());
 await page.locator('.rc-take.is-ready').waitFor({timeout:20000});
 await goodbye(page,name);
 await page.locator('.rc-take').tap();
 if(id===stages.length-1){
  await page.getByRole('button',{name:'멋져요!'}).tap();
 }
 await page.locator('.rc-take').waitFor({state:'detached',timeout:5000});
 assert.equal(await page.locator('.rc-slot.is-filled').count(),id+1);
 await context.close();
}
// Finished: everything done and clear, the central dot opens the report.
{
 const {page,context}=await open(saves.finished,{shot:'finished-1280'});
 assert.deepEqual(await states(page),Array(6).fill('done'));
 assert.equal(await page.locator('.trend-seg[data-kind=clear]').count(),5);const big=await layout(page,'finished');assert.ok(big.size>=80,'medal under 80px at 1280x800: '+big.size);
 await page.locator('[data-building="5"]').tap();await page.waitForURL(/#ending$/,{timeout:20000});
 await context.close();
}
// Sizes and reduced motion.
for(const [width,height] of [[1024,768],[873,580]])for(const name of ['fresh','mid']){
 const {page,context}=await open(saves[name],{width,height,shot:`${name}-${width}`});await layout(page,`${name} ${width}x${height}`);
 const dots=await page.locator('.map-node').evaluateAll(d=>d.filter(e=>e.offsetWidth&&getComputedStyle(e).opacity!=='0').map(e=>{const r=e.getBoundingClientRect();return Math.min(r.width,r.height);}));
 assert.ok(dots.every(s=>s>=48),'dot target under 48px');
 await context.close();
}
// 2026-11-30: the board never covers the place that can be entered now. Fresh save, walking view and whole-map view,
// at the 1280x720 classroom board and the two other sizes: name plate and medal of the first place stay clear,
// both board names stay on screen, and the place still takes a tap (pointer) and Enter (keyboard).
for(const [width,height] of [[1280,720],[1280,800],[1024,768],[873,580]]){
 const {page,context}=await open(saves.fresh,{width,height,shot:`fold-${width}x${height}-walk`});
 const clear=async label=>{
  const r=await page.evaluate(()=>{const box=e=>{const b=e.getBoundingClientRect();return {l:b.left,t:b.top,r:b.right,b:b.bottom};},over=(a,b)=>Math.min(a.r,b.r)-Math.max(a.l,b.l)>3&&Math.min(a.b,b.b)-Math.max(a.t,b.t)>3;
   const board=document.querySelector('.climate-board'),cover=[...document.querySelectorAll('.climate-board:not([data-folded]) .board-face,.climate-board .board-tag')].map(box);
   const node=document.querySelector('[data-building="0"]'),name=node.querySelector('.map-label'),n=box(node),at=document.elementFromPoint(Math.min(innerWidth-2,Math.max(2,(n.l+n.r)/2)),Math.min(innerHeight-2,Math.max(2,(n.t+n.b)/2)));
   const tags=[...document.querySelectorAll('.board-tag')].map(e=>{const b=box(e);return getComputedStyle(e).display!=='none'&&b.l>=0&&b.t>=0&&b.r<=innerWidth&&b.b<=innerHeight;});
   return {folded:board.hasAttribute('data-folded'),covered:[node,name].some(e=>cover.some(c=>over(box(e),c))),hiddenName:name.hasAttribute('data-map-label-covered'),tap:!!at?.closest('[data-building="0"]'),tags,text:[...document.querySelectorAll('.board-tag')].map(e=>e.textContent).join(' | ')};});
  assert.equal(r.covered,false,label+': board over the first place');assert.equal(r.hiddenName,false,label+': first place name hidden');assert.equal(r.tap,true,label+': first place not on top at its centre');
  assert.match(r.text,/오늘 날씨 · .+ \| 여러 해 기후/,label+': weather and climate names');if(r.folded)assert.deepEqual(r.tags,[true,true],label+': folded name tags off screen');
  return r;
 };
 await clear(`${width}x${height} walking view`);
 await page.locator('[data-map-overview]').click();await page.waitForTimeout(500);await clear(`${width}x${height} whole map`);await page.screenshot({path:`${out}/fold-${width}x${height}-overview.png`});
 assert.ok(await page.locator('.map-action').isVisible(),'move button gone');
 // Whole map: a place that is still to do takes the tap (the locked one answers without leaving the map).
 await page.locator('[data-building="1"]').click();await page.waitForTimeout(400);assert.match(page.url(),/#map$/);
 await page.locator('[data-building="0"]').focus();await page.keyboard.press('Enter');await page.waitForURL(/#facility\/0$/,{timeout:20000});
 await context.close();
}
// A new dot tap while walking changes the destination.
{
 const {page,context}=await open(saves.mid);
 await page.locator('[data-building="2"]').tap();await page.waitForTimeout(400);
 // The far dot is off screen while the camera follows, so pick it the keyboard way (focus + Enter).
 await page.locator('[data-building="0"]').focus();await page.keyboard.press('Enter');
 await page.waitForURL(/#facility\/0$/,{timeout:20000});
 await context.close();
}
{
 const {page,context}=await open(saves.mid,{reduced:true});
 await page.locator('[data-building="2"]').tap();await page.waitForURL(/#facility\/2$/,{timeout:5000});
 await context.close();
}
await browser.close();
for(const path of ['/src/map-upgrade.css','/src/map-weather.js','/src/future-city.js','/assets/future-city/solar.webp','/assets/map-upgrade/medal-0.webp','/assets/map-upgrade/board.webp','/assets/map-upgrade/trendline.webp','/assets/map-upgrade/bead.webp','/assets/map-upgrade/ribbon.webp','/assets/map-upgrade/workbench.webp','/assets/village.webp'])assert.ok(requested.has(path),'not requested: '+path);
assert.deepEqual(problems,[],problems.join('\n'));
console.log('map upgrade check: pass ·',requested.size,'paths requested');
