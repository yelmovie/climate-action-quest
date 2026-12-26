import {facilities,cityDistricts,CITY_BUDGET} from './activity-data.js';
import {evaluateCity,planCost} from './activity-core.js';
import {artImage} from './concept-art.js';
import {sprite,picture,bindDrag,play,wait,fly,still} from './stage-kit.js';

/** The island of activities 9 and 10: where the six plots lie on the painting, what stands on them, and how the learner builds there. */
// Corners of the bare plots in % of the 16:9 picture, measured on bg-island and bg-island-storm (they match). Order of cityDistricts.
export const PLOTS=[
 {y:[23.2,38.6],top:[25.4,39.1],bottom:[23.1,38.5]},{y:[23.4,38.7],top:[41.5,55.3],bottom:[41.1,56.3]},{y:[23.4,38.7],top:[57.8,71.4],bottom:[59,74.2]},
 {y:[41.7,60.8],top:[22.6,38.3],bottom:[19.6,37.4]},{y:[41.9,61],top:[41.1,56.6],bottom:[40.4,57.8]},{y:[41.9,61],top:[59.2,74.9],bottom:[60.8,78.3]},
];
export function boxOf(i){const {y,top,bottom}=PLOTS[i],x=Math.min(top[0],bottom[0]);return {x,y:y[0],w:Math.max(top[1],bottom[1])-x,h:y[1]-y[0]};}
const landOf=i=>{const {top,bottom}=PLOTS[i],b=boxOf(i),x=n=>((n-b.x)/b.w*100).toFixed(1)+'%';return `polygon(${x(top[0])} 0,${x(top[1])} 0,${x(bottom[1])} 100%,${x(bottom[0])} 100%)`;};
// The painted part of each facility picture: how much to enlarge it, and the empty edge under its foot (% of the picture height).
const LOOK={trees:[1,7],shade:[1.03,9],pond:[.8,12.5],refuge:[1,20],ground:[1.04,13.5]};
export const HAZARDS=['heat','rain'],facilityOf=id=>facilities.find(f=>f.id===id);

/** Heat and rain that stay on a plot, and what its facility takes away: always the numbers of evaluateCity. */
export function leftOn(id,i){const plan=cityDistricts.map((_,k)=>k===i?id:null);return Object.fromEntries(HAZARDS.map(h=>[h,evaluateCity(plan,h).districts[i].risk]));}
export function easedOn(id,i){const left=leftOn(id,i);return Object.fromEntries(HAZARDS.map(h=>[h,cityDistricts[i][h]-left[h]]));}
/** The chosen facility goes in, comes out again when it already stands there, or is refused when the bricks do not reach. */
export function place(plan,i,tool){
 if(!tool)return {plan,kind:'choose'};
 const next=[...plan];next[i]=plan[i]===tool?null:tool;
 return next[i]&&planCost(next)>CITY_BUDGET?{plan,kind:'short'}:{plan:next,kind:next[i]?'built':'emptied'};
}
/** Taps come in bursts: with the same facility on a plot that was just built or emptied they count as one, and each of them starts the 450 ms anew. */
export const stillTapping=(last,plot,tool,now)=>last.plot===plot&&last.tool===tool&&now-last.at<450?{...last,at:now}:null;
let lastTap={}; // kept here because every tap redraws the island and binds it again
export const brickRows=n=>[6,5,4,3].map(size=>{const row=Math.min(size,n);n-=row;return row;});

