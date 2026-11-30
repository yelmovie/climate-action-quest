// Today's weather vs. the long-term climate record on the map. Weather changes every time the map opens
// (dial, needle, sky sprites); the painted record on the board only grows as research records and villain
// fights move on, so the two read differently. The record is a painted shape: no values, units or years.
import {stages,chapterDone} from './state.js';
const KEY='climate-future:map-weather:v1';
const ART='/assets/map-upgrade/';
export const WEATHER=[{id:'sun',name:'맑음'},{id:'cloud',name:'흐림'},{id:'rain',name:'비'},{id:'snow',name:'눈'},{id:'wind',name:'바람'}];
export function mapSprite(name){const image=new Image();image.decoding='async';image.src=ART+name+'.webp';return image;}
const ready=image=>!!(image?.complete&&image.naturalWidth);
/** A different weather from the previous visit (kept outside the save). */
export function pickWeather(storage,random=Math.random){
 let last=null;try{last=storage?.getItem(KEY);}catch{}
 const pool=WEATHER.filter(w=>w.id!==last),today=pool[Math.min(pool.length-1,Math.floor(random()*pool.length))];
 try{storage?.setItem(KEY,today.id);}catch{}
 return today;
}
/** One state per research stage: unseen (no record yet), covered (the villain's snow card is on it), clear. */
export function trendSegments(state){
 return stages.map(s=>!chapterDone(state,s.id)?'unseen':(state.mapHits?.[s.id]??0)>=3?'clear':'covered');
}
const label=segments=>{
 const seen=segments.filter(k=>k!=='unseen').length,covered=segments.filter(k=>k==='covered').length;
 return `여러 해 기후 기록. 게임 속 가상 기록을 그림으로 나타냈어요. ${seen?`${seen}구역의 긴 기록이 보여요.`:'아직 모은 기록이 없어요.'}${covered?` 악당의 눈송이 카드가 ${covered}곳을 가리고 있어요.`:''} 오늘 날씨는 들쭉날쭉해도 긴 흐름은 천천히 변해요.`;
};
const frac=v=>v-Math.floor(v),wrap=(v,size)=>((v%size)+size)%size;
const SEEDS=Array.from({length:90},(_,i)=>({u:frac(i*.6180339+.11),v:frac(i*.7548777+.37),k:frac(i*.5698403+.73)}));
// Sky sprites over the visible part of the map (map pixels). Drawn on the actor canvas: under every label and button.
function skyPainter(kind){
 const s=Object.fromEntries(({sun:['sparkle'],cloud:['p-cloud'],rain:['p-rain','p-splash'],snow:['p-flake','p-dot'],wind:['p-swoosh','leaf']})[kind].map(n=>[n,mapSprite(n)]));
 const put=(ctx,image,x,y,w,alpha=1,turn=0)=>{if(!ready(image)||alpha<=.01)return;const h=w*image.naturalHeight/image.naturalWidth;ctx.globalAlpha=Math.min(1,alpha);if(turn){ctx.save();ctx.translate(x,y);ctx.rotate(turn);ctx.drawImage(image,-w/2,-h/2,w,h);ctx.restore();}else ctx.drawImage(image,x-w/2,y-h/2,w,h);};
 let shade;
 return (ctx,view,time,still)=>{
  const t=still?0:time/1000,{x,y,w,h}=view;ctx.save();
  if(kind==='rain'){
   for(const [i,d] of SEEDS.entries())put(ctx,s['p-rain'],x+wrap(d.u*(w+200)-t*150*(.8+d.k*.4),w+200)-100,y+wrap(d.v*(h+120)+t*640*(.8+d.k*.4),h+120)-60,15+d.k*10,.72+d.k*.28);
   if(!still)for(let i=0;i<7;i++){const cycle=t/1.1+i/7,n=Math.floor(cycle),f=cycle-n,d=SEEDS[(n*7+i)%90];put(ctx,s['p-splash'],x+d.u*w,y+d.v*h,14+26*f,.7*(1-f));}
  }else if(kind==='snow'){
   for(const [i,d] of SEEDS.slice(0,80).entries())put(ctx,s[i%3?'p-dot':'p-flake'],x+wrap(d.u*(w+80)+Math.sin(t*.9+i)*22,w+80)-40,y+wrap(d.v*(h+60)+t*(42+d.k*58),h+60)-30,i%3?7+d.k*7:17+d.k*12,.8+d.k*.2,i%3?0:t*.6*(d.k-.5)+i);
  }else if(kind==='wind'){
   for(let i=0;i<5;i++){const cycle=t/2.8+i/5,n=Math.floor(cycle),f=still?.5:cycle-n,d=SEEDS[(n*5+i)%90];put(ctx,s['p-swoosh'],x+(f*1.3-.15)*w,y+(.12+d.v*.76)*h,190+d.k*90,.75*Math.sin(f*Math.PI));}
   for(const [i,d] of SEEDS.slice(0,10).entries())put(ctx,s.leaf,x+wrap(d.u*(w+120)+t*(210+d.k*120),w+120)-60,y+wrap(d.v*h+Math.sin(t*2.1+i)*26+t*24,h),17+d.k*9,.95,t*(3+d.k*3)+i);
  }else if(kind==='cloud'){
   const cloud=s['p-cloud'];
   if(ready(cloud)){
    // The same sprite, darkened once, is the cloud's shadow on the ground.
    if(!shade){shade=document.createElement('canvas');shade.width=cloud.naturalWidth;shade.height=cloud.naturalHeight;const c=shade.getContext('2d');c.drawImage(cloud,0,0);c.globalCompositeOperation='source-in';c.fillStyle='#14283a';c.fillRect(0,0,shade.width,shade.height);}
    for(const [i,d] of SEEDS.slice(0,3).entries()){const cx=x+wrap(d.u*(w+440)+t*(24+d.k*12),w+440)-220,cy=y+(.2+i*.27+d.v*.08)*h,size=170+d.k*50,ratio=cloud.naturalHeight/cloud.naturalWidth;
     ctx.globalAlpha=.2;ctx.drawImage(shade,cx-size/2+50,cy-size*ratio/2+90,size,size*ratio);put(ctx,cloud,cx,cy,size,.5);}
   }
  }else for(const [i,d] of SEEDS.slice(0,14).entries()){const f=still?.5:frac(t/(2.4+d.k*2)+d.u);put(ctx,s.sparkle,x+d.u*w,y+d.v*h,10+d.k*14,Math.sin(f*Math.PI)*.9,f*1.2);}
  ctx.restore();
 };
}
/** The board at the top centre (dial + painted record) and the sky painter for the map canvas. */
export function mountMapWeather(host,{state,fresh=[],storage=globalThis.localStorage,random=Math.random}){
 const today=pickWeather(storage,random),index=WEATHER.indexOf(today),hop=Math.round((random()-.5)*46);
 const board=document.createElement('section');
 // data-map-resident: villain speech keeps clear of the board (map-encounters.js layoutSpeech).
 board.className='climate-board';board.dataset.mapResident='';board.setAttribute('aria-label','오늘 날씨와 여러 해 기후');
 board.innerHTML=`<div class="board-face"><img class="board-art" src="${ART}board.webp" alt=""><div class="board-dial" role="img" aria-label="오늘 날씨는 ${today.name}. 지도에 들어올 때마다 바뀌어요." style="--turn:${index*72}deg"><img class="dial-pick" src="${ART}burst.webp" alt=""><img class="dial-needle" src="${ART}needle.webp" alt=""><img class="dial-now" src="${ART}w-${today.id}.webp" alt=""></div><div class="board-trend" role="img"><div class="trend-ink"><img src="${ART}trendline.webp" alt=""></div>${stages.map((_,i)=>`<span class="trend-seg" style="--i:${i}"><img class="trend-fog" src="${ART}fog.webp" alt=""><img class="trend-card" src="${ART}snow-card.webp" alt=""></span>`).join('')}<img class="trend-pin" src="${ART}pin.webp" alt="" style="--hop:${hop}%"></div></div><p class="board-tag board-tag-today" aria-hidden="true">오늘 날씨 · ${today.name}</p><p class="board-tag board-tag-trend" aria-hidden="true">여러 해 기후</p>`;
 host.append(board);
 const trend=board.querySelector('.board-trend'),segs=[...board.querySelectorAll('.trend-seg')];
 // A district recorded just now starts hidden and is then inked in slowly; the villain's card lands after it.
 function update(hide=[]){
  const kinds=trendSegments(state),shown=kinds.map((k,i)=>hide.includes(i)?'unseen':k);
  segs.forEach((seg,i)=>{const before=seg.dataset.kind;seg.dataset.kind=shown[i];seg.classList.toggle('is-new',before==='unseen'&&shown[i]!=='unseen');});
  trend.style.setProperty('--seen',shown.filter(k=>k!=='unseen').length);trend.setAttribute('aria-label',label(kinds));
 }
 const newly=fresh.filter(id=>id>=0&&id<stages.length);
 update(newly);if(newly.length)setTimeout(update,700);
 return {today,update,sky:skyPainter(today.id),destroy(){board.remove();}};
}
