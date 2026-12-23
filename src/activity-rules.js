import {resourceCategories,relationReasons,stageGuesses,evidenceSites,evidenceContrast,practices,practiceReasons,dailyCases,dailyRounds,scannedScenes,facilities,exampleYears} from './activity-data.js';

export function gradeResource(site,categoryId){
 const category=resourceCategories.find(item=>item.id===categoryId);
 const expected=resourceCategories.find(item=>item.id===site.categoryId);
 const accepted=!!category&&category.id===site.categoryId;
 return {accepted,feedback:accepted?site.mechanism:expected.guide+' 장면에 직접 적힌 활동을 기준으로 골라요.'};
}

export function gradeRelation(item,reasonId){
 const offered=item.choices.includes(reasonId)&&Object.hasOwn(relationReasons,reasonId);
 const accepted=offered&&reasonId===item.middleId;
 const feedback=accepted?item.todo:'고른 카드는 이 장면의 이야기가 아니에요. 장면 글을 다시 읽어 봐요.';
 return {accepted,text:offered?relationReasons[reasonId]:null,feedback};
}

// What a learner can read off one record: how the later bars stand against the earlier ones.
export function recordChange(site){
 const up=site.now.filter((v,i)=>v>site.past[i]).length,down=site.now.filter((v,i)=>v<site.past[i]).length;
 return up+down<=site.past.length/2?'few':up>down?'up':'down';
}
// How a record names its two periods and one place on the chart. Weather records keep their own short words
// (어제·오늘, 요일); multi-year records use the example years, so nothing on screen says only "이전/나중".
const span=years=>`${years[0]}~${years.at(-1)}년`;
export const periodNames=site=>site.periods||[span(exampleYears.past),span(exampleYears.now)];
export const pairName=(site,i)=>site.groups?.[i]||`${exampleYears.past[i]}·${exampleYears.now[i]}`;
export const count=n=>['','한','두','세','네','다섯','여섯'][n]||n;

// Side-by-side check (cold snap beside a multi-year record): where to look, what the claim needs, then the rule itself.
export function contrastHints(){
 const snap=evidenceSites.find(site=>site.id===evidenceContrast.cards.find(card=>!card.supports).id);
 return ['두 기록에 적힌 기간을 읽어요. 한쪽은 요일, 다른 쪽은 연도예요. 따옴표 안의 말은 얼마나 긴 시간의 이야기인가요?',`따옴표 안의 말에는 ‘옛날보다’가 들어 있어요. ‘${snap.periods.join('’와 ‘')}’만 적힌 기록으로 옛날과 비교할 수 있을까요?`,'심한 추위 한 번은 며칠 동안의 날씨예요. 옛날과 견주려면 여러 해 동안 잰 기록을 봐야 해요. 어느 쪽인가요?'];
}

// Pledge (activity 8): the reason has to be the one this action really changes.
export function gradePractice(index,reasonId){
 const practice=practices[index],reason=Object.hasOwn(practiceReasons,reasonId)?practiceReasons[reasonId]:null;
 return {accepted:!!practice&&!!reason&&practice.reason===reasonId,text:reason?.text??null,link:reason?.link??null};
}
export const practiceHints=(index,reasonId)=>['고른 행동을 다시 읽어요. 그 행동을 하면 무엇을 덜 쓰거나 덜 버리게 되나요?',`‘${practices[index]?.text}’를 하면 전기, 물건, 음식 가운데 무엇이 달라질까요?`,`‘${practiceReasons[reasonId]?.text}’는 다른 행동의 까닭이에요. 남은 까닭 가운데 골라요.`];

// The stage's prediction said back after the evidence. Every count comes from the game's own data, never from outside.
export function guessRecap(index,guess,choices=[]){
 const g=stageGuesses[index],said=g?.options[guess];if(!said)return '';
 const lead=`예상은 ‘${said}’였어요. `;
 if(index===0){const actual=['up','down','few'].indexOf(recordChange(evidenceSites[0]));return lead+(guess===actual?'기록도 그렇게 말해 줘요.':'기록은 예상과 달랐어요. 이렇게 기록을 보면 새로 알게 돼요.');}
 if(index===2)return lead+`조사해 보니 ${count(scannedScenes.length)} 곳 모두 전기·연료·물건과 음식·숲 가운데 하나와 이어졌어요.`+(guess===2?' 예상대로예요.':' 예상보다 많았어요.');
 if(index===6){
  // Only the scenes the day actually plays; choices keep each answer at its scene's original index.
  const safe=c=>c.options.filter(o=>!o[2]),low=c=>Math.min(...safe(c).map(o=>o[1][0])),played=dailyRounds.map(i=>[dailyCases[i],i]);
  const chances=played.filter(([c])=>low(c)<Math.max(...safe(c).map(o=>o[1][0]))).length;
  const mine=played.filter(([c,i])=>Number.isInteger(choices[i])&&c.options[choices[i]]?.[1][0]===low(c)&&low(c)<Math.max(...safe(c).map(o=>o[1][0]))).length;
  return lead+`${count(played.length)} 장면 가운데 ${chances}장면에 건강을 지키면서 부담을 줄이는 선택이 있었고, 나는 ${mine}장면에서 그 선택을 골랐어요.`;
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
export const responseWords={relief:{heat:'더위',rain:'빗물',both:'더위와 빗물'},limit:{heat:'더위가 아직 남아 있어요.',rain:'빗물이 아직 남아 있어요.',none:'날씨 자체를 바꾸지는 못해요.'},
 // The buttons of the last question. 'none' is true only when both numbers reached 0.
 left:{heat:'더위가 아직 남아 있어요',rain:'빗물이 아직 남아 있어요',none:'남은 걱정이 없어요'}};
export function responseSentence(district,facility,relief,limit){
 const name=facility.name,topic=(name.charCodeAt(name.length-1)-0xAC00)%28>0?'은':'는';
 return `${district.name}의 ${name}${topic} ${responseWords.relief[relief]}${relief==='heat'?'를':'을'} 줄여 주지만, ${responseWords.limit[limit]}`;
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

// What is still over, in words the panel and the result line share.
export const cityTestGaps=c=>[c.heatExcess?`더위를 ${c.heatExcess}`:'',c.rainExcess?`빗물을 ${c.rainExcess}`:'',c.totalExcess?`둘을 더한 값을 ${c.totalExcess}`:''].filter(Boolean).join(', ');

export function cityTestFeedback(before,after){
 const c=cityTestCriteria(before,after);
 if(!c.ready)return '같은 조건에서 더위와 많은 비를 모두 시험해요.';
 const values=`남은 더위 ${c.heat}, 남은 빗물 ${c.rain}, 둘을 더하면 ${c.total}(가상 점수).`;
 if(c.passed)return values+' 세 가지 약속을 모두 지켰어요.';
 return values+' '+cityTestGaps(c)+` 더 줄여 봐요. 더위와 빗물은 각각 10까지, 더한 값은 첫 설계의 ${c.limit}까지예요.`;
}
