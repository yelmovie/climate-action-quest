import {humanSites,scannedScenes,resourceCategories,stageGuesses} from './activity-data.js';
import {gradeResource,guessRecap} from './activity-rules.js';
import {conceptArt,humanArt} from './concept-art.js';
import {arr,escapeText} from './activity-core.js';
import {sprite,setPose,boardOf,stage,guessScreen,bindDrag,leadingFinger,loop,play,wait,still,answersShown,tooSoon} from './stage-kit.js';

/** Activity 3: a small drone looks into five places of the town. Every place lies under a cover of its own that gives way
 *  where the drone shines. Held still over a thing the light scans it; then the drone is led to the capsule of what is to be saved or kept there. */
const SUMMARY='다섯 가지 도시 장면에서 아끼거나 지켜야 할 전기, 연료, 물건, 숲을 찾아 기록했어요.';
const NOTE='활동의 겉모습만 보고 좋고 나쁨을 단정하지 않아요. 사용한 에너지와 자원을 살펴봐요.';
const HOLD=.65,HOVER=['hover1','hover2'],W=1280,H=720;
// How far the light reaches, as a share of the picture's width.
export const LOOKS={tiles:.09,fog:.1,beam:.08,lamp:.14,colour:.13};
// places: x y w h are shares of the picture (middle and size); the first one answers the clue and is in view on every screen.
// from: where the drone flies in. rest: where it waits. bot: where it stands beside the thing it found.
// caps: how the four capsules lie. y: the part a low screen keeps in view (%). px, zoom, tall: the part of an upright one and where the drone waits there.
// carry: where the drone holds its capsule on a low screen, if a face would be behind it.
export const SCANS={
 0:{clue:'빈 교실에서 혼자 켜져 있는 것은?',tip:'드론을 움직여 조각을 열어요.',look:'tiles',from:[-.14,.55],rest:[.62,.7],bot:[-.02,.3],y:0,px:.72,zoom:2.1,caps:[3,1,0,2],places:[
  {ok:true,name:'칠판 쪽 천장 조명',x:.845,y:.1,w:.17,h:.14},{ok:true,name:'가운데 천장 조명',x:.54,y:.155,w:.2,h:.15},
  {name:'창문',say:'햇빛은 해가 보내는 빛이에요.',x:.2,y:.33,w:.3,h:.3},{name:'칠판',say:'칠판은 켜고 끄지 않아요.',x:.77,y:.37,w:.36,h:.24},{name:'지구본',say:'지구본은 손으로 돌려요.',x:.41,y:.475,w:.1,h:.12}]},
 1:{clue:'한 사람씩 타고 가는 것은?',tip:'드론 바람으로 안개를 걷어요.',look:'fog',from:[.6,-.2],rest:[.7,.78],bot:[-.15,-.2],y:50,px:.755,zoom:2.1,caps:[1,3,0,2],places:[
  {ok:true,name:'흰 자동차',x:.872,y:.515,w:.2,h:.21},{name:'버스',say:'버스는 여러 사람이 함께 타요.',x:.575,y:.43,w:.19,h:.25},{name:'걷는 두 사람',say:'두 사람은 걸어서 가고 있어요.',x:.29,y:.53,w:.2,h:.54}]},
 5:{clue:'먹다가 남긴 것은?',tip:'초록 빛줄기를 옮겨 살펴봐요.',look:'beam',from:[1.14,.5],rest:[.63,.88],tall:[.47,.3],bot:[.3,-.36],y:100,px:.3,zoom:1.8,caps:[0,3,1,2],places:[
  {ok:true,name:'먹다 남긴 식판',x:.29,y:.73,w:.54,h:.44},{name:'새로 받은 식판',say:'이 식판은 아직 먹기 전이에요.',x:.775,y:.57,w:.41,h:.32},
  {name:'밥 먹는 친구들',say:'친구들은 맛있게 먹고 있어요.',x:.2,y:.25,w:.36,h:.3},{name:'급식실',say:'여기서는 급식을 만들어요.',x:.82,y:.2,w:.3,h:.26}]},
 7:{clue:'고쳐서 다시 쓰는 것은?',tip:'드론 불빛으로 어둠을 비춰요.',look:'lamp',from:[.5,1.2],rest:[.63,.5],bot:[.32,-.1],carry:'78%',y:36,px:.47,zoom:2.1,caps:[3,2,1,0],places:[
  {ok:true,name:'손잡이 고리가 떨어진 가방',x:.385,y:.655,w:.29,h:.48},{name:'실과 가위',say:'실과 가위는 고칠 때 쓰는 도구예요.',x:.615,y:.82,w:.16,h:.18},
  {name:'바느질 상자',say:'바느질 도구를 담아 두는 상자예요.',x:.85,y:.825,w:.29,h:.29},{name:'의자',say:'의자는 망가지지 않았어요.',x:.88,y:.56,w:.14,h:.16},{name:'화분',say:'화분은 물을 주며 키워요.',x:.07,y:.45,w:.13,h:.44}]},
 8:{clue:'모두가 함께 돌보는 것은?',tip:'드론을 움직여 색을 칠해요.',look:'colour',from:[-.1,-.16],rest:[.63,.93],tall:[.57,.93],bot:[.125,-.12],y:55,px:.42,zoom:2.1,caps:[0,1,3,2],places:[
  {ok:true,name:'물을 주는 어린나무',x:.315,y:.42,w:.13,h:.6},{ok:true,name:'흙을 덮어 주는 어린나무',x:.525,y:.5,w:.12,h:.56},{ok:true,name:'막대에 묶어 주는 어린나무',x:.82,y:.42,w:.16,h:.7},
  {name:'물뿌리개',say:'물뿌리개는 돌볼 때 쓰는 도구예요.',x:.19,y:.63,w:.11,h:.14},{name:'학교 건물',say:'건물 앞마당을 살펴봐요.',x:.655,y:.24,w:.13,h:.26}]}
};
export const placeAt=(scan,x,y)=>scan.places.findIndex(p=>Math.abs(x-p.x)<=p.w/2&&Math.abs(y-p.y)<=p.h/2);
/** Where a save opens. rec.spotted is newer than the rest: a scene collected before it existed stays collected. */
export const scanStep=rec=>rec.workComplete?'done':arr(rec.collected).includes(rec.open)?'got':arr(rec.spotted).includes(rec.open)?'ask':'find';
export function capsuleHints(name){
 const end=(yes,no)=>(name.charCodeAt(name.length-1)-0xAC00)%28?yes:no;
 return ['장면 글을 한 번 더 읽어요. 무엇을 쓰거나, 남기거나, 돌보고 있나요?',`장면 글과 그림에서 ‘${name}’${end('을','를')} 찾을 수 있나요? 보이지 않으면 다른 것을 골라요.`,`‘${name}’${end('은','는')} 이 장면과 관련이 적어요. 남은 것 가운데 장면 글의 낱말과 이어지는 것을 골라요.`];
}

