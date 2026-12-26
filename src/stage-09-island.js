import {CITY_BUDGET,cityDistricts} from './activity-data.js';
import {normalizePlan,planCost} from './activity-core.js';
import {boardOf,stage} from './stage-kit.js';
import {PLOT_LIMIT} from './activity-rules.js';
import {SHORT,HAZARDS,leftOn,plotsHtml,toolsHtml,pileHtml,builderHtml,keyHtml,bindIsland,facilityOf} from './island-board.js';

/** Activity 9: six bare plots, five facility plans and eighteen bricks. What a facility takes away is seen at once: flames and drops pop. */
const MUCH='위험이 많이 남은 땅이 있어요. 빛나는 땅을 눌러 살펴봐요.';
/** Plots that a plan leaves with more heat or rain than activity 10 lets pass, and what is left there. */
export const muchLeft=plan=>plan.flatMap((id,i)=>{const left=leftOn(id,i),h=HAZARDS.find(h=>left[h]>PLOT_LIMIT);return h?[{i,line:`${cityDistricts[i].name}에 ${h==='heat'?'더위가':'빗물이'} ${left[h]}단계 남았어요. 시설을 바꿔도 되고, 이대로 시험해도 돼요.`}]:[];});
export function islandStage(ctx){
 const {host,frame,on,b,commit,draw,effect,announce,gate,rests,again,finish}=ctx,rec=ctx.rec;if(!facilityOf(rec.tool))delete rec.tool;
 const plan=rec.plan=normalizePlan(rec.plan),count=plan.filter(Boolean).length,short=rec.feedback===SHORT,ready=()=>rec.plan.every(Boolean)&&planCost(rec.plan)<=CITY_BUDGET;
 frame('우리 도시의 위험에 맞춰 설계해요','더위와 빗물 위험을 살펴보고 여섯 구역에 시설을 놓아요.',stage({art:'island',cls:`isl s9 ${rec.tool?'isl-aim':''}`,board:boardOf('blueprint',`<h2>${short?'무엇을 뺄까요?':'어느 땅에 무엇을 지을까요?'}</h2>`),scene:plotsHtml(plan,{mark:i=>rec.selected===i?'selected':'',out:short}),tray:toolsHtml(rec.tool),front:keyHtml+builderHtml(rec,count===6?'joy':'hello')+pileHtml(plan)}),
  `설계 구역 ${count} / 6`,b('설계 저장','primary submit',!ready()),'모든 시설이 모든 위험을 해결하지는 않아요. 도움 단계는 이 게임에서만 쓰는 가상 비교값이에요.');
 bindIsland(ctx,next=>{rec.plan=next;rec.version=(rec.version||0)+1;});
 // Such a plan may be kept, since activity 10 tests it, but not without one look at a plot that is still in danger.
 const much=ready()?muchLeft(plan):[],key='city:'+plan;
 if(much.length)gate(key,{pick:'.submit,[data-tool]',look:much.map(m=>`[data-district="${m.i}"]`).join(),line:'',seen(el){const {line}=much.find(m=>m.i===+el.dataset.district);rec.feedback=line;commit();effect('place');announce(line);host.querySelector('.activity-feedback').textContent=line;return el;}});
 on('.submit','click',()=>{
  if(!ready()||rests())return;
  if(much.length&&!again.looked){again.miss(key);delete rec.tool;rec.feedback=MUCH;commit();effect('hint');draw();announce(MUCH);return;}
  rec.initialPlan=[...rec.plan];rec.reason='구역별 위험에 맞춰 시설을 배치했어요.';finish(`벽돌 ${planCost(rec.plan)}장으로 여섯 구역에 시설을 지었어요. 이제 더위와 많은 비로 시험할 준비가 됐어요.`);});
}
