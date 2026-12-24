// Authoring QA: verify delivered illustrations, contextual selection and demand loading.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,readFile,readdir,stat,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {freshState,SAVE_KEY} from '../src/state.js';
import {activityArt,conceptArt,humanArt} from '../src/concept-art.js';
import {scannedScenes} from '../src/activity-data.js';
import {SHEETS} from '../src/stage-sheets.js';
import {SCENES} from '../src/stage-07-day.js';

const require=createRequire(import.meta.url);
let chromium;try{({chromium}=require('playwright-core'));}catch{({chromium}=require('../.tools/node_modules/playwright-core'));}
const out='.tmp/concept-art-check';await mkdir(out,{recursive:true});
const base=process.env.BASE_URL||'http://localhost:4175',checks=[],errors=[],failedAssets=[],requests=[];
const manifest=JSON.parse(await readFile('docs/concept-art-manifest.json','utf8'));
assert.equal(Object.keys(conceptArt).length,31,'all planned illustrations are registered (2026-12-01: bus, school forest, blossom)');
// The manifest also keeps retired versions (scene-observe v1 → v2, 2026-11-08); each registered file must be listed.
assert.ok(manifest.assets.length>=28,'all planned illustrations were optimized');
for(const [id,art] of Object.entries(conceptArt)){
 const file=resolve('.'+art.src),entry=manifest.assets.find(a=>'/'+a.src===art.src);
 assert.ok(entry,'optimization manifest contains '+id);
 assert.ok(entry.src.startsWith('assets/concept-art/'+id),'manifest entry belongs to '+id);
 assert.equal((await stat(file)).size,entry.bytes,'delivered file matches its manifest: '+id);
 assert.ok(entry.width>0&&entry.height>0&&art.alt.trim(),'dimensions and text alternative: '+id);
 if(art.kind==='object')assert.equal(entry.hasAlpha,true,'object retains transparency: '+id);
}
assert.deepEqual((await readdir('assets/concept-art')).filter(f=>f.endsWith('.png')),[],'large source PNGs remain outside deployed assets');
checks.push('28 optimized assets match the manifest; objects retain alpha and source PNGs are not shipped');

const browser=await chromium.launch({executablePath:process.env.CHROME||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),headless:true,args:['--no-sandbox'],env:{...process.env,TEMP:process.cwd()+'/.tmp',TMP:process.cwd()+'/.tmp'}});
const context=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'}),page=await context.newPage();
page.setDefaultTimeout(15000);
page.on('pageerror',e=>errors.push(e.message));
const isArt=url=>/^\/assets\/(concept-art|stages)\//.test(new URL(url).pathname);
page.on('request',request=>{if(isArt(request.url()))requests.push(new URL(request.url()).pathname);});
page.on('response',response=>{if(isArt(response.url())&&response.status()>=400)failedAssets.push({url:response.url(),status:response.status()});});
page.on('requestfailed',request=>{if(isArt(request.url())&&request.failure()?.errorText!=='net::ERR_ABORTED')failedAssets.push({url:request.url(),error:request.failure()?.errorText});});
const fiveTypes=['trees','shade','pond','refuge','ground','shade'];
async function fixture(index,record={},previous={},finished=false){
 const state=freshState();state.adminUnlocked=true;state.introSeen=true;
 for(let i=0;i<10;i++){state.records[i]={done:true,workComplete:true};state.completed.push(i);}
 state.records[8].plan=[...fiveTypes];Object.assign(state.records,previous);
 state.records[index]={...([0,2,6,8].includes(index)&&!('guess' in record)?{guess:0}:{}),...record,done:finished,workComplete:finished};if(!finished)state.completed=state.completed.filter(i=>i!==index);
 await page.evaluate(({state,index,key})=>{localStorage.setItem(key,JSON.stringify(state));history.replaceState(null,'','#activity/'+index);},{state,index,key:SAVE_KEY});
 await page.reload();await page.locator('.activity-page').waitFor();
}
const artwork=name=>`/assets/stages/${name}.webp`;
// 2026-12-24: the stages draw their pictures as backdrops, boards and sprites. Every named picture is on screen inside `selector` and decodes.
async function drawn(selector,...files){
 await page.locator(selector).first().waitFor();
 const look=()=>page.evaluate(selector=>[...document.querySelectorAll(selector)].flatMap(root=>[root,...root.querySelectorAll('*')]).filter(el=>{const r=el.getBoundingClientRect();return r.width>1&&r.height>1&&getComputedStyle(el).visibility!=='hidden';}).flatMap(el=>{
  const s=getComputedStyle(el),before=getComputedStyle(el,'::before');return [el.currentSrc||'',s.backgroundImage,s.borderImageSource,before.backgroundImage,s.getPropertyValue('--sheet')&&el.matches('.sp')?s.getPropertyValue('--sheet'):''];}).join(' '),selector);
 let found=await look();for(let i=0;i<30&&!files.every(file=>found.includes(file));i++){await page.waitForTimeout(100);found=await look();} // a picture has no size until it is loaded
 for(const file of files)assert.ok(found.includes(file),`${selector} shows ${file}`);
 await page.evaluate(files=>Promise.all(files.map(src=>{const image=new Image();image.src=src;return image.decode();})),files);
}
async function rendered(id,scope=page){
 const image=scope.locator(`img.concept-art[src="${conceptArt[id].src}"]`).first();
 await image.waitFor({state:'visible'});await image.scrollIntoViewIfNeeded();
 await page.waitForFunction(el=>el.complete&&el.naturalWidth>0,await image.elementHandle());
 const info=await image.evaluate(el=>{const r=el.getBoundingClientRect();return {width:r.width,height:r.height,naturalWidth:el.naturalWidth,naturalHeight:el.naturalHeight,loading:el.loading,draggable:el.draggable};});
 assert.ok(info.width>0&&info.height>0&&info.naturalWidth>0&&info.naturalHeight>0,'visible decoded art: '+id);
 assert.equal(info.draggable,false,'native image dragging must not interfere with activity dragging: '+id);
 return info;
}

