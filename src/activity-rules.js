import {resourceCategories,relationReasons,stageGuesses,evidenceSites,dailyCases,facilities,exampleYears} from './activity-data.js';

export function gradeResource(site,categoryId){
 const category=resourceCategories.find(item=>item.id===categoryId);
 const expected=resourceCategories.find(item=>item.id===site.categoryId);
 const accepted=!!category&&category.id===site.categoryId;
 return {accepted,feedback:accepted?site.mechanism:expected.guide+' 장면에 직접 적힌 활동을 기준으로 골라요.'};
}

export function gradeRelation(item,reasonId){
 const offered=item.choices.includes(reasonId)&&Object.hasOwn(relationReasons,reasonId);
 const accepted=offered&&item.acceptedIds.includes(reasonId);
 const feedback=accepted?(reasonId===item.middleId?'활동에서 쓰는 자원과 기후변화 대응을 연결했어요.':item.alternativeFeedback):reasonId==='appearance-only'?'사진 한 장으로 모든 영향을 확정할 수는 없어요. 에너지·자원 사용이나 숲의 변화를 연결해 보세요.':item.otherFeedback||'이 장면과 마지막 설명을 이어 주는 이유를 다시 살펴보세요.';
 return {accepted,text:offered?relationReasons[reasonId]:null,feedback};
}

// A front/back bar pair is evidence for a claim of change only when its two heights differ.
export const pairIsEvidence=(site,i)=>Number.isInteger(i)&&site.past[i]!==undefined&&site.past[i]!==site.now[i];

// What a learner can read off one record: how the later bars stand against the earlier ones.
export const seeWords={up:'거의 모두 높아졌어요',down:'거의 모두 낮아졌어요',few:'한두 짝만 달라졌어요'};
export function recordChange(site){
 const up=site.now.filter((v,i)=>v>site.past[i]).length,down=site.now.filter((v,i)=>v<site.past[i]).length;
 return up+down<=site.past.length/2?'few':up>down?'up':'down';
}
// How a record names its two periods, one pair, and the two bars of a pair. Weather records keep their own short words
// (어제·오늘, 요일); multi-year records use the example years, so nothing on screen says only "이전/나중".
const span=years=>`${years[0]}~${years.at(-1)}년`;
export const periodNames=site=>site.periods||[span(exampleYears.past),span(exampleYears.now)];
export const pairName=(site,i)=>site.groups?.[i]||`${exampleYears.past[i]}·${exampleYears.now[i]}`;
export const barNames=(site,i)=>site.periods?site.periods.map(period=>`${period} ${site.groups?.[i]||''}`.trim()):[`${exampleYears.past[i]}년`,`${exampleYears.now[i]}년`];
export const barYears=(site,i)=>site.periods?null:[exampleYears.past[i],exampleYears.now[i]];
const count=n=>['','한','두','세','네','다섯','여섯'][n]||n;
// Said back after the learner names the change: the bars they just compared, then what kind of record it is.
export function recordSentence(site){
 const change=recordChange(site);
 if(change==='few')return `달라진 때는 ${site.past.map((v,i)=>v!==site.now[i]?pairName(site,i):'').filter(Boolean).join('·')}뿐이에요. ${site.clue}`;
 return `${count(site.past.length)} 짝 모두 ${periodNames(site)[1]} 막대가 더 ${change==='up'?'높아요':'낮아요'}. ${site.seenNote||site.clue}`;
}
// Three wrong tries: where to look, one pair read out as a model, then how many pairs moved. The direction stays the learner's to say.
export function recordHints(site){
 const moved=site.past.filter((v,i)=>v!==site.now[i]).length;
 return ['줄무늬 막대와 단색 막대를 짝끼리 하나씩 견줘 봐요.',`첫 짝: ${barNames(site,0)[0]} ${site.past[0]} → ${barNames(site,0)[1]} ${site.now[0]}. 나머지 짝도 이렇게 하나씩 견줘요.`,`높이가 달라진 짝은 ${count(site.past.length)} 짝 가운데 ${count(moved)} 짝이에요. ${moved>site.past.length/2?'달라진 짝에서 단색 막대는 더 높은가요, 낮은가요?':'‘거의 모두’ 달라졌다고 할 수 있을까요?'}`];
}

