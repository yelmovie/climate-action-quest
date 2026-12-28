import {sourceActivityRecord} from './activity-record.js';
import {ipsaeArt} from './characters.js';
import {voiceControl} from './narration.js';
import {voiceLines} from './voice-lines.js';
import {npcPortrait} from './npc-conversation.js';
import {activityTitles,evidenceSites,observedSites,experimentLevels,activityLearning,stageGuesses} from './activity-data.js';
import {activityGuide,activityAction} from './activity-guide.js';
import {conceptArt,artImage,effectArt} from './concept-art.js';
import {stage,boardOf,sprite,keepDots} from './stage-kit.js';
import {createActivityPlayback} from './activity-playback.js';
import {createLookAgain} from './look-again.js';
import {recordLine} from './achievement.js';
import {escapeText,arr,freshActivityRecord} from './activity-core.js';
import {toolStage} from './stage-01-tools.js';
import {recordStage} from './stage-02-records.js';
import {droneStage} from './stage-03-drone.js';
import {bridgeStage} from './stage-04-bridge.js';
import {tankStage} from './stage-05-tank.js';
import {theaterStage} from './stage-06-theater.js';
import {dayStage} from './stage-07-day.js';
import {scaleStage} from './stage-08-scale.js';
import {islandStage} from './stage-09-island.js';
import {stormStage} from './stage-10-storm.js';

// 2026-12-24: one illustrated stage per activity, each in its own file: stage(ctx, predicting).
const STAGES=[toolStage,recordStage,droneStage,bridgeStage,tankStage,theaterStage,dayStage,scaleStage,islandStage,stormStage];
const KEPT=[['hill','wood','squirrel','basket-joy'],['desk','paper','owl','owl-joy'],['scene-coast-landscape','scanner','drone','joy'],['canyon','station','train','joy'],['lab','lab','lab','otter'],['theater','marquee','raccoon','clap'],['day-morning','story','squirrel','point'],['promise','chalk','bear','joy'],['town-coast','blueprint','beaver','joy'],['town-coast','blueprint','beaver','joy']];

export {activityChoiceOrder,waterAffected,normalizePlan,freshActivityRecord} from './activity-core.js';
export {sourceActivityRecord} from './activity-record.js';