try{
 await page.goto(base+'/#home');await page.locator('#start').waitFor();await page.evaluate(()=>document.fonts.ready);
 assert.deepEqual(requests,[],'home does not request the activity illustration library');
 await page.goto(base+'/#facility/0');await page.locator('[data-activity="0"]').waitFor();for(const id of activityArt.slice(0,2))await rendered(id);
 assert.deepEqual([...new Set(requests)].sort(),activityArt.slice(0,2).map(id=>conceptArt[id].src).sort(),'facility loads only the pictures of its own two activities');
 assert.equal(new Set(activityArt).size,10,'no two activity cards show the same picture');
 checks.push('home requests no new activity art; first facility requests only the two pictures of its own activities');

 // Every stage has a place, a board and characters of its own.
 const places=[];
 for(const [index,sheet,record={}] of [[0,'tools'],[1,'owl'],[3,'train'],[4,'lab'],[5,'raccoon'],[7,'bear'],[8,'beaver'],[9,'weather']]){
  await fixture(index,record);await drawn('.stage',artwork(sheet));
  places.push(await page.locator('.st-art').evaluate(el=>[el,...el.querySelectorAll('*')].map(e=>[getComputedStyle(e).backgroundImage,getComputedStyle(e,'::before').backgroundImage].join(' ')).join(' ').match(/\/assets\/stages\/(bg-[a-z0-9-]+)\.webp/)?.[1]||getComputedStyle(el.parentElement).getPropertyValue('--art').match(/stages\/(bg-[a-z0-9-]+)/)?.[1]));
 }
 assert.ok(places.every(Boolean),'every stage has a backdrop: '+places);assert.equal(new Set(places).size,places.length,'no two stages share a backdrop: '+places);
 checks.push('eight stages show their own backdrop and characters: '+places.join(', '));

 for(let index=0;index<10;index++){
  // 2026-12-11: before the child finishes, the bubble only asks where to look; the concept is named after the discovery.
  await fixture(index);
  await page.locator('.guide-avatar').click();
  let help=page.locator('.activity-help');
  assert.equal(await help.locator('.learning-key').count(),0,'no concept line before discovery on activity '+index);
  assert.ok((await help.locator('.guide-spoken').textContent()).trim(),'look-where hint on activity '+index);
  await help.locator('.help-more > summary').click();
  assert.equal(await help.getByRole('heading',{name:'기억할 개념',exact:true}).count(),0,'concept note hidden before discovery on activity '+index);
  if(index===4){await rendered('scene-coast-landscape',help);assert.match(await help.textContent(),/밀물·파도·둑/);}
  await page.locator('.help-close').click();
  await fixture(index,{},{},true);
  await page.locator('.guide-avatar').click();
  help=page.locator('.activity-help');
  const concept=help.locator('.learning-key');
  assert.ok(await concept.isVisible(),'visible scientific concept on finished activity '+index);
  assert.ok((await concept.locator('strong').textContent()).trim(),'emphasized concept on activity '+index);
  await help.locator('.help-more > summary').click();
  for(const heading of ['기억할 개념','내 말로 설명해 봐요','다음 탐구와 연결해요'])assert.ok(await help.getByRole('heading',{name:heading,exact:true}).isVisible(),heading+' '+index);
  await page.locator('.help-close').click();
 }
 checks.push('all ten activities ask where to look before the discovery and name the concept, explanation prompt and next-learning bridge after it; coastal model limits are readable');

 for(const [round,film] of ['road','wetland','heat','drought'].entries()){await fixture(5,{round,order:[],chains:[]});await drawn('.stage',artwork('film-'+film));}
 await page.screenshot({path:out+'/heat-learning.png'});
 checks.push('each of the four stories runs its own film');

 // 2026-12-18: the day plays five of the ten scenes; each has its own painting.
 assert.equal(new Set(SCENES.map(scene=>scene.art)).size,5);
 for(const [round,scene] of SCENES.entries()){await fixture(6,{round,choices:[]});await drawn('.stage',artwork('bg-'+scene.art),artwork('squirrel'));}
 checks.push('all 5 played daily situations display their own place');

 for(const open of scannedScenes){await fixture(2,{open,collected:[],spotted:[open]});await drawn('.stage',conceptArt[humanArt[open]].src,artwork('drone'),artwork('capsules'));}
 checks.push('all 5 visited human activity scenes fill the stage with their relevant picture');

 await fixture(4);
 for(const id of ['beach','road','wetland','homes','park','school'])await drawn(`[data-predict="${id}"]`,conceptArt[id].src);
 assert.equal(await page.locator('[data-predict] img').count(),6);
 await page.screenshot({path:out+'/coastal-places.png'});
 checks.push('all six coastal prediction places have visible decoded illustrations');

 await fixture(8,{plan:[...fiveTypes]});
 for(const id of ['trees','shade','pond','refuge','ground'])await rendered(id,page.locator(`[data-tool="${id}"]`));
 for(let district=0;district<fiveTypes.length;district++)await rendered(fiveTypes[district],page.locator(`[data-district="${district}"]`));
 await page.locator('[data-tool="pond"]').click();await page.locator('[data-district="0"]').click();await rendered('pond',page.locator('[data-district="0"]'));
 await page.locator('[data-tool="shade"]').click();await page.locator('[data-district="0"]').click();await rendered('shade',page.locator('[data-district="0"]'));
 assert.equal(await page.locator(`[data-district="0"] img[src="${conceptArt.pond.src}"]`).count(),0,'replaced facility leaves no stale artwork');
 await page.waitForTimeout(500);/* two quick taps on a plot count as one */await page.locator('[data-district="0"]').click();assert.equal(await page.locator('[data-district="0"] img.concept-art').count(),0,'tapping the same facility again clears the placed illustration');
 checks.push('five facility tools and placed facilities use real art; replacements and removal update the image');

 await fixture(9,{});
 for(let district=0;district<fiveTypes.length;district++)await drawn(`[data-plot="${district}"]`,conceptArt[fiveTypes[district]].src);
 await page.screenshot({path:out+'/city-test-art.png'});
 checks.push('stress test reuses the actual facility illustration in every district');

 // This deliberate library-wide decode happens last, after demand-loading assertions.
 const decoded=await page.evaluate(async entries=>Promise.all(entries.map(async ([id,art])=>{const image=new Image();image.src=art.src;await image.decode();return {id,width:image.naturalWidth,height:image.naturalHeight};})),Object.entries(conceptArt));
 assert.equal(decoded.length,31);assert.ok(decoded.every(image=>image.width>0&&image.height>0));
 // Every sprite sheet holds the cells its list names: whole columns and rows of the promised shape.
 const sheets=await page.evaluate(async entries=>Promise.all(entries.map(async ([id,s])=>{const image=new Image();image.src=`/assets/stages/${id}.webp`;await image.decode();return {id,width:image.naturalWidth,height:image.naturalHeight,shape:image.naturalWidth/s.cols/(image.naturalHeight/s.rows),ratio:s.ratio,cells:s.cols*s.rows,poses:s.poses.length};})),Object.entries(SHEETS));
 for(const s of sheets){assert.ok(Math.abs(s.shape/s.ratio-1)<.02,`${s.id}: cell shape ${s.shape} is ${s.ratio}`);assert.ok(s.poses<=s.cells,s.id);}
 assert.deepEqual(failedAssets,[]);assert.deepEqual(errors,[]);
 checks.push(`all 31 scene pictures and ${sheets.length} sprite sheets decode with no missing art requests or page errors`);
 await writeFile(out+'/art.json',JSON.stringify({checks,decoded,errors,failedAssets},null,2)+'\n');
 console.log(JSON.stringify({passed:checks.length,checks,errors,failedAssets},null,2));
}catch(error){console.error('Concept art validation failed:',error);await page.screenshot({path:out+'/failure.png',timeout:5000}).catch(()=>{});throw error;}finally{await browser.close();}
