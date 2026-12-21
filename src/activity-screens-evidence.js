import {gradeResource,gradeRelation,savedRelationId,seeWords,recordChange,recordSentence,recordHints,spanHints,guessRecap,periodNames,count} from './activity-rules.js';
import {voiceLines} from './voice-lines.js';
import {evidenceSites,observedSites,evidenceTransfer,humanSites,scannedScenes,resourceCategories,relationReasons,relationCases,stageGuesses} from './activity-data.js';
import {conceptArt,artImage,humanArt,chapterArt} from './concept-art.js';
import {observationChart} from './observation-visuals.js';
import {mountRecordRun} from './record-run.js';
import {mountBlockRun} from './block-run.js';

// Touch pad under each run canvas: hold an arrow to move, tap 점프 (both at once works).
const RUN_CONTROLS='<div class="run-controls"><div class="run-pad run-move"><button type="button" class="run-key" data-run-direction="left" aria-label="왼쪽으로"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M7 1 2 5 7 9z"/></svg></button><button type="button" class="run-key" data-run-direction="right" aria-label="오른쪽으로"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1 8 5 3 9z"/></svg></button></div><div class="run-pad run-act"><button type="button" class="run-key run-jump" data-run-jump aria-label="점프">점프</button></div></div>';
import {escapeText,arr,bounded,HAND_COMPARISONS,activityChoiceOrder} from './activity-core.js';