// The stage's prediction said back after the evidence. Every count comes from the game's own data, never from outside.
export function guessRecap(index,guess,choices=[]){
 const g=stageGuesses[index],said=g?.options[guess];if(!said)return '';
 const lead=`예상은 ‘${said}’였어요. `;
 if(index===0){const actual=['up','down','few'].indexOf(recordChange(evidenceSites[0]));return lead+(guess===actual?'기록도 그렇게 말해 줘요.':'기록은 예상과 달랐어요. 이렇게 기록을 보면 새로 알게 돼요.');}
 if(index===2)return lead+'조사해 보니 열 곳 모두 전기·연료·물건과 음식·숲 가운데 하나와 이어졌어요.'+(guess===2?' 예상대로예요.':' 예상보다 많았어요.');
 if(index===6){
  const safe=c=>c.options.filter(o=>!o[2]),low=c=>Math.min(...safe(c).map(o=>o[1][0]));
  const chances=dailyCases.filter(c=>low(c)<Math.max(...safe(c).map(o=>o[1][0]))).length;
  const mine=dailyCases.filter((c,i)=>Number.isInteger(choices[i])&&c.options[choices[i]]?.[1][0]===low(c)&&low(c)<Math.max(...safe(c).map(o=>o[1][0]))).length;
  return lead+`열 장면 가운데 ${chances}장면에 건강을 지키면서 부담을 줄이는 선택이 있었고, 나는 ${mine}장면에서 그 선택을 골랐어요.`;
 }
 if(index===8){
  const only=(a,b)=>facilities.filter(f=>f[a]&&!f[b]).map(f=>f.name).join('·');
  return lead+`놓아 보니 ${only('heat','rain')}는 더위만, ${only('rain','heat')}은 빗물만 덜어 줘요. 시설마다 덜어 주는 것이 달라요.`;
 }
 return '';
}

// What one facility does in one district of the game's model: which impact shrinks and which is still left.
export function responseFacts(district,facility){
 const heat=Math.max(0,district.heat-facility.heat),rain=Math.max(0,district.rain-facility.rain),lessHeat=heat<district.heat,lessRain=rain<district.rain;
 return {heat,rain,relief:lessHeat&&lessRain?'both':lessHeat?'heat':lessRain?'rain':'none',limits:heat||rain?[heat?'heat':'',rain?'rain':''].filter(Boolean):['none']};
}
export const responseWords={relief:{heat:'더위',rain:'빗물',both:'더위와 빗물'},limit:{heat:'더위의 영향은 아직 남아요.',rain:'빗물의 영향은 아직 남아요.',none:'날씨 자체를 바꾸지는 못해요.'}};
export function responseSentence(district,facility,relief,limit){
 const name=facility.name,topic=(name.charCodeAt(name.length-1)-0xAC00)%28>0?'은':'는';
 return `${district.name}의 ${name}${topic} ${responseWords.relief[relief]}의 영향을 덜어 주지만, ${responseWords.limit[limit]}`;
}

// An in-progress v1 save used a semantic source index (before display shuffling).
export function savedRelationId(item,record){
 if(record.selectedId!==undefined)return item.choices.includes(record.selectedId)?record.selectedId:null;
 if(Number.isInteger(record.selected)&&record.selected>=0&&record.selected<item.choices.length)return item.choices[record.selected];
 return record.checked===true?item.middleId:null;
}

export function cityTestCriteria(before,after){
 const ready=['heat','rain'].every(h=>Number.isFinite(before?.[h]?.total)&&Number.isFinite(after?.[h]?.total));
 if(!ready)return {ready:false,passed:false};
 const heat=after.heat.total,rain=after.rain.total,total=heat+rain,limit=before.heat.total+before.rain.total;
 const heatExcess=Math.max(0,heat-10),rainExcess=Math.max(0,rain-10),totalExcess=Math.max(0,total-limit);
 return {ready:true,heat,rain,total,limit,heatExcess,rainExcess,totalExcess,passed:heatExcess===0&&rainExcess===0&&totalExcess===0};
}

export function cityTestFeedback(before,after){
 const c=cityTestCriteria(before,after);
 if(!c.ready)return '같은 조건에서 더위와 많은 비를 모두 시험해요.';
 const values=`가상 모형값: 더위 ${c.heat}, 빗물 ${c.rain}, 합계 ${c.total} / 기준 ${c.limit} 이하.`;
 if(c.passed)return values+' 세 기준을 모두 지켰어요. 검증 기록을 제출해요.';
 const gaps=[c.heatExcess?`더위를 ${c.heatExcess}`:'',c.rainExcess?`빗물을 ${c.rainExcess}`:'',c.totalExcess?`합계를 ${c.totalExcess}`:''].filter(Boolean).join(', ');
 return values+' '+gaps+' 더 줄여 다시 시험해요. 더위와 빗물은 각각 10 이하여야 해요.';
}