const brick=()=>sprite('gauges','bricks','isl-brick'),many=(kind,n)=>Array.from({length:n},(_,k)=>sprite('gauges',kind,'',`--i:${k}`)).join('');
/** One flame is one step of heat, one drop is one step of rain. beside: next to a facility, otherwise in two rows on the bare plot. */
const risksHtml=(left,beside)=>`<span class="isl-risks ${beside?'isl-beside':''}">${HAZARDS.map(h=>`<span class="isl-row">${many(h,left[h])}</span>`).join('')}</span>`;
export const houseHtml=id=>{const [size,foot]=LOOK[id];return `<span class="isl-house" style="--size:${size};--foot:${foot}%">${artImage(id,'',true)}</span>`;};
/** as: 'button' to build on, 'span' to look at. shown(i): the flames and drops on a plot. mark(i): extra classes. note(i): what those classes show, for the spoken label. out: a tap takes the facility out now, and a tag on it says so. */
export function plotsHtml(plan,{as='button',shown=i=>leftOn(plan[i],i),mark=()=>'',note=()=>'',out=false}={}){
 return cityDistricts.map((d,i)=>{
  const b=boxOf(i),left=shown(i),f=facilityOf(plan[i]),press=as==='button';
  return `<${as} ${press?`type="button" data-district="${i}" aria-label="${d.name}. ${f?f.name:'빈 땅'}. ${out&&f?'누르면 빠져요. ':''}${note(i)}남은 더위 ${left.heat}, 남은 빗물 ${left.rain}. ${d.clue}"`:`data-plot="${i}"`} data-facility="${f?.id||''}" class="isl-plot ${f?'isl-built':'isl-bare'} ${mark(i)}" style="--x:${b.x}%;--y1:${b.y}%;--w:${b.w.toFixed(2)}%;--h:${b.h.toFixed(2)}%;--land:${landOf(i)}">${f?houseHtml(f.id):''}${risksHtml(left,!!f)}<b class="isl-name">${d.name}</b>${out&&f?'<b class="isl-out">빼기</b>':''}</${as}>`;
 }).join('');
}
export const toolsHtml=tool=>facilities.map((f,i)=>{
 const eases=HAZARDS.filter(h=>f[h]).map(h=>`${h==='heat'?'더위':'빗물'} ${f[h]}단계`).join(', ');
 return `<button type="button" class="isl-tool ${tool===f.id?'selected':''}" data-tool="${f.id}" aria-pressed="${tool===f.id}" aria-label="${f.name}. 값은 벽돌 ${f.cost}장. ${eases}를 줄여요." style="--board:url(${picture('board-blueprint')});--wait:${i*.18}s"><span class="isl-pic ${tool?'':'st-ready'}">${artImage(f.id,'',true)}</span><b class="isl-title">${f.name}</b><span class="isl-line"><i>값</i><span>${brick().repeat(f.cost)}</span></span><span class="isl-line isl-help"><i>줄여요</i><span>${HAZARDS.map(h=>many(h,f[h])).join('')}</span></span></button>`;
}).join('');
export function pileHtml(plan){
 const left=CITY_BUDGET-planCost(plan);
 return `<div class="isl-pile" role="img" aria-label="남은 벽돌 ${left}장. 처음에는 ${CITY_BUDGET}장이었어요."><span class="isl-bricks">${brickRows(left).map(n=>`<span>${brick().repeat(n)}</span>`).join('')}</span><b class="st-label">남은 벽돌 <strong>${left}</strong></b></div>`;
}
export const keyHtml=`<p class="isl-key" style="--board:url(${picture('board-paper')})"><span>${sprite('gauges','heat')}더위</span><span>${sprite('gauges','rain')}빗물</span><small>그림 하나가 1단계예요</small></p>`;
// The guide line says what to do (it is also a recorded voice line), the plots show where: while it stands there a tap on a facility takes it out. The beaver only says how many bricks this one takes.
export const SHORT='벽돌이 모자라요. 벽돌이 적게 드는 시설로 바꾸거나, 지은 시설을 빼 봐요.';
export const builderHtml=(rec,pose='hello')=>{const short=rec.feedback===SHORT;return `<span class="st-guest isl-beaver ${short?'isl-no':''}">${short?`<b class="isl-say" role="img" aria-label="벽돌 ${facilityOf(rec.tool).cost}장이 들어요">${brick().repeat(facilityOf(rec.tool).cost)}<span>들어요!</span></b>`:''}${sprite('beaver',short?'hello':pose)}</span>`;};

/** Activity 10: a plan carried past the beaver comes home, and this says where it goes. */
export const HERE='비버가 있는 땅에 놓아요.';
/** The beaver on its way: it stands at the near corner of the plot it was sent to. no: it shakes its head. */
export const beaverAt=(i,no=false)=>{const b=boxOf(i);return `<span class="isl-beaver isl-at ${no?'isl-no':''}" style="--x:${b.x}%;--y1:${(b.y+b.h).toFixed(2)}%">${sprite('beaver','hello')}</span>`;};

/** Activity 9: tap a facility and then the plots, or drag it there. Activity 10 (sent): the beaver goes to a plot first, then a facility is picked for it.
 *  save(plan) puts the new plan into the record. */
