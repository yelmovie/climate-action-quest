import {CITY_BUDGET} from './activity-data.js';
import {normalizePlan,planCost} from './activity-core.js';
import {boardOf,stage} from './stage-kit.js';
import {SHORT,plotsHtml,toolsHtml,pileHtml,builderHtml,keyHtml,bindIsland,facilityOf} from './island-board.js';

/** Activity 9: six bare plots, five facility plans and eighteen bricks. What a facility takes away is seen at once: flames and drops pop. */
export function islandStage(ctx){
 const {frame,on,b,finish}=ctx,rec=ctx.rec;if(!facilityOf(rec.tool))delete rec.tool;
 const plan=rec.plan=normalizePlan(rec.plan),count=plan.filter(Boolean).length,short=rec.feedback===SHORT,ready=()=>rec.plan.every(Boolean)&&planCost(rec.plan)<=CITY_BUDGET;
 frame('우리 도시의 위험에 맞춰 설계해요','더위와 빗물 위험을 살펴보고 여섯 구역에 시설을 놓아요.',stage({art:'island',cls:`isl s9 ${rec.tool?'isl-aim':''}`,board:boardOf('blueprint',`<h2>${short?'무엇을 뺄까요?':'어느 땅에 무엇을 지을까요?'}</h2>`),scene:plotsHtml(plan,{mark:i=>rec.selected===i?'selected':'',out:short}),tray:toolsHtml(rec.tool),front:keyHtml+builderHtml(rec,count===6?'joy':'hello')+pileHtml(plan)}),
  `설계 구역 ${count} / 6`,b('설계 저장','primary submit',!ready()),'모든 시설이 모든 위험을 해결하지는 않아요. 도움 단계는 이 게임에서만 쓰는 가상 비교값이에요.');
 bindIsland(ctx,next=>{rec.plan=next;rec.version=(rec.version||0)+1;});
 on('.submit','click',()=>{if(!ready())return;rec.initialPlan=[...rec.plan];rec.reason='구역별 위험에 맞춰 시설을 배치했어요.';finish(`벽돌 ${planCost(rec.plan)}장으로 여섯 구역에 시설을 지었어요. 이제 더위와 많은 비로 시험할 준비가 됐어요.`);});
}
