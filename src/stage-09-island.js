import {residentPlan,townMap,residentScene,bindStory} from './island-board.js';

export function islandStage(ctx){
 const {rec,frame,b,on,finish,replay}=ctx;
 if(rec.workComplete)return replay('여섯 곳에 이웃을 위한 시설을 마련했어요.');
 if(!rec.town){rec.town=true;rec.view='map';rec.feedback='';rec.place=null;}
 rec.plan=residentPlan(rec.plan);
 const count=rec.plan.filter(Boolean).length;
 if(!Number.isInteger(rec.place)||rec.place<0||rec.place>=6){rec.place=null;rec.view='map';}
 else if(rec.view!=='result'||!rec.plan[rec.place])rec.view='choose';
 const map=rec.view==='map';
 frame('우리 마을의 여섯 이웃을 도와요.','이웃에게 필요한 시설을 골라요.',map?townMap(rec.plan):residentScene(rec),
  '도운 이웃 '+count+' / 6',map&&count===6?b('설계 저장','primary submit'):'','장소와 날씨에 따라 필요한 시설이 달라요. 위험한 곳에는 직접 다가가지 않아요.');
 bindStory(ctx);
 on('.submit','click',()=>{
  if(!rec.plan.every(Boolean))return;
  rec.initialPlan=[...rec.plan];finish('이웃의 불편을 듣고 여섯 곳에 필요한 시설을 마련했어요.');
 });
}