export function bindIsland(ctx,save,sent=false){
 const {host,on,commit,draw,effect,josa,rests,signal}=ctx,rec=ctx.rec,root=host.querySelector('.stage');
 function build(i,tool=rec.tool,dropped=false){
  const was=rec.plan,d=cityDistricts[i],{plan,kind}=dropped&&was[i]===tool?{plan:was,kind:'same'}:place(was,i,tool);
  rec.selected=i;if(plan!==was||kind==='short')lastTap={plot:i,tool:rec.tool,at:performance.now()};
  if(kind==='choose')rec.feedback='시설부터 골라요. '+d.clue;
  if(kind==='short'){rec.feedback=SHORT;effect('retry');}
  if(kind==='built'||kind==='emptied'){save(plan);rec.feedback=kind==='built'?`${d.name}에 ${josa(facilityOf(plan[i]).name,'을','를')} 놓았어요.`:`${d.name}의 시설을 비웠어요.`;effect('place');}
  commit();draw();if(plan!==was)show(ctx,i,was[i]);
 }
 const notThere=()=>{rec.feedback=cityDistricts[rec.selected]?HERE:'비버를 고칠 땅으로 먼저 보내요.';effect('retry');commit();draw();};
 const send=i=>{delete rec.tool;rec.selected=i;rec.feedback=cityDistricts[i].clue;effect('place');commit();draw();};
 const once=(i,tool,time)=>{const again=stillTapping(lastTap,i,tool,time);if(again)lastTap=again;return !again;};
 on('[data-tool]','click',e=>{
  const tool=e.currentTarget.dataset.tool;if(rests())return;
  if(!sent){rec.tool=tool;rec.feedback=facilityOf(tool).reason;commit();draw();return;}
  if(!cityDistricts[rec.selected])return notThere();
  if(once(rec.selected,tool,e.timeStamp)){rec.tool=tool;build(rec.selected);}
 });
 on('[data-district]','click',e=>{
  const i=+e.currentTarget.dataset.district;if(rests()||!once(i,rec.tool,e.timeStamp))return;
  if(rec.feedback===SHORT&&rec.plan[i])build(i,rec.plan[i]);else if(sent)send(i);else build(i);
 });
 // Only the picture is carried, and its middle comes under the finger wherever the plan was gripped. In activity 10 it is brought to the beaver: every other plot sends it home. While bricks are short the beaver stands on no plot, and all of them take a cheaper plan.
 const plans='[data-tool]',toBeaver=el=>sent&&el.matches(plans)&&rec.feedback!==SHORT;let grip=null;root.addEventListener('pointerdown',e=>{grip=e;},{signal,capture:true});
 bindDrag(root,{signal,items:sent?plans+',.isl-beaver':plans,zones:el=>toBeaver(el)?'[data-district].selected':'[data-district]',
  home(el){if(toBeaver(el))notThere();},
  lift(el){if(!el.matches(plans))return;const r=el.querySelector('.isl-pic').getBoundingClientRect();el.style.setProperty('--gx',grip.clientX-r.x-r.width/2+'px');el.style.setProperty('--gy',grip.clientY-r.y-r.height*.7+'px');},
  drop(el,zone){const i=+zone.dataset.district;if(!el.matches(plans)){send(i);return;}rec.tool=el.dataset.tool;build(i,rec.tool,true);}});
}
/** After the redraw: bricks travel, the beaver hammers, and exactly the flames and drops the facility takes away pop. Nothing waits for it. */
async function show(ctx,i,was){
 const {host,signal}=ctx,root=host.querySelector('.stage'),plot=root?.querySelector(`[data-district="${i}"]`);if(!plot||still())return;
 const now=ctx.rec.plan[i],old=leftOn(was,i),left=leftOn(now,i),pile=root.querySelector('.isl-bricks'),cost=(facilityOf(now)?.cost||0)-(facilityOf(was)?.cost||0);
 for(let k=0;k<Math.abs(cost);k++)fly(root,brick(),cost>0?pile:plot,cost>0?plot:pile,{duration:460,delay:k*80,arc:90,scale:.7},signal);
 plot.insertAdjacentHTML('beforeend',risksHtml(old,!!was));
 const gone=plot.lastElementChild,here=plot.querySelector('.isl-risks');gone.classList.add('isl-gone');
 HAZARDS.forEach((h,r)=>[...gone.children[r].children].forEach((el,k)=>{if(k<left[h])play(el,[{opacity:1},{opacity:0}],{duration:200,delay:now?420:120},signal);else play(el,[{scale:1,opacity:1},{scale:1.5,opacity:1,offset:.45},{scale:0,opacity:0}],{duration:360,delay:420+(k-left[h])*130+r*90},signal);}));
 play(here,[{opacity:0,scale:.7},{opacity:1,scale:1}],{duration:260,delay:now?420:120,fill:'both'},signal);
 if(!now)return void wait(700,signal).then(()=>gone.remove());
 const house=plot.querySelector('.isl-house'),beaver=root.querySelector('.isl-beaver');
 play(house,[{translate:'0 -55%',scale:.7,opacity:0},{translate:'0 0',scale:'1.1 .9',opacity:1,offset:.6},{translate:'0 0',scale:1,opacity:1}],{duration:460,fill:'both'},signal);
 plot.insertAdjacentHTML('beforeend',`<span class="isl-hammer">${sprite('beaver',['hammer1','hammer2'],'','--beat:.26s')}</span>`);
 const worker=plot.lastElementChild;if(beaver)beaver.style.visibility='hidden';
 await play(worker,[{scale:.3,opacity:0},{scale:1,opacity:1,offset:.16},{scale:1,opacity:1,offset:.86},{scale:.5,opacity:0}],{duration:1150,delay:120,fill:'both'},signal);
 if(signal.aborted)return;worker.remove();gone.remove();if(beaver)beaver.style.visibility='';
}
