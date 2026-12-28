import {resourceCategories,relationReasons,stageGuesses,evidenceSites,evidenceContrast,practices,practiceReasons,scannedScenes,exampleYears} from './activity-data.js';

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
export function guessRecap(index,guess){
 const g=stageGuesses[index],said=g?.options[guess];if(!said)return '';
 const lead=said+' 예상했어요. ';
 if(index===0){const actual=['up','down','few'].indexOf(recordChange(evidenceSites[0]));return lead+(guess===actual?'기록도 그렇게 말해 줘요.':'기록은 예상과 달랐어요. 이렇게 기록을 보면 새로 알게 돼요.');}
 if(index===2)return lead+`조사해 보니 ${count(scannedScenes.length)} 곳 모두 전기·연료·물건과 음식·숲 가운데 하나와 이어졌어요.`+(guess===2?' 예상대로예요.':' 예상보다 많았어요.');
 return '';
}

// An in-progress v1 save used a semantic source index (before display shuffling).
export function savedRelationId(item,record){
 if(record.selectedId!==undefined)return item.choices.includes(record.selectedId)?record.selectedId:null;
 if(Number.isInteger(record.selected)&&record.selected>=0&&record.selected<item.choices.length)return item.choices[record.selected];
 return record.checked===true?item.middleId:null;
}
