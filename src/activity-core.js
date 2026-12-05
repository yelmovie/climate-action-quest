import {cityTestCriteria} from './activity-rules.js';
import {coastDistricts,dailyCases,facilities,cityDistricts} from './activity-data.js';

// Pure activity rules and small helpers shared by the activity screens.
export const escapeText=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const arr=value=>Array.isArray(value)?value:[];
export const bounded=(value,max)=>Math.max(0,Math.min(max,Number.isFinite(+value)?Math.floor(+value):0));
// The time handle is practised on the first two notes; later notes open with both records side by side.
export const HAND_COMPARISONS=2;
const threeOrders=[[0,2,1],[1,0,2],[2,1,0],[2,0,1],[0,1,2],[1,2,0]];
export const activityChoiceOrder=round=>[...threeOrders[bounded(round,10000)%threeOrders.length]];
export const waterAffected=level=>coastDistricts.filter(d=>d.height<=bounded(level,4)).map(d=>d.id);
export const normalizePlan=plan=>cityDistricts.map((_,i)=>facilities.some(f=>f.id===arr(plan)[i])?plan[i]:null);
export const planCost=plan=>normalizePlan(plan).reduce((sum,id)=>sum+(facilities.find(f=>f.id===id)?.cost||0),0);
export function evaluateCity(plan,hazard){
  if(!['heat','rain'].includes(hazard))throw new TypeError('Unknown hazard');
  const normalized=normalizePlan(plan);
  const districts=cityDistricts.map((d,i)=>({id:d.id,name:d.name,risk:Math.max(0,d[hazard]-(facilities.find(f=>f.id===normalized[i])?.[hazard]||0))}));
  return {hazard,total:districts.reduce((n,d)=>n+d.risk,0),districts};
}
export function dailyMetrics(choices){
  return dailyCases.reduce((sum,c,i)=>{const choice=c.options[bounded(arr(choices)[i],c.options.length-1)];return sum.map((n,j)=>n+choice[1][j]);},[0,0,0]);
}
export function canCompleteStress(before,after){
  return cityTestCriteria(before,after).passed;
}
export function freshActivityRecord(record,example=false){
  // Replaying a real investigation keeps its earned completion. Preview work
  // is never promoted into an earned completion when real prerequisites arrive.
  const done=record?.done===true&&record?.example!==true&&!example;
  const next={example,done,workComplete:false};
  if(done){
    const {earnedRecord,...snapshot}=record;
    // Keep only the most recent completed evidence, never a growing history.
    next.earnedRecord=record.workComplete===false&&earnedRecord?earnedRecord:snapshot;
  }
  return next;
}
