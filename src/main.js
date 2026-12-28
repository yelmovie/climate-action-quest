import {createTeacherPlayback} from './teacher-playback.js';
import {ipsaeArt,ipsaeWalkArt} from './characters.js';
import {configureNarration,voiceControl,stopNarration,yieldNarration,isVillainSpeaking} from './narration.js';
import {voiceLines} from './voice-lines.js';
import {npcName,npcPortrait} from './npc-conversation.js';
import {VERSION,SAVE_KEY,stages,createSaveSession,freshState,stageOpen,activityOpen,chapterDone,certificateEligible,newsDue} from './state.js';
import {icon} from './icons.js';
import {sourceActivityRecord} from './activity-record.js';
import {loadActivity,loadMapArt,loadNews,loadStyle,waitForScreen} from './screen-loaders.js';
import {registerOffline,prepareOffline,outdatedRelease} from './offline.js';
import {createAudio} from './audio.js';
import {bindAchievement,bindRewardSound,bindRewardVoice,rewardSlotsHtml,awardRewardCards,rewardCardPending,rewardCardDue} from './map-reward-cards.js';
import {activityArt,artImage,chapterArt} from './concept-art.js';
import {dialog,story} from './story-dialog.js';
import {openCertificate} from './certificate.js';
import {achievementHtml,betterEvidence,runEvidence} from './achievement.js';
import {bindTaps} from './tap.js';
bindTaps(document);
const teacherPlayback=createTeacherPlayback();
const app=document.querySelector('#app'),live=document.querySelector('#announcer'),toast=document.querySelector('#toast');
let storage;try{storage=window.localStorage;}catch{storage={getItem:()=>null,setItem:()=>{throw Error('unavailable');},removeItem:()=>{}};}
const loaded=createSaveSession(storage);let studentState=null;let state=loaded.state,cleanup=()=>{},activeRoute='',toastTimer,saveWarning=false;
const pendingRestoration=new Set();
let screenRequest = new AbortController(), mapArt;
const mapCodeFailure = Symbol('map code failure');
let resumeActivity=state.route.startsWith('activity/')?Number(state.route.split('/')[1]):null;
const audio=createAudio(storage),asset=name=>`/assets/${name}.webp`,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
configureNarration(audio);
// 성취 카드(map-reward-cards.js)의 소리도 효과음 경로를 탄다: 소리 버튼·효과음 스위치·효과음 크기를 그대로 따른다.
bindRewardSound(name=>audio.effect(name));
bindAchievement(()=>{const d=dialog(achievementHtml(state,stages.flatMap(s=>s.activities)),'achievement-dialog'),close=d.querySelector('.dialog-close');close.className='button secondary';close.textContent='닫기';d.querySelector('.ach-actions').append(close);d.querySelector('[data-print-achievement]').onclick=()=>window.print();});
// 카드는 악당의 퇴장 대사가 끝난 뒤에 뜬다.
bindRewardVoice(isVillainSpeaking);
function announce(message){live.textContent='';requestAnimationFrame(()=>live.textContent=message);toast.textContent=message;toast.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.hidden=true,5500);}
function storageNotice(message){
 let notice=document.querySelector('#save-protection');
 if(!notice){notice=document.createElement('aside');notice.id='save-protection';notice.setAttribute('role','status');document.body.prepend(notice);}
 notice.replaceChildren();const text=document.createElement('span');text.textContent=message;const button=document.createElement('button');button.className='button secondary';button.textContent='현재 기록 내려받기';button.onclick=()=>download('기후미래_복구용_기록.json',JSON.stringify(studentState||state,null,2),'application/json');notice.append(text,button);
}
function save(){const result=loaded.save(state);if(!result.ok){saveWarning=true;storageNotice(result.reason==='conflict'?'다른 탭에서 기록이 바뀌어 자동 저장을 멈췄어요. 현재 기록을 내려받고 탭을 하나만 사용해 주세요.':'기존 기록 보호를 위해 자동 저장을 멈췄어요. 현재 기록을 내려받아 주세요. 기존 기록은 덮어쓰지 않아요.');}return result.ok;}

