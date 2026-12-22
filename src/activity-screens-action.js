import {sourceActivityRecord} from './activity-record.js';
import {cityTestCriteria,cityTestGaps,cityTestFeedback,responseFacts,responseWords,responseSentence,guessRecap,count,gradePractice,practiceHints} from './activity-rules.js';
import {voiceLines} from './voice-lines.js';
import {coastDistricts,experimentLevels,effectChains,effectLabels,dailyCases,dailyRounds,dailyMetrics,compareCaseIndices,facilities,cityDistricts,CITY_BUDGET,practices as pledges,practiceReasons} from './activity-data.js';
import {conceptArt,artImage,dailyArt,effectArt} from './concept-art.js';
import {mountCardRun} from './card-run.js';
import {mountLaneRun,laneControls,laneHurdles} from './lane-run.js';
import {RUN_CONTROLS} from './record-run.js';
import {escapeText,arr,bounded,activityChoiceOrder,waterAffected,normalizePlan,planCost,evaluateCity,canCompleteStress,freshActivityRecord} from './activity-core.js';

/** Screens cut from mountActivity; ctx is mountActivity's context (rec is fresh on every draw). */
// When the last test ran: the board plays the storm once right after a run, then stays calm on later redraws.
let weatherRunAt=0;
export function actionScreens(ctx){
  const {host,state,asset,effect,example,commit,tier,b,on,finish,recordRound,frame,draw,replay}=ctx;
  let rec=ctx.rec;
  const metrics=levels=>dailyMetrics.map((m,i)=>`<div class="metric" data-level="${levels[i]}"><span>${m.name}</span><strong>${m.words[levels[i]-1]}</strong></div>`).join('');
  function runWater(observe=false){
    if(rec.ran||rec.round>=experimentLevels.length||(!observe&&!rec.prediction?.length))return;
    rec.ran=true;rec.level=experimentLevels[rec.round];{const dry=coastDistricts.find(d=>d.height>rec.level);rec.feedback=`수위 ${rec.level}단계: 높이 ${rec.level}까지 물이 닿았어요.${dry?` 높이 ${dry.height}인 ${dry.name}부터는 닿지 않았어요.`:''}${rec.round===0?' 지구가 더워지면 얼음이 녹고 바닷물이 늘어나, 바닷물 높이가 조금씩 올라가요.':''}`;}
    commit();draw();
  }
  function waterExperiment(){
    const total=experimentLevels.length,summary=`${count(total)} 수위 조건에서 낮은 곳부터 물이 닿는지 관찰하고, 내가 표시한 예상이 있다면 결과와 비교했어요.`;
    rec.round=bounded(rec.round,total);rec.trials=arr(rec.trials);if(rec.round>=total){replay(summary);return;}
    const level=experimentLevels[rec.round],pred=arr(rec.prediction),affected=waterAffected(level),ran=!!rec.ran;
    rec.level=ran?level:0;
    const last=rec.trials.at(-1),change=last?level-last.level:null;
    const condition=change===null?'첫 번째 실험 조건이에요':change>0?'지난 실험보다 수위를 '+change+'단계 높여요':change<0?'지난 실험보다 수위를 '+(-change)+'단계 낮춰요':'지난 실험과 같은 수위예요';
    const missed=affected.filter(id=>!pred.includes(id)),extra=pred.filter(id=>!affected.includes(id));
    frame(ran?(pred.length?'내 예상과 무엇이 달랐나요?':'수위에 따라 어디까지 물이 닿나요?'):'물이 닿을 곳을 먼저 예상해요',ran?'표시한 예상과 실제로 물이 닿은 구역을 나란히 살펴봐요.':condition+' · 구역을 여러 개 골라 예상해요.',
      '<div class="experiment-layout"><div class="experiment-board" style="background-image:url(\''+conceptArt['scene-coast-landscape'].src+'\')"><div class="flood-grid">'+coastDistricts.map(d=>'<button class="button flood-district '+(pred.includes(d.id)?'selected ':'')+(ran&&affected.includes(d.id)?'flooded':'')+'" data-predict="'+d.id+'" '+(ran?'disabled':'')+'>'+artImage(d.id,'coast-art',true)+'<span class="flood-copy"><strong>'+escapeText(d.name)+'</strong><span>땅 높이 '+d.height+'단계</span><small>'+(ran?(pred.includes(d.id)?'예상 ✓':'예상 —')+' · '+(affected.includes(d.id)?'물 닿음':'물 안 닿음'):(pred.includes(d.id)?'예상 표시됨':'눌러서 예상'))+'</small></span></button>').join('')+'</div></div><article class="evidence-card"><span class="eyebrow">실험 조건 '+(rec.round+1)+'</span><h2>실험 수위 '+level+'단계</h2><p>'+condition+'</p><div class="water-target" aria-label="설정 수위 '+level+'단계">'+[1,2,3,4].map(n=>'<span class="'+(n<=level?'on':'')+'">'+n+'</span>').join('')+'</div>'+(ran?(pred.length?'<p class="notice">물이 닿은 곳은 '+affected.length+'곳이에요.<br>'+(missed.length+extra.length?'내 예상과 다른 곳은 '+(missed.length+extra.length)+'곳이에요.':'내 예상과 모두 같았어요!')+'</p>':'<p class="notice">물이 닿은 곳은 '+affected.length+'곳이에요. 땅 높이와 물 높이를 비교해 봐요.</p>'):b('수위 '+level+'단계로 실험','primary run',!pred.length))+'</article></div>',
      '예상 · 실험 '+(rec.round+1)+' / '+total,ran?b(rec.round===total-1?'실험 마무리':'관찰 기록 · 다음 →','primary next'):'','높이와 물의 단계는 가상 모형의 상대값이에요. 실제 바닷물 높이나 어느 해의 미래를 예측한 값이 아니에요.');
    on('[data-predict]','click',e=>{if(rec.ran)return;const id=e.currentTarget.dataset.predict;rec.prediction=pred.includes(id)?pred.filter(n=>n!==id):[...pred,id];commit();draw();});
    on('.run','click',()=>runWater());
    on('.next','click',()=>{if(!rec.ran)return;rec.trials.push({level,prediction:[...pred],affected:[...affected]});rec.round++;rec.level=0;rec.prediction=[];rec.ran=false;delete rec.reflection;rec.feedback='';recordRound(total,summary);});
  }
  function orderEffects(){
    const total=effectChains.length,summary='생활 영향 두 가지와 환경 영향 두 가지를 원인부터 결과까지 연결했어요.';rec.round=bounded(rec.round,total);rec.chains=arr(rec.chains);rec.order=arr(rec.order).filter(n=>[0,1,2].includes(n));if(rec.round>=total){replay(summary);return;}
    if(!rec.checked&&rec.order.length===3&&rec.order.every((n,i)=>n===i)){checkEffectOrder();commit();}
    const item=effectChains[rec.round],order=rec.order;const trial=arr(sourceActivityRecord(state.records[4]).trials).find(t=>arr(t.affected).some(id=>coastDistricts.find(d=>d.id===id)?.name===item.source));
    frame('어떤 일이 차례로 이어질까요?','먼저 일어난 일의 카드부터 뛰어올라 닿아요. 칸을 누르면 카드를 빼요.',`<article class="evidence-card compact effect-context">${artImage(effectArt[rec.round],'effect-art')}<div><span class="eyebrow">${escapeText(item.kind)} 영향 · ${escapeText(item.source)}</span><p>${trial?`내 실험에서 수위 ${bounded(trial.level,4)}단계일 때 물이 닿은 곳이에요.`:coastDistricts.some(d=>d.name===item.source)?'바닷물이 높아졌을 때를 떠올려 봐요.':'이런 일이 생기면 어떻게 될지 떠올려 봐요.'}</p></div></article><div class="link-chain">${[0,1,2].map((n)=>`<button class="button chain-slot ${order[n]!==undefined?'filled':''}" data-remove="${n}"><span class="eyebrow">${n+1}번째</span><p>${order[n]!==undefined?escapeText(item.parts[order[n]]):'카드를 골라 놓아요'}</p></button>`).join('<span class="chain-arrow" aria-hidden="true">→</span>')}</div><div class="record-run card-run" data-card-run><div class="run-view"><canvas role="img" aria-label="카드가 떠 있는 바닷가 길. 먼저 일어난 일의 카드부터 뛰어올라 닿아요."></canvas><div class="choice-grid chain-options">${activityChoiceOrder(rec.round+2).map(n=>`<button class="button choice-card" data-part="${n}" ${order.includes(n)?'disabled':''}>${escapeText(item.parts[n])}</button>`).join('')}</div></div>${rec.checked?'':RUN_CONTROLS}</div>`,`영향 연결 ${rec.round+1} / ${total}`,b(rec.checked?'영향 읽고 다음 →':'세 장을 연결해요','primary check',!rec.checked),'기후변화의 영향은 장소와 조건에 따라 달라요. 게임 속 사례가 모든 지역에서 같은 모습으로 나타나는 것은 아니에요.');
    const runHost=host.querySelector('[data-card-run]');
    if(runHost)mountCardRun(runHost,{background:asset('coast'),player:'/assets/home-squirrel.webp',cards:'[data-part]',locked:()=>!!rec.checked,hop:()=>effect('connect')});
    on('[data-part]','click',e=>{if(rec.checked)return;rec.order.push(+e.currentTarget.dataset.part);if(rec.order.length<3)effect('connect');checkEffectOrder();commit();draw();});
    on('[data-remove]','click',e=>{if(rec.checked)return;const n=+e.currentTarget.dataset.remove;if(n<rec.order.length){rec.order.splice(n,1);effect('tap');}rec.feedback='카드를 다시 놓거나 끌어서 순서를 바꿔 보세요.';commit();draw();});
    on('.check','click',()=>{if(!rec.checked)return;rec.chains.push({source:item.source,kind:item.kind,parts:[...item.parts]});rec.round++;rec.order=[];rec.checked=false;rec.feedback='';recordRound(total,summary);});
  }
  function checkEffectOrder(){
    const item=effectChains[rec.round],labels=effectLabels;
    const placed=rec.order.length===3;
    rec.checked=placed&&rec.order.every((n,i)=>n===i);
    if(rec.checked){const [change,impact,act]=item.parts.map(t=>t.replace(/\.$/,''));rec.feedback=`${item.source}: ‘${change}’ 그래서 ‘${impact}’ 그러니 우리는 ‘${act}’. 변화 때문에 영향이 생기고, 영향에 맞춰 대응해요.`;}
    else if(rec.order.length===3){
      const wrong=rec.order.findIndex((n,i)=>n!==i),tries=(rec.tries?.['order:'+rec.round]||0)+1;
      rec.feedback=tier('order:'+rec.round,[voiceLines['retry-5'].text,`${wrong+1}번째 칸을 다시 봐요. 칸 이름 ‘${labels[wrong]}’에 맞는 카드는 어느 것일까요?`,'맞게 놓은 칸은 두고, 틀린 칸부터 카드를 빼 두었어요. 앞 카드 때문에 생기는 일을 찾아 다시 놓아요.']);
      if(tries>=3)rec.order=rec.order.slice(0,wrong);
    }else rec.feedback='남은 카드 가운데 그다음 일을 눌러요.';
    if(placed)effect(rec.checked?'success':'retry');
  }
  function dailyChoice(){
    const total=dailyRounds.length,summary='건강과 안전을 지키며 다섯 가지 생활 장면에서 선택하고 결과를 비교했어요.';
    rec.round=bounded(rec.round,total);rec.choices=arr(rec.choices);if(rec.round>=total){replay(summary+(Number.isInteger(rec.guess)?' '+guessRecap(6,rec.guess,rec.choices):''));return;}
    const caseIndex=dailyRounds[rec.round],item=dailyCases[caseIndex];const picked=rec.picked===undefined?null:bounded(rec.picked,2);const option=picked!==null?item.options[picked]:null;
    frame('생활을 지키며 무엇을 바꿀까요?',`${item.time} · ${item.situation}`,`<div class="daily-layout"><div class="daily-scene illustrated-scene">${artImage(dailyArt[caseIndex],'daily-art')}<article class="evidence-card compact"><span class="eyebrow">오늘의 장면</span><h2>${escapeText(item.time)}</h2><p>${escapeText(item.situation)}</p></article></div><div><div class="lane-run daily-run" data-lane-run style="--lanes:3"><div class="run-view"><canvas aria-hidden="true"></canvas><div class="choice-grid lane-targets">${activityChoiceOrder(rec.round).map((i,lane)=>{const o=item.options[i];return `<button class="button choice-card ${picked===i?'selected':''}" data-choice="${i}" style="--lane:${lane}"><span class="choice-indicator" aria-hidden="true">${picked===i?'●':'○'}</span>${escapeText(o[0])}</button>`;}).join('')}</div></div>${laneControls(false)}</div>${option&&!option[2]?`<div class="metric-row">${metrics(option[1])}</div><p class="notice">${option[1][0]===3?'이 선택은 기후 부담이 크고 자원도 많이 써요. 다른 선택과 비교해 봐요.':escapeText(item.reason)}</p>`:''}</div></div>`,`하루 선택 ${rec.round+1} / ${total}`,b('선택 기록 · 다음','primary next',!option||!!option[2]),'지표는 게임 안의 상대 비교예요. 건강·안전을 포기하는 행동은 실천으로 인정하지 않아요. 한 번의 선택이 즉시 날씨를 바꾸지는 않아요.');
    const laneHost=host.querySelector('[data-lane-run]');
    if(laneHost)mountLaneRun(laneHost,{targets:()=>[...laneHost.querySelectorAll('[data-choice]')],start:1,background:asset('city'),player:'/assets/home-squirrel.webp',hop:()=>effect('tap'),lane:()=>effect('tap')});
    // Unsafe picks: the voiced line first, then the scene to reread, then which choice gives up safety (never which one to pick).
    on('[data-choice]','click',e=>{rec.picked=+e.currentTarget.dataset.choice;const unsafe=item.options[rec.picked];rec.feedback=unsafe[2]?tier('safe:'+rec.round,[voiceLines['retry-6']?.text||'건강과 안전이 먼저예요. 몸과 다른 사람을 보호하는 선택을 다시 찾아보세요.',`장면을 다시 읽어요. ‘${item.situation}’ 내 몸과 다른 사람을 지키는 선택은 무엇일까요?`,`‘${unsafe[0]}’는 건강이나 안전을 포기하는 선택이에요. 다른 두 선택 중에서 골라요.`]):'';if(unsafe[2])effect('retry');commit();draw();});
    on('.next','click',()=>{if(!option||option[2])return;rec.choices[caseIndex]=picked;rec.round++;delete rec.picked;rec.feedback='';recordRound(total,summary);});
  }
  function compareChoices(){
    rec.round=bounded(rec.round,4);rec.comparisons=arr(rec.comparisons);
    if(rec.round>=4){
      // 2026-12-22: the pledge records one action and one reason (rec.practiceReason, a new key). A save that already
      // finished without a reason stays finished; an unfinished pledge asks for the reason before it is kept.
      const practices=pledges.map(p=>p.text),chosen=rec.practice===undefined?null:bounded(rec.practice,3);
      const reason=chosen!==null&&gradePractice(chosen,rec.practiceReason).accepted?practiceReasons[rec.practiceReason]:null;
      const kept=chosen!==null&&(!!reason||rec.workComplete===true);
      const reasons=chosen===null?'':`<div class="choice-grid reason-grid"><p>이 행동을 하면 무엇이 달라질까요? 까닭 한 가지를 골라요.</p>${Object.entries(practiceReasons).map(([id,r])=>`<button type="button" class="button choice-card" data-reason="${id}">${escapeText(r.text)}</button>`).join('')}</div>`;
      const pledge=chosen===null?'':`<article class="evidence-card pledge-card"><h2>나의 실천 약속</h2><p><b>행동</b> ${escapeText(practices[chosen])}</p>${reason?`<p><b>까닭</b> ${escapeText(reason.text)} ${escapeText(reason.link)}</p><p>먼저 주변 어른과 안전한 방법을 이야기하고, 해 본 뒤 달라진 점을 나눠요.</p>`:reasons}</article>`;
      frame('내 생활에서 해 볼 일을 정해요','가족이나 선생님과 함께 실천할 수 있는 행동 하나를 고르고, 그 까닭도 한 가지 골라요.',`<div class="choice-grid">${practices.map((p,i)=>`<button class="button choice-card practice-choice ${rec.practice===i?'selected':''}" data-practice="${i}">${artImage(['scene-bottle','scene-classroom','scene-meal','scene-repair'][i],'practice-art',true)}<span>${escapeText(p)}</span></button>`).join('')}</div>${pledge}`,'네 가지 조건 비교 완성',b('실천 약속을 수첩에 담기','primary submit',!kept),'게임의 선택 기록은 실제 생활 실천을 대신하지 않아요. 직접 실천하고 이야기 나누는 활동으로 이어가요.');
      on('[data-practice]','click',e=>{const next=+e.currentTarget.dataset.practice;if(next!==rec.practice){delete rec.practiceReason;delete rec.practiceReasonText;rec.feedback='';}rec.practice=next;rec.practiceText=practices[next];commit();draw();});
      on('[data-reason]','click',e=>{
        if(chosen===null||reason)return;const id=e.currentTarget.dataset.reason,result=gradePractice(chosen,id);
        if(!result.accepted){rec.feedback=tier('why:'+chosen,practiceHints(chosen,id));commit();effect('retry');draw();return;}
        rec.practiceReason=id;rec.practiceReasonText=result.text;rec.feedback=`${practices[chosen]}. ${result.text} ${result.link}`;commit();effect('success');draw();
      });
      on('.submit','click',()=>{if(kept)finish('같은 조건에서 한 가지 선택만 바꿔 네 번 비교하고, 생활 실천 약속과 그 까닭을 정했어요.');});return;
    }
    const caseIndex=compareCaseIndices[rec.round],item=dailyCases[caseIndex];const recorded=arr(sourceActivityRecord(state.records[6]).choices)[caseIndex];const base=recorded===0||recorded===1?recorded:1,other=1-base;const baseline=item.options[base],alternative=item.options[other];
    frame('딱 한 가지를 바꾸면 어떻게 될까요?','선택 하나만 바꾼 두 길이에요. 낭비가 적은 길을 골라 끝까지 달려요.',`<article class="evidence-card compact comparison-context">${artImage(dailyArt[caseIndex],'comparison-art')}<div><span class="eyebrow">비교할 장면 · ${escapeText(item.time)}</span><p>${escapeText(item.situation)}</p></div></article><div class="comparison-grid">${[[baseline,'A · 내가 했던 선택'],[alternative,'B · 한 가지만 바꾼 선택']].map(([o,label])=>`<article class="comparison-card"><h2>${label}</h2><p>${escapeText(o[0])}</p><div class="metric-row">${metrics(o[1])}</div></article>`).join('')}</div><p class="comparison-question">건강·생활을 지키며 낭비를 더 줄인 쪽은?</p><div class="choice-grid compare-answers">${['A의 선택','B의 선택'].map((t,i)=>`<button class="button choice-card ${rec.picked===i?'selected':''}" data-compare="${i}">${t}</button>`).join('')}</div>${rec.checked?'':`<div class="lane-run race-run" data-lane-run style="--lanes:2"><p class="lane-legend">회색 연기는 기후 부담, 상자는 사용 자원이에요. 막대가 길수록 길에 많이 놓여요.</p><div class="run-view"><canvas aria-hidden="true"></canvas></div>${laneControls(true)}</div>`}`,`조건 비교 ${rec.round+1} / 4`,b(rec.checked?'비교 기록 · 다음 →':'더 나은 쪽을 골라요','primary check',!rec.checked),'비교할 때는 한 가지 조건만 바꿔야 해요. 이 비교는 온실 기체의 실제 배출량이나 즉각적인 날씨 변화가 아니에요.');
    const raceHost=host.querySelector('[data-lane-run]');
    if(raceHost)mountLaneRun(raceHost,{targets:()=>[...host.querySelectorAll('.comparison-card')],labels:['A','B'],blocks:[laneHurdles(baseline[1]),laneHurdles(alternative[1])],background:asset('city'),player:'/assets/home-squirrel.webp',locked:()=>!!rec.checked,hop:()=>effect('tap'),lane:()=>effect('tap')});
    on('[data-compare]','click',e=>{if(rec.checked)return;rec.picked=+e.currentTarget.dataset.compare;rec.checked=rec.picked===(base===0?0:1);rec.feedback=rec.checked?(base===0?`내가 했던 ‘${item.options[0][0].replace(/\.$/,'')}’ 쪽이 이미 더 나은 선택이었어요! 건강·생활은 똑같이 지키면서 기후 부담과 쓰는 자원이 더 적어요.`:`‘${item.options[0][0].replace(/\.$/,'')}’ 쪽이 건강·생활은 똑같이 지키면서 기후 부담과 쓰는 자원이 더 적어요. 다음에 비슷한 때가 오면 이 선택을 해 봐요.`):tier('compare:'+rec.round,['건강·생활을 지키며 기후 부담과 사용 자원을 줄인 쪽을 찾아요.','두 카드의 ‘건강·생활’ 막대는 같아요. 나머지 두 막대가 더 짧은 쪽은 어느 카드인가요?','‘기후 부담’ 막대만 견줘 봐요. 두 카드에서 길이가 어떻게 다른가요?']);commit();effect(rec.checked?'success':'retry');draw();});
    on('.check','click',()=>{if(!rec.checked)return;rec.comparisons.push({caseIndex,baseline:base,alternative:other,better:0});rec.round++;delete rec.picked;rec.checked=false;rec.feedback='';commit();draw();});
  }
  function stressCriteriaPanel(plan){
    const current={heat:evaluateCity(plan,'heat'),rain:evaluateCity(plan,'rain')},criteria=cityTestCriteria(rec.before,current);
    if(!criteria.ready)return '';
    const rule=(name,value,limit,over,attr='')=>`<span class="${over?'criteria-over':''}">${over?'✗':'✓'} ${name} <strong ${attr&&'data-current-total'}>${value}</strong> <small>(<b ${attr}>${limit}</b>까지)</small></span>`;
    return `<section class="stress-criteria" role="status" aria-label="지켜야 할 약속 세 가지와 지금 값"><p>남은 영향이 이만큼을 넘지 않게 해요</p><p class="criteria-limits">${rule('더위',criteria.heat,10,criteria.heatExcess)}${rule('빗물',criteria.rain,10,criteria.rainExcess)}${rule('둘을 더한 값',criteria.total,criteria.limit,criteria.totalExcess,'data-total-limit')}</p><p class="criteria-gap">${criteria.passed?'세 가지를 모두 지켰어요!':cityTestGaps(criteria)+' 더 줄여요.'}</p></section>`;
  }
  function designBody(plan,selected,editing=false){
    return `<div class="city-design-layout"><div class="city-board" style="background-image:url('${asset('design')}')">${cityDistricts.map((d,i)=>{const f=facilities.find(n=>n.id===plan[i]);return `<button class="button district-tile ${f?'filled':''} ${selected===i?'selected':''}" data-district="${i}"><span class="eyebrow">${escapeText(d.name)}</span><strong>${f?escapeText(f.name):'시설을 놓아 보세요'}</strong><span class="district-risks">더위 ${d.heat} · 빗물 ${d.rain}</span><small>${escapeText(d.clue)}</small></button>`;}).join('')}</div><article class="evidence-card"><span class="eyebrow">${editing?'다시 설계하기':'시설 연구 도구'}</span><h2>남은 자원 ${CITY_BUDGET-planCost(plan)} / ${CITY_BUDGET}</h2><p>시설을 고르면 여러 구역에 이어 놓을 수 있어요. 놓인 시설을 다시 누르면 빠져요.</p>${editing?stressCriteriaPanel(plan):''}<label class="compact-city-tools"><span>시설</span><select data-city-tool aria-label="시설 고르기"><option value="" disabled ${!rec.tool?'selected':''}>시설을 골라요</option>${facilities.map(f=>`<option value="${f.id}" ${rec.tool===f.id?'selected':''}>${escapeText(f.name)} · 자원 ${f.cost} / 더위 −${f.heat} / 빗물 −${f.rain}</option>`).join('')}</select></label><div class="facility-palette">${facilities.map(f=>`<button class="button facility-button illustrated-tool ${rec.tool===f.id?'selected':''}" data-tool="${f.id}" aria-pressed="${rec.tool===f.id}">${artImage(f.id,'tool-art',true)}<strong>${escapeText(f.name)}</strong><span>자원 ${f.cost} · 더위 ${f.heat} · 빗물 ${f.rain}</span></button>`).join('')}</div><p class="science-note">도움 단계는 게임 안의 상대값이에요.</p></article></div>`;
  }
  function bindDesign(plan,savePlan){
    if(!facilities.some(f=>f.id===rec.tool))delete rec.tool;
    const chooseTool=id=>{if(!facilities.some(f=>f.id===id))return;rec.tool=id;rec.feedback=facilities.find(f=>f.id===id).reason;commit();draw();};
    on('[data-tool]','click',e=>chooseTool(e.currentTarget.dataset.tool));
    on('[data-city-tool]','change',e=>chooseTool(e.currentTarget.value));
    on('[data-district]','click',e=>{const district=+e.currentTarget.dataset.district;rec.selected=district;if(rec.tool){const value=plan[district]===rec.tool?null:rec.tool;{const next=[...plan];next[district]=value;if(planCost(next)>CITY_BUDGET){rec.feedback='자원이 부족해요. 비용이 낮은 시설로 바꾸거나 다른 시설을 빼 보세요.';effect('retry');}else{plan=next;savePlan(next);const placed=value?facilities.find(f=>f.id===value).name:'';rec.feedback=cityDistricts[district].name+(value?'에 '+placed+((placed.charCodeAt(placed.length-1)-0xAC00)%28>0?'을':'를')+' 놓았어요.':'의 시설을 비웠어요.');if(rec.recapPending){delete rec.recapPending;rec.feedback=guessRecap(8,rec.guess);}effect('place');}}}else rec.feedback='먼저 시설 버튼을 골라요. 이 구역은 '+cityDistricts[district].clue;commit();draw();});
  }
  function designCity(){
    rec.plan=normalizePlan(rec.plan);const plan=rec.plan,count=plan.filter(Boolean).length;
    frame('우리 도시의 위험에 맞춰 설계해요','더위와 빗물 위험을 살펴보고 여섯 구역에 시설을 놓아요.',designBody(plan,rec.selected),`설계 구역 ${count} / 6`,b('설계 저장','primary submit',count<6||planCost(plan)>CITY_BUDGET),'모든 시설이 모든 위험을 해결하지는 않아요. 도움 단계는 이 게임에서만 쓰는 가상 비교값이에요.');
    bindDesign(plan,next=>{const full=next.every(Boolean)&&!rec.plan.every(Boolean);rec.plan=next;rec.version=(rec.version||0)+1;if(full&&Number.isInteger(rec.guess))rec.recapPending=true;});
    on('.submit','click',()=>{if(rec.plan.filter(Boolean).length<6||planCost(rec.plan)>CITY_BUDGET)return;rec.initialPlan=[...rec.plan];rec.reason='구역별 위험에 맞춰 시설을 배치했어요.';const cost=planCost(rec.plan);finish(`여섯 구역에 자원 ${cost}${[2,4,5,9].includes(cost%10)?'를':'을'} 사용해 대응 시설을 설계했어요. 더위·빗물 시험으로 확인할 준비가 됐어요.`);});
  }
  function stressTest(){
    const source=normalizePlan(sourceActivityRecord(state.records[8]).plan);const sample=['shade','pond','shade','pond','trees','trees'];
    const effectiveSource=source.every(Boolean)?source:sample;
    // If the student submits a different city, test that city rather than
    // silently replaying the former city's test results.
    if(rec.sourcePlan&&JSON.stringify(rec.sourcePlan)!==JSON.stringify(effectiveSource)){
      rec=ctx.rec=freshActivityRecord(rec,example);commit();
    }
    rec.sourcePlan=[...effectiveSource];
    rec.phase=bounded(rec.phase,5);rec.before??={};rec.after??={};
    if(!rec.baseline)rec.baseline=[...effectiveSource];
    rec.baseline=normalizePlan(rec.baseline);rec.plan=normalizePlan(rec.plan||rec.baseline);
    // 2026-12-18: one test shows heat and rain together. Saves from the two-test flow: phase 1 (rain) reads as 0, phase 3 (heat retest) as 4.
    const legacy=rec.phase===1||rec.phase===3;
    if(rec.phase===1)rec.phase=0;
    if(rec.phase===3)rec.phase=4;
    // Recompute model outputs from saved plans; never trust stale result numbers. A save with one hazard tested gets the other too.
    const both=(plan,results)=>results.heat||results.rain?{heat:evaluateCity(plan,'heat'),rain:evaluateCity(plan,'rain')}:{};
    rec.before=both(rec.baseline,rec.before);rec.after=both(rec.plan,rec.after);
    if(rec.phase>=2&&!rec.before.heat)rec.phase=0;
    if(rec.phase===4&&!rec.after.heat)rec.phase=2;
    if(rec.phase===5&&!canCompleteStress(rec.before,rec.after))rec.phase=4;
    if(legacy)commit();
    const phase=rec.phase;
    if(phase===5){responseNote();return;}
    if(phase===0){
      const tested=!!rec.before.heat;
      frame('내가 만든 도시를 시험해요','폭염과 많은 비가 오면 어느 구역에 영향이 남는지 한 번에 확인해요.',stressBoard(rec.baseline,rec.before,'첫 설계'),'첫 설계 시험',b(tested?'설계 고치기 →':'폭염·많은 비 시험','primary run'),'교육용 시험 모형이에요. 실제 재난의 발생 확률이나 피해 규모를 예측하지 않아요.');
      on('.run','click',()=>{if(!rec.before.heat){weatherRunAt=Date.now();rec.before={heat:evaluateCity(rec.baseline,'heat'),rain:evaluateCity(rec.baseline,'rain')};{const c=cityTestCriteria(rec.before,rec.before);rec.feedback=c.passed?`더위 ${c.heat}·빗물 ${c.rain}, 둘 다 약속(각각 10까지)을 지켰어요! 위험이 남은 구역을 바꿔 더 줄여 보거나, 그대로 다시 시험해도 돼요. 다시 시험할 때는 둘을 더한 값이 ${c.limit}보다 커지면 안 돼요.`:`약속은 더위·빗물 각각 10까지예요. ${cityTestGaps(c)} 더 줄여야 해요. 위험이 많이 남은 구역부터 시설을 바꿔 봐요.`;}}else {rec.phase=2;rec.feedback='';}commit();draw();});return;
    }
    if(phase===2){
      const available=rec.plan.every(Boolean)&&planCost(rec.plan)<=CITY_BUDGET;
      frame('첫 결과를 보고 설계를 고쳐요','위험이 남은 곳을 바꾸거나, 충분하다면 같은 설계를 다시 시험해요.',designBody(rec.plan,rec.selected,true),'설계 고치기 · 조건은 그대로',b('다시 시험하기','primary retest',!available),'좋은 설계라면 억지로 바꾸지 않아도 돼요. 같은 조건으로 다시 시험해 두 위험에 모두 대비했는지 확인해요.');
      bindDesign(rec.plan,next=>{rec.plan=next;rec.after={};});
      on('.retest','click',()=>{if(!rec.plan.every(Boolean)||planCost(rec.plan)>CITY_BUDGET)return;weatherRunAt=Date.now();rec.phase=4;rec.after={heat:evaluateCity(rec.plan,'heat'),rain:evaluateCity(rec.plan,'rain')};rec.feedback=cityTestFeedback(rec.before,rec.after);effect(canCompleteStress(rec.before,rec.after)?'success':'retry');commit();draw();});return;
    }
    const valid=canCompleteStress(rec.before,rec.after);
    frame('처음과 같은 조건에서 다시 확인해요','폭염과 많은 비 조건은 그대로예요. 바꾼 것은 도시의 설계뿐이에요.',`${stressBoard(rec.plan,rec.after,'두 번째 설계')}<div class="comparison-grid"><article class="comparison-card"><h2>첫 설계</h2><p>더위 ${rec.before.heat.total} · 빗물 ${rec.before.rain.total}</p></article><article class="comparison-card"><h2>두 번째 설계</h2><p>더위 ${rec.after.heat.total} · 빗물 ${rec.after.rain.total}</p></article></div>${valid?'<p class="notice">두 위험 모두 기준을 지키고, 처음보다 합계가 커지지 않았어요. 대응안을 보관할 수 있어요.</p>':'<p class="notice">아직 한쪽 위험이 많이 남았거나 합계가 커졌어요. 더위에는 그늘·도시숲, 빗물에는 저류지·흡수 길을 비교해 보세요.</p>'}`,'다시 시험',b(valid?'내 도시 설명하기 →':'설계를 다시 고치기','primary run'),'숫자는 남아 있는 영향을 합친 가상 단계예요. 낮을수록 이 모형에서 영향이 적어요.');
    on('.run','click',()=>{rec.phase=valid?5:2;rec.feedback='';commit();draw();});
  }
  // +1 after a passed test: one response in one district of the learner's own (invented) city — what it eases and what stays.
  // The answers are a learning record of their own (rec.note); city props on the map still open by chapter completion only.
  function responseNote(){
    const note=rec.note&&typeof rec.note==='object'?rec.note:(rec.note={tries:0});
    // 2026-12-18: the district is the one the plan eased most (ties: the first), so the note asks two questions instead of three.
    const facility=i=>facilities.find(n=>n.id===rec.plan[i]),eased=i=>{const f=facility(i),d=cityDistricts[i];if(!f)return -1;const x=responseFacts(d,f);return d.heat+d.rain-x.heat-x.rain;};
    if(!Number.isInteger(note.district)||!facility(note.district)){note.district=cityDistricts.reduce((best,_,i)=>eased(i)>eased(best)?i:best,0);commit();}
    const d=cityDistricts[note.district],f=facility(note.district),facts=responseFacts(d,f);
    const done=!!(note.reliefOk&&note.limitOk),ask=!note.reliefOk?'relief':'limit';
    const pick=(id,text)=>b(escapeText(text),'choice-card').replace('<button ',`<button data-pick="${ask}:${id}" `);
    const options=done?'':Object.entries(responseWords[ask==='limit'?'left':'relief']).map(([id,text])=>pick(id,text)).join('');
    const question=done?'내가 남긴 이유':ask==='relief'?'이 시설을 놓아서 줄어든 것은 무엇인가요?':'이 구역에 아직 남아 있는 걱정은 무엇인가요?';
    frame('내 도시의 시설 하나를 설명해요','시설이 가장 많이 덜어 준 구역에서, 줄어든 것과 아직 남은 것을 차례로 골라요.',`<div class="comparison-grid note-layout"><article class="evidence-card"><span class="eyebrow">가상 도시의 사례 · ${escapeText(d.name)}</span><h2>${escapeText(f.name)}</h2><p>${escapeText(d.clue)} ${escapeText(f.reason)}</p><p class="science-note">시설을 놓기 전 → 놓은 뒤(가상 점수)<br>더위 ${d.heat} → ${facts.heat} · 빗물 ${d.rain} → ${facts.rain}</p></article><div class="choice-grid note-grid"><p>${question}</p>${done?`<p class="notice">${escapeText(note.sentence)}</p>`:options}</div></div>`,'마지막 설명',b('시험 기록 제출','primary submit',!done),'내가 만든 가상 도시의 사례예요. 영향 단계는 게임 안의 상대값이며 실제 시설의 효과를 잰 값이 아니에요.');
    on('[data-pick]','click',e=>{
      const [kind,id]=e.currentTarget.dataset.pick.split(':');
      note.tries++;const good=kind==='relief'?id===facts.relief:facts.limits.includes(id);note[kind]=id;note[kind+'Ok']=good;
      if(good&&kind==='limit'){note.firstTry=note.tries===2;note.sentence=responseSentence(d,f,note.relief,id);}
      rec.feedback=!good?(kind==='relief'?tier('relief',['화살표 앞은 시설을 놓기 전, 뒤는 놓은 뒤예요. 숫자가 작아진 것을 찾아요.',`더위 ${d.heat} → ${facts.heat}, 빗물 ${d.rain} → ${facts.rain}. 숫자가 줄어든 것은 어느 쪽인가요?`,'방금 고른 보기는 숫자와 맞지 않아요. 남은 보기 가운데 화살표 앞보다 뒤 숫자가 작아진 쪽을 골라요.']):tier('limit',['화살표 뒤의 숫자를 봐요. 0이 아니면 아직 남아 있는 거예요.',`놓은 뒤 숫자는 더위 ${facts.heat}, 빗물 ${facts.rain}. 0이 아닌 것은 무엇인가요?`,facts.limits[0]==='none'?'놓은 뒤 숫자가 둘 다 0이에요. 그러면 무엇이 남아 있을까요?':'방금 고른 보기는 숫자와 맞지 않아요. 남은 보기 가운데 화살표 뒤 숫자가 0이 아닌 쪽을 말하는 것을 골라요.'])):kind==='relief'?'줄어든 것을 찾았어요. 이제 아직 남아 있는 걱정을 골라요.':note.sentence;
      effect(good?'success':'retry');
      commit();draw();
    });
    on('.submit','click',()=>{if(!done)return;state.records[8]??={};sourceActivityRecord(state.records[8]).plan=[...rec.plan];rec.sourcePlan=[...rec.plan];rec.testedPlan=[...rec.plan];rec.verified=true;finish('내 설계를 폭염과 많은 비에 두 번 시험했어요. 같은 조건에서 두 위험에 대비한 최종 도시 설계도를 얻고, 한 구역에서 줄어든 것과 아직 남은 것을 설명했어요.');});
  }
  // Heat and rain left in each district after one test, side by side (results: {heat,rain} from evaluateCity, or {} before the test).
  function stressBoard(plan,results,label){
    const tested=!!(results?.heat&&results?.rain),left=(h,i)=>results[h].districts[i].risk,name={heat:'더위',rain:'빗물'};
    const rows=i=>`<span class="district-risks">${['heat','rain'].map(h=>`<span aria-label="남은 ${name[h]} ${left(h,i)}단계"><span>${name[h]}</span><b>${left(h,i)}</b><i class="risk-track ${h==='rain'?'rain-risk':''}"><i style="--fill:${left(h,i)/4*100}%"></i></i></span>`).join('')}</span>`;
    const sum=i=>left('heat',i)+left('rain',i),worst=tested?Math.max(...cityDistricts.map((_,i)=>sum(i))):0;
    // 2026-12-22: the result is shown as weather. Heat glows and rain pools on each district as much as is left after the facilities.
    const now=tested&&Date.now()-weatherRunAt<2000;
    const sky=tested?`<div class="weather-sky" aria-hidden="true"><i class="sky-sun"></i><i class="sky-rain"></i></div>`:`<button type="button" class="weather-token" aria-label="폭염과 많은 비를 도시로 보내기"><i class="token-sun" aria-hidden="true"></i><i class="token-cloud" aria-hidden="true"></i><span>날씨를 도시로 끌어 보내요</span></button>`;
    // During the storm the full hazard of the district arrives first, then drops to what the facility leaves.
    const weather=i=>tested?`<i class="tile-heat" style="--heat0:${cityDistricts[i].heat/4};--heat:${left('heat',i)/4}" aria-hidden="true"></i><i class="tile-flood" style="--rain0:${cityDistricts[i].rain/4};--rain:${left('rain',i)/4}" aria-hidden="true"></i>`:'';
    return `<div class="city-board test-city ${tested?'weather-on':''} ${now?'storm-now':''}" style="background-image:url('${asset('city')}')">${sky}${cityDistricts.map((d,i)=>{const f=facilities.find(n=>n.id===plan[i]);return `<article class="district-tile ${tested&&(left('heat',i)>2||left('rain',i)>2)?'at-risk':''}">${weather(i)}${f?artImage(f.id,'district-art',true):''}<span class="eyebrow">${escapeText(d.name)}</span><strong>${escapeText(f?.name||'미배치')}</strong>${tested?rows(i):''}</article>`;}).join('')}</div>${tested?`<article class="evidence-card compact"><h2>${escapeText(label)} · 남은 더위 ${results.heat.total} · 남은 빗물 ${results.rain.total}</h2><p>가장 많이 남은 곳: ${escapeText(cityDistricts.filter((_,i)=>sum(i)===worst).map(d=>d.name).join(', '))}</p></article>`:''}`;
  }
  return {runWater,waterExperiment,orderEffects,checkEffectOrder,dailyChoice,compareChoices,stressCriteriaPanel,designBody,bindDesign,designCity,stressTest,responseNote,stressBoard};
}