const photo=i=>conceptArt[humanArt[i]].src,bound=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
// Where the drone, a thing or a capsule was a moment ago: the next drawing starts its show there.
let fresh='',keep={};

/** The clear picture comes through where the drone shines: pieces of it are cut out onto a canvas that lies over the covered one. */
function uncover(canvas,img,look){
 canvas.width=W;canvas.height=H;const S=80,R=LOOKS[look]*W,pen=canvas.getContext('2d'),dab=document.createElement('canvas'),d=dab.getContext('2d'),grown=new Map();let last=null;
 const cut=(x,y,w,h,ink)=>{
  if(w<=0||h<=0)return; // a drop that has only just fallen has no size yet
  dab.width=w=Math.ceil(w);dab.height=h=Math.ceil(h);const l=x-w/2,t=y-h/2;
  d.fillStyle=ink?ink(w):'#000';d.fillRect(0,0,w,h);d.globalCompositeOperation='source-in';d.drawImage(img,-l,-t,W,H);pen.drawImage(dab,l,t);
 };
 const fade=(g,stops)=>{for(const [at,a] of stops)g.addColorStop(at,`rgba(0,0,0,${a})`);return g;};
 const round=(hard,strong=1)=>w=>fade(d.createRadialGradient(w/2,w/2,w/2*hard,w/2,w/2,w/2),[[0,strong],[1,0]]);
 const grow=(dt,speed,draw)=>{for(const p of grown.values())if(p.k<1){p.k=Math.min(1,p.k+dt*speed);draw(p);}};
 return {
  // Blocks pop open and stay open.
  tiles(x,y,dt){
   for(let i=0;i<W/S;i++)for(let j=0;j<H/S;j++){const p={x:(i+.5)*S,y:(j+.5)*S,k:0},key=i+'/'+j;if(!grown.has(key)&&Math.hypot(p.x-x,p.y-y)<R)grown.set(key,p);}
   grow(dt,6,p=>cut(p.x,p.y,S*p.k,S*p.k));
  },
  // Wiped away for good.
  fog(x,y){cut(x,y,2*R,2*R,round(.1,.35));},
  // One upright strip in true colour goes along.
  beam(x){pen.clearRect(0,0,W,H);cut(x,H/2,2*R,H,w=>fade(d.createLinearGradient(0,0,w,0),[[0,0],[.12,1],[.88,1],[1,0]]));},
  // A round light that moves on and leaves the dark behind.
  lamp(x,y){pen.clearRect(0,0,W,H);cut(x,y,2*R,2*R,round(.6));},
  // Drops of colour fall and spread.
  colour(x,y,dt){
   if(!last||Math.hypot(x-last.x,y-last.y)>R*.4){last={x,y};grown.set(grown.size,{x,y,k:0,r:R*(.7+Math.random()*.6)});}
   grow(dt,2.2,p=>{const r=p.r*(1-(1-p.k)**3);cut(p.x,p.y,2*r,2*r,round(.7));});
  }
 }[look];
}

