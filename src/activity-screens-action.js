import {sourceActivityRecord} from './activity-record.js';
import {cityTestCriteria,cityTestFeedback,responseFacts,responseWords,responseSentence,guessRecap} from './activity-rules.js';
import {voiceLines} from './voice-lines.js';
import {coastDistricts,experimentLevels,effectChains,dailyCases,compareCaseIndices,facilities,cityDistricts,CITY_BUDGET} from './activity-data.js';
import {conceptArt,artImage,dailyArt,effectArt} from './concept-art.js';
import {escapeText,arr,bounded,activityChoiceOrder,waterAffected,normalizePlan,planCost,evaluateCity,canCompleteStress,freshActivityRecord} from './activity-core.js';

/** Screens cut from mountActivity; ctx is mountActivity's context (rec is fresh on every draw). */
export function actionScreens(ctx){
  const {state,asset,effect,example,commit,tier,b,on,finish,recordRound,frame,draw,replay}=ctx;
  let rec=ctx.rec;
  function runWater(observe=false){
    if(rec.ran||rec.round>=experimentLevels.length||(!observe&&!rec.prediction?.length))return;
    rec.ran=true;rec.level=experimentLevels[rec.round];{const dry=coastDistricts.find(d=>d.height>rec.level);rec.feedback=`수위 ${rec.level}단계: 높이 ${rec.level}까지 물이 닿았어요.${dry?` 높이 ${dry.height}인 ${dry.name}부터는 닿지 않았어요.`:''}`;}
    commit();draw();
  }
  function waterExperiment(){
    rec.round=bounded(rec.round,6);rec.trials=arr(rec.trials);if(rec.round>=6){replay('여섯 수위 조건에서 낮은 곳부터 물이 닿는지 관찰하고, 내가 표시한 예상이 있다면 결과와 비교했어요.');return;}
    const level=experimentLevels[rec.round],pred=arr(rec.prediction),affected=waterAffected(level),ran=!!rec.ran;
    rec.level=ran?level:0;
    const last=rec.trials.at(-1),change=last?level-last.level:null;
    const condition=change===null?'첫 번째 실험 조건이에요':change>0?'지난 실험보다 수위를 '+change+'단계 높여요':change<0?'지난 실험보다 수위를 '+(-change)+'단계 낮춰요':'지난 실험과 같은 수위예요';
    const missed=affected.filter(id=>!pred.includes(id)),extra=pred.filter(id=>!affected.includes(id));
    frame(ran?(pred.length?'내 예상과 무엇이 달랐나요?':'수위에 따라 어디까지 물이 닿나요?'):'물이 닿을 곳을 먼저 예상해요',ran?'표시한 예상과 실제로 물이 닿은 구역을 나란히 살펴봐요.':condition+' · 구역을 여러 개 골라 예상해요.',
      '<div class="experiment-layout"><div class="experiment-board" style="background-image:url(\''+conceptArt['scene-coast-landscape'].src+'\')"><div class="flood-grid">'+coastDistricts.map(d=>'<button class="button flood-district '+(pred.includes(d.id)?'selected ':'')+(ran&&affected.includes(d.id)?'flooded':'')+'" data-predict="'+d.id+'" '+(ran?'disabled':'')+'>'+artImage(d.id,'coast-art',true)+'<span class="flood-copy"><strong>'+escapeText(d.name)+'</strong><span>땅 높이 '+d.height+'단계</span><small>'+(ran?(pred.includes(d.id)?'예상 ✓':'예상 —')+' · '+(affected.includes(d.id)?'물 닿음':'물 안 닿음'):(pred.includes(d.id)?'예상 표시됨':'눌러서 예상'))+'</small></span></button>').join('')+'</div></div><article class="evidence-card"><span class="eyebrow">실험 조건 '+(rec.round+1)+'</span><h2>실험 수위 '+level+'단계</h2><p>'+condition+'</p><div class="water-target" aria-label="설정 수위 '+level+'단계">'+[1,2,3,4].map(n=>'<span class="'+(n<=level?'on':'')+'">'+n+'</span>').join('')+'</div>'+(ran?(pred.length?'<p class="notice">예상한 곳 '+pred.length+'곳 · 물이 닿은 곳 '+affected.length+'곳<br>'+(missed.length||extra.length?'새로 발견한 곳 '+missed.length+'곳 · 예상과 달리 닿지 않은 곳 '+extra.length+'곳':'예상과 결과가 일치했어요!')+'</p>':'<p class="notice">물이 닿은 곳 '+affected.length+'곳 · 땅 높이와 수위를 비교해요.</p>'):b('수위 '+level+'단계로 실험','primary run',!pred.length))+'</article></div>',
      '예상 · 실험 '+(rec.round+1)+' / 6',ran?b(rec.round===5?'실험 마무리':'관찰 기록 · 다음 →','primary next'):'','높이와 물의 단계는 가상 모형의 상대값이에요. 실제 바닷물 높이나 어느 해의 미래를 예측한 값이 아니에요.');
    on('[data-predict]','click',e=>{if(rec.ran)return;const id=e.currentTarget.dataset.predict;rec.prediction=pred.includes(id)?pred.filter(n=>n!==id):[...pred,id];commit();draw();});
    on('.run','click',()=>runWater());
    on('.next','click',()=>{if(!rec.ran)return;rec.trials.push({level,prediction:[...pred],affected:[...affected]});rec.round++;rec.level=0;rec.prediction=[];rec.ran=false;delete rec.reflection;rec.feedback='';recordRound(6,'여섯 수위 조건에서 낮은 곳부터 물이 닿는지 관찰하고, 내가 표시한 예상이 있다면 결과와 비교했어요.');});
  }
  function orderEffects(){
    rec.round=bounded(rec.round,8);rec.chains=arr(rec.chains);rec.order=arr(rec.order).filter(n=>[0,1,2].includes(n));if(rec.round>=8){replay('생활 영향 네 가지와 환경 영향 네 가지를 원인부터 결과까지 연결했어요.');return;}
    if(!rec.checked&&rec.order.length===3&&rec.order.every((n,i)=>n===i)){checkEffectOrder();commit();}
    const item=effectChains[rec.round],order=rec.order;const trial=arr(sourceActivityRecord(state.records[4]).trials).find(t=>arr(t.affected).some(id=>coastDistricts.find(d=>d.id===id)?.name===item.source));
    frame('어떤 일이 차례로 이어질까요?','먼저 일어난 일부터 카드를 눌러 세 칸을 채워요. 누른 카드를 다시 누르면 빼요.',`<article class="evidence-card compact effect-context">${artImage(effectArt[rec.round],'effect-art')}<div><span class="eyebrow">${escapeText(item.kind)} 영향 · ${escapeText(item.source)}</span><p>${trial?`내 실험에서 수위 ${bounded(trial.level,4)}단계일 때 영향을 확인했어요.`:rec.round<4?'해안 모형에서 물의 범위 변화를 살펴봐요.':'다른 기후 상황에도 영향을 생각해 봐요.'}</p></div></article><div class="link-chain">${[0,1,2].map((n)=>`<button class="button chain-slot ${order[n]!==undefined?'filled':''}" data-remove="${n}"><span class="eyebrow">${n+1}번째</span><p>${order[n]!==undefined?escapeText(item.parts[order[n]]):'카드를 골라 놓아요'}</p></button>`).join('<span class="chain-arrow" aria-hidden="true">→</span>')}</div><div class="choice-grid chain-options">${activityChoiceOrder(rec.round+2).map(n=>`<button class="button choice-card" data-part="${n}" ${order.includes(n)?'disabled':''}>${escapeText(item.parts[n])}</button>`).join('')}</div>`,`영향 연결 ${rec.round+1} / 8`,b(rec.checked?'영향 읽고 다음 →':'세 장을 연결해요','primary check',!rec.checked),'기후변화의 영향은 장소와 조건에 따라 달라요. 게임 속 사례가 모든 지역에서 같은 모습으로 나타나는 것은 아니에요.');
    on('[data-part]','click',e=>{if(rec.checked)return;rec.order.push(+e.currentTarget.dataset.part);if(rec.order.length<3)effect('connect');checkEffectOrder();commit();draw();});
    on('[data-remove]','click',e=>{if(rec.checked)return;const n=+e.currentTarget.dataset.remove;if(n<rec.order.length){rec.order.splice(n,1);effect('tap');}rec.feedback='카드를 다시 놓거나 끌어서 순서를 바꿔 보세요.';commit();draw();});
    on('.check','click',()=>{if(!rec.checked)return;rec.chains.push({source:item.source,kind:item.kind,parts:[...item.parts]});rec.round++;rec.order=[];rec.checked=false;rec.feedback='';recordRound(8,'생활 영향 네 가지와 환경 영향 네 가지를 원인부터 결과까지 연결했어요.');});
  }
  function checkEffectOrder(){
    const item=effectChains[rec.round],labels=['환경의 변화','생활·환경의 영향','필요한 대응'];
    const placed=rec.order.length===3;
    rec.checked=placed&&rec.order.every((n,i)=>n===i);
    if(rec.checked)rec.feedback=`${item.source}: 변화가 먼저, 그 때문에 생긴 영향이 다음, 그래서 필요한 대응이 마지막이에요.`;
    else if(rec.order.length===3){
      const wrong=rec.order.findIndex((n,i)=>n!==i),tries=(rec.tries?.['order:'+rec.round]||0)+1;
      rec.feedback=tier('order:'+rec.round,[voiceLines['retry-5'].text,`${wrong+1}번째 칸을 다시 봐요. 칸 이름 ‘${labels[wrong]}’에 맞는 카드는 어느 것일까요?`,'첫 카드는 함께 놓았어요. 이 일 때문에 생기는 일을 2번째에, 그래서 필요한 일을 3번째에 놓아요.']);
      if(tries>=3)rec.order=[0];
    }else rec.feedback='현장 설명과 카드의 내용을 다시 보고 다음 카드를 눌러요.';
    if(placed)effect(rec.checked?'success':'retry');
  }
  function dailyChoice(){
    rec.round=bounded(rec.round,10);rec.choices=arr(rec.choices);if(rec.round>=10){replay('건강과 안전을 지키며 열 가지 생활 장면에서 선택하고 결과를 비교했어요.'+(Number.isInteger(rec.guess)?' '+guessRecap(6,rec.guess,rec.choices):''));return;}
    const item=dailyCases[rec.round];const picked=rec.picked===undefined?null:bounded(rec.picked,2);const option=picked!==null?item.options[picked]:null;
    frame('생활을 지키며 무엇을 바꿀까요?',`${item.time} · ${item.situation}`,`<div class="daily-layout"><div class="daily-scene illustrated-scene">${artImage(dailyArt[rec.round],'daily-art')}<article class="evidence-card compact"><span class="eyebrow">오늘의 장면</span><h2>${escapeText(item.time)}</h2><p>${escapeText(item.situation)}</p></article></div><div><div class="choice-grid">${activityChoiceOrder(rec.round).map(i=>{const o=item.options[i];return `<button class="button choice-card ${picked===i?'selected':''}" data-choice="${i}"><span class="choice-indicator" aria-hidden="true">${picked===i?'●':'○'}</span>${escapeText(o[0])}</button>`;}).join('')}</div>${option&&!option[2]?`<div class="metric-row">${['기후 부담','건강·생활','사용 자원'].map((name,i)=>`<div class="metric"><span>${name}</span><strong>${['','낮음','보통','높음'][option[1][i]]}</strong></div>`).join('')}</div><p class="notice">${option[1][0]===3?'이 선택은 기후 부담과 사용 자원이 높아요. ':''}${escapeText(item.reason)}</p>`:''}</div></div>`,`하루 선택 ${rec.round+1} / 10`,b('선택 기록 · 다음','primary next',!option||!!option[2]),'지표는 게임 안의 상대 비교예요. 건강·안전을 포기하는 행동은 실천으로 인정하지 않아요. 한 번의 선택이 즉시 날씨를 바꾸지는 않아요.');
    // Unsafe picks: the voiced line first, then the scene to reread, then which choice gives up safety (never which one to pick).
    on('[data-choice]','click',e=>{rec.picked=+e.currentTarget.dataset.choice;const unsafe=item.options[rec.picked];rec.feedback=unsafe[2]?tier('safe:'+rec.round,[voiceLines['retry-6']?.text||'건강과 안전이 먼저예요. 몸과 다른 사람을 보호하는 선택을 다시 찾아보세요.',`장면을 다시 읽어요. ‘${item.situation}’ 내 몸과 다른 사람을 지키는 선택은 무엇일까요?`,`‘${unsafe[0]}’는 건강이나 안전을 포기하는 선택이에요. 다른 두 선택 중에서 골라요.`]):'';if(unsafe[2])effect('retry');commit();draw();});
    on('.next','click',()=>{if(!option||option[2])return;rec.choices[rec.round]=picked;rec.round++;delete rec.picked;rec.feedback='';recordRound(10,'건강과 안전을 지키며 열 가지 생활 장면에서 선택하고 결과를 비교했어요.');});
  }
  function compareChoices(){
    rec.round=bounded(rec.round,4);rec.comparisons=arr(rec.comparisons);
    if(rec.round>=4){
      const practices=['안전하게 다시 쓸 물병 챙기기','쓰지 않는 조명 확인하기','먹을 만큼 받고 골고루 먹기','고쳐 쓸 수 있는 물건 살펴보기'];
      frame('내 생활에서 해 볼 일을 정해요','가족이나 선생님과 함께 실천할 수 있는 행동 하나를 골라요.',`<div class="choice-grid">${practices.map((p,i)=>`<button class="button choice-card practice-choice ${rec.practice===i?'selected':''}" data-practice="${i}">${artImage(['scene-bottle','scene-classroom','scene-meal','scene-repair'][i],'practice-art',true)}<span>${escapeText(p)}</span></button>`).join('')}</div>${rec.practice!==undefined?`<article class="evidence-card"><h2>나의 실천 약속</h2><p>${escapeText(practices[bounded(rec.practice,3)])}</p><p>먼저 주변 어른과 안전한 방법을 이야기하고, 해 본 뒤 달라진 점을 나눠요.</p></article>`:''}`,'네 가지 조건 비교 완성',b('실천 약속을 수첩에 담기','primary submit',rec.practice===undefined),'게임의 선택 기록은 실제 생활 실천을 대신하지 않아요. 직접 실천하고 이야기 나누는 활동으로 이어가요.');
      on('[data-practice]','click',e=>{rec.practice=+e.currentTarget.dataset.practice;rec.practiceText=practices[rec.practice];commit();draw();});on('.submit','click',()=>{if(rec.practice!==undefined)finish('같은 조건에서 한 가지 선택만 바꿔 네 번 비교하고, 생활 실천 약속을 정했어요.');});return;
    }
    const caseIndex=compareCaseIndices[rec.round],item=dailyCases[caseIndex];const recorded=arr(sourceActivityRecord(state.records[6]).choices)[caseIndex];const base=recorded===0||recorded===1?recorded:1,other=1-base;const baseline=item.options[base],alternative=item.options[other];
    frame('딱 한 가지를 바꾸면 어떻게 될까요?','다른 조건은 같게 두고, 선택 하나만 바꿔 나란히 비교해요.',`<article class="evidence-card compact comparison-context">${artImage(dailyArt[caseIndex],'comparison-art')}<div><span class="eyebrow">비교할 장면 · ${escapeText(item.time)}</span><p>${escapeText(item.situation)}</p></div></article><div class="comparison-grid">${[[baseline,'A · 내가 했던 선택'],[alternative,'B · 한 가지만 바꾼 선택']].map(([o,label])=>`<article class="comparison-card"><h2>${label}</h2><p>${escapeText(o[0])}</p><div class="metric-row">${['기후 부담','건강·생활','사용 자원'].map((n,i)=>`<div class="metric"><span>${n}</span><strong>${['','낮음','보통','높음'][o[1][i]]}</strong></div>`).join('')}</div></article>`).join('')}</div><p class="comparison-question">건강·생활을 지키며 낭비를 더 줄인 쪽은?</p><div class="choice-grid compare-answers">${['A의 선택','B의 선택'].map((t,i)=>`<button class="button choice-card ${rec.picked===i?'selected':''}" data-compare="${i}">${t}</button>`).join('')}</div>`,`조건 비교 ${rec.round+1} / 4`,b(rec.checked?'비교 기록 · 다음 →':'더 나은 쪽을 골라요','primary check',!rec.checked),'비교할 때는 한 가지 조건만 바꿔야 해요. 이 비교는 온실가스의 실제 배출량이나 즉각적인 날씨 변화가 아니에요.');
    on('[data-compare]','click',e=>{if(rec.checked)return;rec.picked=+e.currentTarget.dataset.compare;rec.checked=rec.picked===(base===0?0:1);rec.feedback=rec.checked?'두 선택 모두 건강·생활은 ‘높음’이에요. 고른 쪽은 기후 부담과 사용 자원이 ‘낮음’이라 낭비가 더 적어요.':tier('compare:'+rec.round,['건강·생활을 지키며 기후 부담과 사용 자원을 줄인 쪽을 찾아요.','두 카드의 ‘건강·생활’ 막대는 같아요. 나머지 두 막대가 더 짧은 쪽은 어느 카드인가요?','‘기후 부담’ 막대만 봐요. 한쪽은 ‘낮음’, 다른 쪽은 ‘높음’이에요. ‘낮음’인 카드를 찾아요.']);commit();effect(rec.checked?'success':'retry');draw();});
    on('.check','click',()=>{if(!rec.checked)return;rec.comparisons.push({caseIndex,baseline:base,alternative:other,better:0});rec.round++;delete rec.picked;rec.checked=false;rec.feedback='';commit();draw();});
  }
  function stressCriteriaPanel(plan){
    const current={heat:evaluateCity(plan,'heat'),rain:evaluateCity(plan,'rain')},criteria=cityTestCriteria(rec.before,current);
    if(!criteria.ready)return '';
    const gaps=[criteria.heatExcess?`더위 ${criteria.heatExcess}`:'',criteria.rainExcess?`빗물 ${criteria.rainExcess}`:'',`합계 ${criteria.totalExcess}`].filter(Boolean).join(' · ');
    return `<section class="stress-criteria" role="status" aria-label="통과 기준과 현재 가상 모형값"><p>가상 영향값 · 낮을수록 작아요</p><p class="criteria-limits"><span>더위 <strong>${criteria.heat}</strong> (10 이하)</span><span>빗물 <strong>${criteria.rain}</strong> (10 이하)</span></p><p>현재 합계 <strong data-current-total>${criteria.total}</strong> · 합계 기준 <strong data-total-limit>${criteria.limit}</strong> 이하</p><p class="criteria-gap">더 줄일 값: ${gaps}${criteria.passed?' · 세 기준 충족':''}</p></section>`;
  }
  function designBody(plan,selected,editing=false){
    return `<div class="city-design-layout"><div class="city-board" style="background-image:url('${asset('design')}')">${cityDistricts.map((d,i)=>{const f=facilities.find(n=>n.id===plan[i]);return `<button class="button district-tile ${f?'filled':''} ${selected===i?'selected':''}" data-district="${i}"><span class="eyebrow">${escapeText(d.name)}</span><strong>${f?escapeText(f.name):'시설을 놓아 보세요'}</strong><span class="district-risks">더위 ${d.heat} · 빗물 ${d.rain}</span><small>${escapeText(d.clue)}</small></button>`;}).join('')}</div><article class="evidence-card"><span class="eyebrow">${editing?'다시 설계하기':'시설 연구 도구'}</span><h2>남은 자원 ${CITY_BUDGET-planCost(plan)} / ${CITY_BUDGET}</h2><p>시설을 고르면 여러 구역에 연속으로 놓을 수 있어요. 비울 때는 지우개를 골라요.</p>${editing?stressCriteriaPanel(plan):''}<label class="compact-city-tools"><span>시설</span><select data-city-tool aria-label="시설 고르기"><option value="" disabled ${!rec.tool?'selected':''}>시설을 골라요</option>${facilities.map(f=>`<option value="${f.id}" ${rec.tool===f.id?'selected':''}>${escapeText(f.name)} · 자원 ${f.cost} / 더위 −${f.heat} / 빗물 −${f.rain}</option>`).join('')}<option value="erase" ${rec.tool==='erase'?'selected':''}>지우개</option></select></label><div class="facility-palette">${facilities.map(f=>`<button class="button facility-button illustrated-tool ${rec.tool===f.id?'selected':''}" data-tool="${f.id}" aria-pressed="${rec.tool===f.id}">${artImage(f.id,'tool-art',true)}<strong>${escapeText(f.name)}</strong><span>자원 ${f.cost} · 더위 ${f.heat} · 빗물 ${f.rain}</span></button>`).join('')}<button class="button facility-button ${rec.tool==='erase'?'selected':''}" data-tool="erase" aria-pressed="${rec.tool==='erase'}"><strong>지우개</strong><span>구역을 눌러 연속 비우기</span></button></div><p class="science-note">도움 단계는 게임 안의 상대값이에요.</p></article></div>`;
  }
  function bindDesign(plan,savePlan){
    const chooseTool=id=>{if(id!=='erase'&&!facilities.some(f=>f.id===id))return;rec.tool=id;rec.feedback=id==='erase'?'비울 구역을 누르세요. 여러 구역을 연속으로 비울 수 있어요.':facilities.find(f=>f.id===id).reason;commit();draw();};
    on('[data-tool]','click',e=>chooseTool(e.currentTarget.dataset.tool));
    on('[data-city-tool]','change',e=>chooseTool(e.currentTarget.value));
    on('[data-district]','click',e=>{const district=+e.currentTarget.dataset.district;rec.selected=district;if(rec.tool){const value=rec.tool==='erase'?null:rec.tool;if(plan[district]===value){rec.feedback=value?'이미 같은 시설이 있어요. 다른 구역에 이어 놓아 보세요.':'이미 비어 있는 구역이에요.';}else{const next=[...plan];next[district]=value;if(planCost(next)>CITY_BUDGET){rec.feedback='자원이 부족해요. 비용이 낮은 시설로 바꾸거나 다른 시설을 빼 보세요.';effect('retry');}else{plan=next;savePlan(next);const placed=value?facilities.find(f=>f.id===value).name:'';rec.feedback=cityDistricts[district].name+(value?'에 '+placed+((placed.charCodeAt(placed.length-1)-0xAC00)%28>0?'을':'를')+' 놓았어요.':'의 시설을 비웠어요.');if(rec.recapPending){delete rec.recapPending;rec.feedback=guessRecap(8,rec.guess);}effect('place');}}}else rec.feedback='먼저 시설 버튼을 골라요. 이 구역은 '+cityDistricts[district].clue;commit();draw();});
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
    // Recompute model outputs from saved plans; never trust stale result numbers.
    for(const hazard of ['heat','rain']){
      if(rec.before[hazard])rec.before[hazard]=evaluateCity(rec.baseline,hazard);
      if(rec.after[hazard])rec.after[hazard]=evaluateCity(rec.plan,hazard);
    }
    if(rec.phase>=2&&(!rec.before.heat||!rec.before.rain))rec.phase=0;
    if(rec.phase===5&&!canCompleteStress(rec.before,rec.after))rec.phase=4;
    const phase=rec.phase;
    if(phase===5){responseNote();return;}
    if(phase<2){
      const hazard=phase===0?'heat':'rain',label=hazard==='heat'?'폭염':'많은 비';const result=rec.before[hazard];
      frame('내가 만든 도시를 시험해요',`${label} 조건에서 어느 구역에 영향이 많이 남는지 확인해요.`,stressBoard(rec.baseline,result,hazard,'첫 설계'),`첫 설계 시험 ${phase+1} / 2`,b(result?(phase===0?'많은 비 시험 →':'결과 보고 설계 검토'):label+' 시험 시작','primary run'),'교육용 스트레스 모형이에요. 실제 재난의 발생 확률이나 피해 규모를 예측하지 않아요.');
      on('.run','click',()=>{if(!rec.before[hazard]){rec.before[hazard]=evaluateCity(rec.baseline,hazard);rec.feedback='위험이 남은 구역을 살펴봐요. 시설은 위험을 줄여도 모두 없애지는 못할 수 있어요.';}else {rec.phase++;if(rec.phase===1)rec.before.rain=evaluateCity(rec.baseline,'rain');rec.feedback='';}commit();draw();});return;
    }
    if(phase===2){
      const available=rec.plan.every(Boolean)&&planCost(rec.plan)<=CITY_BUDGET;
      frame('첫 결과를 보고 설계를 살펴봐요','위험이 남은 곳을 바꾸거나, 충분하다면 같은 설계를 다시 검증해요.',designBody(rec.plan,rec.selected,true),'설계 검토 · 조건은 처음과 같게',b('폭염 재시험 시작','primary retest',!available),'좋은 설계라면 억지로 바꾸지 않아도 돼요. 같은 조건으로 다시 시험해 두 위험에 모두 대비했는지 검증해요.');
      bindDesign(rec.plan,next=>{rec.plan=next;rec.after={};});
      on('.retest','click',()=>{if(!rec.plan.every(Boolean)||planCost(rec.plan)>CITY_BUDGET)return;rec.phase=3;rec.after={heat:evaluateCity(rec.plan,'heat')};rec.feedback='첫 설계와 같은 폭염 조건으로 다시 시험했어요.';commit();draw();});return;
    }
    const hazard=phase===3?'heat':'rain',label=hazard==='heat'?'폭염':'많은 비',result=rec.after[hazard];
    const valid=phase===4&&canCompleteStress(rec.before,rec.after);
    frame('처음과 같은 조건에서 다시 확인해요',`${label} 조건은 그대로예요. 바꾼 것은 도시의 설계뿐이에요.`,`${stressBoard(rec.plan,result,hazard,'검토한 설계')}${phase===4&&result?`<div class="comparison-grid"><article class="comparison-card"><h2>첫 설계</h2><p>더위 ${rec.before.heat?.total} · 빗물 ${rec.before.rain?.total}</p></article><article class="comparison-card"><h2>검토한 설계</h2><p>더위 ${rec.after.heat?.total} · 빗물 ${rec.after.rain?.total}</p></article></div>${valid?'<p class="notice">두 위험 모두 기준을 지키고, 처음보다 합계가 커지지 않았어요. 대응안을 보관할 수 있어요.</p>':`<p class="notice">아직 한쪽 위험이 많이 남았거나 합계가 커졌어요. 더위에는 그늘·도시숲, 빗물에는 저류지·흡수 길을 비교해 보세요.</p>`}`:''}`,`재시험 ${phase===3?1:2} / 2`,b(!result?'재시험 시작':phase===3?'많은 비 재시험 →':valid?'대응 설명 남기기 →':'설계를 다시 살펴보기','primary run'),'숫자는 남아 있는 영향을 합친 가상 단계예요. 낮을수록 이 모형에서 영향이 적어요.');
    on('.run','click',()=>{if(!result){rec.after[hazard]=evaluateCity(rec.plan,hazard);rec.feedback='첫 설계와 같은 조건으로 결과를 기록했어요.';commit();draw();}else if(phase===3){rec.phase=4;rec.after.rain=evaluateCity(rec.plan,'rain');rec.feedback=cityTestFeedback(rec.before,rec.after);effect(canCompleteStress(rec.before,rec.after)?'success':'retry');commit();draw();}else if(valid){rec.phase=5;rec.feedback='';commit();draw();}else {rec.phase=2;rec.feedback='';commit();draw();}});
    on('.redesign','click',()=>{rec.phase=2;rec.feedback='';commit();draw();});
  }
  // +1 after a passed test: one response in one district of the learner's own (invented) city — what it eases and what stays.
  // The answers are a learning record of their own (rec.note); city props on the map still open by chapter completion only.
  function responseNote(){
    const note=rec.note&&typeof rec.note==='object'?rec.note:(rec.note={tries:0});
    const d=cityDistricts[note.district],f=d&&facilities.find(n=>n.id===rec.plan[note.district]),facts=f&&responseFacts(d,f);
    const done=!!(facts&&note.reliefOk&&note.limitOk),ask=!facts?'district':!note.reliefOk?'relief':'limit';
    const pick=(id,text)=>b(escapeText(text),'choice-card').replace('<button ',`<button data-pick="${ask}:${id}" `);
    const options=done?'':ask==='district'?cityDistricts.map((x,i)=>pick(i,`${x.name} · ${facilities.find(n=>n.id===rec.plan[i])?.name||'시설 없음'}`)).join(''):Object.entries(responseWords[ask]).map(([id,text])=>pick(id,text)).join('');
    const question=done?'내가 남긴 이유':ask==='district'?'설명할 구역 하나를 골라요.':ask==='relief'?'이 시설은 이 구역에서 무엇의 영향을 덜어 주나요?':'이 구역에는 어떤 한계가 남나요?';
    frame('대응 하나를 골라 이유를 남겨요','검증한 도시에서 구역 하나를 골라, 그 시설이 무엇을 덜어 주고 어떤 한계가 있는지 차례로 골라요.',`<div class="comparison-grid note-layout">${facts?`<article class="evidence-card"><span class="eyebrow">가상 도시의 사례 · ${escapeText(d.name)}</span><h2>${escapeText(f.name)}</h2><p>${escapeText(d.clue)} ${escapeText(f.reason)}</p><p class="science-note">가상 영향 단계 · 더위 ${d.heat} → ${facts.heat} · 빗물 ${d.rain} → ${facts.rain}</p>${done?`<p class="notice">${escapeText(note.sentence)}</p>`:''}</article>`:''}<div class="choice-grid note-grid"><p>${question}</p>${options}</div></div>`,'+1 확인',b('검증 기록 제출','primary submit',!done),'내가 만든 가상 도시의 사례예요. 영향 단계는 게임 안의 상대값이며 실제 시설의 효과를 잰 값이 아니에요.');
    on('[data-pick]','click',e=>{
      const [kind,id]=e.currentTarget.dataset.pick.split(':');let good=true;
      if(kind==='district'){note.district=+id;rec.feedback='';}
      else{
        note.tries++;good=kind==='relief'?id===facts.relief:facts.limits.includes(id);note[kind]=id;note[kind+'Ok']=good;
        if(good&&kind==='limit'){note.firstTry=note.tries===2;note.sentence=responseSentence(d,f,note.relief,id);}
        rec.feedback=!good?(kind==='relief'?tier('relief',['가상 영향 단계에서 숫자가 줄어든 쪽을 찾아요. 화살표 앞과 뒤를 견줘 봐요.',`더위 ${d.heat} → ${facts.heat}, 빗물 ${d.rain} → ${facts.rain}. 숫자가 줄어든 것은 어느 쪽인가요?`,'가상 영향 단계에서 숫자가 줄어든 쪽을 다시 봐요. '+f.reason]):tier('limit',['가상 영향 단계의 화살표 뒤 숫자를 다시 봐요. 0이 아니면 그 영향이 아직 남아 있어요.',`화살표 뒤 숫자는 더위 ${facts.heat}, 빗물 ${facts.rain}. 0이 아닌 쪽이 아직 남은 영향이에요.`,facts.limits[0]==='none'?'두 숫자가 모두 0이에요. 그래도 시설이 날씨를 바꾼 것은 아니에요.':`${facts.limits.map(id=>responseWords.relief[id]).join('와 ')} 쪽 숫자가 0이 아니에요. 그 영향이 남는다는 보기를 찾아요.`])):kind==='relief'?'덜어 주는 것을 찾았어요. 이제 이 구역에 남는 한계를 골라요.':note.sentence;
        effect(good?'success':'retry');
      }
      commit();draw();
    });
    on('.submit','click',()=>{if(!done)return;state.records[8]??={};sourceActivityRecord(state.records[8]).plan=[...rec.plan];rec.sourcePlan=[...rec.plan];rec.testedPlan=[...rec.plan];rec.verified=true;finish('내 설계를 폭염과 많은 비에 각각 두 번 시험했어요. 같은 조건에서 두 위험에 대비한 최종 도시 설계도를 얻고, 한 구역의 대응이 덜어 주는 것과 한계를 설명했어요.');});
  }
  function stressBoard(plan,result,hazard,label){
    return `<div class="city-board test-city" style="background-image:url('${asset(hazard==='heat'?'city':'storm')}')">${cityDistricts.map((d,i)=>{const f=facilities.find(n=>n.id===plan[i]);const risk=result?.districts[i]?.risk;return `<article class="district-tile ${result&&risk>2?'at-risk':''}">${f?artImage(f.id,'district-art',true):''}<span class="eyebrow">${escapeText(d.name)}</span><strong>${escapeText(f?.name||'미배치')}</strong><span>${result?`남은 영향 ${bounded(risk,4)}단계`:'아직 시험하지 않았어요'}</span></article>`;}).join('')}</div>${result?`<article class="evidence-card compact"><h2>${escapeText(label)} · ${hazard==='heat'?'더위':'빗물'} 영향 합계 ${result.total}</h2><p>가장 영향이 큰 곳: ${escapeText(result.districts.filter(d=>d.risk===Math.max(...result.districts.map(n=>n.risk))).map(d=>d.name).join(', '))}</p></article>`:''}`;
  }
  return {runWater,waterExperiment,orderEffects,checkEffectOrder,dailyChoice,compareChoices,stressCriteriaPanel,designBody,bindDesign,designCity,stressTest,responseNote,stressBoard};
}
