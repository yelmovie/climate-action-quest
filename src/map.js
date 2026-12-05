import { createMapCamera, bindMapCameraPointer, mapLabelGuard } from './map-camera.js';
import { mountMapEncounters } from './map-encounters.js';
import { voiceLines } from './voice-lines.js';
import { playVillainVoice, isVillainSpeaking, voiceReady } from './narration.js';
import { encounterLook,encounterStage,loadEncounterActor,drawEncounterActor } from './map-encounter-theme.js';
import { buildingReveal, paintRestoredBuildings } from './building-restoration.js';
import {ipsaeWalkFrame} from './characters.js';
import { drawMapSprite } from './map-sprite.js';
import {assistMapStep} from './map-controls.js';
import {loadFutureProps,futureKey,paintFutureCity} from './future-city.js';
import {mountMapWeather,mapSprite} from './map-weather.js';
import {mountRepair} from './map-repair.js';
import {world,nodePoint,projectPath,routeTo,isWalkable,inputVector} from './world.js';
import {stages,chapterDone,stageOpen,certificateEligible} from './state.js';
// Exploration fills the screen; overview contains the entire world. The camera follows the walker at FOLLOW
// times the cover scale; dragging, or hand mode, frees the camera until the walker moves again.
const FOLLOW=1.4;
// One footstep every STEP_MS while the walker really moves.
const STEP_MS=300;
// Place medal width in map pixels (6.4% of the map, map-upgrade.css); the name sign hangs on the building above it.
const MEDAL=world.width*.064;
export function mountMap(host,{state,save,go,icon,announce,tone,reading=()=>{},talkToIpsae,takeRestorations,onMapHits=()=>{},hold=()=>false,footstep=()=>{},celebrating=()=>false,opened=false},[mapArt,sheet,parrot,parrotWalk]){
 const isRestored=id=>id===5?state.finalized:chapterDone(state,id),placeState=b=>isRestored(b.stage)?'done':(b.stage===5?certificateEligible(state):stageOpen(state,b.stage))?'open':'locked';
 const point=projectPath(state.position),p={x:point.x,y:point.y},follower={x:p.x-42,y:p.y+12};let route=[],target=null,frame=0,last=0,raf=0,direction=0,birdDirection=0,birdDistance=0,birdMoving=false,disposed=false,walk=false,lastSave=0;
 let padKey=null,lastStep=-Infinity,stepping=false;const held=new Set(),trail=[{...follower},{...p}],reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const next=stages.find(s=>!chapterDone(state,s.id));
 host.innerHTML=`<div id="map-viewport" tabindex="0" aria-label="연구기지 지도. 방향키 또는 WASD로 걸어요. 장소 메달이나 길을 누르면 길을 따라 자동으로 이동해요. 지도를 끌면 주변을 둘러볼 수 있어요."><div class="map-world"><canvas class="map-actors" width="1672" height="941" aria-hidden="true"></canvas><div class="map-light-layer" aria-hidden="true"></div>${world.buildings.map(b=>{const s=stages[b.stage],kind=placeState(b),door=nodePoint(b.node);return `<button class="map-node ${kind==='done'?'restored':kind==='locked'?'locked':'current'}" data-building="${b.stage}" data-state="${kind}" style="left:${door.x/world.width*100}%;top:${door.y/world.height*100}%" aria-label="${s?`${b.stage+1}번 ${s.name}`:'중앙 작전실'}${kind==='done'?', 복구 완료':kind==='locked'?', 먼저 앞 연구를 마쳐요':', 누르면 걸어가요'}"><span class="map-medal-hit" aria-hidden="true"></span><span class="map-label" style="left:${50+(b.label.x-door.x)/MEDAL*100}%;top:${50+(b.label.y-door.y)/MEDAL*100}%">${s?.name||'중앙 작전실'}</span></button>`;}).join('')}<button class="companion-talk" aria-label="앵무새 잎새에게 다음 할 일 물어보기" aria-haspopup="dialog"><span>…</span></button></div></div><div class="map-bottom"><div class="map-stack map-stack-left"></div><div class="map-stack map-stack-right"><section class="map-next-card" aria-label="다음 목적지"><div class="map-tools"><button class="map-tool" data-map-overview aria-pressed="false"></button><button class="map-tool" data-map-hand aria-label="손으로 지도 이동" title="손으로 지도 이동" aria-pressed="false">${icon('hand')}</button></div><button class="button gold map-action${state.finalized?'':' map-next-cue'}">${next?`${next.name}로 가기`:state.finalized?'작전실 가기':'보고하러 가기'} ${icon('arrow')}</button></section></div></div>`;
 if(state.adminUnlocked||stages.some(s=>chapterDone(state,s.id)))mountRepair(host,{state,save,kind:'city',preview:state.adminUnlocked,available:stages.filter(s=>chapterDone(state,s.id)).map(s=>({id:s.id,label:s.name}))});
 const futureProps=loadFutureProps(),art={bead:mapSprite('bead'),burst:mapSprite('burst'),plot:mapSprite('plot'),sparkle:mapSprite('sparkle')};
 const repairPanel=host.querySelector('.map-repair');if(repairPanel)host.querySelector('.map-stack-left').append(repairPanel);
 const viewport=host.querySelector('#map-viewport'),layer=host.querySelector('.map-world'),canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d'),talk=host.querySelector('.companion-talk'),overviewButton=host.querySelector('[data-map-overview]'),handButton=host.querySelector('[data-map-hand]');
 mapArt.className='map-art';mapArt.alt='숲과 강 사이 여섯 연구 시설이 흙길과 다리로 연결된 마을';layer.prepend(mapArt);
 const nextButton=host.querySelector('.map-action'),nextLabel=nextButton.innerHTML;
 const restoredIds=takeRestorations?.()??[],reveal=buildingReveal(reduced,restoredIds);
 const weather=mountMapWeather(host,{state,fresh:reduced?[]:restoredIds});
 host.querySelector('.map-light-layer').dataset.weather=weather.today.id;
 // Place medals are pictures under the actor canvas (the walker stands on them); the .map-node button above takes the tap.
 const medals=document.createElement('div');medals.className='map-medals';medals.setAttribute('aria-hidden','true');
 medals.innerHTML=world.buildings.map(b=>{const kind=placeState(b),door=nodePoint(b.node),fresh=restoredIds.includes(b.stage)?' just-done':opened&&kind==='open'?' just-opened':'';return `<span class="map-medal${fresh}" data-medal="${b.stage}" data-state="${kind}" style="left:${door.x/world.width*100}%;top:${door.y/world.height*100}%"><img class="medal-burst" src="/assets/map-upgrade/burst.webp" alt=""><img class="medal-face" src="/assets/map-upgrade/medal-${b.stage}.webp" alt=""><img class="medal-badge" src="/assets/map-upgrade/badge-${kind==='locked'||fresh===' just-opened'?'lock':'check'}.webp" alt=""><img class="medal-spark" src="/assets/map-upgrade/sparkle.webp" alt=""></span>`;}).join('');
 mapArt.after(medals);
 let lastRestoration=null;
 const camera=createMapCamera({width:world.width,height:world.height,baseZoom:FOLLOW,focusY:.46,reduced:()=>matchMedia('(prefers-reduced-motion: reduce)').matches});
 // Achievement cards (main.js): onMapHits(before, after) reports every villain hit save. An open card makes #app inert,
 // and hold() is true while a won card waits for its turn: walking, the camera and the villains (with their
 // all-villains finale) rest until the card is put away.
 const frozen=()=>!!host.closest('[inert]');
 const blocked=()=>disposed||document.hidden||!!document.querySelector('dialog[open]')||!!host.querySelector('.map-repair[open]')||frozen()||hold();
 // A node that opened since the map was last shown (main.js) gets its cue first; the villains hold their
 // arrival cue and greeting until it has rung, so the greeting voice never starts on top of it.
 const openHold=opened?performance.now()+800:0;
 if(opened)setTimeout(()=>{if(!blocked())tone('open',0);},150);
 const encounterStages=state.adminUnlocked?[]:stages.flatMap(s=>{
  const b=world.buildings.find(b=>b.stage===s.id),anchor=nodePoint(b.node);
  const node=world.edges.find(([from,to])=>from===b.node||to===b.node).find(point=>point!==b.node);
  const p=nodePoint(node),d=Math.hypot(p.x-anchor.x,p.y-anchor.y)||1;
  const next=world.edges.find(edge=>edge.includes(node)&&!edge.includes(b.node))?.find(point=>point!==node);
  const k=next===undefined?p:nodePoint(next),dl=Math.hypot(k.x-p.x,k.y-p.y)||1;
  const depth=72,fromDoor=Math.min(1,depth/d),onNext=Math.min(1,Math.max(0,depth-d)/dl);
  return chapterDone(state,s.id)?[encounterStage(s.id,s.id,s.name,{x:anchor.x+(p.x-anchor.x)*fromDoor+(k.x-p.x)*onNext,y:anchor.y+(p.y-anchor.y)*fromDoor+(k.y-p.y)*onNext})]:[];
 });
 const encounters=mountMapEncounters({reading,requiredFoes:5,host:viewport,clearStage:()=>restoredIds.filter(id=>id!==5).at(-1),stages:encounterStages,progress:state.mapHits,onSave:patch=>{const before=state.mapHits;state.mapHits={...before,...patch};save();weather.update();onMapHits(before,state.mapHits);},blocked:()=>blocked()||performance.now()<openHold,celebrating,speaking:isVillainSpeaking,ready:voiceReady,reduced:()=>reduced,tone,voice:text=>{const id=Object.keys(voiceLines).find(k=>voiceLines[k].text===text);if(id)playVillainVoice(id,()=>!blocked());},reach:92,contact:23,...encounterLook});
 const heroPose=encounterStages.length?loadEncounterActor('hero'):null,allyPose=encounterStages.length?loadEncounterActor('ally'):null;
 // Only the board pieces that show count as cover: a folded board is its two tags.
 const BOARD_SHOWN='.climate-board:not([data-folded]) .board-face,.climate-board .board-tag';
 const guardLabels=mapLabelGuard(viewport,'.map-node,.map-label','.screen-hud button,.map-bottom button,.map-repair summary,'+BOARD_SHOWN);
 // The board folds while its picture (or the tag row under it) would cover a place the walker can enter now,
 // or any place in the whole-map view. The faded picture keeps its box, so the test does not flicker.
 const boardFace=host.querySelector('.board-face');
 function foldBoard(){
  const f=boardFace.getBoundingClientRect();if(!f.width)return;
  const places=camera.mode==='overview'?'.map-node,.map-node .map-label':'.map-node[data-state=open],.map-node[data-state=open] .map-label';
  boardFace.parentElement.toggleAttribute('data-folded',[...viewport.querySelectorAll(places)].some(e=>{const r=e.getBoundingClientRect();return r.width&&r.left<f.right&&r.right>f.left&&r.top<f.bottom+30&&r.bottom>f.top;}));
 }
 let lastScale=0,lastTransform='';
 const cameraEvents=new AbortController(),{signal}=cameraEvents;
 // Restoration and future-city props live on their own canvas between the map art and the medals; it is repainted only when they change.
 const landscape=document.createElement('canvas');landscape.className='map-landscape';landscape.setAttribute('aria-hidden','true');landscape.width=world.width;landscape.height=world.height;const land=landscape.getContext('2d');mapArt.after(landscape);
  const builtAt={},builtShape={};
 // Dotted trail from the walker to the next place, recomputed only when the walker has moved.
 let guide=[],guideFrom=null;
 function updateGuide(){const b=next?world.buildings.find(b=>b.stage===next.id):certificateEligible(state)&&!state.finalized?world.buildings.find(b=>b.stage===5):null;
  if(!b){guide=[];return;}if(guideFrom&&Math.hypot(guideFrom.x-p.x,guideFrom.y-p.y)<6)return;guideFrom={...p};const door=nodePoint(b.node);guide=Math.hypot(door.x-p.x,door.y-p.y)<60?[]:routeTo(p,door);}
 function apply(){
  if(lastScale!==camera.scale){guardLabels();lastScale=camera.scale;layer.style.width=world.width*lastScale+'px';layer.style.height=world.height*lastScale+'px';lastTransform='';}
  const transform=`translate3d(${camera.x}px,${camera.y}px,0)`;
  if(transform!==lastTransform){layer.style.transform=transform;lastTransform=transform;foldBoard();guardLabels();}
 }
 function tools(){
  const overview=camera.mode==='overview',hand=camera.mode==='hand';
  viewport.classList.toggle('overview',overview);overviewButton.innerHTML=icon(overview?'locate':'fit');
  overviewButton.setAttribute('aria-label',overview?'이전 지도 보기':'지도 전체 보기');overviewButton.title=overviewButton.getAttribute('aria-label');
  overviewButton.setAttribute('aria-pressed',String(overview));handButton.setAttribute('aria-pressed',String(hand));viewport.classList.toggle('hand-on',hand);
 }
 function follow(){clearPointer();if(camera.mode!=='follow'){camera.follow(p);apply();tools();}}
 overviewButton.onclick=()=>{if(blocked())return;clearPointer();cancelRoute();camera.overview(p);apply();tools();announce(camera.mode==='overview'?'지도 전체를 한눈에 보여 줘요.':'이전 시점으로 돌아왔어요.');};
 handButton.onclick=()=>{if(blocked())return;clearPointer();cancelRoute();camera.hand(p);apply();tools();announce(camera.mode==='hand'?'손으로 밀기를 켰어요. 지도를 끌어서 둘러봐요.':'손으로 밀기를 껐어요. 길을 누르면 걸어가요.');};
 if(restoredIds.includes(5))camera.overview(p);
 tools();
 function sprite(pos,row,col,size){if(!sheet.complete||!sheet.naturalWidth)return;const sw=sheet.naturalWidth/4,sh=sheet.naturalHeight/8;drawMapSprite(ctx,sheet,Math.floor(col*sw),Math.floor(row*sh),Math.floor(sw),Math.floor(sh),pos.x-size/2,pos.y-size*.88,size,size);}
 function drawParrot(pos){
  if(!parrot.complete||!parrot.naturalWidth)return;
  const h=64,{width:sw,height:sh,count,rows,footX,footY}=ipsaeWalkFrame;
  ctx.save();ctx.translate(pos.x,pos.y);ctx.scale(birdDirection===1?-1:1,1);
  // The asymmetric tail lies left of the feet, so mirror around the feet, not the image center.
  if(parrotWalk?.complete&&parrotWalk.naturalWidth===sw*count&&parrotWalk.naturalHeight===sh*rows){
   const row=birdDirection===0?1:birdDirection===3?2:0,cell=birdMoving&&!reduced?[1,2,3,2][Math.floor(birdDistance/12)%4]:0;
   const height=h/.86,width=height*sw/sh;
   drawMapSprite(ctx,parrotWalk,cell*sw,row*sh,sw,sh,-width*footX,-height*footY,width,height,true);
  }else{
   const w=h*parrot.naturalWidth/parrot.naturalHeight;
   drawMapSprite(ctx,parrot,0,0,parrot.naturalWidth,parrot.naturalHeight,-w*.62,-h*.975,w,h);
  }
  ctx.restore();
 }
 function draw(time){ctx.clearRect(0,0,world.width,world.height);{const progress=reveal(time),layouts=state.mapRepairLayouts||{};
  // A district laid out on the workbench while the map is open grows its new props in place.
  for(const id in layouts){const shape=JSON.stringify(layouts[id]);if(builtShape[id]!==undefined&&builtShape[id]!==shape)builtAt[id]=time;builtShape[id]=shape;}
  const grow=id=>Math.min(progress(id),builtAt[id]===undefined||reduced?1:Math.min(1,(time-builtAt[id])/900));
  const key=[...restoredIds,...Object.keys(builtAt)].map(id=>grow(Number(id))).join('|')+futureKey([...futureProps,art.plot,art.burst],layouts);
  if(key!==lastRestoration){land.clearRect(0,0,world.width,world.height);paintRestoredBuildings(land,{width:world.width,height:world.height,completed:isRestored,progress,art:mapArt,burst:art.burst});paintFutureCity(land,{images:futureProps,plot:art.plot,sparkle:art.sparkle,completed:isRestored,progress:grow,layouts});lastRestoration=key;}}
  // Golden beads: the walking route, or (standing still) the trail to the next place.
  {const path=route.length?route:guide,bead=art.bead;if(path.length&&bead.complete&&bead.naturalWidth){const gap=route.length?19:24,size=route.length?17:14,shift=reduced?0:(time/55)%gap;let carry=gap-shift,from=p;ctx.save();ctx.globalAlpha=route.length?1:.9;for(const q of path){const d=Math.hypot(q.x-from.x,q.y-from.y);for(let t=carry;t<d;t+=gap)ctx.drawImage(bead,from.x+(q.x-from.x)*t/d-size/2,from.y+(q.y-from.y)*t/d-size/2,size,size);carry=((carry-d)%gap+gap)%gap;from=q;}ctx.restore();}}
  if(frame%6===0)tuckFoes();
  const reactions=encounters.update({hero:p,ally:follower,project:q=>({x:q.x*camera.scale+camera.x,y:q.y*camera.scale+camera.y}),scale:camera.scale,now:time});
  const col=walk&&!reduced?Math.floor(time/140)%4:0;const actors=[{p:follower,bird:true,size:64},{p,row:direction,size:91}].sort((a,b)=>a.p.y-b.p.y);actors.forEach(a=>{ctx.fillStyle='rgba(17,59,48,.18)';ctx.beginPath();ctx.ellipse(a.p.x,a.p.y-3,a.size*.2,6,0,0,Math.PI*2);ctx.fill();if(a.bird){if(!drawEncounterActor(ctx,allyPose,a.p,a.size,reactions.ally))drawParrot(a.p);}else if(!drawEncounterActor(ctx,heroPose,a.p,a.size,reactions.hero,{native:-1}))sprite(a.p,a.row,col,a.size);});weather.sky(ctx,{x:-camera.x/camera.scale,y:-camera.y/camera.scale,w:viewport.clientWidth/camera.scale,h:viewport.clientHeight/camera.scale},time,reduced);talk.style.left=`${follower.x/world.width*100}%`;talk.style.top=`${(follower.y-67)/world.height*100}%`;}
 // A villain standing under the top HUD (climate board, cards, buttons) keeps its hit meter and prop hidden with it,
 // so the meter never floats alone over the board.
 function tuckFoes(){
  const foes=viewport.querySelectorAll('.map-encounter-foe:not([hidden])');if(!foes.length)return;
  const huds=[...document.querySelectorAll('.climate-board:not([data-folded]) .board-face,.screen-hud .hud-left,.screen-hud .hud-right')].map(e=>e.getBoundingClientRect());
  for(const foe of foes){const b=foe.querySelector('.map-encounter-body').getBoundingClientRect(),m=foe.querySelector('.map-encounter-meter').getBoundingClientRect(),cx=(b.left+b.right)/2,cy=(b.top+b.bottom)/2;
   // Body under the HUD (with a small margin, so no sliver peeks past its edge): the whole villain rests; only the meter over it: the meter rests.
   const state=huds.some(h=>cx>h.left-28&&cx<h.right+28&&cy>h.top-28&&cy<h.bottom+28)?'all':huds.some(h=>m.left<h.right&&m.right>h.left&&m.top<h.bottom&&m.bottom>h.top)?'meter':'';
   if(state)foe.dataset.underHud=state;else delete foe.dataset.underHud;}
 }
 function busy(active){
  if(active===nextButton.hasAttribute('aria-busy'))return;
  if(active){nextButton.setAttribute('aria-busy','true');nextButton.setAttribute('aria-disabled','true');nextButton.textContent='길을 따라 이동 중…';}
  else{nextButton.removeAttribute('aria-busy');nextButton.removeAttribute('aria-disabled');nextButton.innerHTML=nextLabel;}
 }
 function cancelRoute(){clear();route=[];target=null;busy(false);}
 function enter(id){cancelRoute();if(id===5){if(certificateEligible(state)){go('ending');}else announce('다섯 연구 기록을 모으면 최종 보고를 할 수 있어요. 관리자 열기는 탐구 완료가 아니에요.');return;}
  if(!stageOpen(state,id)){announce(`먼저 ${stages[id-1].name}의 연구를 마쳐 주세요.`);return;}state.position={...p};save();go('facility/'+id);}
 function destination(id,guided=false){
  if(disposed||document.hidden||document.querySelector('dialog[open]')||host.querySelector('.map-repair[open]')||(guided&&nextButton.hasAttribute('aria-busy')))return;
  cancelRoute();
  if(id===5?!certificateEligible(state):!stageOpen(state,id)){enter(id);return;}
  const building=world.buildings.find(b=>b.stage===id);if(!building)return;
  target=id;follow();
  const door=nodePoint(building.node);route=routeTo(p,door);
  if(!route.length){cancelRoute();announce('이곳까지 가는 길을 찾지 못했어요.');return;}
  if(guided)busy(true);
  if(reduced){p.x=door.x;p.y=door.y;enter(id);return;}
  announce(`${stages[id]?.name||'중앙 작전실'}로 길을 따라 이동해요.`);
  viewport.focus({preventScroll:true});
 }
 host.querySelectorAll('[data-building]').forEach(button=>button.onclick=()=>{const medal=medals.querySelector(`[data-medal="${button.dataset.building}"]`);medal.classList.remove('is-tapped');void medal.offsetWidth;medal.classList.add('is-tapped');destination(Number(button.dataset.building));});
 nextButton.onclick=()=>destination(next?.id??5,true);
 talk.onclick=()=>{cancelRoute();talk.focus({preventScroll:true});talkToIpsae(next?.id??5);};
 function walkTo(e){cancelRoute();const r=viewport.getBoundingClientRect(),q=camera.world({x:e.clientX-r.left,y:e.clientY-r.top}),near=projectPath(q);
  if(near.distance>90){announce('흙길이나 건물 이름을 눌러 주세요. 강과 건물 안은 걸을 수 없어요.');return;}
  follow();route=routeTo(p,near);
 }
 const clearPointer=bindMapCameraPointer(viewport,{camera,player:()=>p,blocked,signal,control:el=>!!el.closest('.companion-talk'),onStart:cancelRoute,
  onMove(){apply();tools();},onTap(e){if(camera.mode!=='hand'&&!e.target.closest('button'))walkTo(e);}
 });
 function clear(){held.clear();padKey=null;walk=false;}
 const keydown=e=>{if(e.defaultPrevented)return;if(blocked()){cancelRoute();return;}if(e.shiftKey||e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))return;if(/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code)){e.preventDefault();if(route.length||target!==null)cancelRoute();follow();held.add(e.code);}if(e.code==='Enter'||e.code==='Space'){if(e.target.closest('button'))return;e.preventDefault();const b=world.buildings.find(b=>Math.hypot(nodePoint(b.node).x-p.x,nodePoint(b.node).y-p.y)<48);if(b)enter(b.stage);}};
 const keyup=e=>held.delete(e.code);
 document.addEventListener('keydown',keydown);document.addEventListener('keyup',keyup);window.addEventListener('blur',cancelRoute);document.addEventListener('visibilitychange',cancelRoute);
 const resize=()=>{camera.resize(viewport.clientWidth,viewport.clientHeight,p);apply();guardLabels();};const observer=new ResizeObserver(resize);observer.observe(viewport);
 function tick(time){if(disposed)return;const dt=Math.min(.04,(time-last)/1000||0);last=time;walk=false;birdMoving=false;if(!document.hidden&&!document.querySelector('dialog[open]')&&!host.querySelector('.map-repair[open]')&&!frozen()){let v=inputVector(new Set([...held,...(padKey?[padKey]:[])]));if(!v.x&&!v.y&&route.length){const q=route[0],d=Math.hypot(q.x-p.x,q.y-p.y);if(d<5){route.shift();if(!route.length&&target!==null){const t=target;enter(t);if(disposed)return;}}else{v={x:(q.x-p.x)/d,y:(q.y-p.y)/d};}}
 if(v.x||v.y){const speed=200*dt,q=assistMapStep(p,{x:v.x*speed,y:v.y*speed},isWalkable);walk=Math.hypot(q.x-p.x,q.y-p.y)>.01;p.x=q.x;p.y=q.y;direction=Math.abs(v.x)>Math.abs(v.y)?v.x>0?2:1:v.y>0?0:3;
 if(!trail.length||Math.hypot(p.x-trail.at(-1).x,p.y-trail.at(-1).y)>7)trail.push({...p});while(trail.length>8)trail.shift();
 if(time-lastSave>1200){state.position={...p};save();lastSave=time;}}
 const f=trail[0],dx=f.x-follower.x,dy=f.y-follower.y,k=Math.min(1,dt*9),step=Math.hypot(dx,dy)*k;
 if(step>.16)birdDirection=Math.abs(dx)>Math.abs(dy)?dx>0?2:1:dy>0?0:3;
 follower.x+=dx*k;follower.y+=dy*k;birdMoving=step>.16;birdDistance=(birdDistance+step)%48;
 }else{cancelRoute();}
 // Footsteps: none against a wall, under a dialog or during a card; the last one fades as the walker stops.
 if(walk){if(time-lastStep>=STEP_MS-8){lastStep=time-lastStep<STEP_MS+40?lastStep+STEP_MS:time;footstep(true);}}else if(stepping)footstep(false);
 stepping=walk;
 if(!blocked())camera.update(p,dt);updateGuide();apply();draw(time);frame++;raf=requestAnimationFrame(tick);}
 resize();raf=requestAnimationFrame(tick);
 return()=>{disposed=true;footstep(false);encounters.destroy();weather.destroy();cameraEvents.abort();cancelAnimationFrame(raf);observer.disconnect();clear();document.removeEventListener('keydown',keydown);document.removeEventListener('keyup',keyup);window.removeEventListener('blur',cancelRoute);document.removeEventListener('visibilitychange',cancelRoute);state.position={...p};save();};
}
