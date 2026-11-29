// Today's weather vs. the long-term climate band on the map. Weather changes every time the map opens;
// the band only grows as research records and villain fights move on, so the two read differently.
// The band is a shape only: no values, units or years are shown or implied.
import {stages,chapterDone} from './state.js';
const KEY='climate-future:map-weather:v1';
const svg=(body,extra='')=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${body}</svg>`;
const CLOUD='<path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.3 1.8A3.2 3.2 0 0 0 7 18z"/>';
export const WEATHER=[
 {id:'sun',name:'맑음',icon:svg('<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2.5m0 14v2.5M2.5 12H5m14 0h2.5M5.3 5.3l1.8 1.8m9.8 9.8 1.8 1.8m0-13.4-1.8 1.8m-9.8 9.8-1.8 1.8"/>')},
 {id:'cloud',name:'흐림',icon:svg(CLOUD)},
 {id:'rain',name:'비',icon:svg('<path d="M7 14h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.3 1.8A3.2 3.2 0 0 0 7 14z"/><path d="M8 17.5l-1 3m5-3-1 3m5-3-1 3"/>')},
 {id:'snow',name:'눈',icon:svg('<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5m-5 15L12 17l2.5 2.5"/>')},
 {id:'wind',name:'바람',icon:svg('<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8"/>')},
];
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
// Year-to-year wiggle around a slow rise; deterministic so the band never jumps between visits.
const W=200,H=44,N=40;
const wiggle=i=>Math.sin(i*2.1)*3.2+Math.sin(i*5.3+1)*2.1+Math.sin(i*.9+2)*1.4;
const rise=i=>36-22*(i/N)**1.6;
const points=Array.from({length:N+1},(_,i)=>[i*W/N,rise(i)+wiggle(i)]);
function band(segments,today,before=[]){
 const seg=W/segments.length,parts=[];
 segments.forEach((kind,s)=>{
  const x0=s*seg;
  if(kind==='unseen'){parts.push(`<rect class="trend-fog" x="${x0+1}" y="2" width="${seg-2}" height="${H-4}" rx="5"/>`);return;}
  const pts=points.filter(([x])=>x>=x0-.01&&x<=x0+seg+.01);
  parts.push(`<polyline class="trend-year" points="${pts.map(p=>p.join(',')).join(' ')}"/>`);
  parts.push(`<line class="trend-line" x1="${x0}" y1="${rise(x0/W*N)}" x2="${x0+seg}" y2="${rise((x0+seg)/W*N)}"/>`);
  parts.push(`<g class="trend-card${kind==='covered'?'':before[s]==='covered'?' just-off':' is-off'}" data-segment="${s}"><rect x="${x0+3}" y="5" width="${seg-6}" height="${H-10}" rx="4"/><path d="M${x0+seg/2} 13v18m-7.8-13.5 15.6 9m-15.6 0 15.6-9"/></g>`);
 });
 // Today's dot hops around the band's last seen end each visit; the long-term line stays put.
 const end=segments.findLastIndex(k=>k!=='unseen'),tx=end<0?seg/2:(end+1)*seg-4,ty=(end<0?30:rise(tx/W*N))+today;
 parts.push(`<circle class="trend-today" cx="${tx}" cy="${Math.max(5,Math.min(H-5,ty)).toFixed(1)}" r="3.6"/>`);
 return parts.join('');
}
const label=segments=>{
 const seen=segments.filter(k=>k!=='unseen').length,covered=segments.filter(k=>k==='covered').length;
 return `여러 해 기후 기록 띠. ${seen?`${seen}구역의 긴 기록이 보여요.`:'아직 모은 기록이 없어요.'}${covered?` 악당의 눈송이 카드가 ${covered}곳을 가리고 있어요.`:''} 오늘 날씨는 들쭉날쭉해도 긴 흐름은 천천히 변해요.`;
};
export function mountMapWeather(host,{state,storage=globalThis.localStorage,random=Math.random}){
 const today=pickWeather(storage,random),index=WEATHER.indexOf(today),jitter=(random()-.5)*14;
 const strip=document.createElement('section');
 strip.className='climate-strip';strip.setAttribute('aria-label','오늘 날씨와 여러 해 기후');
 strip.innerHTML=`<div class="weather-dial" role="img" aria-label="오늘 날씨는 ${today.name}. 지도에 들어올 때마다 바뀌어요." style="--turn:${index*72}deg">${WEATHER.map((w,i)=>`<span class="weather-rim" style="--at:${i*72}deg">${w.icon}</span>`).join('')}<span class="weather-needle" aria-hidden="true"></span><span class="weather-now" aria-hidden="true">${today.icon}</span></div><div class="climate-copy"><strong>오늘 날씨 · ${today.name}</strong><span class="trend-caption" aria-hidden="true">여러 해 기후</span><svg class="trend-band" viewBox="0 0 ${W} ${H}" role="img"></svg></div>`;
 host.append(strip);
 const chart=strip.querySelector('.trend-band');
 let before=[];
 function update(){const segments=trendSegments(state);chart.innerHTML=band(segments,jitter,before);before=segments;chart.setAttribute('aria-label',label(segments));}
 update();
 return {today,update,destroy(){strip.remove();}};
}