/** Screens cut from mountActivity; ctx is mountActivity's context (rec is fresh on every draw). */
export function evidenceScreens(ctx){
  const {host,index,asset,announce,effect,example,commit,tier,josa,b,on,say,finish,recordRound,frame,draw,replay}=ctx;
  const rec=ctx.rec;
  function guessStage(){
    const g=stageGuesses[index];
    frame('먼저 예상해요',g.question,`<article class="evidence-card done-card predict-card">${artImage(chapterArt[index>>1],'done-art',true)}<div><h2>${escapeText(g.question)}</h2><div class="choice-grid predict-grid">${g.options.map((text,i)=>b(escapeText(text),'choice-card').replace('<button ',`<button data-guess="${i}" `)).join('')}</div></div></article>`,'먼저 예상');
    on('[data-guess]','click',e=>{rec.guess=+e.currentTarget.dataset.guess;rec.feedback='';commit();effect('connect');draw();announce('예상을 골랐어요. 이제 직접 확인해 봐요.');});
  }
  function scanEvidence(){
    const sites=observedSites.map(i=>evidenceSites[i]),total=sites.length;
    rec.collected=arr(rec.collected).filter(id=>sites.some(s=>s.id===id));
    if(!observedSites.includes(rec.open))rec.open=observedSites[0];rec.compared=arr(rec.compared).filter(id=>sites.some(s=>s.id===id));const site=evidenceSites[rec.open];
    // Later notes open with both records side by side; every note is kept only after the learner says what changed.
    if(rec.collected.length>=HAND_COMPARISONS&&!rec.collected.includes(site.id)&&!rec.compared.includes(site.id)){rec.compared.push(site.id);commit();}
    const got=rec.collected.includes(site.id),asking=!got&&rec.compared.includes(site.id);
    if(asking)rec.reveal=100;
    const done=rec.collected.length===total,nextSite=observedSites.find(i=>!rec.collected.includes(evidenceSites[i].id));
    const values=rec.reveal>=90?site.now:site.past,[before,after]=periodNames(site);
    const control=asking?`<div class="choice-grid see-grid"><p>${escapeText(after)} 막대는 어떻게 됐나요?</p>${Object.entries(seeWords).map(([id,text])=>b(text,'choice-card').replace('<button ',`<button data-pick="see:${id}" `)).join('')}</div>`:`<label class="water-control">이전 기록 ← 비교 → 나중 기록<input class="compare-slider" type="range" min="0" max="100" value="${bounded(rec.reveal,100)}" aria-label="시곗바늘을 돌려 관측 시기 비교" /></label>`;
    frame('두 시기의 기록을 살펴보세요','시곗바늘을 한 바퀴 돌리고, 두 기록에서 달라진 점을 골라 수첩에 담아요.',`<div class="scan-layout"><div class="scan-scene" style="background-image:url('${conceptArt['scene-observe'].src}')" aria-label="관측소 그림과 네 관측 기록 선택">${observedSites.map((i,n)=>{const s=evidenceSites[i];return `<button class="scan-hotspot ${rec.open===i?'selected':''} ${rec.collected.includes(s.id)?'correct':''}" style="--pin-x:${s.x}%;--pin-y:${s.y}%;--label-shift:${s.x<25?'0':s.x>75?'-100%':'-50%'}" data-site="${i}" aria-label="${escapeText(s.name)} ${rec.collected.includes(s.id)?'기록 완료':'살펴보기'}"><span class="scan-marker" aria-hidden="true">${n+1}</span><span class="scan-label">${escapeText(s.name)}</span></button>`;}).join('')}</div><article class="evidence-card"><div class="scene-brief observation-heading">${artImage(site.id==='snow'?'scene-snow-day':'scene-observe','observation-art',true)}<div><span class="eyebrow">관측 수첩</span><h2>${escapeText(site.name)}</h2></div></div><div class="evidence-data"><strong class="period-label">${rec.reveal>=90?'나중 기록':'이전 기록'}</strong><div class="mini-chart" aria-label="${escapeText(site.unit)}">${values.map((v,i)=>`<div style="height:${28+v*9}px"><span>${i+1}묶음</span></div>`).join('')}</div><p>${escapeText(site.unit)}</p></div>${control}<p class="observation-status ${got?'recorded':''}">${got?'✓ 수첩에 담았어요':'두 시기를 끝까지 비교해 보세요'}</p></article></div>`,`관측 수첩 ${rec.collected.length} / ${total}`,done?b('관측 마무리','primary submit'):b('다음 관측 지점 →','primary next-site',!got));
    on('[data-site]','click',e=>{rec.open=+e.currentTarget.dataset.site;rec.reveal=0;rec.feedback='';commit();draw();});
    on('.compare-slider','input',e=>{rec.reveal=+e.target.value;if(rec.reveal>=90&&!got&&!rec.compared.includes(site.id))rec.compared.push(site.id);commit();});
    on('.compare-slider','change',()=>{if(got||!rec.compared.includes(site.id))return;rec.feedback='';commit();effect('connect');draw();if(!ctx.playback.snapshot.active)host.querySelector('[data-pick]')?.focus({preventScroll:true});});
    on('[data-pick]','click',e=>{
      if(!asking)return;const picked=e.currentTarget.dataset.pick.split(':')[1];
      if(picked!==recordChange(site)){say(tier('see:'+site.id,recordHints(site)));return;}
      rec.seen={...rec.seen,[site.id]:picked};rec.collected.push(site.id);rec.feedback=recordSentence(site)+(site===evidenceSites[0]&&Number.isInteger(rec.guess)?' '+guessRecap(0,rec.guess):'')+(rec.collected.length===total?` ${count(total)} 기록을 모두 수첩에 담았어요.`:'');
      commit();effect('collect');draw();if(!ctx.playback.snapshot.active)host.querySelector('.activity-next .button:not(:disabled)')?.focus({preventScroll:true});announce(rec.feedback);
    });
    on('.next-site','click',()=>{if(nextSite===undefined||!rec.collected.includes(site.id))return;rec.open=nextSite;rec.reveal=0;rec.feedback='';commit();draw();if(!ctx.playback.snapshot.active)host.querySelector('.compare-slider')?.focus({preventScroll:true});});
    on('.submit','click',()=>{if(done)finish('네 관측 지점의 이전·나중 기록을 비교했어요. 다음에는 기록을 보고 어떤 말을 할 수 있는지 판단해요.');});
  }
  function judgeEvidence(){
    const total=observedSites.length;rec.round=bounded(rec.round,total);rec.answers=arr(rec.answers);
    const summary='오랜 기록과 하루 날씨를 구별하며 네 가지 판단의 근거를 확인했어요.';
    // Saves finished before the +1 check existed stay finished; a new run ends with the +1 check.
    if(rec.round>=total){if(rec.workComplete)replay(summary);else transferEvidence(summary);return;}
    const site=evidenceSites[observedSites[rec.round]];rec.selected=rec.selected===0||rec.selected===1?rec.selected:null;
    // 2026-12-18: one plain question per record. How long it runs is read off the chart and is the first hint, not a step of its own.
    const long=site.climate,answers=['네, 말할 수 있어요','아니요, 아직 말할 수 없어요'];
    const right=long?0:1,shown=rec.checked?right:rec.selected;
    // 2026-12-22: the answer is run to a gate. 날씨 문 = 아직 말할 수 없어요, 기후 탑(여러 해 계단 위) = 말할 수 있어요.
    // The two buttons stay as the tap/keyboard way and carry the same answer.
    const gateNames=['기후 탑으로','날씨 문으로'];
    const choices=`<div class="choice-grid ask-grid run-fallback">${answers.map((t,i)=>b(gateNames[i],`choice-card ${shown===i?'selected':''}`,!!rec.checked).replace('<button ',`<button data-answer="${i}" aria-label="${t}" `)).join('')}</div>`;
    const run=`<div class="record-run" data-record-run><div class="run-view"><canvas aria-label="기록을 들고 날씨 문이나 기후 탑으로 달려가는 놀이 화면. 왼쪽은 날씨 문, 오른쪽 계단 위는 기후 탑이에요." role="img"></canvas>${rec.checked?`<p class="run-stamp" role="status">${long?'기후 탑':'날씨 문'} 도착!</p>`:''}</div>${RUN_CONTROLS}</div>`;
    frame('이 기록, 기후일까 날씨일까?','기록을 들고 맞는 문까지 달려가요. 여러 해 기록은 계단을 올라 기후 탑으로!',`<div class="run-judge">${run}<article class="evidence-card run-card"><div class="judgment-heading">${rec.checked?`<span class="eyebrow">${long?'여러 해의 기록':'하루나 며칠의 기록'}</span>`:example?'<span class="eyebrow">예시 관측 자료</span>':'<span class="eyebrow">내가 든 기록</span>'}</div><h2 class="claim">“${escapeText(site.judgment)}”</h2><div class="ov-data">${observationChart(site)}</div>${choices}</article></div>`,`판단 ${rec.round+1} / ${total}`,b(rec.checked?'다음 기록 들기 →':'문까지 달려요','primary check',!rec.checked));
    const stage=host.querySelector('[data-record-run]');
    if(stage)mountRecordRun(stage,{background:'/assets/generated/round2/record-run-bg.webp',player:'/assets/home-squirrel.webp',card:site,at:rec.checked?(long?{x:910,y:142}:{x:58,y:300}):null,locked:()=>!!rec.checked,answer:i=>host.querySelector(`[data-answer="${i}"]`)?.click(),hop:()=>effect('connect')});
    on('[data-answer]','click',e=>{if(rec.checked)return;rec.selected=+e.currentTarget.dataset.answer;rec.checked=rec.selected===right;rec.feedback=rec.checked?site.why:tier('judge:'+rec.round,[spanHints(site)[0]+' 따옴표 안의 말이 그 기록으로 알 수 있는 일인지 생각해 봐요.',spanHints(site)[1],'하루나 며칠의 기록으로는 그때의 날씨만 말할 수 있어요. 오랫동안 달라진 일을 말하려면 여러 해의 기록이 있어야 해요. 이 기록은 어느 쪽인가요?']);commit();effect(rec.checked?'success':'retry');draw();});
    on('.check','click',()=>{if(!rec.checked)return;rec.answers.push({site:site.id,climate:site.climate,reason:site.why});rec.round++;rec.selected=null;rec.checked=false;for(const key of ['spanOk','pair','pairOk','pairTries'])delete rec[key];rec.feedback='';commit();draw();});
  }
  // +1 check: both records cover several years, so the length of the period cannot decide; only the direction of change can.
  function transferEvidence(summary){
    // Which card stands first is drawn once and saved, so a refresh shows the same two cards in the same places.
    if(!rec.plus||typeof rec.plus!=='object'){rec.plus={order:Math.random()<.5?0:1,tries:0};commit();}
    const plus=rec.plus;
    const cards=plus.order?[...evidenceTransfer.cards].reverse():evidenceTransfer.cards,names=['첫째 기록','둘째 기록'];
    frame('두 기록 가운데 이 말에 맞는 기록은 어느 것일까요?','두 기록은 모두 여러 해의 기록이에요. 막대를 보고 이 말에 맞는 기록을 골라요.',`<div class="comparison-grid plus-grid"><p class="plus-claim">“${escapeText(evidenceTransfer.claim)}” 이 말에 맞는 기록은 어느 것일까요?</p>${cards.map((card,i)=>`<article class="evidence-card"><span class="eyebrow">${names[i]}</span><div class="ov-data">${observationChart(card)}</div>${b(names[i]+'이 맞아요',`choice-card ${plus.ok&&plus.picked===i?'selected':''}`,!!plus.ok).replace('<button ',`<button data-pick="card:${i}" `)}</article>`).join('')}</div>`,'마지막 확인',b('판독 기록 제출','primary submit',!plus.ok),'두 기록 모두 이 게임을 위해 만든 가상 자료예요. 실제 관측값이 아니에요.');
    on('[data-pick]','click',e=>{if(plus.ok)return;plus.picked=+e.currentTarget.dataset.pick.split(':')[1];plus.tries++;plus.ok=cards[plus.picked]?.supports===true;if(plus.ok)plus.firstTry=plus.tries===1;rec.feedback=plus.ok?'맞아요. 이 기록은 네 해 모두 더운 날이 늘었어요. 다른 기록은 늘기도 하고 줄기도 해서 많아졌다고 말하기 어려워요.':tier('plus',['두 기록 모두 여러 해의 기록이라 기간은 같아요. 이번에는 더운 날이 늘었는지 줄었는지 막대를 봐요.','한 기록은 늘기도 하고 줄기도 했어요. 다른 기록은 네 해가 모두 같은 쪽으로 달라졌어요.','기록마다 단색 막대가 줄무늬 막대보다 높은 곳이 몇 군데인지 세어 봐요.']);commit();effect(plus.ok?'success':'retry');draw();});
    on('.submit','click',()=>{if(plus.ok)finish(summary);});
  }
  function scanHuman(){
    const total=scannedScenes.length;rec.collected=arr(rec.collected).filter(n=>scannedScenes.includes(n));if(!scannedScenes.includes(rec.open))rec.open=scannedScenes[0];const site=humanSites[rec.open];
    const got=rec.collected.includes(rec.open);
    // Arcade run: knock the box of what this scene uses or protects. The buttons below stay as the tap/keyboard way.
    frame('이 장면에서 아끼거나 지켜야 할 것을 찾아요','장면 글을 읽고, 그 활동이 쓰거나 지키는 것의 상자를 뛰어올라 쳐요.',`<div class="run-judge scan-run"><div class="record-run" data-block-run><div class="run-view"><canvas role="img" aria-label="전기, 차에 넣는 연료, 물건과 음식, 나무와 숲 상자가 길 위에 떠 있는 놀이 화면"></canvas>${got?`<p class="run-stamp" role="status">${escapeText(site.resource)} 찾았다!</p>`:''}</div>${RUN_CONTROLS}</div><article class="evidence-card"><div class="scene-brief">${artImage(humanArt[rec.open],'resource-art')}<div><span class="eyebrow">활동 스캐너 <span class="scan-progress" aria-hidden="true">${scannedScenes.map(i=>`<i class="${rec.collected.includes(i)?'on':''} ${rec.open===i?'now':''}"></i>`).join('')}</span></span><h2>${escapeText(site.name)}</h2><p>${escapeText(site.scene)}</p></div></div><p>이 장면에서 아끼거나 지켜야 할 것은 무엇일까요?</p><div class="choice-grid resource-grid run-fallback">${resourceCategories.map((category,i)=>`<button class="button choice-card ${rec.collected.includes(rec.open)&&category.id===site.categoryId?'correct':''}" data-resource="${i}" data-resource-id="${category.id}" ${rec.collected.includes(rec.open)?'disabled':''}>${escapeText(category.name)}</button>`).join('')}</div>${rec.collected.includes(rec.open)?`<p class="notice">${escapeText(site.mechanism)}</p>`:''}</article></div>`,`조사 기록 ${rec.collected.length} / ${total}`,rec.collected.length===total?b('조사 마무리','primary submit'):b('다음 조사 지점 →','primary next-site',!rec.collected.includes(rec.open)),'활동의 겉모습만 보고 좋고 나쁨을 단정하지 않아요. 사용한 에너지와 자원을 살펴봐요.');
    const stage=host.querySelector('[data-block-run]');
    if(stage)mountBlockRun(stage,{background:asset('city'),player:'/assets/home-squirrel.webp',boxes:resourceCategories,right:()=>resourceCategories.findIndex(c=>c.id===site.categoryId),done:()=>rec.collected.includes(rec.open),answer:i=>host.querySelector(`[data-resource="${i}"]`)?.click(),hop:()=>effect('connect')});
    on('[data-resource]','click',e=>{if(rec.collected.includes(rec.open))return;const result=gradeResource(site,e.currentTarget.dataset.resourceId),picked=resourceCategories.find(c=>c.id===e.currentTarget.dataset.resourceId)?.name||'';if(result.accepted){rec.collected.push(rec.open);rec.feedback=rec.collected.length===total&&Number.isInteger(rec.guess)?guessRecap(2,rec.guess):`이 장면에서 ${josa(site.resource,'을','를')} 찾았어요. ${result.feedback}`;commit();effect('collect');draw();announce(rec.feedback);}else say(tier('topic:'+rec.open,['장면 글을 한 번 더 읽어요. 무엇을 쓰거나, 남기거나, 돌보고 있나요?',`장면 글과 그림에서 ‘${picked}’${josa(picked,'을','를').slice(-1)} 찾을 수 있나요? 보이지 않으면 다른 것을 골라요.`,`‘${picked}’${josa(picked,'은','는').slice(-1)} 이 장면과 관련이 적어요. 남은 것 가운데 장면 글의 낱말과 이어지는 것을 골라요.`]));});
    on('.next-site','click',()=>{if(!rec.collected.includes(rec.open))return;const next=scannedScenes.find(i=>!rec.collected.includes(i));if(next===undefined)return;rec.open=next;rec.feedback='';commit();draw();host.querySelector('[data-resource]')?.focus({preventScroll:true});});
    on('.submit','click',()=>{if(rec.collected.length===total)finish('다섯 가지 도시 장면에서 아끼거나 지켜야 할 전기·연료·물건·숲을 찾아 기록했어요.');});
  }
  function linkRelations(){
    const total=relationCases.length;rec.round=bounded(rec.round,total);rec.links=arr(rec.links);if(rec.round>=total){replay('도시의 네 가지 장면이 왜 온실 기체와 관련 있는지 이유를 찾아 연결했어요.');return;}
    const item=relationCases[rec.round],site=humanSites[item.site],options=item.choices,order=activityChoiceOrder(rec.round);
    const selectedId=savedRelationId(item,rec),selected=selectedId?gradeRelation(item,selectedId):null;
    // The footer keeps the voiced retry line; the slot note deepens without naming the answer: this choice's own note, where to look, then rule out the pick.
    const linkHint=first=>[first,'이 장면에서 무엇을 쓰거나, 만들거나, 돌보고 있나요? 그 이야기를 하는 카드를 찾아요.','방금 고른 카드 말고, 장면에서 일어나서 결과까지 이어질 수 있는 일을 골라요.'][Math.min(3,rec.tries?.['link:'+rec.round]||1)-1];
    // The filled chain already shows all three steps, so the result line (todo) says what we can do about it.
    if(selectedId){const feedback=selected.accepted?selected.feedback:voiceLines['retry-3'].text;const changed=rec.selectedId!==selectedId||rec.checked!==selected.accepted||rec.feedback!==feedback;rec.selectedId=selectedId;rec.checked=selected.accepted;rec.feedback=feedback;if(changed)commit();}else if(rec.checked){rec.checked=false;commit();}
    frame('가운데 연결 고리를 찾아요','활동과 마지막 설명을 이어 주는 이유를 골라요. 타당한 이유가 둘 이상일 수도 있어요.',`<div class="link-chain"><article class="chain-slot filled chain-source"><span class="eyebrow">${example?'예시 조사':'내 조사 기록'}</span><div class="scene-brief">${artImage(humanArt[item.site],'relation-art')}<div><h2>${escapeText(site.name)}</h2><p>${escapeText(site.scene)}</p></div></div></article><span class="chain-arrow" aria-hidden="true">→</span><article class="chain-slot ${rec.checked?'filled':''}"><span class="eyebrow">가운데 이유</span><p ${selected&&!rec.checked?'class="relation-retry" role="status"':''}>${rec.checked?escapeText(selected.text):selected?escapeText(linkHint(selected.feedback)):'장면과 결과를 이어 주는 이유를 골라요'}</p></article><span class="chain-arrow" aria-hidden="true">→</span><article class="chain-slot filled"><span class="eyebrow">결과</span><p>${escapeText(item.end)}</p>${rec.checked?`<p class="chain-warming">${item.id==='school-forest'?'그래서 지구가 더워지는 것을 늦출 수 있어요.':'온실 기체가 늘면 오랜 시간에 걸쳐 지구가 점점 더워져요.'}</p>`:''}</article></div><div class="choice-grid chain-options">${order.map(i=>`<button class="button choice-card ${selectedId===options[i]?'selected':''}" data-link="${i}" data-reason-id="${options[i]}" ${rec.checked?'disabled':''}>${escapeText(relationReasons[options[i]])}</button>`).join('')}</div>`,`연결 ${rec.round+1} / ${total}`,b(rec.checked?'연결 읽고 다음 →':'이유를 연결해요','primary check',!rec.checked),'연료를 태우거나 숲이 줄면 이산화 탄소 같은 온실 기체가 늘어, 오랜 기간에 걸쳐 지구의 평균 기온이 높아지는 것과 관련돼요. 한 번의 행동이 바로 날씨를 바꾸지는 않아요.');
    on('[data-reason-id]','click',e=>{if(rec.checked)return;rec.selectedId=e.currentTarget.dataset.reasonId;rec.selected=options.indexOf(rec.selectedId);const result=gradeRelation(item,rec.selectedId);rec.checked=result.accepted;if(!result.accepted)tier('link:'+rec.round,[]);rec.feedback=result.accepted?result.feedback:voiceLines['retry-3'].text;commit();effect(rec.checked?'success':'retry');draw();});
    on('.check','click',()=>{if(!rec.checked)return;const result=gradeRelation(item,rec.selectedId);if(!result.accepted)return;rec.links.push({site:item.site,middle:result.text,end:item.end});rec.round++;delete rec.selected;delete rec.selectedId;rec.checked=false;rec.feedback='';recordRound(total,'도시의 네 가지 장면이 왜 온실 기체와 관련 있는지 이유를 찾아 연결했어요.');});
  }
  return {guessStage,scanEvidence,judgeEvidence,transferEvidence,scanHuman,linkRelations};
}