document.addEventListener('pointerdown',()=>audio.unlock(),{once:true});document.addEventListener('keydown',()=>audio.unlock(),{once:true});
// 스테이지 열림 소리: 지도에 마지막으로 열린 것으로 보여 준 노드(시설 0~4, 중앙 작전실 5)를 메모리에만 들고 있다가, 지도를 열 때
// 새로 열린 노드가 있으면 한 번 알린다. 새로고침하면 저장된 기록에서 다시 시작하므로 이미 본 열림은 다시 울리지 않는다.
// 교사 미리보기(모든 단계 한 번에 열기)는 소리 없이 지나가고 학생 기록의 비교 기준도 건드리지 않는다.
const openNodes=()=>[...stages.filter(s=>stageOpen(state,s.id)).map(s=>s.id),...(certificateEligible(state)?[5]:[])];
let shownOpen=new Set(openNodes());
function takeOpened(){if(state.adminUnlocked||studentState)return false;const open=openNodes(),fresh=open.some(id=>!shownOpen.has(id));shownOpen=new Set(open);return fresh;}
// The map finale dialog borrows the final theme while it is open.
document.addEventListener('mapfinale',e=>audio.mapFinale(e.detail?.open));
function hud(home=false){return `<div class="screen-hud"><div class="hud-left">${home?'':`<button class="icon-button" data-nav="home" aria-label="홈">${icon('home')}</button><button class="icon-button" data-back aria-label="이전 화면">${icon('back')}</button>${activeRoute==='map'?'':`<button class="icon-button" data-nav="map" aria-label="지도">${icon('map')}</button>`}`}</div><div class="hud-right">${activeRoute==='map'?rewardSlotsHtml(state.mapHits):''}<button class="icon-button" data-sound aria-label="${audio.anyOn()?'전체 소리 끄기':'전체 소리 켜기'}">${icon(audio.anyOn()?'sound':'mute')}</button><button class="icon-button" data-settings aria-label="설정">${icon('settings')}</button></div></div>`;}
function wireHud(){app.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>go(b.dataset.nav));app.querySelector('[data-back]')?.addEventListener('click',back);app.querySelector('[data-settings]')?.addEventListener('click',settings);app.querySelector('[data-sound]')?.addEventListener('click',e=>{audio.toggle();if(!audio.settings.voice)stopNarration();e.currentTarget.innerHTML=icon(audio.anyOn()?'sound':'mute');e.currentTarget.setAttribute('aria-label',audio.anyOn()?'전체 소리 끄기':'전체 소리 켜기');announce(audio.anyOn()?'소리를 켰어요.':'전체 소리를 껐어요.');});}
function back(){if(document.querySelector('dialog[open]')){document.querySelector('dialog[open]').close();return;}if(activeRoute.startsWith('activity/'))go('facility/'+Math.floor(Number(activeRoute.split('/')[1])/2));else if(activeRoute.startsWith('facility/')||activeRoute==='ending')go('map');else go('home');}
function go(route){
 clearTimeout(toastTimer);toast.hidden=true;
 stopNarration();
 if(!/^(home|map|ending|facility\/[0-4]|activity\/[0-9])$/.test(route))route='home';
 if(route.startsWith('facility/')&&!stageOpen(state,Number(route.split('/')[1]))){announce('먼저 앞 연구를 마쳐 주세요.');route='map';}
 if(route.startsWith('activity/')&&!activityOpen(state,Number(route.split('/')[1]))){announce('앞 활동의 기록이 필요해요. 먼저 연구 기록을 모아 주세요.');route='map';}
 if(route==='ending'&&!certificateEligible(state)){announce('열 가지 활동의 실제 연구 기록이 모이면 최종 보고를 열 수 있어요.');route='map';}
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());screenRequest.abort();screenRequest=new AbortController();cleanup();cleanup=()=>{};activeRoute=route;state.route=route;if(route.startsWith('activity/'))resumeActivity=Number(route.split('/')[1]);save();
 document.body.classList.toggle('title-font',route==='home');audio.music(route==='ending'?'final':'main');audio.focus(route.startsWith('activity/'));
 if(location.hash.slice(1)!==route)history.pushState(null,'','#'+route);
 if(route==='home')home();else if(route==='map')map();else if(route.startsWith('facility/'))facility(Number(route.split('/')[1]));else if(route.startsWith('activity/'))activity(Number(route.split('/')[1]));else ending();
 teacherDock();wireHud();app.querySelector('h1')?.setAttribute('tabindex','-1');app.querySelector('h1')?.focus({preventScroll:true});
}
// Teacher preview: while every stage is unlocked, step through the ten activities without solving them.
function teacherStep(dir){
 const [kind,n]=activeRoute.split('/'),id=Number(n);
 if(kind==='activity'){const i=id+dir;return i<0||i>9?'map':'activity/'+i;}
 if(kind==='facility')return dir>0?'activity/'+id*2:id===0?'map':'activity/'+(id*2-1);
 if(dir<0)return null;const resume=resumeRoute();return resume.startsWith('activity/')?resume:'activity/0';
}
function teacherName(route){if(!route?.startsWith('activity/'))return '연구기지 지도';const i=Number(route.split('/')[1]);return `${i+1}/10 · ${stages[Math.floor(i/2)].activities[i%2]}`;}
function teacherDock(){
 if(!state.adminUnlocked||!/^(map|facility|activity)/.test(activeRoute))return;
 const prev=teacherStep(-1),next=teacherStep(1),screen=app.querySelector('.screen');
 const pad=`<div class="teacher-pad" role="group" aria-label="교사용 단계 이동"><span class="teacher-badge">교사 미리보기</span><button class="teacher-arrow" data-teacher="-1" aria-label="이전 단계: ${teacherName(prev)}" ${prev?'':'disabled'}>${icon('back')}</button><span class="teacher-where">${activeRoute.startsWith('activity/')?teacherName(activeRoute):activeRoute==='map'?'연구기지 지도':stages[Number(activeRoute.split('/')[1])].name}</span><button class="teacher-arrow" data-teacher="1" aria-label="다음 단계: ${teacherName(next)}">${icon('arrow')}</button><kbd class="teacher-keys">Shift + ← →</kbd></div>`;
 const skip=`<button class="teacher-skip" data-teacher="1"><span><small>조작 없이 바로 이동</small>${next==='map'?'지도로 돌아가기':'다음 단계: '+esc(teacherName(next).split(' · ')[1])}</span>${icon('skip')}</button>`;
 if(activeRoute==='map'&&app.querySelector('.map-stack-left')){app.querySelector('.map-stack-left').insertAdjacentHTML('afterbegin',pad);app.querySelector('.map-stack-right').insertAdjacentHTML('afterbegin',skip);}
 else{screen.classList.add('teacher-on');screen.insertAdjacentHTML('beforeend',`<nav class="teacher-dock" aria-label="교사용 빠른 이동">${pad}${skip}</nav>`);}
 app.querySelectorAll('[data-teacher]').forEach(b=>b.onclick=()=>teacherMove(Number(b.dataset.teacher)));
}
function teacherMove(dir){const route=teacherStep(dir);if(!route)return;go(route);const name=teacherName(route),last=(name.charCodeAt(name.length-1)-0xAC00)%28;announce(`교사 미리보기 · ${name}${last>0&&last!==8?'으로':'로'} 이동했어요.`);}
document.addEventListener('keydown',e=>{if(!state.adminUnlocked||document.querySelector('dialog[open]')||app.inert||e.target.closest?.('input,textarea,select,[contenteditable="true"]')||!/^(map|facility|activity)/.test(activeRoute))return;const dir=e.key==='PageDown'||(e.shiftKey&&e.key==='ArrowRight')?1:e.key==='PageUp'||(e.shiftKey&&e.key==='ArrowLeft')?-1:0;if(!dir)return;e.preventDefault();teacherMove(dir);});
function resumeRoute(){
 const current=state.records[resumeActivity];
 if(Number.isInteger(resumeActivity)&&activityOpen(state,resumeActivity)&&current&&!current.example&&current.workComplete!==true&&(!current.done||current.workComplete===false))return 'activity/'+resumeActivity;
 const next=Array.from({length:10},(_,i)=>i).find(i=>!state.completed.includes(i)&&activityOpen(state,i));
 if(next!==undefined)return 'activity/'+next;
 return certificateEligible(state)?'ending':'map';
}
// Title screen (2026-11-22 우당탕 양식): picture, logo in the upper centre, two buttons below, sound and settings only.
// Voices, the story, and the mission entry live in settings.
function hasProgress(){return Object.keys(state.records).length>0||state.completed.length>0||state.introSeen;}
function home(){
 const saved=hasProgress();
 app.innerHTML=`<section class="screen home-screen"><img class="home-art" src="${asset('home')}" alt="강과 초록 도시를 바라보는 따뜻한 기후 연구실"><div class="home-cast" aria-hidden="true"><img class="home-parrot" src="${ipsaeArt}" alt=""><img class="home-otter" src="${asset('home-otter')}" alt=""></div><h1 class="home-title"><img class="home-logo" src="${asset('logo-title')}" alt="기후 미래 작전실"></h1><div class="home-buttons"><button class="button ${saved?'ghost':'gold'}" id="start">${saved?'새로 시작':'시작하기'}</button><button class="button gold" id="continue" ${saved?'':'disabled hidden'}>이어 하기</button></div><div class="home-credit">기획·제작: 옐샘 & ⓒ 아이스크림미디어</div>${hud(true)}</section>`;
 const begin=()=>story(()=>{state.introSeen=true;save();go('map');});
 app.querySelector('#start').onclick=()=>{if(!hasProgress())begin();else confirmNewStart(begin);};
 app.querySelector('#continue').onclick=()=>{if(!hasProgress())return;if(!state.introSeen)begin();else go(resumeRoute());};
}
async function openMission(){
 const {signal}=screenRequest;
 try{
  const [module]=await waitForScreen(Promise.all([import('./play-mission.js'),loadStyle('./play-mission.css','concept-style')]),signal);
  if(!signal.aborted)module.openPlayMission();
 }catch{if(!signal.aborted)announce('도시 운영 미션을 열지 못했어요. 새로고침한 뒤 다시 열어 주세요.');}
}
function screenLoading(host,text){
 host.innerHTML='<div class="map-load-status" role="status"></div>';host.firstChild.textContent=text;
}
function screenError(host,title,kind,retry,direct){
 const focused=host.contains(document.activeElement)||document.activeElement===document.body;
 host.innerHTML=`<div class="map-load-status screen-load-status"><section class="screen-load-card"><h1 tabindex="-1">${title}</h1><p role="alert">저장한 탐구 기록은 그대로예요.</p><div class="screen-load-actions"><button class="button ${direct?'secondary':'primary'}" type="button">다시 열기</button></div></section></div>`;
 host.firstChild.dataset.screenLoad=kind;
 const actions=host.querySelector('.screen-load-actions');actions.firstChild.onclick=retry;
 if(direct){
  const button=document.createElement('button');button.className='button gold';button.type='button';button.textContent=direct.label;button.onclick=()=>go(direct.route);actions.append(button);
 }
 if(focused&&!document.querySelector('dialog[open]'))host.querySelector('h1').focus({preventScroll:true});
}
function directFromMap(){
 const route=resumeRoute();
 if(route==='ending')return {route,label:'최종 보고로 가기'};
 if(route==='map')return null;
 const i=Number(route.split('/')[1]);
 return {route,label:i===0?'첫 활동 시작':`${stages[Math.floor(i/2)].activities[i%2]} 시작`};
}
function refreshTeacherDock(){
 app.querySelector('.teacher-dock')?.remove();
 app.querySelector('.screen')?.classList.remove('teacher-on');
 teacherDock();
}
async function map(){
 app.innerHTML=`<section class="screen map-screen"><div id="map-host"></div>${hud()}</section>`;
 const host=app.querySelector('#map-host'),{signal}=screenRequest;
 screenLoading(host,'연구기지 지도를 준비해요…');
 const request=new AbortController(),cancel=()=>request.abort();
 signal.addEventListener('abort',cancel,{once:true});
 const code=waitForScreen(import('./map.js'),request.signal).catch(()=>{throw mapCodeFailure;});
 try{
 const [module,art]=await Promise.all([code,mapArt||loadMapArt(ipsaeArt,ipsaeWalkArt,request.signal)]);
 if(signal.aborted)return;
 // 성취 카드: 악당의 세 번째 타격이 저장되면(onMapHits, 기록 2→3) 퇴장 뒤 카드를 띄운다. 카드가 열린 동안 #app이 inert라 지도·악당이 쉬고,
 // 카드 차례(hold)에는 악당 모듈도 멈춰 다섯 악당 파이널이 카드를 닫은 뒤에 열린다.
 // 전투·보상 소리는 서로 겹쳐 나고 화면 조작음·발자국에 끊기지 않는다. 마지막 악당은 축하가 두 번 울리지 않게 3타 소리만 내고,
 // 축하는 카드의 컬렉션 완성 징글이 맡는다. 지도 파이널 창과 파이널 곡은 카드를 넣고 그 징글이 끝난 뒤에 열린다(celebrating).
 audio.prepareEffects();cleanup=module.mountMap(host,{state,save,go,icon,announce,reading:on=>audio.focus(on),opened:takeOpened(),footstep:on=>on?audio.step():audio.stopSteps(),celebrating:()=>rewardCardPending()||audio.celebrating(),onMapHits:(before,after)=>awardRewardCards(before,after,()=>state.mapHits,()=>activeRoute==='map'&&host.isConnected),hold:rewardCardDue,tone:(kind,hits)=>audio.effect(kind==='hit'?'map-hit-'+hits:kind==='finish'||kind==='victory'&&rewardCardPending()?'map-hit-3':'map-'+kind),takeRestorations:()=>{if(studentState)return [];const ids=[...pendingRestoration];pendingRestoration.clear();return ids;},talkToIpsae(stage){
  const voiceId=`map-${stage}`,line=voiceLines[voiceId];
  const d=dialog(`<h2 id="map-npc-name">앵무새 잎새</h2><div class="npc-dialogue-grid">${npcPortrait(line.speaker)}<div class="npc-dialogue-copy"><p>${esc(line.text)}</p></div></div>`,'npc-facility-dialog');
  d.setAttribute('aria-labelledby','map-npc-name');
  voiceControl(d.querySelector('.npc-dialogue-copy'),voiceId,{autoplay:true});
 }},art);
 mapArt=art;
 refreshTeacherDock();
 }catch(error){
  if(signal.aborted)return;
  const kind=error===mapCodeFailure?'code':'assets';
  mapArt=undefined;
  screenError(host,'지도를 불러오지 못했어요',kind,kind==='code'?()=>location.reload():()=>go('map'),directFromMap());
 }finally{signal.removeEventListener('abort',cancel);request.abort();}
}
function facility(id){
 const s=stages[id],next=s.activities.findIndex((_,j)=>!state.completed.includes(id*2+j)&&activityOpen(state,id*2+j)),finished=chapterDone(state,id);
 app.innerHTML=`<section class="screen facility-screen"><img class="facility-art" src="${asset(s.background)}" alt="${s.name}의 2D 연구 장면"><header class="facility-copy"><h1>${s.name}</h1><p>${s.subtitle}</p></header><div class="facility-activities" aria-label="${s.name}의 두 탐구">${s.activities.map((name,j)=>{const i=id*2+j,done=state.completed.includes(i),open=activityOpen(state,i);return `<button class="activity-card ${done?'done':''} ${open?'':'locked'} ${j===next?'next-research':''}" data-activity="${i}" aria-label="${name}${done?', 완료한 탐구 다시 열기':!open?', 앞 탐구 뒤에 열려요':''}" ${!open?'disabled':''}><span class="activity-card-visual">${artImage(activityArt[i],'chapter-art',true)}<span class="activity-card-state">${icon(done?'check':open?j===0?s.icon:'book':'lock')}</span></span><span class="activity-order" aria-label="탐구 ${j+1}">${j+1}</span><h2>${name}</h2><span class="card-go">${done?'다시 탐구':open?'탐구 시작':'앞 탐구 뒤에 열려요'} ${icon(open?'arrow':'lock')}</span></button>`;}).join('')}${finished?`<button class="button gold facility-return" data-nav="map">${icon('map')} 지도에서 이어가기 ${icon('arrow')}</button>`:''}</div><button class="guide-character" aria-label="${id===2||id===4?'물방울':'잎새'}의 도움말" aria-haspopup="dialog"><img src="${id===2||id===4?asset('otter'):ipsaeArt}" alt=""><span>도움</span></button>${hud()}</section>`;
 app.querySelectorAll('[data-activity]').forEach(b=>b.onclick=()=>go('activity/'+b.dataset.activity));
 const clips=s.activities.map((name,j)=>({name,index:id*2+j})).filter(c=>state.completed.includes(c.index));
 if(clips.length){app.querySelector('.facility-activities').insertAdjacentHTML('beforeend',`<nav class="facility-clips" aria-label="완료한 탐구의 개념 영상">${clips.map(c=>`<button class="button secondary" data-clip="${c.index}" aria-label="${esc(c.name)} 개념 영상">${icon('play')} ${c.index%2+1}번 개념 영상</button>`).join('')}</nav>`);app.querySelectorAll('[data-clip]').forEach(b=>b.onclick=()=>openConcept({index:+b.dataset.clip,dialog,audio,icon,next:()=>{},label:'시설로 돌아가기'}));}
 app.querySelector('.guide-character').onclick=()=>{
  const voiceId=`facility-${id}`, line=voiceLines[voiceId], name=npcName(line.speaker);
  const d=dialog(`<h2 id="facility-npc-name">${name}</h2><div class="npc-dialogue-grid">${npcPortrait(line.speaker)}<div class="npc-dialogue-copy"><p>${esc(line.text)}</p></div></div>`,'npc-facility-dialog');
  d.setAttribute('aria-labelledby','facility-npc-name');
  voiceControl(d.querySelector('.npc-dialogue-copy'),voiceId,{autoplay:true});
 };
}
async function openConcept(options){
 const {signal}=screenRequest;
 try{
  const module=await waitForScreen(import('./concept-player.js'),signal);
  if(!signal.aborted&&!document.querySelector('dialog[open]'))module.openConcept(options);
 }catch{if(!signal.aborted)announce('개념 영상을 열지 못했어요. 활동은 계속할 수 있어요.');}
}
async function activity(index){
 const s=stages[Math.floor(index/2)];
 app.innerHTML=`<section class="screen activity-screen"><img class="scene-bg" src="${asset(s.background)}" alt=""><div id="activity-host"></div>${hud()}</section>`;
 const host=app.querySelector('#activity-host'),{signal}=screenRequest;
 screenLoading(host,'탐구 도구를 준비해요…');
 if(index>=8&&!studentState&&!saveWarning&&await outdatedRelease()){
  if(!signal.aborted&&navigator.onLine){
   const url=new URL(location.href);
   const from=new URL(import.meta.url).pathname.split('/')[1];
   if(url.searchParams.get('from')!==from){
    url.searchParams.set('from',from);location.replace(url.href);return;
   }
  }
 }
 if(signal.aborted)return;
 let activityModule;
 try{activityModule=await waitForScreen(loadActivity(index),signal);}
 catch{if(!signal.aborted)screenError(host,'활동을 불러오지 못했어요','activity',()=>location.reload());return;}
 if(signal.aborted)return;
 const focus=document.activeElement===document.body||host.contains(document.activeElement);
 const advance=()=>go(state.records[index]?.example?'facility/'+s.id:index%2===0?'activity/'+(index+1):'map');
 const nextLabel=()=>state.records[index]?.example?'시설로 돌아가기':index%2===0?'다음 연구 시작':'지도에서 변화 보기';
 const watch=reward=>openConcept({index,dialog,audio,icon,next:advance,label:nextLabel(),reward});
 cleanup=activityModule.mountActivity(host,{index,state,save,teacherPlayback,icon,asset,announce:message=>{live.textContent=message;},effect:name=>audio.effect(name),watchConcept:()=>openConcept({index,dialog,audio,icon,next:()=>{},label:'활동으로 돌아가기'}),continueActivity:advance,continueLabel:nextLabel,complete:summary=>{
  const record=state.records[index]??={};record.done=true;state.summaries[index]=summary;
  const example=record.example===true;
  const wasDone=chapterDone(state,s.id);
  // A run is recorded only when it was tracked: a first finish, a fresh replay (earnedRecord), or an activity already on record.
  if(!example){if(!state.completed.includes(index)||record.earnedRecord||state.achievement?.[index])state.achievement={...state.achievement,[index]:betterEvidence(state.achievement?.[index],runEvidence(record))};if(!state.completed.includes(index))state.completed.push(index);}
  if(!wasDone&&chapterDone(state,s.id)&&!studentState)pendingRestoration.add(s.id);
  save();const ring=audio.effect();
  const chapter=chapterDone(state,s.id);
  // 2026-12-22: the film, its first spoken caption and the badge line wait for the completion chime to ring out, so the
  // chime is never under a voice. Leaving the screen in that half second opens nothing. true: the files are not decoded
  // yet (the very first tap) and the synthesized fanfare of about 0.56 s rang instead.
  return new Promise(done=>setTimeout(done,ring===true?600:typeof ring==='number'?ring*1000:0)).then(()=>signal.aborted?undefined:watch(example?'교사용 예시 탐구':chapter?s.badge+' 배지 획득!':'탐구 기록 저장 완료'));
 }});
 if(focus&&!document.querySelector('dialog[open]')){const heading=host.querySelector('h1');heading?.setAttribute('tabindex','-1');heading?.focus({preventScroll:true});}
}
async function settings(){
 const {signal}=screenRequest;let content;
 try{({content}=await waitForScreen(import('./settings-content.js'),signal));}
 catch{if(!signal.aborted)announce('설정을 불러오지 못했어요. 다시 눌러 주세요.');return;}
 if(signal.aborted||document.querySelector('dialog[open]'))return;
 const s=audio.settings;const paras=items=>items.map(t=>`<p>${esc(t)}</p>`).join('');
 const d=dialog(`<div data-science-settings><h2>설정</h2><div class="settings-scroll science-settings-body"><div class="science-settings-audio"><div class="settings-row"><label for="bgm">배경 음악</label><button id="bgm" class="switch" aria-pressed="${s.bgm}">${s.bgm?'켜짐':'꺼짐'}</button></div><div class="settings-row"><label for="sfx">효과음</label><button id="sfx" class="switch" aria-pressed="${s.sfx}">${s.sfx?'켜짐':'꺼짐'}</button></div><div class="settings-row settings-voice"><label for="voice">목소리</label><button id="voice" class="switch" aria-pressed="${s.voice}">${s.voice?'켜짐':'꺼짐'}</button></div><label class="volume-label" for="volume">배경 음악 크기 <output id="volume-value">${s.volume}</output></label><input id="volume" type="range" min="0" max="100" step="5" value="${s.volume}" ${s.bgm?'':'disabled'}><label class="volume-label" for="sfx-volume">효과음 크기 <output id="sfx-volume-value">${s.sfxVolume}</output></label><input id="sfx-volume" type="range" min="0" max="100" step="5" value="${s.sfxVolume}" ${s.sfx?'':'disabled'}></div><div class="science-settings-actions"><div class="settings-wide settings-guide-voice" data-guide-voice><span class="settings-guide-voice-label">안내 목소리 듣기</span><small>AI 생성 음성</small></div><button class="button secondary settings-wide" id="replay-story">이 연구를 하는 이유 다시 보기 ${icon('play')}</button><button class="button secondary settings-wide" id="replay-ending" ${state.finalized?'':'disabled'}>엔딩 다시 보기 ${state.finalized?icon('play'):'· 최종 보고 후 열려요'}</button><button class="button secondary settings-wide" id="get-certificate" ${state.finalized?'':'disabled'}>인증서 받기 ${state.finalized?icon('download'):'· 최종 보고 후 열려요'}</button><button class="button secondary settings-wide" id="open-mission">도시 운영 미션</button></div><details class="settings-section teacher-tools"><summary>교사용 도구</summary>${teacherPlayback.panel()}<p>수업 시연용이에요. 보안 비밀번호가 필요한 기능이 아니에요. 전체 해금은 접근만 열며, 완료·보상·인증서를 자동으로 만들지 않아요.</p><button class="button secondary" id="admin-unlock" aria-pressed="${state.adminUnlocked}">${state.adminUnlocked?'모두 열림 · 다시 누르면 닫기':'모든 단계 한 번에 열기'}</button><p>시연은 임시 사본에서 진행하며 새로고침하거나 다시 누르면 학생의 원래 진행으로 돌아가요. 선행 기록이 없으면 예시 자료라고 표시돼요.</p></details><details class="settings-section"><summary>앱 정보 · 배움과 보상</summary><p><strong>탐구 목적</strong> ${content.purpose}</p><p><strong>미션 보상</strong> ${content.reward}</p><p><strong>남는 배움</strong> ${content.learning}</p><p>기후 미래 작전실 v${VERSION} · 기획·제작: 옐샘 & ⓒ 아이스크림미디어</p><p>완료한 연구 ${state.completed.length} / 10 · 복구한 시설 ${stages.filter(x=>chapterDone(state,x.id)).length} / 5</p><button class="button secondary" id="export-record">내 탐구 기록 내려받기 ${icon('download')}</button></details><details class="settings-section"><summary>학생용 가이드</summary>${paras([...content.student,'날씨 카드를 바꿔치기하는 악당 가까이에서 원형 버튼이나 스페이스바를 눌러요.'])}</details><details class="settings-section"><summary>교사용 가이드</summary>${paras(content.teacher)}<details><summary>성취기준</summary><p>${content.disclaimer}</p>${paras(content.standards)}</details></details><details class="settings-section"><summary>이미지·소리·저작권 고지</summary>${paras(content.credits)}<details><summary>자료 출처 모아 보기</summary>${paras(content.sources)}</details><p>기획·제작: 옐샘 & ⓒ 아이스크림미디어</p><p>앱 화면 캡처·자체 제작 일러스트·자체 제작 음원은 무단 복제·재배포·전용·상업적 이용을 금지해요.</p><p>외부 공개자료·폰트의 저작권은 각 원저작자와 소장 기관에 있으며, 각 자료의 공개 라이선스와 이용 조건을 따라요.</p></details></div><div class="dialog-footer science-settings-footer"><button class="button secondary" id="reset-progress">탐험 기록 초기화</button><button class="button primary" id="close-settings">닫기</button></div></div>`,'settings-dialog');
 // One close: the footer 「닫기」 stays, the top X goes (2026-11-19 rule). Esc still closes.
 d.querySelector(':scope>.dialog-close').remove();
 const resetDemo=teacherPlayback.bind(d);
 const teacherTools=d.querySelector('.teacher-tools');
 teacherTools.addEventListener('toggle',()=>{
  if(teacherTools.open)teacherTools.scrollIntoView({block:'start',behavior:'instant'});
 });
 const offline=document.createElement('button'),offlineStatus=document.createElement('p');
 offline.type='button';offline.className='button secondary settings-wide';offline.id='prepare-offline';offline.textContent='오프라인 자료 받기';
 offlineStatus.setAttribute('role','status');d.querySelector('.settings-scroll').append(offline,offlineStatus);
 offline.onclick=async()=>{
  offline.disabled=true;offlineStatus.textContent='탐구 자료를 준비해요…';
  try{await prepareOffline((done,total)=>{offlineStatus.textContent=`탐구 자료 ${done} / ${total}`;});offlineStatus.textContent='자료 준비가 끝났어요. 연결이 끊겨도 탐구할 수 있어요.';}
  catch{offlineStatus.textContent='자료를 받지 못했어요. 연결을 확인하고 다시 눌러 주세요.';offline.disabled=false;}
 };
 const sync=()=>{audio.save();if(!s.voice)stopNarration();app.querySelector('[data-sound]').innerHTML=icon(audio.anyOn()?'sound':'mute');app.querySelector('[data-sound]').setAttribute('aria-label',audio.anyOn()?'전체 소리 끄기':'전체 소리 켜기');};
 for(const key of ['bgm','sfx','voice'])d.querySelector('#'+key).onclick=e=>{s[key]=!s[key];e.currentTarget.setAttribute('aria-pressed',String(s[key]));e.currentTarget.textContent=s[key]?'켜짐':'꺼짐';d.querySelector('#volume').disabled=!s.bgm;d.querySelector('#sfx-volume').disabled=!s.sfx;sync();};
 d.querySelector('#volume').oninput=e=>{s.volume=Number(e.target.value);d.querySelector('#volume-value').textContent=s.volume;sync();};
 // The effect size only scales effects; a short tap previews the new level.
 d.querySelector('#sfx-volume').oninput=e=>{s.sfxVolume=Number(e.target.value);d.querySelector('#sfx-volume-value').textContent=s.sfxVolume;sync();};
 d.querySelector('#sfx-volume').onchange=()=>audio.effect('tap');
 // Guide voices that used to sit on the title screen: the welcome line and Ipsae's greeting (two different recordings).
 const guide=d.querySelector('[data-guide-voice]'),guideLabel=guide.querySelector('small');
 for(const [id,label] of [['welcome-1','환영 인사'],[hasProgress()?'home-bubble-back':'home-bubble-new','잎새 인사']]){const b=voiceControl(guide,id);b.textContent=label;b.classList.add('button','secondary','small');guideLabel.before(b);}
 // The row already says 「AI 생성 음성」; keep only the useful status lines (errors, voice switched off).
 guide.addEventListener('click',()=>guide.querySelectorAll('.voice-status').forEach(st=>{if(st.textContent==='AI 생성 음성')st.textContent='';}));
 d.querySelector('#open-mission').onclick=()=>{d.close();openMission();};
 d.querySelector('#close-settings').onclick=()=>d.close();d.querySelector('#replay-story').onclick=()=>{d.close();story();};d.querySelector('#replay-ending').onclick=()=>{d.close();go('ending');};d.querySelector('#get-certificate').onclick=()=>{d.close();certificate();};
 d.querySelector('#admin-unlock').onclick=e=>{if(!studentState){studentState=state;state=structuredClone(state);state.adminUnlocked=true;}else{state=studentState;studentState=null;resetDemo();}e.currentTarget.setAttribute('aria-pressed',String(state.adminUnlocked));e.currentTarget.textContent=state.adminUnlocked?'교사 미리보기 종료':'모든 단계 한 번에 열기';announce(state.adminUnlocked?'교사 미리보기예요. 시연 기록은 학생 기록에 저장되지 않아요.':'학생의 원래 기록으로 돌아왔어요.');d.addEventListener('close',()=>go(state.route),{once:true});};
 d.querySelector('#export-record').onclick=()=>download('기후미래_탐구기록.json',JSON.stringify({game:'기후 미래 작전실',version:VERSION,completed:state.completed,records:state.records,summaries:state.summaries},null,2),'application/json');
 try{const previous=storage.getItem(SAVE_KEY+':before-reset');if(previous){const button=document.createElement('button');button.className='button secondary';button.id='export-reset-backup';button.textContent='초기화 직전 기록 내려받기';button.onclick=()=>download('기후미래_초기화전_기록.json',previous,'application/json');d.querySelector('#export-record').after(button);}}catch{}
 d.querySelector('#reset-progress').onclick=()=>{d.close();confirmReset();};
}
function confirmReset(){const d=dialog('<h2>탐구 기록을 초기화할까요?</h2><p>진행한 활동을 처음부터 시작해요. 초기화 직전 기록 한 개는 이 기기에 보관하며, 다음 초기화 때 교체돼요. 소리 설정은 남아요. 도시 운영 미션은 미션 창의 기록 초기화로 따로 지울 수 있어요. 중요한 기록은 먼저 내려받아 주세요.</p><div class="dialog-footer"><button class="button secondary cancel-reset">취소</button><button class="button danger confirm-reset">기록 지우기</button></div>');d.querySelector('.cancel-reset').onclick=()=>d.close();d.querySelector('.cancel-reset').focus();d.querySelector('.confirm-reset').onclick=()=>{if(!wipeProgress())return;d.close();go('home');announce('초기화했어요. 직전 기록은 이 기기에 보관했어요.');};}
// Shared by 「탐험 기록 초기화」 and the title's 「새로 시작」: keep one backup, then start from a fresh record.
function wipeProgress(){if(studentState){announce('교사 미리보기를 종료한 뒤 초기화해 주세요.');return false;}if(!loaded.reset().ok){storageNotice('기존 기록 보관 또는 저장을 완료하지 못해 초기화를 취소했어요. 기록을 내려받아 주세요.');return false;}cleanup();cleanup=()=>{};state=freshState();pendingRestoration.clear();resumeActivity=null;return true;}
function confirmNewStart(begin){const d=dialog('<h2>기존 탐구 기록을 지우고 새로 시작할까요?</h2><p>연구 기록과 복구한 시설이 이 기기에서 지워져요. 지우기 직전 기록 한 개는 이 기기에 보관해요. 소리 설정과 도시 운영 미션 기록은 그대로예요.</p><div class="dialog-footer"><button class="button secondary cancel-reset">취소</button><button class="button danger confirm-reset">기록 지우고 시작</button></div>');d.querySelector('.cancel-reset').onclick=()=>d.close();d.querySelector('.cancel-reset').focus();d.querySelector('.confirm-reset').onclick=()=>{if(!wipeProgress())return;d.close();go('home');begin();};}
// Before the last report three wrong headlines are put right with the learner's own records. If the newsroom cannot open, the report does.
async function newsroom(){
 app.innerHTML=`<section class="screen news-screen"><h1 class="sr-only">까치 신문 바로잡기</h1><div class="news-host"></div>${hud()}</section>`;
 const {signal}=screenRequest,host=app.querySelector('.news-host');screenLoading(host,'신문사 문을 열고 있어요.');
 try{const {mountNews}=await waitForScreen(loadNews(),signal);mountNews(host,{state,save,effect:kind=>audio.effect(kind),signal,onDone:()=>go('ending')});}
 catch{if(!signal.aborted){report();wireHud();}}
}
function ending(){if(newsDue(state))newsroom();else report();}
function report(){
 app.innerHTML=`<section class="screen ending-screen"><img class="scene-bg" src="${asset('home')}" alt="다시 연결된 기후 미래 작전실"><div class="ending-copy"><header class="ending-summary"><h1>${state.finalized?'우리의 탐구는 계속돼요':'다섯 연구 기록이 모두 연결됐어요'}</h1><p>${state.finalized?'모형 속 답을 찾았다면, 이제 생활 속 작은 실천을 이어가요.':'모은 발견으로 작전실을 켜고 탐구를 마무리해요.'}</p></header><div class="report-records" role="list" aria-label="연결한 다섯 연구 기록">${stages.map(s=>`<div class="report-record connected" data-record="${s.id}" role="listitem">${artImage(chapterArt[s.id],'report-art',true)}<span>${s.reward}</span><span class="report-record-check" aria-label="완료">${icon('check')}</span></div>`).join('')}</div><div class="final-actions"><button class="button primary" id="finalize">${state.finalized?'탐구 인증서 받기':'작전실 켜고 인증서 받기'} ${icon('trophy')}</button><button class="button secondary" id="back-map">연구기지 돌아보기</button>${state.finalized?'<button class="button secondary" id="replay-finale">마무리 영상 다시 보기</button>':''}</div><div class="ending-voice"></div></div>${hud()}</section>`;

 voiceControl(app.querySelector('.ending-voice'),state.finalized?'ending-2':'ending-1');
 app.querySelector('#back-map').onclick=()=>go('map');app.querySelector('#finalize').onclick=()=>{if(!certificateEligible(state))return;if(!state.finalized&&!studentState)pendingRestoration.add(5);const first=!state.finalized;state.finalized=true;if(first)state.finalizedAt=Date.now();save();audio.effect();if(first)finaleFilm();else certificate();};app.querySelector('#replay-finale')?.addEventListener('click',()=>finaleFilm(()=>{}));
}
// The finale film plays before the certificate; if it cannot play, the certificate opens directly.
function finaleFilm(after=certificate){import('./story-film.js').then(({openStoryFilm})=>openStoryFilm({id:'finale',dialog,icon,after,fallback:after})).catch(after);}
function certificate(){
 if(state.adminUnlocked){announce('교사 미리보기에서는 인증서를 발급하지 않아요.');return;}
 if(!state.finalized||!certificateEligible(state))return;
 openCertificate({dialog,icon,date:doneDate(),highlights:researchHighlights(),badges:stages.map(s=>s.badge),announce,onImpact:()=>audio.effect('map-contact')});
}
function download(filename,data,type){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
// Completion date on the certificate (saves finished before this was stored show the day it is opened).
const doneDate=()=>new Date(state.finalizedAt||Date.now()).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'});
function researchHighlights(){const practice=sourceActivityRecord(state.records[7])?.practiceText||'나에게 맞는 생활 실천 약속';const r=sourceActivityRecord(state.records[9]);const result=r?.checked?.heat&&r?.checked?.rain?'놀이터에 그늘을 만들고 정류장 앞길에 빗물이 스며들게 한 뒤 같은 날씨로 확인했어요.':'내 도시를 같은 조건에서 다시 시험했어요.';return [practice,result];}
window.addEventListener('hashchange',()=>go(location.hash.slice(1)));
window.addEventListener('error',()=>announce('화면을 처리하다 문제가 생겼어요. 홈으로 이동해 다시 이어가 주세요. 저장된 기록은 남아 있어요.'));
if(loaded.error)storageNotice('이전 기록을 읽지 못해 자동 저장을 멈췄어요. 원본은 보존되어 있어요. 현재 활동은 기록 내려받기로 보관해 주세요.');
go(location.hash.slice(1)||state.route);
registerOffline().catch(()=>{});