/** The picture as toy blocks: each has the mean colour of its part, seen through the green of the scanner. */
function blocks(canvas,img,n=16,m=9){
 const S=W/n,small=document.createElement('canvas');small.width=n;small.height=m;const q=small.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(img,0,0,n,m);
 canvas.width=W;canvas.height=H;const c=canvas.getContext('2d'),px=q.getImageData(0,0,n,m).data;c.fillStyle='#0a3335';c.fillRect(0,0,W,H);
 for(let i=0;i<n*m;i++){
  const x=i%n*S,y=Math.floor(i/n)*S,shine=c.createLinearGradient(0,y,0,y+S);[[0,'#ffffff4d'],[.18,'#ffffff14'],[.8,'#00000000'],[1,'#00202659']].forEach(stop=>shine.addColorStop(...stop));
  for(const ink of [`rgb(${[24,122,120].map((v,k)=>Math.round(v*.5+px[i*4+k]*.5)).join()})`,shine]){c.fillStyle=ink;c.beginPath();(c.roundRect||c.rect).call(c,x+2,y+2,S-4,S-4,13);c.fill();}
 }
}

/** Tells where the picture lies on the stage, now and after every change of size. */
function onSize(root,signal,tell,...also){
 const run=()=>{const r=root.getBoundingClientRect(),a=root.querySelector('.st-art').getBoundingClientRect();tell({W:r.width,H:r.height,x:a.left-r.left,y:a.top-r.top,w:a.width,h:a.height});},watch=new ResizeObserver(run);
 run();for(const el of [root,...also])watch.observe(el);signal.addEventListener('abort',()=>watch.disconnect(),{once:true});
}
/** Lays an element over a thing of the picture; it ends `gap` px before the stage does. Gives back its middle and size in px. */
function lay(el,p,{W:right,H:low,x,y,w,h},gap,grow=1){
 const l=Math.max(gap,x+(p.x-p.w*grow/2)*w),t=Math.max(gap,y+(p.y-p.h*grow/2)*h),r=Math.min(right-gap,x+(p.x+p.w*grow/2)*w),b=Math.min(low-gap,y+(p.y+p.h*grow/2)*h),share=(a,of)=>a/of*100+'%';
 Object.assign(el.style,{left:share(l-x,w),top:share(t-y,h),width:share(r-l,w),height:share(b-t,h)});return {x:(l+r)/2,y:(t+b)/2,w:r-l,h:b-t};
}

/** The light goes to its goal; the drone follows a little later, leans into the turn and stays beside what it looks at:
 *  under a thing on the ceiling, over a thing on the ground, or on its seat. Places are shares of the picture, the body is in px of the stage. */
