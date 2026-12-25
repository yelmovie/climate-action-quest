import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {freshState} from '../src/state.js';
import {evaluateCity} from '../src/activities.js';
import {STORIES} from '../src/finale-news.js';
import {SHORT,HERE} from '../src/island-board.js';
import {cutText} from './cut-text.mjs';
const require=createRequire(import.meta.url),{chromium}=require('../.tools/node_modules/playwright-core');
const out=fileURLToPath(new URL('../.tmp/responsive-check/',import.meta.url));
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),headless:true,args:['--disable-crash-reporter','--disable-breakpad','--mute-audio'],downloadsPath:out});
const context=await browser.newContext({reducedMotion:'reduce',serviceWorkers:'block'}),page=await context.newPage(),errors=[],results=[];
page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(`window.cutText=${cutText}`);
const base=process.env.BASE_URL||'http://127.0.0.1:5368';
let fixture;
await page.route('**/',async route=>{const response=await route.fetch();let html=await response.text();if(fixture){html=html.replace('<head>',`<head><script>localStorage.setItem('climate-future:v1',${JSON.stringify(JSON.stringify(fixture))});</script>`);fixture=null;}await route.fulfill({response,body:html});});
const teacher=process.argv.includes('--teacher');
const expanded=process.argv.includes('--expanded');
const single=process.argv.includes('--single-screen');
const selected=process.argv.find(arg=>arg.startsWith('--activities='))?.split('=')[1].split(',').map(Number);
const label=single?(teacher?'single-teacher':selected&&selected.length<10?'single-selected':'single'):expanded?'expanded':teacher?'teacher':selected?'after-selected':process.argv.includes('--before')?'before':'after';
const quick=process.argv.includes('--quick');
const custom=process.argv.find(arg=>arg.startsWith('--profiles='))?.split('=')[1].split(',').map(v=>v.split('x').map(Number));
const profiles=custom?custom:quick?[[1280,800],[390,844],[844,390]]:[[1920,1080],[1366,768],[1280,800],[1024,768],[873,580],[844,390],[390,844],[768,1024],[800,1280]];
const good=['shade','pond','shade','pond','trees','trees'];
const tested={heat:evaluateCity(good,'heat'),rain:evaluateCity(good,'rain')};
const screens=[...Array.from({length:5},(_,i)=>['facility/'+i,{}]),...Array.from({length:10},(_,i)=>['activity/'+i,{}])];
const variants=[[0,{open:4,reveal:100,collected:['summer']}],[1,{round:3,selected:0,checked:true}],[2,{open:8,collected:[8]}],[3,{round:2,checked:true,selected:0}],[4,{round:2,ran:true,prediction:['beach']}],[5,{round:3,order:[0,1,2],checked:true}],[6,{round:4,picked:0}],[6,{round:4,picked:2}],[7,{round:1,picked:1,checked:true}],[7,{round:4,practice:0}],[8,{plan:good}],[9,{phase:2,sourcePlan:good,baseline:good,plan:good,before:{heat:{total:8},rain:{total:8}}}]];
for(const phase of [0,4])variants.push([9,{phase,sourcePlan:good,baseline:good,plan:good,before:tested,after:tested}]);
// 2026-12-22: period tabs (clock state and question state), the side-by-side check before and after its answer, and the kept pledge.
variants.push([0,{guess:0}],[0,{guess:0,open:0,compared:['summer'],reveal:100}],[1,{round:4}],[1,{round:4,contrast:{order:0,tries:1,picked:1,ok:true,firstTry:true}}],[7,{round:4,practice:1,practiceText:'쓰지 않는 조명 확인하기',practiceReason:'electricity',practiceReasonText:'전기를 덜 써요.'}]);
// 2026-12-25: the prediction before a stage, where nothing has been chosen yet.
variants.push(...[0,2].map(i=>[i,{guess:undefined}]));
// 2026-12-25: too few bricks (each facility can be taken out), a plan carried past the beaver, and a second test that leaves plots in danger.
const dear=['refuge','refuge','refuge','shade','shade','shade'];
variants.push([8,{plan:['refuge','refuge','refuge','refuge',null,null],selected:4,tool:'refuge',feedback:SHORT}],[9,{phase:2,sourcePlan:good,baseline:good,plan:dear,before:tested,selected:3,tool:'refuge',feedback:SHORT}],[9,{phase:2,sourcePlan:good,baseline:good,plan:dear,before:tested,selected:1,feedback:HERE}],[9,{phase:4,sourcePlan:good,baseline:good,plan:['pond','trees','trees','trees','trees','trees'],before:tested,after:tested}]);
if(!quick)screens.push(...variants.map(([i,record],n)=>['activity/'+i,record,'variant-'+n]));
// The newspaper at the end (--activities=10): each headline, the hint under the question, the headline put right, the printed page.
screens.push(...[0,1,2].flatMap(n=>[['ending',{news:n},'news-'+n],['ending',{news:n},'news-hint-'+n],['ending',{news:n},'news-fixed-'+n]]),['ending',{news:2},'news-front']);
async function inspect(){return page.evaluate(single=>{
  const root=document.querySelector('dialog[open]')||document.querySelector('.screen'),workspace=root.querySelector('.activity-workspace'),issues=[];
  const name=e=>(e.getAttribute('aria-label')||e.textContent).trim().replace(/\s+/g,' ').slice(0,70);
  const box=e=>e.getBoundingClientRect();
  const visible=e=>{const r=box(e),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&!e.closest('[hidden],.sr-only');};
  const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2;
  const reachable=e=>{let r=box(e);for(let p=e.parentElement;p;p=p.parentElement){const s=getComputedStyle(p),b=box(p);if(/auto|scroll/.test(s.overflowY)&&p.scrollHeight>p.clientHeight+2)return true;if(/hidden|clip/.test(s.overflowY)&&(r.bottom>b.bottom+2||r.top<b.top-2))return false;if(p===root)break;}return r.left>=-2&&r.right<=innerWidth+2&&r.top>=-2&&r.bottom<=innerHeight+2;};
  for(const e of root.querySelectorAll('button,input[type=range],select,[role=button],summary')){
    if(!visible(e)||getComputedStyle(e).pointerEvents==='none')continue; // keyboard-only stand-ins are never pressed
    if(!reachable(e))issues.push({type:'unreachable',name:name(e)});
    const r=box(e);if((r.width<43||r.height<43)&&!(e.matches('[data-find]')&&r.width>=36&&r.height>=43))issues.push({type:'small-target',name:name(e),w:Math.round(r.width),h:Math.round(r.height)});
    if(cutText(e))issues.push({type:'text-overflow',name:name(e)});
    if(r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth){
      let clipped=false;for(let p=e.parentElement;p;p=p.parentElement){const s=getComputedStyle(p),b=box(p);if(/auto|scroll|hidden|clip/.test(s.overflowY)&&(r.top<b.top||r.bottom>b.bottom))clipped=true;}
      const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      if(!clipped&&top&&!e.contains(top)&&!top.contains(e))issues.push({type:'covered',name:name(e),by:name(top)});
    }
  }
  for(const sel of ['.s5-land','.isl-plot','.isl-tool','.st-pick']){
    const all=[...root.querySelectorAll(sel)].filter(visible);
    all.forEach((a,i)=>all.slice(i+1).forEach(b=>{if(overlap(box(a),box(b)))issues.push({type:'overlap',name:name(a)+' / '+name(b)});}));
  }
  const heading=root.querySelector('.activity-heading');if(heading)for(const e of root.querySelectorAll('.screen-hud button'))if(overlap(box(heading),box(e)))issues.push({type:'heading-hud',name:name(e)});
  // The hint bubble always has its look-where line (the concept joins it after the discovery); the top band stays a single progress pill.
  if(heading){if(!root.querySelector('.activity-help .guide-spoken'))issues.push({type:'missing-hint',name:'탐구 도움'});if(innerWidth>=1024&&heading.getBoundingClientRect().height>72)issues.push({type:'heading-two-lines',h:Math.round(heading.getBoundingClientRect().height)});}
  if(single&&workspace){
    const bounds=box(workspace);
    if(workspace.scrollHeight>workspace.clientHeight+3)issues.push({type:'workspace-scroll',amount:workspace.scrollHeight-workspace.clientHeight});
    for(const e of workspace.querySelectorAll('button,select,input,h2,p,.pc,.st-board')){if(!visible(e)||e.closest('[aria-hidden=true]'))continue;const r=box(e);if(r.top<bounds.top-3||r.bottom>bounds.bottom+3||r.left<bounds.left-3||r.right>bounds.right+3)issues.push({type:'workspace-outside',name:name(e)});}
  }
  for(const e of root.querySelectorAll('.activity-card')){
    const image=e.querySelector('img'),text=e.querySelector('strong,h2');if(image&&text&&visible(image)&&visible(text)&&overlap(box(image),box(text)))issues.push({type:'image-label',name:name(text)});
  }
  const fonts=[...root.querySelectorAll('p,li,button,h1,h2,h3,span,strong,label,small')].filter(e=>visible(e)&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())).map(e=>[parseFloat(getComputedStyle(e).fontSize),e.textContent.trim().slice(0,30)]).sort((a,b)=>a[0]-b[0]);
  return {minFont:fonts[0],issues,overflowX:document.documentElement.scrollWidth>innerWidth+2,workspaceScroll:workspace?Math.max(0,workspace.scrollHeight-workspace.clientHeight):0};
},single);}
try{
 for(const [w,h] of profiles){
  await page.setViewportSize({width:w,height:h});
  for(const [route,record,suffix='initial'] of screens.filter(([route])=>!selected||(route==='ending'?selected.includes(10):selected.includes(Number(route.split('/')[1]))&&route.startsWith('activity/')))){
   const state=freshState();state.introSeen=true;state.route=route;
   for(let i=0;i<10;i++){state.records[i]={done:true,workComplete:true};state.completed.push(i);}
   state.records[8].plan=good;
   if(route.startsWith('activity/')){const index=Number(route.split('/')[1]);state.records[index]={...([0,2].includes(index)&&!('guess' in record)?{guess:0}:{}),...record};state.completed=state.completed.filter(i=>i!==index);}
   if(route==='ending')state.news=record.news;
   await page.goto('about:blank');fixture=state;await page.goto(base+'/#'+route);
   await page.locator('h1').waitFor();await page.evaluate(()=>Promise.all([document.fonts.ready,...[...document.images].map(i=>{i.loading='eager';return i.decode().catch(()=>{});})]));await page.waitForTimeout(40);
   if(suffix.startsWith('news')){
    await page.locator('.news-card').first().waitFor();
    if(suffix.startsWith('news-hint')){await page.waitForTimeout(650);await page.locator(`[data-photo="${STORIES[record.news].cards.find(c=>c.hint).id}"]`).click();await page.waitForTimeout(450);}
    if(suffix.startsWith('news-f')){await page.waitForTimeout(650);await page.locator(`[data-photo="${STORIES[record.news].right}"]`).click();await page.locator('.news-next').waitFor();}
    if(suffix==='news-front'){await page.waitForTimeout(650);await page.locator('.news-next').click();await page.locator('.news-done').waitFor();}
   }
   if(teacher&&route!=='ending'){await page.getByRole('button',{name:'설정',exact:true}).click();await page.getByText('교사용 가이드',{exact:true}).click();await page.getByText('교사용 도구',{exact:true}).click();await page.locator('#admin-unlock').click();await page.locator('#close-settings').click();await page.locator('.teacher-dock').waitFor({state:'attached'});await page.locator('#toast').evaluate(el=>el.hidden=true);}
   const result={w,h,route,suffix,...await inspect()};results.push(result);
   if((w===1280||w===390||w===844)&&suffix==='initial')await page.screenshot({path:`${out}${label}-${w}-${route.replace('/','-')}.png`});
   if(expanded&&route.startsWith('activity/')){
    await page.locator('.guide-avatar').click();results.push({w,h,route,suffix:'hint',...await inspect()});
    await page.locator('.help-close').click();results.push({w,h,route,suffix:'help-closed',...await inspect()});
   }
  }
  const smallest=results.filter(r=>r.w===w&&r.minFont).sort((a,b)=>a.minFont[0]-b.minFont[0])[0];
  console.log(`${label} ${w}x${h}: ${results.filter(r=>r.w===w&&r.issues.length).length} screens with issues · smallest text ${smallest?.minFont?.[0]}px "${smallest?.minFont?.[1]}" (${smallest?.route})`);
 }
 await writeFile(out+label+'.json',JSON.stringify({results,errors},null,2));
 console.log(JSON.stringify({screens:results.length,errors,failures:results.filter(r=>r.issues.length||r.overflowX)},null,2));
 if(errors.length||results.some(r=>r.issues.length||r.overflowX))process.exitCode=1;
}finally{await browser.close();}
