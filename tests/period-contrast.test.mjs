// 2026-12-22: one shared chart axis, the cold-snap / multi-year side-by-side check, and the pledge's reason.
import test from 'node:test';
import assert from 'node:assert/strict';
import {evidenceSites,evidenceTransfer,evidenceContrast,practices,practiceReasons} from '../src/activity-data.js';
import {contrastHints,gradePractice,periodNames} from '../src/activity-rules.js';
import {activityAction} from '../src/activity-guide.js';
import {observationChart,observationLegend} from '../src/observation-visuals.js';

const site=id=>evidenceSites.find(s=>s.id===id);

test('every evidence chart keeps the 가상 자료 badge and one shared axis, 상대 단계 0~8',()=>{
 for(const record of [...evidenceSites,...evidenceTransfer.cards]){
  const html=observationChart(record);
  assert.match(html,/class="ov-context">가상 자료<span class="ov-scale"> · 상대 단계 0~8<\/span><\/b>/,record.id+': badge with the shared axis');
  // No record names a unit of its own (a count of days, a private scale): the bar numbers are stages on every chart.
  assert.ok(!/날 수|눈금|[0-9]일\b/.test(record.unit+(record.chartLabel||'')),record.id+': '+record.unit);
  for(const v of [...record.past,...record.now])assert.ok(Number.isInteger(v)&&v>=0&&v<=8,record.id+': stays on the shared scale');
 }
});

test('side-by-side check: one cold snap and one multi-year record of the same quantity, only the long record supports the claim',()=>{
 const cards=evidenceContrast.cards.map(card=>({...card,record:site(card.id)}));
 assert.equal(cards.length,2);assert.ok(cards.every(c=>c.record),'both cards reuse records that already exist (no new numbers)');
 const [snap,trend]=[cards.find(c=>!c.supports),cards.find(c=>c.supports)];
 assert.ok(snap.record.periods&&!snap.record.climate,'the cold snap is a few days of weather');
 assert.ok(!trend.record.periods&&trend.record.climate,'the other record runs for several years');
 for(const c of cards)assert.match(c.record.unit,/기온/,'both records are temperatures, so only the length of the record differs');
 assert.ok(snap.record.now.some((v,i)=>v<snap.record.past[i]),'the snap really is colder on some days');
 assert.ok(trend.record.now.every((v,i)=>v>trend.record.past[i]),'the long record is warmer in every pair');
 assert.equal(evidenceContrast.claim,trend.record.judgment,'the claim is the sentence the long record already supports');
 // Words a child would say; the first two hints never name the card to pick.
 for(const text of [evidenceContrast.claim,...cards.map(c=>c.label)])assert.ok(!/경향|근거|추세|기준점|장기적|확정/.test(text),text);
 const hints=contrastHints();assert.equal(hints.length,3);
 for(const hint of hints.slice(0,2))assert.ok(!hint.includes(trend.label)&&!/여러 해/.test(hint),'hint names the answer: '+hint);
});

test('the judging room asks the side-by-side check before the last check, and old finished saves skip both',()=>{
 assert.match(activityAction(1,{round:4}),/봐야 할 기록/);
 assert.match(activityAction(1,{round:4,contrast:{ok:true}}),/마지막 확인/);
 assert.match(activityAction(1,{round:4,contrast:{ok:true,done:true}}),/맞는 기록을 눌러요/);
 assert.match(activityAction(1,{round:4,workComplete:true}),/기록 제출/);
});

test('pledge: one action and one reason; every action has exactly one fitting reason on offer',()=>{
 assert.equal(practices.length,4);
 const ids=Object.keys(practiceReasons);assert.ok(ids.length>=3);
 practices.forEach((practice,i)=>{
  assert.ok(ids.includes(practice.reason),practice.text);
  assert.equal(ids.filter(id=>gradePractice(i,id).accepted).length,1,practice.text+': exactly one reason fits');
  for(const id of ids){const result=gradePractice(i,id);assert.equal(result.accepted,id===practice.reason);assert.equal(result.text,practiceReasons[id].text);}
 });
 assert.equal(gradePractice(0,'nothing').accepted,false);assert.equal(gradePractice(9,ids[0]).accepted,false);
 // A pledge without its reason still asks for one; an old finished save is never sent back.
 assert.match(activityAction(7,{round:4,practice:0}),/까닭/);
 assert.match(activityAction(7,{round:4,practice:0,practiceReason:practices[0].reason}),/실천 약속/);
 assert.match(activityAction(7,{round:4,practice:0,workComplete:true,done:true}),/다음 탐구/);
});

test('the two last-check records share period, quantity and axis, so one legend is true for both',()=>{
 const [a,b]=evidenceTransfer.cards;
 assert.deepEqual(periodNames(a),periodNames(b));assert.equal(a.unit,b.unit);assert.equal(a.chartLabel,b.chartLabel);assert.equal(a.chartContext,b.chartContext);
 assert.equal(observationLegend(a),observationLegend(b));
 assert.doesNotMatch(observationChart(a,false),/ov-legend/);assert.match(observationChart(a,false),/role="img" aria-label="[^"]*상대 단계/);
});