function flyer({root,signal,reach,start,seat,step=()=>{},fit=()=>{}}){
 const [board,drone,light,ray,word,tray]=['.st-board','.s3-drone','.s3-light','.s3-ray','.s3-word','.st-tray'].map(s=>root.querySelector(s));
 const box={},me={box,light,word,at:{...start.at},goal:{...start.at},body:null,pace:2.6,aim};let lean=0,side=0;
 function aim(x,y){me.goal.x=bound(x,Math.max(.01,(8-box.x)/box.w),Math.min(.99,(box.W-8-box.x)/box.w));me.goal.y=bound(y,Math.max(.01,(8-box.y)/box.h),Math.min(.99,(box.H-8-box.y)/box.h));}
 onSize(root,signal,at=>{Object.assign(box,at,{S:drone.offsetWidth,top:board.offsetTop+board.offsetHeight,lid:board.offsetWidth/2,floor:tray?tray.offsetTop:at.H});root.style.setProperty('--reach',(reach*box.w).toFixed(1)+'px');fit(box);},board);
 me.body=start.body?{...start.body}:{x:box.x+start.at.x*box.w,y:box.y+start.at.y*box.h};
 loop(signal,(dt,t)=>{
  const soft=k=>still()?1:1-Math.exp(-dt*k),{at,goal,body}=me,{S}=box;step(dt,t);
  at.x+=(goal.x-at.x)*soft(me.pace);at.y+=(goal.y-at.y)*soft(me.pace);
  const x=box.x+at.x*box.w,y=box.y+at.y*box.h,turn=(.5-bound((y/box.H-.3)/.25,0,1))*Math.PI,far=S*.56+Math.min(reach*box.w*.7,box.H*.13);
  if(!side||Math.abs(x/box.W-.5)>.06)side=x<box.W/2?1:-1;
  const old=body.x,k=soft(me.pace*.7);
  body.x+=(bound(seat?box.x+seat.x*box.w:x+Math.cos(turn)*side*far,S*.5,box.W-S*.5)-body.x)*k;body.y+=(bound(seat?box.y+seat.y*box.h:y+Math.sin(turn)*far,seat?box.top+S*.36:S*.42,box.floor-S*.46)-body.y)*k;
  lean+=(bound((body.x-old)/(dt||1)/box.W*24,-17,17)-lean)*soft(7);
  const bob=still()?0:Math.sin(t*2.7)*S*.03,dx=x-body.x,dy=y-body.y-bob,put=(el,X,Y,more='')=>{el.style.transform=`translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)${more}`;};
  put(drone,body.x-S/2,body.y-S/2+bob,` rotate(${lean.toFixed(2)}deg)`);put(light,x,y);
  put(ray,body.x,body.y+bob,` rotate(${Math.atan2(dy,dx).toFixed(3)}rad)`);ray.style.width=Math.hypot(dx,dy).toFixed(1)+'px';
  if(!word.hidden){const w=word.offsetWidth,h=word.offsetHeight,over=body.y-S*.5-h;put(word,bound(body.x-w/2,8,box.W-w-8),over>box.top?over:body.y+S*.5);}
 });
 return me;
}

/** The prediction: light up every place that seems to use one of the four. How many are lit is the answer. */
export const guessOf=n=>n?n<2?0:n<4?1:2:undefined;
function predict(ctx){
 guessScreen(ctx,stageGuesses[2],{src:ctx.asset('village-office'),board:'scanner',cls:'s3-guess',front:`<span class="st-guest s3-bot">${sprite('drone',HOVER)}</span>`,
  tray:scannedScenes.map(i=>`<button type="button" class="st-pick s3-lamp" data-mark="${i}" aria-pressed="false"><img src="${photo(i)}" alt="" draggable="false"><b class="st-label">${humanSites[i].name}</b></button>`).join(''),
  mark:set=>ctx.on('[data-mark]','click',e=>{const el=e.currentTarget;el.setAttribute('aria-pressed',String(el.getAttribute('aria-pressed')!=='true'));set(guessOf(ctx.host.querySelectorAll('[data-mark][aria-pressed=true]').length));})});
}