/** DOM activities are isolated from routing and storage. Every work step survives refresh. */
export function mountActivity(host,{index,state,save,complete,icon=()=>'',asset=name=>`/assets/${name}.webp`,announce=()=>{},effect=()=>{},watchConcept=()=>{},continueActivity=()=>{},continueLabel=()=> '다음 연구 시작'}){
  if(!Number.isInteger(index)||index<0||index>9)throw new RangeError('Unknown activity');
  state.records??={};
  if(!state.records[index]||typeof state.records[index]!=='object')state.records[index]={};
  let rec=state.records[index],controller,playback,disposed=false,finishing=false;
  const lifetime=new AbortController();
  const needsPrevious=[1,3,5,7,9].includes(index);
  const previous=index-1;
  const example=needsPrevious&&!arr(state.completed).includes(previous);
  // A classroom preview never silently turns into the student's own evidence.
  // Once the prerequisite exists, start a fresh real investigation.
  if(rec.example&&!example)rec=freshActivityRecord(rec,example);
  rec.example=example;
  const commit=()=>{state.records[index]=rec;save();};
  // Wrong tries on one question: first where to look, then what to compare, then half of it solved together.
  const tier=(key,lines)=>{const tries=rec.tries&&typeof rec.tries==='object'?rec.tries:(rec.tries={});tries[key]=(tries[key]||0)+1;again.miss(key);return lines[Math.min(tries[key],lines.length)-1];};
  // A miss also closes the answers until the evidence has been looked at once more. A stage names both with gate(), and every answer asks rests() first.
  const again=createLookAgain(host,{effect:kind=>effect(kind),announce,changed:()=>{presentActivity();playback?.refresh();},record:()=>rec});
  const tell=text=>announce(again.first&&text===rec.feedback?again.first:text);
  const speakRetry=()=>{const retry=`retry-${index}`;if(voiceLines[retry]&&rec.feedback===voiceLines[retry].text)voiceControl(host.querySelector('.guide-message'),retry,{autoplay:true,after:650});}; // the wrong-answer glide rings for 0.62 s first
  const josa=(word,last,open)=>word+((word.charCodeAt(word.length-1)-0xAC00)%28>0?last:open);
  const b=(text,extra='',disabled=false)=>`<button type="button" class="button ${extra}" ${disabled?'disabled':''}>${text}</button>`;
  // A wrong pick keeps a visible mark (dashed, muted, a small shake) and the guide line nudges, so the child sees which try missed without being told the answer.
  let lastPick=null;const cue=effect;
  effect=kind=>{cue(kind);if(kind!=='retry')return;const pick=lastPick;requestAnimationFrame(()=>{if(pick)host.querySelector(pick)?.classList.add('try-again');const line=host.querySelector('.activity-feedback');if(line){line.classList.remove('nudge');void line.offsetWidth;line.classList.add('nudge');}});};
  // The stages live in their own files; this is everything they read from here.
  const ctx={host,index,state,asset,announce:tell,effect,example,commit,tier,josa,b,on,gate:(key,look)=>again.ask(key,{signal:controller.signal,...look}),rests:again.rests,again,say,finish,recordRound,frame,draw,reset,replay,icon,get rec(){return rec;},set rec(value){rec=value;},get playback(){return playback;},get signal(){return controller.signal;}};
  function on(selector,event,fn){host.querySelectorAll(selector).forEach(el=>el.addEventListener(event,fn,{signal:controller.signal}));}
  function say(text,good=false){rec.feedback=text;const el=host.querySelector('.activity-feedback');if(el){el.textContent=text;el.classList.toggle('positive',good);}presentAction();effect(good?'success':'retry');tell(text);commit();}
  // 2026-12-22: the completion film loads a moment after the record is kept. Until it is up, the next button that takes the
  // submit button's place ignores taps, so rapid tapping on submit cannot carry the learner past the film.
  let presenting=false;
  function finish(summary){if(finishing)return;finishing=true;playback?.stop();host.querySelector('.activity-help')?.close();rec.workComplete=true;commit();presenting=true;Promise.resolve(complete(summary)).finally(()=>{presenting=false;});draw();}
  function recordRound(total,summary){commit();if(rec.round>=total)finish(summary);else draw();}
  // A fresh run of a stage's first activity starts with one prediction (saved as rec.guess, a new key; older progress is never asked again).
  function predicting(){return Object.hasOwn(stageGuesses,index)&&rec.guess===undefined&&!rec.workComplete&&!(index===0?arr(rec.collected).length||arr(rec.compared).length||rec.reveal>0:arr(rec.collected).length);}
  function instruction(){return predicting()?'내 생각대로 표시해요. 맞고 틀림은 없어요.':activityAction(index,rec);}
  function playbackAvailable(){return !rec.workComplete&&!predicting()&&((index===0&&rec.collected?.length!==observedSites.length)||(index===4&&!(rec.ran&&rec.round===experimentLevels.length-1))||(index===9&&!rec.weather&&!(rec.checked?.heat&&rec.checked?.rain)));}
  function playbackTools(){if(!playbackAvailable())return '';const speed=playback?.snapshot.speed||1;return `<div class="playback-tools" role="group" aria-label="실험 자동재생"><button type="button" class="button playback-toggle" data-playback aria-pressed="false">${icon('play')}<span>자동재생</span></button><label class="playback-speed"><span>속도</span><select aria-label="재생 속도">${[.5,1,2].map(n=>`<option value="${n}" ${n===speed?'selected':''}>${n}배</option>`).join('')}</select></label></div>`;}
  function frame(title,brief,body,progress,action='',note='가상 교육용 자료예요. 실제 측정값이나 특정 지역의 미래 예측이 아니에요.'){
    // The concept is named only after the child has found it; before that the bubble asks where to look.
    const guide=activityGuide(index,rec),learning=activityLearning[index],found=Boolean(rec.workComplete);
    const teacherTools=host.closest('.screen')?.querySelector('.teacher-dock');
    if(teacherTools&&host.contains(teacherTools))host.parentElement.append(teacherTools);
    host.innerHTML=`<section class="activity-page activity-${index}" aria-label="${escapeText(activityTitles[index])}" aria-description="${escapeText(title)}"><header class="activity-heading"><h1>${escapeText(activityTitles[index])}</h1><span class="round-progress">${escapeText(progress)}${example?' · 교사용 예시':''}</span></header><div class="activity-workspace">${body}</div><footer class="activity-footer-wrap"><dialog class="activity-help" aria-label="탐구 도움말"><button class="help-close icon-button" aria-label="도움말 닫기">${icon('close')}</button><h2>${guide.name}의 탐구 도움</h2>${found?`<p class="learning-key" aria-label="기억할 개념">${escapeText(learning.lead)}<strong>${escapeText(learning.key)}</strong>${escapeText(learning.tail)}</p>`:''}<div class="npc-dialogue-grid">${npcPortrait(guide.character==='otter'?'mulbangul':'ipsae')}<div class="npc-dialogue-copy"><p class="guide-deeper"><span class="guide-spoken">${escapeText(guide.deeper)}</span></p>${index===6||index===7?`<p class="earth-tip">${escapeText(guide.basic)}</p>`:''}</div></div><details class="help-more"><summary>${found?'개념 더 보기':'낱말·자료 안내'}</summary>${[4,5].includes(index)?artImage(index===4||(rec.round||0)<4?'scene-coast-landscape':effectArt[Math.min(rec.round||0,effectArt.length-1)],'learning-illustration'): ''}${found?`<h3>기억할 개념</h3><p>${escapeText(learning.detail)}</p><h3>내 말로 설명해 봐요</h3><p>${escapeText(learning.question)}</p><h3>다음 탐구와 연결해요</h3><p>${escapeText(learning.bridge)}</p>`:learning.words?`<h3>낱말 풀이</h3><p>${escapeText(learning.words)}</p>`:''}<h3>자료 안내</h3><p>${escapeText(note)}</p>${example?'<p>교사용 예시이며 실제 완료 기록에는 반영되지 않아요.</p>':''}</details></dialog><div class="activity-footer"><button class="guide-avatar" aria-label="${guide.name}의 힌트" aria-haspopup="dialog"><img src="${guide.character==='parrot'?ipsaeArt:asset(guide.character)}" alt=""><span>도움</span></button><div class="guide-message"><p class="activity-feedback" role="status">${escapeText(rec.feedback||instruction())}</p><p class="learning-action" hidden></p></div>${playbackTools()}${action?`<div class="activity-next">${action}</div>`:''}</div></footer></section>`;
  }
  function draw(){
    if(disposed)return;
    const active=host.contains(document.activeElement)?document.activeElement:null;
    const key=active&&Object.keys(active.dataset).find(k=>['site','find','answer','resource','link','predict','part','remove','choice','pin','practice','compare','tool','district','weather','pick','period','reason'].includes(k));
    const action=active&&['check','next','run','submit','retest','redesign','finish','replay','next-site'].find(c=>active.classList.contains(c));
    const focusSelector=active?.matches('[data-playback]')?'[data-playback]':active?.matches('.playback-speed select')?'.playback-speed select':key?`[data-${key}="${active.dataset[key]}"]`:action?`.${action}`:null;
    controller?.abort();controller=new AbortController();again.leave();
    STAGES[index](ctx,predicting());
    enhance();
    if(!again.first)speakRetry();
    presentActivity();
    playback?.refresh();
    // The control that was in use may be gone: the keyboard then goes on from the next step, never from the top of the page.
    if(focusSelector||active&&host.ownerDocument.activeElement===host.ownerDocument.body){const target=focusSelector&&host.querySelector(focusSelector);(target&&!target.disabled?target:host.querySelector('.activity-next .button:not(:disabled)')||host.querySelector('[data-pick]:not(:disabled),[data-answer]:not(:disabled)')||host.querySelector('.stage button:not(:disabled)'))?.focus({preventScroll:true});}
  }
  function reset(){finishing=false;rec=freshActivityRecord(rec,example);state.records[index]=rec;commit();draw();}
  function enhance(){
    const signal=controller.signal;
    if(rec.workComplete&&rec.done){const next=host.querySelector('.activity-next');if(next){next.innerHTML=b(escapeText(continueLabel()),'primary continue-activity');on('.continue-activity','click',()=>{if(!presenting)continueActivity();});host.querySelector('.activity-feedback').textContent='기록을 마쳤어요!';}}
    on('.guide-avatar','click',()=>{
      playback?.pause();const help=host.querySelector('.activity-help'),tools=host.closest('.screen')?.querySelector('.teacher-dock');
      if(tools&&!help.contains(tools)){const title=document.createElement('h3');title.textContent='교사 단계 이동';help.append(title,tools);}
      // The hint is a speech bubble above the avatar: the activity stays visible and usable.
      if(help.open){help.close();return;}
      help.show();effect('hint');help.querySelectorAll('.voice-replay,.voice-status').forEach(el=>el.remove());const voice=index===4?`hint-4${rec.ran?'b':'a'}`:`hint-${index}`;if([help.querySelector('.npc-dialogue-copy p')?.textContent,help.querySelector('.guide-spoken')?.textContent].includes(voiceLines[voice]?.text))voiceControl(help.querySelector('.npc-dialogue-copy'),voice,{autoplay:true});
      // Key concept, first guide line and the concept note get their own replay buttons when the screen shows exactly that text.
      for(const [el,id] of [[help.querySelector('.learning-key'),`learn-${index}`],[help.querySelector('.npc-dialogue-copy p'),`brief-${index}`],[help.querySelector('.help-more p'),`learn-detail-${index}`]])if(el&&voiceLines[id]?.text===el.textContent)voiceControl(el,id);
    });
    on('.help-close','click',()=>{host.querySelector('.activity-help').close();host.querySelector('.guide-avatar')?.focus({preventScroll:true});});
    // A tap outside the bubble closes it, so the HUD and the activity never meet an "open dialog" guard.
    document.addEventListener('pointerdown',e=>{const help=host.querySelector('.activity-help');if(help?.open&&!help.contains(e.target)&&!e.target.closest?.('.guide-avatar'))help.close();},{signal,capture:true});
    on('.activity-help','keydown',e=>{if(e.key!=='Escape')return;e.preventDefault();e.currentTarget.close();host.querySelector('.guide-avatar')?.focus({preventScroll:true});});
    on('[data-playback]','click',()=>playback.toggle());
    on('.playback-speed select','change',e=>playback.setSpeed(Number(e.target.value)));
    if(rec.done&&!rec.example){const watch=document.createElement('button');watch.className='concept-revisit';watch.textContent='개념 영상 다시 보기';watch.onclick=()=>{host.querySelector('.activity-help').close();watchConcept();};host.querySelector('.guide-deeper').after(watch);}
    host.querySelectorAll('.activity-next .button:disabled').forEach(el=>el.setAttribute('aria-description',activityGuide(index,rec).basic));
    // One local feedback per action; no delayed state updates or duplicated rewards. data-quiet: the stage plays its own sound.
    // A line that starts by itself clicks its own button: no tap sound for that.
    host.addEventListener('click',e=>{const button=e.target.closest('button'),pick=button&&['answer','resource','link','compare','pick','choice','reasonId'].find(k=>k in button.dataset);lastPick=pick?`[data-${pick.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())}="${button.dataset[pick]}"]`:null;if(!button||button.disabled||(!e.isTrusted&&button.matches('.voice-replay'))||button.matches('.guide-avatar,.concept-revisit,[data-answer],[data-resource],[data-link],[data-compare],[data-district],[data-part],[data-remove],[data-pick],[data-guess],[data-quiet]'))return;effect(button.matches('.run,.retest')?(index===4?'experiment':'test'):'tap');},{signal,capture:true});
  }
  function playbackStep(){
    const key=`${index}:${rec.open??0}:${rec.round??0}:${rec.phase??0}`;
    if(disposed||rec.workComplete||finishing)return {key,kind:'stop'};
    if(host.querySelector('dialog[open]')||host.ownerDocument.querySelector('.concept-dialog[open]'))return {key:key+':help',kind:'wait'};
    if(predicting())return {key:key+':guess',kind:'wait'};
    if(index===0){
      if(rec.collected?.length===observedSites.length)return {key,kind:'stop'};
      if(rec.collected?.includes(evidenceSites[rec.open]?.id))return {key:key+':next',kind:'advance',target:'.next-site',delay:1400};
      // The handle is played to its end first; the answer buttons then wait for the learner.
      if(host.querySelector('[data-pick]'))return {key:key+':see',kind:'wait'};
      return {key:key+':compare',kind:'compare',progress:(rec.reveal||0)/100,duration:5200};
    }
    if(index===4){
      // The flags are the learner's: autoplay waits for the first one and gives time for more. Lands that turned out otherwise are looked at by hand, too.
      if(!rec.ran)return rec.prediction?.length?{key:`${key}:run:${rec.prediction}`,kind:'run',target:'.run',delay:4000}:{key:key+':flag',kind:'wait'};
      if(rec.round===experimentLevels.length-1)return {key,kind:'stop'};
      return again.resting?{key:key+':new',kind:'wait'}:{key:key+':result',kind:'advance',target:'.next',delay:4600}/* the water rises for about two of these seconds */;
    }
    if(index===9){
      const target=host.querySelector('[data-weather]:not(:disabled)');
      return target?{key:key+target.dataset.weather,kind:'run',target:'[data-weather="'+target.dataset.weather+'"]',delay:1200}:{key,kind:'stop'};
    }
    return {key,kind:'stop'};
  }
  function playbackChange(snapshot){
    const button=host.querySelector('[data-playback]');
    if(button){button.setAttribute('aria-pressed',String(snapshot.active));button.innerHTML=icon(snapshot.active?'pause':'play')+`<span>${snapshot.waiting?(index===4&&!rec.ran?'예상 대기':'답 기다림'):snapshot.active?'일시정지':'자동재생'}</span>`;}
    host.querySelector('.activity-page')?.classList.toggle('is-playing',snapshot.playing);
  }
  function presentAction(){
    const next=host.querySelector('.learning-action'),feedback=host.querySelector('.activity-feedback');
    // The current action is stated once. A result keeps its reasoning visible;
    // the enabled button and the highlighted control group carry the next step.
    next.textContent='';next.hidden=true;
    // While the answers rest the line names what is lit. The hint, which is about choosing, comes and is spoken once they open again.
    const first=again.first;
    if(first){if(feedback.textContent!==feedback.dataset.first)feedback.dataset.then=feedback.textContent;feedback.dataset.first=feedback.textContent=first;}
    else if('then' in feedback.dataset){feedback.textContent=feedback.dataset.then;delete feedback.dataset.then;speakRetry();}
    feedback.setAttribute('aria-label',rec.feedback&&!first?'내 조작 결과':'지금 할 일');
  }
  function presentActivity(){
    // Keep the unmet prerequisite visible on disabled actions.
    host.querySelectorAll('.activity-next .button:disabled').forEach(button=>button.setAttribute('aria-description',instruction()));
    const go=host.querySelectorAll('.activity-next .button'),next=[...go].find(el=>!el.disabled&&el.getAttribute('aria-disabled')!=='true');
    host.querySelector('.activity-page').dataset.action=next?'continue':'choose';
    go.forEach(el=>el.classList.toggle('next-action',el===next));
    presentAction();
    playbackChange(playback?.snapshot||{active:false,playing:false});
  }
  // The page a finished stage opens on: its own place and friend, what was found out, and the way back in.
  function replay(summary){
    const [art,board,sheet,pose]=KEPT[index],learned=activityLearning[index],mine=recordLine(state,index);
    frame('탐구 기록을 잘 모았어요!','내 기록을 다시 확인하거나 새로운 탐구를 시작해 보세요.',stage({art,src:art==='town-coast'?'/assets/stages/town-coast.webp':conceptArt[art]?.src,cls:'st-kept',board:boardOf(board,`<h2>탐구 기록을 잘 모았어요!</h2>`),front:`${sprite(sheet,pose,'st-guest st-kept-friend')}${boardOf('paper',`<p>${keepDots(escapeText(summary))}</p><p class="done-key">${escapeText(learned.lead)}<strong>${escapeText(learned.key)}</strong>${escapeText(learned.tail)}</p>${mine?`<p class="done-record"><img src="/assets/achievement/ach-${state.achievement[index].hints>2?'helped':'alone'}.webp" alt="" width="40" height="40">${escapeText(mine)}</p>`:''}<div class="st-kept-go">${b('이 활동 다시 하기','secondary replay')}</div>`,'st-kept-note')}`}),'기록 완성',b('연구 기록 제출하기','primary finish'));
    // The way on stands in the middle, where the child is reading; the way back in is the quieter one beside it.
    host.querySelector('.st-kept-go').append(host.querySelector('.activity-next'));
    on('.finish','click',()=>finish(summary));on('.replay','click',reset);
  }

  playback=createActivityPlayback({getStep:playbackStep,onChange:playbackChange,execute:step=>{
    if(step.kind==='compare'){
      const slider=host.querySelector('.compare-slider');if(!slider)return;
      slider.value=String(Math.round(step.progress*100));slider.dispatchEvent(new Event('input',{bubbles:true}));
      if(step.progress===1)slider.dispatchEvent(new Event('change',{bubbles:true}));
    }else{const target=host.querySelector(step.target);if(target&&!target.disabled)target.click();}
  }});
  host.ownerDocument.addEventListener('visibilitychange',()=>playback.setVisible(!host.ownerDocument.hidden),{signal:lifetime.signal});
  // The next step's button takes the place of the one just pressed: rapid tapping there counts as one tap (2026-12-24).
  let footerTap=-1e9;
  host.addEventListener('click',e=>{const footer=!!e.detail&&!!e.target.closest('.activity-next .button'),quick=footer&&e.timeStamp-footerTap<500;footerTap=footer?e.timeStamp:-1e9;if(quick){e.preventDefault();e.stopImmediatePropagation();}},{signal:lifetime.signal,capture:true});
  // The learner's own hand takes over from autoplay; answering the question it waits for does not.
  const byHand=e=>e.isTrusted&&(index===0?e.target.closest('.stage,.activity-next')&&!e.target.closest('[data-pick],.s1-asking [data-period]'):index===4?e.target.closest('.s5-lamp,.run,.next'):index===9&&e.target.closest('[data-weather],[data-district],[data-tool],.run,.retest'));
  host.addEventListener('pointerdown',e=>{if(byHand(e))playback.pause();},{signal:lifetime.signal,capture:true});
  host.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End','Enter',' '].includes(e.key)&&byHand(e))playback.pause();},{signal:lifetime.signal,capture:true});
  commit();draw();
  return ()=>{disposed=true;playback.dispose();lifetime.abort();controller?.abort();};
}
