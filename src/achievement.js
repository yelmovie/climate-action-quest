// Evidence of reaching each achievement standard: per finished activity, the wrong tries and the deepest help step used.
// Only that small record is saved (state.achievement); the level shown to the learner is derived every time.
// Code and activity mapping follow docs/TEACHER-GUIDE.md section 2; `words` restates the standard in the learner's words.
export const STANDARDS=[
 {code:'4과16-01',activities:[0,1,2,3],words:'기후변화의 예를 찾고, 사람의 활동과 이어져 있음을 이야기해요.'},
 {code:'4과16-02',activities:[4,5],words:'기후변화가 우리 생활과 환경에 주는 영향을 설명해요.'},
 {code:'4과16-03',activities:[6,7,8,9],words:'기후변화에 대응하는 방법을 찾고, 생활에서 실천할 일을 정해요.'}
];
// `done` is for work finished before this record existed: it is shown as finished, never as helped.
export const LEVELS={alone:'혼자 해냈어요',helped:'도움받아 해냈어요',done:'해냈어요',trying:'아직 도전 중'};
const ICONS={alone:'ach-alone',helped:'ach-helped',done:'ach-done',trying:'ach-trying'};
const count=value=>Number.isFinite(value)&&value>0?Math.min(999,Math.floor(value)):0;

// One finished run: every wrong try on record, and the deepest of the three help steps one question reached.
export function runEvidence(record){
 const tries=Object.values(record?.tries&&typeof record.tries==='object'?record.tries:{}).map(count);
 return {tries:tries.reduce((sum,n)=>sum+n,0),hints:Math.min(3,Math.max(0,...tries)),done:true};
}
// Doing an activity again can only improve its record: fewer help steps first, then fewer wrong tries.
export const betterEvidence=(old,next)=>!old?.done||next.hints<old.hints||(next.hints===old.hints&&next.tries<old.tries)?next:old;
export function normalizeAchievement(raw){
 return Object.fromEntries(Object.entries(raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{}).filter(([id,v])=>/^\d$/.test(id)&&v&&v.done===true).map(([id,v])=>[id,{tries:count(v.tries),hints:Math.min(3,count(v.hints)),done:true}]));
}
// Level of one finished activity: alone unless the third help step was needed.
export function activityLevel(state,index){
 if(!state.completed?.includes(index))return 'trying';
 const r=state.achievement?.[index];
 return !r?.done?'done':r.hints>2?'helped':'alone';
}
// alone: all finished and no activity needed the third help step. helped: all finished otherwise. trying: something is left.
export function standardLevel(state,standard){
 const levels=standard.activities.map(i=>activityLevel(state,i));
 return levels.includes('trying')?'trying':levels.includes('done')?'done':levels.includes('helped')?'helped':'alone';
}
// One line under a finished activity: what the record says and what a new try could change.
export function recordLine(state,index){
 const r=state.achievement?.[index];
 if(!state.completed?.includes(index)||!r?.done)return '';
 // Activities 5 and 7 have no wrong answer to count (predictions, open choices), so their clean record says what was done instead.
 if(!r.tries)return {4:'내 기록: 세 번 모두 먼저 예상하고, 실험 결과와 견줘 봤어요.',6:'내 기록: 다섯 장면 모두 건강과 안전을 지키는 선택을 골랐어요.'}[index]||'내 기록: 한 번도 틀리지 않고 혼자 해냈어요.';
 return `내 기록: 다시 보기 ${r.tries}번, 도움 ${r.hints}단계까지${r.hints>2?' 받아 해냈어요. 새로 탐구해 도움 2단계 안에 해내 보세요.':' 쓰고 혼자 해냈어요. 새로 탐구해 한 번에 맞혀 보세요.'}`;
}
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const badge=(level,cls='ach-badge')=>`<img class="${cls}" src="/assets/achievement/${ICONS[level]}.webp" alt="" width="160" height="160">`;
// The learner's record and the teacher's one-page print are the same sheet: no name, nothing leaves the device.
export function achievementHtml(state,titles){
 const rows=STANDARDS.map(s=>{
  const level=standardLevel(state,s);
  const acts=s.activities.map(i=>{const a=activityLevel(state,i),r=state.achievement?.[i];return `<li class="ach-act is-${a}">${badge(a,'ach-mini')}<span class="ach-act-name">${i+1}. ${esc(titles[i])}</span><span class="ach-act-state">${LEVELS[a]}${r?.done?` · 다시 보기 ${r.tries}번 · 도움 ${r.hints}단계`:''}</span></li>`;}).join('');
  return `<section class="ach-standard is-${level}" aria-label="${s.code} ${LEVELS[level]}">${badge(level)}<div class="ach-copy"><p class="ach-code">[${s.code}]</p><h3>${LEVELS[level]}</h3><p class="ach-words">${esc(s.words)}</p><ul class="ach-acts">${acts}</ul></div></section>`;
 }).join('');
 return `<div class="ach-sheet"><header class="ach-head">${badge('alone','ach-head-badge')}<div><h2>나의 성취 기록</h2><p>도움 단계: 1 다시 볼 곳 · 2 비교할 단서 · 3 함께 풀기. 3단계까지 쓰면 ‘도움받아 해냈어요’예요.</p></div></header>${rows}<p class="ach-note">이 기록은 이 기기에만 저장되고 이름은 적지 않아요. 선생님은 인쇄해서 한 장으로 볼 수 있어요.</p></div><div class="ach-actions"><button type="button" class="button secondary ach-print" data-print-achievement><img src="/assets/achievement/ach-print.webp" alt="" width="40" height="40">선생님용 한 장 인쇄</button></div>`;
}