export function droneStage(ctx,guessing){
 const {host,commit,tier,gate,rests,josa,say,effect,announce,on,frame,draw,finish,replay,b,signal}=ctx,rec=ctx.rec,just=fresh;fresh='';
 if(guessing){predict(ctx);return;}
 const total=scannedScenes.length;rec.collected=arr(rec.collected).filter(n=>scannedScenes.includes(n));rec.spotted=arr(rec.spotted).filter(n=>scannedScenes.includes(n));if(!scannedScenes.includes(rec.open))rec.open=scannedScenes[0];
 const step=scanStep(rec);if(step==='done'){replay(SUMMARY);return;}
 const site=humanSites[rec.open],scan=SCANS[rec.open],all=rec.collected.length===total,$=selector=>host.querySelector(selector);let root,spot;
 const bot=pose=>`<span class="s3-light" aria-hidden="true"><i class="s3-ring"></i></span><i class="s3-ray" aria-hidden="true"></i><span class="s3-drone">${sprite('drone',pose)}</span><b class="s3-word st-label" hidden></b>`;
 const pose=name=>setPose($('.s3-drone .sp'),name);
 const show=(title,cls,board,{scene,tray='',front,how,mark})=>{
  const kept=rec.collected.filter(i=>step!=='got'||i!==rec.open);
  frame(title,how,stage({src:photo(rec.open),cls:'s3 '+cls,board:boardOf('scanner',board),scene,tray,front:`<span class="s3-pile" aria-hidden="true">${kept.map((i,n)=>sprite('capsules',humanSites[i].categoryId,'',`--i:${n}`)).join('')}</span>${front}`}),`조사 기록 ${rec.collected.length} / ${total}`,all?b('조사 마무리','primary submit'):b('다음 조사 지점 →','primary next-site',step!=='got'),NOTE);
  root=$('.stage');root.style.setProperty('--y',scan.y+'%');root.style.setProperty('--px',scan.px);root.style.setProperty('--zoom',scan.zoom);if(!rec.feedback)$('.activity-feedback').textContent=how;
  if(mark)onSize(root,signal,box=>{
   // The tablet was turned and what was found lies outside now: the first place is in view on every screen.
   spot=mark;let at=lay($('.s3-halo'),spot,box,12,1.1);if(at.w<48)at=lay($('.s3-halo'),spot=scan.places[0],box,12,1.1);
   for(const [name,share] of [['--x',spot.x],['--yy',spot.y],['--w',spot.w],['--h',spot.h]])$('.s3-dim').style.setProperty(name,share*100+'%');
   const again=$('.s3-again');if(!again)return;
   // After a miss the place is pressed only where nothing lies over it: beside the board or under it, and above the capsules, since those are the answers.
   const board=$('.st-board'),lid=board.offsetTop+board.offsetHeight+10,edge=board.offsetWidth/2+10,mid=box.W/2,end=at.y+at.h/2,b=Math.min(end,$('.st-tray').offsetTop-10);
   let l=at.x-at.w/2,r=at.x+at.w/2,top=at.y-at.h/2;
   if(top<lid&&l<mid+edge&&r>mid-edge){const free=Math.max(mid-edge-l,r-mid-edge);if(free<110||free*(b-top)<(r-l)*(b-lid))top=lid;else if(r-mid-edge===free)l=mid+edge;else r=mid-edge;}
   const low=Math.max(top+56,b);
   Object.assign(again.style,{left:l+'px',top:top+'px',width:r-l+'px',height:low-top+'px'});
   again.className='s3-again'+(top<lid+14?' s3-low':'')+(low<end?' s3-cut':'')+(low<end-at.h/4&&top<=at.y-at.h/2?' s3-dome':'');
  },...host.querySelectorAll('.st-board,.st-tray'));
 };
 ({find,ask,got})[step]();

 function find(){
  const {places,look}=scan,how=`${scan.tip} 찾은 것 위에 잠깐 멈춰요.`,order=places.map((_,i)=>i).sort((a,c)=>places[a].x-places[c].x);
  show(scan.clue,`s3-find s3-by-${look}`,`<h2>${scan.clue}</h2>`,{how,front:bot(HOVER),
   scene:`<${look==='tiles'?'canvas':'div'} class="s3-cover"></${look==='tiles'?'canvas':'div'}><canvas class="s3-view"></canvas>${order.map(i=>`<button type="button" class="s3-spot" data-spot="${i}" data-quiet aria-label="${places[i].name} 살펴보기"></button>`).join('')}`});
  const img=new Image(),cover=$('.s3-cover'),clear=uncover($('.s3-view'),img,look),spots=[...host.querySelectorAll('[data-spot]')],open=new Set(),keys=new Set();
  let here=-1,held=0,told=false,rush=-1,clock=0,touched=false,waits=false,locked=false,until=0,byKey=false,settled=false;
  const rest=()=>fly.box.W<fly.box.H*1.2&&scan.tall||scan.rest;
  if(look==='tiles')img.onload=()=>blocks(cover,img);img.src=photo(rec.open);
  const fly=flyer({root,signal,reach:LOOKS[look],start:{at:{x:scan.from[0],y:scan.from[1]}},
   // What this screen hardly shows, or only under the board, cannot be looked at.
   fit(box){
    open.clear();
    for(const el of spots){const n=+el.dataset.spot,at=lay(el,places[n],box,4);el.hidden=at.w<48||at.h<48||Math.abs(at.x-box.W/2)<box.lid&&at.y<box.top;if(!el.hidden)open.add(n);}
   },
   step(dt){
    clock+=dt;const {at,goal,light,word}=fly;
    if(img.complete&&img.naturalWidth)clear(at.x*W,at.y*H,dt);
    if(locked)return;if(until&&clock>until){until=0;word.hidden=true;pose(HOVER);}
    if(keys.size)fly.aim(goal.x+(keys.has('ArrowRight')-keys.has('ArrowLeft'))*dt*.55,goal.y+(keys.has('ArrowDown')-keys.has('ArrowUp'))*dt*.9);
    else if(!touched)fly.aim(rest()[0]+Math.sin(clock*.9)*(still()?0:.05),rest()[1]+Math.cos(clock*1.3)*(still()?0:.035));
    const n=placeAt(scan,at.x,at.y),now=open.has(n)?n:-1;if(now!==here){here=now;held=0;told=false;light.classList.toggle('s3-on',now>=0);if(!until)pose(now>=0?'scan':HOVER);}
    if(here>=0&&!told&&!waits&&Math.hypot(goal.x-at.x,goal.y-at.y)<.04)held+=dt*(here===rush?2.4:1);
    light.style.setProperty('--k',Math.min(1,held/HOLD).toFixed(3));if(held>=HOLD)scanned(here);
    if(clock>8&&!$('.s3-star')){const first=places.findIndex((p,i)=>p.ok&&open.has(i));$(`[data-spot="${first}"]`)?.insertAdjacentHTML('beforeend',sprite('gauges','star','s3-star'));}
   }});
  const scanned=n=>{
   const p=places[n];if(p.ok){found(n);return;}
   told=true;held=0;rush=-1;fly.light.classList.remove('s3-on');pose('puzzled');fly.word.textContent=p.say;fly.word.hidden=false;until=clock+2.8;effect('hint');announce(p.say);
  };
  async function found(n){
   if(locked)return;locked=true;const quick=held>=HOLD,p=places[n];rec.spotted.push(rec.open);rec.feedback='';commit();
   fly.word.hidden=true;fly.pace=9;fly.aim(p.x,p.y);fly.light.classList.add('s3-on','s3-got');fly.light.style.setProperty('--k',1);pose('scan');
   await wait(quick?160:620,signal);if(signal.aborted)return;
   effect('collect');pose('joy');root.classList.add('s3-clear');fly.light.insertAdjacentHTML('beforeend',[0,1,2,3,4,5].map(i=>sprite('gauges','star','s3-spark',`--a:${i*60}deg`)).join(''));
   await play(cover,[{opacity:1},{opacity:0}],760,signal);if(signal.aborted)return;
   keep={at:{...fly.at},body:{...fly.body},place:n,byKey};fresh='spotted';answersShown();draw();announce(`${josa(p.name,'을','를')} 찾았어요. 여기서 아끼거나 지켜야 할 것을 골라요.`);
  }
  const point=e=>{const r=root.getBoundingClientRect(),{box}=fly;touched=true;waits=byKey=false;fly.pace=8;fly.aim((e.clientX-r.left-box.x)/box.w,(e.clientY-r.top-box.y-(e.pointerType==='touch'?Math.min(70,LOOKS[look]*box.w*.7):0))/box.h);};
  // The mouse leads the drone as it moves, a finger while it is down: with a palm on the glass too, the finger that moves.
  const leads=leadingFinger(root,signal);for(const type of ['pointerdown','pointermove'])root.addEventListener(type,e=>{if(!locked&&(e.pointerType==='mouse'||leads(e)))point(e);},{signal});
  on('[data-spot]','click',e=>{if(locked)return;const n=+e.currentTarget.dataset.spot,p=places[n];touched=true;waits=false;byKey=!e.detail;fly.pace=8;fly.aim(p.x,p.y);rush=n;told=false;if(p.ok)found(n);});
  // Tab only flies there; Enter looks. The arrow keys fly freely.
  on('[data-spot]','focus',e=>{if(!settled||locked||!e.currentTarget.matches(':focus-visible'))return;const p=places[+e.currentTarget.dataset.spot];touched=waits=true;fly.pace=6;fly.aim(p.x,p.y);});
  const arrows=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
  document.addEventListener('keydown',e=>{if(!arrows.includes(e.key)||e.target.closest?.('input,select,textarea,dialog'))return;e.preventDefault();keys.add(e.key);touched=byKey=true;waits=false;fly.pace=8;if(document.activeElement!==root)root.focus({preventScroll:true});},{signal});
  document.addEventListener('keyup',e=>keys.delete(e.key),{signal});window.addEventListener('blur',()=>keys.clear(),{signal});
  root.tabIndex=-1;root.setAttribute('role','group');root.setAttribute('aria-label',scan.clue);
  play($('.st-art'),[{opacity:0},{opacity:1}],{duration:420,fill:'both'},signal);
  if(just==='next'){land();announce(scan.clue);}
  // draw() ends by giving the focus to the first button it finds: here that would be a hidden thing.
  Promise.resolve().then(()=>{settled=true;if(just==='next'&&!signal.aborted)root.focus({preventScroll:true});});
 }

 function ask(){
  const n=just==='spotted'?keep.place:0,p=scan.places[n],how='드론을 알맞은 캡슐로 끌고 가요. 캡슐을 눌러도 날아가요.';
  show('알맞은 캡슐 고르기','s3-ask',`<h2><span class="s3-here">여기서 </span>아끼거나 지켜야 할 것은?</h2><p>${escapeText(site.scene)}</p>`,{how,front:bot(HOVER)+'<i class="s3-again"></i>',scene:halo(),mark:p,
   tray:scan.caps.map((i,seat)=>{const c=resourceCategories[i];return `<button type="button" class="st-pick st-ready s3-capsule" data-resource="${i}" data-resource-id="${c.id}" style="--wait:${seat*.2}s">${sprite('capsules',c.id)}<span class="st-label">${c.name}</span></button>`;}).join('')});
  const beside=p=>({x:p.x+(p.x>.8&&scan.bot[0]>0?-1:1)*scan.bot[0],y:p.y+scan.bot[1]}),seat=beside(p);
  // The drone sits beside what it found. On a small screen it moves aside: the middle of the place pressed after a miss stays free.
  const fit=({x,y,w,h,W:wide,S,top,floor})=>{
   if(!w)return; // hidden for a moment
   const again=$('.s3-again'),mid=again.offsetLeft+again.offsetWidth/2,to=beside(spot),sx=bound(x+to.x*w,S*.5,wide-S*.5),sy=bound(y+to.y*h,top+S*.36,floor-S*.46),far=(sx<mid?-1:1)*S*1.1;
   const hides=Math.abs(sx-mid)<S*.5+28&&Math.abs(sy-again.offsetTop-again.offsetHeight/2)<S*.5+28,free=hides&&[mid+far,mid-far].find(v=>v>S*.5&&v<wide-S*.5);
   seat.x=((free||sx)-x)/w;seat.y=(sy-y)/h;
  };
  flyer({root,signal,reach:.07,seat,fit,start:just==='spotted'?keep:{at:seat}}).pace=5;
  // The answer is kept first; the way to the capsule is only a show. led: the drone was brought there by hand.
  let busy=false;const answer=async(button,led)=>{
   if(busy||tooSoon()||rec.collected.includes(rec.open)||rests())return;
   const id=button.dataset.resourceId,drone=$('.s3-drone'),a=drone.getBoundingClientRect(),z=button.querySelector('.sp').getBoundingClientRect(),there={left:z.left+z.width/2-a.width/2,top:z.top-a.height*.55,width:a.width,height:a.height},over={translate:`${there.left-a.left}px ${there.top-a.top}px`},home={translate:'0 0'};
   if(!gradeResource(site,id).accepted){
    pose('puzzled');say(tier('topic:'+rec.open,capsuleHints(resourceCategories.find(c=>c.id===id).name)));
    // The way there and back crosses the light that has just come on: until the drone is home again a press goes through it.
    drone.classList.add('s3-away');play(drone,led?[over,{...over,offset:.4},home]:[home,{...over,offset:.4},{...over,offset:.65},home],{duration:led?700:950,fill:'none'},signal).then(()=>drone.classList.remove('s3-away'));return;
   }
   busy=true;rec.collected.push(rec.open);
   rec.feedback=rec.collected.length===total&&Number.isInteger(rec.guess)?guessRecap(2,rec.guess):`이 장면에서 ${josa(site.resource,'을','를')} 찾았어요.`;commit();
   pose('grab');if(!led)await play(drone,[home,over],{duration:420,easing:'cubic-bezier(.3,0,.3,1)'},signal);if(signal.aborted)return;
   keep={from:z,drone:there,place:n};effect('collect');fresh='caught';draw();announce(`${site.mechanism} ${rec.feedback}`);
  };
  gate('topic:'+rec.open,{pick:'[data-resource],.s3-drone',look:'.s3-again',name:'찾은 곳',seen:()=>$('.s3-halo')});
  on('[data-resource]','click',e=>answer(e.currentTarget));on('.s3-drone','click',()=>rests());
  // A capsule that is carried to the drone counts just the same.
  bindDrag(root,{signal,items:'.s3-drone,[data-resource]',zones:el=>el.dataset.resource?'.s3-drone':'[data-resource]',lift:()=>pose('grab'),home:()=>pose(HOVER),drop:(item,zone)=>answer(item.dataset.resource?item:zone,true)});
  if(just==='spotted')play($('.st-tray'),[{opacity:0,translate:'0 60%'},{opacity:1,translate:'0 0'}],{duration:420,delay:160,easing:'cubic-bezier(.2,1.2,.4,1)',fill:'both'},signal).then(()=>{if(!signal.aborted&&keep.byKey)$('[data-resource]')?.focus({preventScroll:true});});
 }

 function got(){
  // The drone keeps to the side where it does not stand before what it found.
  const n=just==='caught'?keep.place:0,left=scan.places[n].x<.5;
  show('조사 결과','s3-got-it',`<h2>${escapeText(site.mechanism)}</h2>`,{how:'찾은 것을 확인하고 다음으로 가요.',mark:scan.places[n],scene:halo(sprite('gauges','leaf-check','s3-badge',left?'left:16%;bottom:14%':'left:62%;bottom:2%')),
   front:`<div class="s3-carry"><span class="s3-bot">${sprite('drone','grab')}</span><span class="s3-caught">${sprite('capsules',site.categoryId)}<b class="st-label">${escapeText(site.resource)}</b></span></div>`});
  root.style.setProperty('--carry',scan.carry||(left?'67%':'33%'));
  if(!all)new Image().src=photo(scannedScenes.find(i=>!rec.collected.includes(i)));
  if(just==='caught'){
   const slide=(el,from,options)=>{const z=el.getBoundingClientRect();return play(el,[{translate:`${from.left+from.width/2-z.left-z.width/2}px ${from.top+from.height/2-z.top-z.height/2}px`,scale:from.width/z.width},{translate:'0 0',scale:1}],{fill:'both',easing:'cubic-bezier(.3,1.1,.5,1)',...options},signal);};
   slide($('.s3-bot'),keep.drone,{duration:480});slide($('.s3-caught > .sp'),keep.from,{duration:560,delay:60});
   play($('.s3-caught > .st-label'),[{opacity:0},{opacity:1}],{duration:200,delay:560,fill:'both'},signal);play($('.s3-badge'),[{scale:0,rotate:'-40deg'},{scale:1.25,rotate:'6deg',offset:.6},{scale:1,rotate:'0deg'}],{duration:460,delay:480,fill:'both'},signal);
   play($('.s3-carry'),[{scale:'1 1'},{scale:'1.05 .95'},{scale:'.98 1.03'},{scale:'1 1'}],{duration:380,delay:600},signal);
  }
  on('.next-site','click',()=>{
   const next=scannedScenes.find(i=>!rec.collected.includes(i));if(next===undefined)return;
   keep={from:$('.s3-caught > .sp').getBoundingClientRect()};fresh='next';rec.open=next;rec.feedback='';commit();effect('place');draw();
  });
  on('.submit','click',()=>{if(all)finish(SUMMARY);});
 }
 function halo(extra=''){return `<i class="s3-dim" aria-hidden="true"></i><span class="s3-halo" aria-hidden="true">${extra}</span>`;}
 // The capsule just carried drops onto the pile.
 function land(){const el=$('.s3-pile')?.lastElementChild,a=keep.from;if(!el||!a)return;const z=el.getBoundingClientRect();play(el,[{translate:`${a.left+a.width/2-z.left-z.width/2}px ${a.top+a.height/2-z.top-z.height/2}px`,scale:a.width/z.width},{translate:'0 -40%',scale:1.1,offset:.7},{translate:'0 0',scale:1}],{duration:720,fill:'both'},signal);}
}
