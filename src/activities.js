import {sourceActivityRecord} from './activity-record.js';
import {ipsaeArt} from './characters.js';
import {voiceControl} from './narration.js';
import {voiceLines} from './voice-lines.js';
import {npcPortrait} from './npc-conversation.js';
import {activityTitles,evidenceSites,observedSites,coastDistricts,experimentLevels,dailyCases,dailyRounds,facilities,cityDistricts,activityLearning,stageGuesses} from './activity-data.js';
import {activityGuide,activityAction} from './activity-guide.js';
import {bindManipulation} from './manipulation.js';
import {artImage,effectArt,chapterArt} from './concept-art.js';
import {enhanceObservation as enhanceObservationVisuals} from './observation-visuals.js';
import {enhanceImpact} from './impact-visuals.js';
import {enhanceCityVisuals} from './city-visuals.js';
import {createActivityPlayback} from './activity-playback.js';
import {recordLine} from './achievement.js';
import {escapeText,arr,normalizePlan,canCompleteStress,freshActivityRecord} from './activity-core.js';
import {evidenceScreens} from './activity-screens-evidence.js';
import {actionScreens} from './activity-screens-action.js';

export {activityChoiceOrder,waterAffected,normalizePlan,planCost,evaluateCity,dailyMetrics,canCompleteStress,freshActivityRecord} from './activity-core.js';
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
  const tier=(key,lines)=>{const tries=rec.tries&&typeof rec.tries==='object'?rec.tries:(rec.tries={});tries[key]=(tries[key]||0)+1;return lines[Math.min(tries[key],lines.length)-1];};
  const josa=(word,last,open)=>word+((word.charCodeAt(word.length-1)-0xAC00)%28>0?last:open);
  const b=(text,extra='',disabled=false)=>`<button type="button" class="button ${extra}" ${disabled?'disabled':''}>${text}</button>`;
  // The screens live in their own files; this is everything they read from here.
  // A wrong pick keeps a visible mark (dashed, muted, a small shake) and the guide line nudges, so the child sees which try missed without being told the answer.
  let lastPick=null;const cue=effect;
  effect=kind=>{cue(kind);if(kind!=='retry')return;const pick=lastPick;requestAnimationFrame(()=>{if(pick)host.querySelector(pick)?.classList.add('try-again');const line=host.querySelector('.activity-feedback');if(line){line.classList.remove('nudge');void line.offsetWidth;line.classList.add('nudge');}});};
  const ctx={host,index,state,asset,announce,effect,example,commit,tier,josa,b,on,say,finish,recordRound,frame,draw,reset,replay,icon,get rec(){return rec;},set rec(value){rec=value;},get playback(){return playback;}};
  const screens=()=>({...evidenceScreens(ctx),...actionScreens(ctx)});
  function on(selector,event,fn){host.querySelectorAll(selector).forEach(el=>el.addEventListener(event,fn,{signal:controller.signal}));}
  function say(text,good=false){rec.feedback=text;const el=host.querySelector('.activity-feedback');if(el){el.textContent=text;el.classList.toggle('positive',good);}presentAction();effect(good?'success':'retry');announce(text);commit();}
  // 2026-12-22: the completion film loads a moment after the record is kept. Until it is up, the next button that takes the
  // submit button's place ignores taps, so rapid tapping on submit cannot carry the learner past the film.
  let presenting=false;
  function finish(summary){if(finishing)return;finishing=true;playback?.stop();host.querySelector('.activity-help')?.close();rec.workComplete=true;commit();presenting=true;Promise.resolve(complete(summary)).finally(()=>{presenting=false;});draw();}
  function recordRound(total,summary){commit();if(rec.round>=total)finish(summary);else draw();}
  // A fresh run of a stage's first activity starts with one prediction (saved as rec.guess, a new key; older progress is never asked again).
  function predicting(){return Object.hasOwn(stageGuesses,index)&&rec.guess===undefined&&!rec.workComplete&&!(index===0?arr(rec.collected).length||arr(rec.compared).length||rec.reveal>0:index===2?arr(rec.collected).length:index===6?rec.round>0||rec.picked!==undefined:arr(rec.plan).some(Boolean));}
  function instruction(){if(predicting())return '내 생각과 가장 가까운 예상 하나를 눌러요. 맞고 틀림은 없어요.';if(index===8)return rec.plan?.filter(Boolean).length===6?'설계를 저장해요.':rec.tool?'놓을 구역을 눌러요. 다시 누르면 빠져요.':'막대가 긴 구역에 알맞은 시설을 골라 놓아요.';return index===7&&rec.round<4&&!rec.checked?'낭비를 더 줄인 쪽 길로 끝까지 달리거나, 그 카드를 눌러요.':activityAction(index,rec);}
  function playbackAvailable(){return !rec.workComplete&&!predicting()&&((index===0&&rec.collected?.length!==observedSites.length)||(index===4&&!(rec.ran&&rec.round===experimentLevels.length-1))||(index===9&&![2,4,5].includes(rec.phase)));}
  function playbackTools(){if(!playbackAvailable())return '';const speed=playback?.snapshot.speed||1;return `<div class="playback-tools" role="group" aria-label="실험 자동재생"><button type="button" class="button playback-toggle" data-playback aria-pressed="false">${icon('play')}<span>자동재생</span></button><label class="playback-speed"><span>속도</span><select aria-label="재생 속도">${[.5,1,2].map(n=>`<option value="${n}" ${n===speed?'selected':''}>${n}배</option>`).join('')}</select></label></div>`;}
  function frame(title,brief,body,progress,action='',note='가상 교육용 자료예요. 실제 측정값이나 특정 지역의 미래 예측이 아니에요.'){
    // The concept is named only after the child has found it; before that the bubble asks where to look.
    const guide=activityGuide(index,rec),learning=activityLearning[index],found=Boolean(rec.workComplete);
    const teacherTools=host.closest('.screen')?.querySelector('.teacher-dock');
    if(teacherTools&&host.contains(teacherTools))host.parentElement.append(teacherTools);
    host.innerHTML=`<section class="activity-page activity-${index}" aria-label="${escapeText(activityTitles[index])}" aria-description="${escapeText(title)}"><header class="activity-heading"><h1>${escapeText(activityTitles[index])}</h1><span class="round-progress">${escapeText(progress)}${example?' · 교사용 예시':''}</span></header><div class="activity-workspace">${body}</div><footer class="activity-footer-wrap"><dialog class="activity-help" aria-label="탐구 도움말"><button class="help-close icon-button" aria-label="도움말 닫기">${icon('close')}</button><h2>${guide.name}의 탐구 도움</h2>${found?`<p class="learning-key" aria-label="기억할 개념">${escapeText(learning.lead)}<strong>${escapeText(learning.key)}</strong>${escapeText(learning.tail)}</p>`:''}<div class="npc-dialogue-grid">${npcPortrait(guide.character==='otter'?'mulbangul':'ipsae')}<div class="npc-dialogue-copy"><p class="guide-deeper"><span class="guide-spoken">${escapeText(guide.deeper)}</span></p></div></div><details class="help-more"><summary>${found?'개념 더 보기':'낱말·자료 안내'}</summary>${[4,5].includes(index)?artImage(index===4||(rec.round||0)<4?'scene-coast-landscape':effectArt[Math.min(rec.round||0,effectArt.length-1)],'learning-illustration'): ''}${found?`<h3>기억할 개념</h3><p>${escapeText(learning.detail)}</p><h3>내 말로 설명해 봐요</h3><p>${escapeText(learning.question)}</p><h3>다음 탐구와 연결해요</h3><p>${escapeText(learning.bridge)}</p>`:learning.words?`<h3>낱말 풀이</h3><p>${escapeText(learning.words)}</p>`:''}<h3>자료 안내</h3><p>${escapeText(note)}</p>${example?'<p>교사용 예시이며 실제 완료 기록에는 반영되지 않아요.</p>':''}</details></dialog><div class="activity-footer"><button class="guide-avatar" aria-label="${guide.name}의 힌트" aria-haspopup="dialog"><img src="${guide.character==='parrot'?ipsaeArt:asset(guide.character)}" alt=""><span>도움</span></button><div class="guide-message"><p class="activity-feedback" role="status">${escapeText(rec.feedback||instruction())}</p><p class="learning-action" hidden></p></div>${playbackTools()}${action?`<div class="activity-next">${action}</div>`:''}</div></footer></section>`;
  }
  function draw(){
    if(disposed)return;
    const active=host.contains(document.activeElement)?document.activeElement:null;
    const key=active&&Object.keys(active.dataset).find(k=>['site','answer','resource','link','predict','reflect','part','remove','choice','practice','compare','tool','district','pick','guess','period','reason'].includes(k));
    const action=active&&['check','next','run','submit','retest','redesign','finish','replay','next-site'].find(c=>active.classList.contains(c));
    const focusSelector=active?.matches('[data-playback]')?'[data-playback]':active?.matches('.playback-speed select')?'.playback-speed select':active?.matches('[data-city-tool]')?'[data-city-tool]':key?`[data-${key}="${active.dataset[key]}"]`:action?`.${action}`:null;
    controller?.abort();controller=new AbortController();
    const s=screens();if(predicting())s.guessStage();else [s.scanEvidence,s.judgeEvidence,s.scanHuman,s.linkRelations,s.waterExperiment,s.orderEffects,s.dailyChoice,s.compareChoices,s.designCity,s.stressTest][index]();
    enhance();
    const retry=`retry-${index}`;if(voiceLines[retry]&&rec.feedback===voiceLines[retry].text)voiceControl(host.querySelector('.guide-message'),retry,{autoplay:true});
    presentActivity();
    playback?.refresh();
    host.querySelectorAll('.choice-card,.flood-district,.scan-hotspot,.facility-button,[data-district]').forEach(el=>el.setAttribute('aria-pressed',String(el.classList.contains('selected')||el.classList.contains('correct'))));
    if(focusSelector){const target=host.querySelector(focusSelector);if(target&&!target.disabled)target.focus({preventScroll:true});else (host.querySelector('.activity-next .button:not(:disabled)')||host.querySelector('[data-pick]:not(:disabled),[data-answer]:not(:disabled)'))?.focus({preventScroll:true});}
  }
  function reset(){finishing=false;rec=freshActivityRecord(rec,example);state.records[index]=rec;commit();draw();}
  function enhance(){
    const signal=controller.signal;
    if(rec.workComplete&&rec.done){const next=host.querySelector('.activity-next');if(next){next.innerHTML=b(escapeText(continueLabel()),'primary continue-activity');on('.continue-activity','click',()=>{if(!presenting)continueActivity();});host.querySelector('.activity-feedback').textContent='기록을 마쳤어요. 다음 탐구로 이어 가요.';}}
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
    const drag=(el,value)=>{if(el){el.dataset.drag=value;el.classList.add('can-drag');}};
    if(index===1&&rec.round<observedSites.length&&!rec.checked){drag(host.querySelector('.evidence-card'),'evidence');host.querySelectorAll('[data-answer]').forEach(el=>el.dataset.drop='judgment');}
    if(index===2&&!rec.collected?.includes(rec.open)){drag(host.querySelector('.evidence-card'),'resource');host.querySelectorAll('[data-resource]').forEach(el=>el.dataset.drop='resource');}
    if(index===3){host.querySelectorAll('[data-link]').forEach(el=>drag(el,'link:'+el.dataset.link));const slot=host.querySelectorAll('.chain-slot')[1];if(slot)slot.dataset.drop='link';}
    if(index===5){host.querySelectorAll('[data-part]').forEach(el=>{el.hidden=el.disabled;if(!rec.checked)drag(el,'part:'+el.dataset.part);});if(rec.order.length===3)host.querySelector('.chain-options').hidden=true;host.querySelectorAll('[data-remove]').forEach((el,i)=>{el.dataset.drop='part';if(rec.order[i]!==undefined&&!rec.checked)drag(el,'part:'+rec.order[i]);});}
    if(index===8||(index===9&&rec.phase===2)){host.querySelectorAll('[data-tool]').forEach(el=>drag(el,'tool:'+el.dataset.tool));host.querySelectorAll('[data-district]').forEach(el=>el.dataset.drop='tool');}
    if(index===9&&rec.phase===0&&!rec.before?.heat){const token=host.querySelector('.weather-token'),board=host.querySelector('.test-city');drag(token,'weather:send');if(token)token.dataset.dragLabel='폭염·많은 비';if(board)board.dataset.drop='weather';on('.weather-token','click',()=>host.querySelector('.run')?.click());}
    bindManipulation(host,{signal,drop:(value,target)=>{
      const [kind,id]=value.split(':');
      if(kind==='evidence'&&target.dataset.answer!==undefined)target.click();
      else if(kind==='resource'&&target.dataset.resource!==undefined)target.click();
      else if(kind==='link'&&target.dataset.drop==='link')host.querySelector(`[data-link="${id}"]`)?.click();
      else if(kind==='part'&&target.dataset.remove!==undefined&&!rec.checked){const next=rec.order.filter(n=>n!==+id);next.splice(Math.min(+target.dataset.remove,next.length),0,+id);rec.order=next;screens().checkEffectOrder();commit();draw();}
      else if(kind==='weather'&&target.dataset.drop==='weather')host.querySelector('.run')?.click();
      else if(kind==='tool'&&target.dataset.district!==undefined&&rec.plan?.[+target.dataset.district]!==id){rec.tool=id;target.click();}
      else return;
      if(kind==='part'&&rec.order.length<3)effect('connect');
    }});
    if(index===4){
      const board=host.querySelector('.experiment-board');if(board)board.classList.toggle('experiment-ran',!!rec.ran);
    }
    if([6,7].includes(index))host.querySelectorAll('.metric').forEach((el,i)=>{const value=+el.dataset.level;if(!value)return;el.insertAdjacentHTML('beforeend',`<span class="metric-track" aria-hidden="true"><i style="--fill:${value/3*100}%;--meter-color:${i%3===1?'#608d67':'#b78842'}"></i></span>`);});
    if(index===6){const scene=host.querySelector('.daily-scene');if(scene&&rec.picked!==undefined){const selected=dailyCases[dailyRounds[Math.min(rec.round,dailyRounds.length-1)]].options[rec.picked];scene.classList.add(selected[2]?'preview-unsafe':'preview-choice');scene.insertAdjacentHTML('afterbegin',`<div class="choice-preview">${icon(selected[2]?'shield':'leaf')}<span>${selected[2]?'건강과 안전이 먼저!':'선택 결과 미리 보기'}</span></div>`);}}
    if(index===7&&rec.round<4)enhanceComparison();
    if(index===8||(index===9&&rec.phase===2))enhanceCity();
    if(index===9&&(rec.phase===0?rec.before?.heat:rec.after?.heat))host.querySelector('.test-city')?.classList.add('weather-tested');
    if(index===9){
      const board=host.querySelector('.test-city'),workspace=host.querySelector('.activity-workspace');
      const extras=[...workspace.querySelectorAll(':scope > .evidence-card,:scope > .comparison-grid,:scope > .notice:not(.example-notice),:scope > .redesign')];
      if(board&&extras.length){const wrap=document.createElement('div'),aside=document.createElement('div');wrap.className='stress-result-layout';aside.className='stress-results';board.before(wrap);wrap.append(board,aside);extras.forEach(el=>aside.append(el));}
    }
    enhanceObservationVisuals({host,index,rec,icon,effect});
    enhanceImpact({host,index,rec,icon});
    enhanceCityVisuals({host,index,rec,icon});
    host.querySelectorAll('.activity-next .button:disabled').forEach(el=>el.setAttribute('aria-description',activityGuide(index,rec).basic));
    // One local feedback per action; no delayed state updates or duplicated rewards.
    host.addEventListener('click',e=>{const button=e.target.closest('button'),pick=button&&['answer','resource','link','compare','pick','choice','reasonId'].find(k=>k in button.dataset);lastPick=pick?`[data-${pick.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())}="${button.dataset[pick]}"]`:null;if(!button||button.disabled||button.matches('.guide-avatar,.concept-revisit,[data-answer],[data-resource],[data-link],[data-compare],[data-district],[data-part],[data-remove],[data-pick]'))return;effect(button.matches('.run,.retest')?(index===4?'experiment':'test'):'tap');},{signal,capture:true});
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
      if(host.querySelector('.see-grid'))return {key:key+':see',kind:'wait'};
      return {key:key+':compare',kind:'compare',progress:(rec.reveal||0)/100,duration:2400};
    }
    if(index===4){
      if(!rec.ran)return {key:key+':run',kind:'run',target:'.run',observe:!rec.prediction?.length,delay:900};
      return rec.round===experimentLevels.length-1?{key,kind:'stop'}:{key:key+':result',kind:'advance',target:'.next',delay:2600};
    }
    if(index===9){
      if(rec.phase!==0)return {key,kind:'stop'};
      const result=rec.before?.heat;
      return {key:key+(result?':result':':run'),kind:result?'advance':'run',target:'.run',delay:result?2600:900};
    }
    return {key,kind:'stop'};
  }
  function playbackChange(snapshot){
    const button=host.querySelector('[data-playback]');
    if(button){button.setAttribute('aria-pressed',String(snapshot.active));button.innerHTML=icon(snapshot.active?'pause':'play')+`<span>${snapshot.waiting?(index===0?'답 기다림':'예상 대기'):snapshot.active?'일시정지':'자동재생'}</span>`;}
    host.querySelector('.activity-page')?.classList.toggle('is-playing',snapshot.playing);
  }
  function presentAction(){
    const next=host.querySelector('.learning-action'),feedback=host.querySelector('.activity-feedback');
    // The current action is stated once. A result keeps its reasoning visible;
    // the enabled button and the highlighted control group carry the next step.
    next.textContent='';next.hidden=true;
    feedback.setAttribute('aria-label',rec.feedback?'내 조작 결과':'지금 할 일');
  }
  function presentActivity(){
    if(index===4){
      const card=host.querySelector('.experiment-layout > .evidence-card');
      card?.querySelector(':scope > .eyebrow')?.remove();
      card?.querySelectorAll(':scope > p:not(.notice)').forEach(e=>e.remove());
      const run=card?.querySelector('.run');if(run){const next=document.createElement('div');next.className='activity-next';next.append(run);host.querySelector('.activity-footer').append(next);}
      host.querySelectorAll('[data-predict]').forEach(button=>{
        const district=coastDistricts.find(d=>d.id===button.dataset.predict),copy=button.querySelector('.flood-copy');
        copy.querySelector(':scope > span').textContent='높이 '+district.height;
        // Two unbreakable halves: on a narrow tile they stack instead of splitting mid-phrase.
        const result=copy.querySelector('small');if(rec.ran){const wet=district.height<=experimentLevels[rec.round],guessed=!!rec.prediction?.includes(district.id);result.innerHTML=(guessed?`<span${wet?'':' class="flood-miss"'}>예상 ${wet?'✓':'✗'}</span><i> · </i>`:wet?'<span class="flood-miss">예상 밖!</span><i> · </i>':'')+'<span>'+(wet?'물 닿음':'안 닿음')+'</span>';}else result.textContent=button.classList.contains('selected')?'✓':'';
        result.title='예상 표시 / 실제 물이 닿았는지';
      });
    }

    if(index===0||index===2){
      // The scanner run (index 2) has no pin map, so its card keeps the scene title.
      if(host.querySelector('.scan-scene')){host.querySelector('.scene-brief h2')?.remove();host.querySelector('.scene-brief .eyebrow')?.remove();}
      // Match the selected pin number with its evidence title; map labels never cover nearby pins.
      const scene=host.querySelector('.scan-scene');
      scene?.querySelectorAll('.scan-hotspot').forEach(pin=>{
        const label=pin.querySelector('.scan-label');pin.title=label.textContent;
        if(pin.classList.contains('selected')){
          label.className='scan-place-label';label.textContent=pin.querySelector('.scan-marker').textContent+' · '+label.textContent;
          label.setAttribute('role','heading');label.setAttribute('aria-level','2');
          host.querySelector('.scan-layout > .evidence-card').prepend(label);
        }else label.remove();
      });
    }
    host.querySelector('.observation-status')?.remove();
    if(index===2)host.querySelector('.evidence-card > .notice')?.remove();
    if(index===3){
      if(rec.checked)host.querySelector('.chain-options')?.remove();
      else if(!rec.selectedId){const empty=host.querySelectorAll('.chain-slot')[1]?.querySelector('p');if(empty){empty.className='empty-cause';empty.innerHTML=icon('plus');empty.setAttribute('aria-hidden','true');}}
    }
    if(index===6){
      host.querySelector('.choice-preview')?.remove();
      const explanation=host.querySelector('.daily-layout > div:last-child > .notice');
      if(explanation){host.querySelector('.activity-feedback').textContent=explanation.textContent;explanation.remove();}
      const direction=host.querySelector('.metric-directions');if(direction){host.querySelector('.activity-help .guide-deeper').append(' '+direction.textContent);direction.remove();}
    }
    if(index===7){host.querySelector('.comparison-question')?.remove();host.querySelector('.comparison-context .eyebrow')?.remove();}
    if(index===8||(index===9&&rec.phase===2)){
      host.querySelectorAll('.district-tile:has(.empty-plot) > strong').forEach(e=>e.remove());
      host.querySelectorAll('.empty-plot').forEach(el=>el.innerHTML=icon('plus'));
      host.querySelector('.city-design-layout > .evidence-card > .eyebrow')?.remove();
      host.querySelectorAll('.district-tile > .eyebrow').forEach(el=>{el.classList.remove('eyebrow');el.classList.add('district-name');});
      const legend=host.querySelector('.city-risk-legend');if(legend){legend.classList.add('sr-only');legend.removeAttribute('style');}
    }
    if(index===9){
      host.querySelectorAll('.test-city .district-tile > .eyebrow').forEach(el=>{el.classList.remove('eyebrow');el.classList.add('district-name');});
      host.querySelectorAll('.test-city .district-tile > span:not(.eyebrow):not(.risk-track)').forEach(e=>{if(e.textContent==='아직 시험하지 않았어요')e.remove();});
      host.querySelector('.activity-help .guide-deeper').append(' 남은 더위와 남은 빗물은 각각 10까지예요. 둘을 더한 값은 첫 설계보다 커지지 않아야 해요.');
      if(rec.phase===4){host.querySelector('.stress-results > .evidence-card')?.remove();const note=host.querySelector('.stress-results > .notice');if(note)note.textContent=canCompleteStress(rec.before,rec.after)?'더위와 많은 비에 모두 대비했어요.':'남은 더위나 빗물을 더 줄여 다시 시험해요.';}
      const repeated=host.querySelector('.stress-results > .notice');if(repeated&&rec.feedback)repeated.remove();
    }
    if(index===5)host.querySelectorAll('[data-remove] > p').forEach(p=>{if(p.textContent==='카드를 골라 놓아요'){p.innerHTML=icon('plus');p.className='empty-cause';p.setAttribute('aria-hidden','true');}});
    // Keep the unmet prerequisite visible on disabled actions.
    host.querySelectorAll('.activity-next .button:disabled').forEach(button=>button.setAttribute('aria-description',instruction()));
    if(index===4&&!rec.ran){const run=host.querySelector('.run');if(run)run.textContent='실험 시작';}
    const next=host.querySelector('.activity-next .button:not(:disabled)');
    const page=host.querySelector('.activity-page');
    page.dataset.action=next?'continue':'choose';
    if(next)next.classList.add('next-action');
    else {
      const selector=predicting()?'[data-guess]':index===0?'.compare-slider,[data-pick]':index===1?'[data-answer]:not(:disabled),[data-pick]:not(:disabled)':index===9&&rec.phase===5?'[data-pick]:not(:disabled)':index===2?'[data-resource]:not(:disabled)':index===3?'[data-link]':index===4?(rec.prediction?.length?'.run':'[data-predict]'):index===5?'[data-part]:not(:disabled)':index===6?'[data-choice]':index===7?(rec.round>=4?'[data-practice]':'.comparison-card'):!rec.tool?'[data-tool],[data-city-tool]':'[data-district]';
      host.querySelectorAll(selector).forEach(e=>e.classList.add('action-ready'));
      const target=host.querySelector(selector);
      target?.closest('.choice-grid,.facility-palette,.city-board,.water-control,.compact-city-tools')?.classList.add('action-zone');
    }
    presentAction();
    playbackChange(playback?.snapshot||{active:false,playing:false});
  }
  function enhanceComparison(){
    const answers=[...host.querySelectorAll('[data-compare]')];
    host.querySelectorAll('.comparison-card').forEach((card,i)=>{card.setAttribute('role','button');card.tabIndex=0;card.setAttribute('aria-label',i?'B의 선택':'A의 선택');card.setAttribute('aria-pressed',String(rec.picked===i));card.setAttribute('aria-disabled',String(!!rec.checked));card.classList.toggle('selected',rec.picked===i);const choose=(own=true)=>{if(rec.checked)return;answers[i]?.click();/* a lane-run finish presses the card in code: leave focus alone so a held Space keeps jumping */if(own)(rec.checked?host.querySelector('.check'):host.querySelectorAll('.comparison-card')[i])?.focus({preventScroll:true});};card.addEventListener('click',e=>choose(e.isTrusted),{signal:controller.signal});card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}},{signal:controller.signal});});
    host.querySelector('.compare-answers')?.remove();
  }
  function enhanceCity(){
    const plan=normalizePlan(rec.plan);
    host.querySelectorAll('[data-district]').forEach((el,i)=>{const f=facilities.find(n=>n.id===plan[i]),d=cityDistricts[i];el.insertAdjacentHTML('afterbegin',f?artImage(f.id,'district-art',true):'<span class="district-art empty-plot" aria-hidden="true">＋</span>');const risks=el.querySelector('.district-risks');if(risks)risks.innerHTML=`<span aria-label="더위의 남은 영향 ${Math.max(0,d.heat-(f?.heat||0))}단계">더위 <i class="risk-track"><i style="--fill:${Math.max(0,d.heat-(f?.heat||0))/4*100}%"></i></i></span><span aria-label="빗물의 남은 영향 ${Math.max(0,d.rain-(f?.rain||0))}단계">빗물 <i class="risk-track rain-risk"><i style="--fill:${Math.max(0,d.rain-(f?.rain||0))/4*100}%"></i></i></span>`;});
  }
  function replay(summary){frame('탐구 기록을 잘 모았어요!','내 기록을 다시 확인하거나 새로운 탐구를 시작해 보세요.',`<article class="evidence-card done-card">${artImage(chapterArt[index>>1],'done-art',true)}<div><span class="eyebrow">탐구 기록 완성</span><h2>${escapeText(activityTitles[index])}</h2><p>${escapeText(summary)}</p><p class="done-key">${escapeText(activityLearning[index].lead)}<strong>${escapeText(activityLearning[index].key)}</strong>${escapeText(activityLearning[index].tail)}</p>${recordLine(state,index)?`<p class="done-record"><img src="/assets/achievement/ach-${state.achievement[index].hints>2?'helped':'alone'}.webp" alt="" width="40" height="40">${escapeText(recordLine(state,index))}</p>`:''}${b('새로 탐구하기','secondary replay')}</div></article>`,'기록 완성',b('연구 기록 제출하기','primary finish'));on('.finish','click',()=>finish(summary));on('.replay','click',reset);}

  playback=createActivityPlayback({getStep:playbackStep,onChange:playbackChange,execute:step=>{
    if(step.kind==='compare'){
      const slider=host.querySelector('.compare-slider');if(!slider)return;
      slider.value=String(Math.round(step.progress*100));slider.dispatchEvent(new Event('input',{bubbles:true}));
      if(step.progress===1)slider.dispatchEvent(new Event('change',{bubbles:true}));
    }else if(index===4&&step.observe){screens().runWater(true);}else{const target=host.querySelector(step.target);if(target&&!target.disabled)target.click();}
  }});
  host.ownerDocument.addEventListener('visibilitychange',()=>playback.setVisible(!host.ownerDocument.hidden),{signal:lifetime.signal});
  host.addEventListener('pointerdown',e=>{if(e.isTrusted&&((index===0&&e.target.closest('[data-site],.compare-slider,.time-dial,.activity-next'))||(index===4&&e.target.closest('[data-predict],.run,.next'))||(index===9&&e.target.closest('[data-district],[data-tool],.run,.retest'))))playback.pause();},{signal:lifetime.signal,capture:true});
  host.addEventListener('keydown',e=>{if(e.isTrusted&&((index===0&&e.target.closest('[data-site],.compare-slider,.activity-next'))||(index===4&&e.target.closest('[data-predict],.run,.next'))||(index===9&&e.target.closest('[data-district],[data-tool],.run,.retest')))&&['ArrowLeft','ArrowRight','Home','End','Enter',' '].includes(e.key))playback.pause();},{signal:lifetime.signal,capture:true});
  commit();draw();
  return ()=>{disposed=true;playback.dispose();lifetime.abort();controller?.abort();};
}
