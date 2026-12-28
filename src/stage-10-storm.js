import {cityDistricts,cityWeather} from './activity-data.js';
import {freshActivityRecord,normalizePlan} from './activity-core.js';
import {sourceActivityRecord} from './activity-record.js';
import {residentPlan,townMap,residentScene,bindStory,suitable} from './island-board.js';
import {wait} from './stage-kit.js';

export const weatherKeys=Object.keys(cityWeather);
export const checkedAll=r=>weatherKeys.every(k=>suitable(cityWeather[k],r.checked?.[k]));
export function openStorm(r,source,example){
 const original=normalizePlan(source?.plan);
 // Earlier completed towns keep their record. Adapt unsupported legacy plots in the simulation only.
 const plan=residentPlan(original).map((id,i)=>id||Object.keys(cityDistricts[i].solutions)[0]);
 if(r.town&&JSON.stringify(r.sourcePlan)!==JSON.stringify(original))r=freshActivityRecord(r,example);
 if(!r.town&&!r.workComplete)r={...freshActivityRecord(r,example),town:true,view:'map',sourcePlan:original};
 if(r.workComplete)return r;
 r.plan=plan;
 r.checked=Object.fromEntries(weatherKeys.filter(k=>suitable(cityWeather[k],r.checked?.[k])).map(k=>[k,r.checked[k]]));
 if(!weatherKeys.includes(r.weather)||(!['map','choose','ready','result'].includes(r.view))||
   (r.view==='result')!==!!r.checked[r.weather])Object.assign(r,{view:'map',weather:null});
 const w=cityWeather[r.weather];
 if(w&&r.view==='ready'&&!suitable(w,r.addition))r.view='choose';
 r.place=w&&r.view!=='map'?w.district:null;
 return r;
}
export function retest(r){
 const w=cityWeather[r.weather];
 if(!w||r.view!=='ready'||!suitable(w,r.addition))return false;
 r.checked[r.weather]=r.addition;r.view='result';r.showBefore=false;r.feedback='';return true;
}
export function stormStage(ctx){
 const {state,example,frame,b,on,effect,draw,commit,finish,replay,signal}=ctx;
 const source=sourceActivityRecord(state.records[8]),prior=ctx.rec;
 const rec=ctx.rec=openStorm(prior,source,example);
 if(rec!==prior)commit();
 if(rec.workComplete)return replay('같은 날씨에서 바꾸기 전과 뒤를 확인했어요.');
 const done=checkedAll(rec),map=rec.view==='map';
 frame('내 마을에 폭염과 큰비가 찾아와요.','시설을 더하고 같은 날씨로 확인해요.',
  map?townMap(rec.plan,{...rec,testing:true}):residentScene(rec),'날씨 확인 '+Object.keys(rec.checked).length+' / 2',
  done&&map?b('시험 기록 저장','primary submit'):'','내가 지은 시설은 그대로 두고, 새로 만든 시설이 어떤 도움이 되는지 비교해요. 게임 속 날씨는 실제 예보와 달라요.');
 bindStory(ctx);
 on('[data-weather]','click',e=>{
  const k=e.currentTarget.dataset.weather;
  if(!weatherKeys.includes(k)||rec.checked[k]||rec.weather)return;
  rec.weather=k;rec.feedback='';effect('test');commit();draw();
 });
 on('.retest','click',async e=>{
  if(!retest(rec))return;
  e.currentTarget.disabled=true;effect('test');commit();
  ctx.host.querySelector('.town-close').classList.add('testing');
  await wait(650,signal);
  if(!signal.aborted)draw();
 });
 on('.submit','click',()=>{
  if(checkedAll(rec))finish('폭염에는 놀이터에 그늘을 더하고 큰비에는 정류장 앞길을 바꿔 같은 날씨로 시험했어요.');
 });
}
