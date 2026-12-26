import {dailyCases,evidenceSites,experimentLevels} from './activity-data.js';
import {arr,bounded,waterAffected} from './activity-core.js';
import {count} from './activity-rules.js';
import {sourceActivityRecord} from './activity-record.js';
import {conceptArt,humanArt,artImage} from './concept-art.js';
import {pictureChart} from './record-pictures.js';
import {newsStep} from './state.js';
import {sprite,setPose,picture,boardOf,stage,bindDrag,play,answersShown,tooSoon} from './stage-kit.js';
import {createLookAgain} from './look-again.js';

/** The end of the study: the magpie's newspaper is about to print three wrong headlines, and pictures of the learner's own
 *  records put them right. from = the activity that kept the record, hint = what a picture that does not fit shows instead. */
export const NEWS_ASK='이 제목이 틀린 걸 보여\u00a0주는 사진은 어느 걸까요?';
const LONG='기후는 얼마나 오래 봐야 알까요?',HEAT='제목은 더우면 어떻게 하라고 했나요?';
export const STORIES=[
 {standard:'4과16-01',wrong:'이번 주에 추웠으니 지구는 더워지지 않아!',right:'summer',title:'기후는 여러 해 기록으로 알아요',cards:[
  {id:'cold',name:'이번 주 추위',from:0,hint:'지난주와 이번 주의 추위예요. '+LONG},{id:'summer',name:'30년 사이 더운 날',from:0},{id:'snow',name:'오늘의 눈',from:0,hint:'어제와 오늘 내린 눈이에요. '+LONG}]},
 {standard:'4과16-02',wrong:'바닷물이 올라가도 사는 곳은 그대로야!',right:'coast',title:'바닷물이 오르면 사는 곳도 달라져요',cards:[
  {id:'coast',name:'얼음 녹인 실험',from:4},{id:'sea',name:'바닷물 높이',from:0,hint:'물 높이만 나와 있어요. 제목은 무엇이 그대로라고 했나요?'},{id:'road',name:'등굣길 자동차',from:2,hint:'바닷물이 없는 사진이에요. 제목을 다시 읽어 봐요.'}]},
 {standard:'4과16-03',wrong:'더워도 꾹 참고 계속 놀자!',right:'rest',title:'더운 날에는 몸을 먼저 지켜요',cards:[
  {id:'drought',name:'숲의 가뭄',from:5,hint:'비가 적게 와서 마른 숲이에요. '+HEAT},{id:'pledge',name:'내 실천 약속',from:7,hint:'기후를 지키는 약속이에요. '+HEAT},{id:'rest',name:'더운 쉬는 시간',from:6}]},
];

// Older saves miss some keys: the picture then shows what every finished activity ends with. While an activity is played again, its finished record counts.
const REST=4,PLEDGES=['scene-bottle','scene-classroom','scene-meal','scene-repair'];
const site=id=>evidenceSites.find(s=>s.id===id),kept=(state,i)=>sourceActivityRecord(state.records?.[i]);
const rested=state=>arr(kept(state,6).choices)[REST]===1?1:0;
const chart=id=>()=>pictureChart(site(id),{badge:false})+'<small class="news-tag">가상 자료</small>',photo=id=>artImage(id,'news-fill',true);
// Before on the left, after on the right.
const pair=(a,b)=>`<span class="news-half ${a[0]}">${a[1]}</span><span class="news-half ${b[0]}">${b[1]}</span>`;
const shore=(cls,extra='')=>[`news-shore ${cls}`,`<img src="${conceptArt.homes.src}" alt="" draggable="false"><i class="news-land"></i><i class="news-sea"></i>${extra}`];
const PICTURES={
 cold:chart('cold'),summer:chart('summer'),snow:chart('snow'),sea:chart('sea'),
 coast:()=>pair(shore('news-dry'),shore('news-wet',sprite('lab','otter-wow'))),
 road:()=>photo(humanArt[1]),
 drought:()=>sprite('film-drought','1','news-film'),
 pledge:state=>photo(PLEDGES[bounded(kept(state,7).practice,PLEDGES.length-1)]),
 rest:state=>pair(['news-hot',sprite('squirrel','hot')],[rested(state)?'news-room':'news-shade',sprite('squirrel','basket-joy')]),
};
const LINES=[
 ()=>site('summer').why.split('. ')[0]+'.',
 ()=>`얼음이 많이 녹자 모두 ${count(waterAffected(experimentLevels.at(-1)).length)} 곳에 물이 닿았어요.`,
 state=>`내 선택: ${dailyCases[REST].options[rested(state)][0]}`,
];
export function storyOf(i,state){const s=STORIES[i];return {...s,line:LINES[i](state),cards:s.cards.map(c=>({...c,html:PICTURES[c.id](state)}))};}

let lying=null; // the photograph a miss left on the page: it still lies there after a trip to the map
/** state.news counts the headlines that are put right, so a reload goes on with the next one. */
export function mountNews(host,{state,save,effect,signal,onDone}){
 let controller,fixed=null,from=null;const again=createLookAgain(host,{effect,record:()=>state});
 signal.addEventListener('abort',()=>controller?.abort(),{once:true});
 const on=(selector,fn)=>host.querySelectorAll(selector).forEach(el=>el.addEventListener('click',fn,{signal:controller.signal}));
 const go=(text,cls)=>`<button type="button" class="button primary ${cls}">${text}</button>`;
 // Every drawing puts its button where the last tap was, so the quick taps after it are not counted.
 const show=({cls,board,paper,tray,front=''})=>{
  controller?.abort();controller=new AbortController();again.leave();answersShown();
  host.innerHTML=stage({art:'press',cls:'news '+cls,board:board&&boardOf('wood',board),tray,front:`<section class="news-paper" style="background-image:url(${picture('one-news')})">${paper}</section>${front}`});
 };
 const reporter=pose=>`<span class="st-guest news-magpie">${sprite('owl',pose)}</span>`;
 draw();

 function draw(){
  if(signal.aborted)return;const step=newsStep(state);
  if(fixed===null&&step===STORIES.length)return printed();
  const at=fixed??step,story=storyOf(at,state),done=fixed!==null,right=story.cards.find(c=>c.id===story.right);
  show({cls:done?'news-fixed':'news-ask',board:done?'<h2 role="status">제목을 바로잡았어요!</h2>':`<h2 tabindex="-1">${NEWS_ASK}</h2><p class="news-hint" role="status"></p>`,
   paper:`<div class="news-page"><p class="news-wrong"><span>${story.wrong}</span></p>${done?`<h3 class="news-title">${story.title}</h3><p class="news-line">${story.line}</p>`:''}</div><div class="news-frame ${done?'':'st-ready'}" ${done?`data-from="${right.from}"`:''}><span class="news-photo" aria-hidden="true">${done?right.html:''}</span></div>`,
   tray:done?go(at===STORIES.length-1?'신문 찍어 내기':'다음 제목 →','news-next'):story.cards.map((c,i)=>`<button type="button" class="st-pick news-card" data-photo="${c.id}" data-from="${c.from}" style="--i:${i}"><span class="news-photo" aria-hidden="true">${c.html}</span><b class="st-label">${c.name}</b></button>`).join(''),
   front:reporter(done?'magpie-nod':'magpie-note')});
  const root=host.querySelector('.stage'),$=selector=>root.querySelector(selector),s=controller.signal;
  if(done){
   const frame=$('.news-frame > .news-photo'),a=from,z=frame.getBoundingClientRect(),later=(selector,frames,duration,delay)=>play($(selector),frames,{duration,delay,fill:'both'},s);from=null;
   if(a)play(frame,[{translate:`${a.x+a.width/2-z.x-z.width/2}px ${a.y+a.height/2-z.y-z.height/2}px`,scale:a.width/z.width},{translate:'0 0',scale:1.06,offset:.8},{translate:'0 0',scale:1}],{duration:480,fill:'both'},s);
   later('.news-wrong > span',[{backgroundSize:'0% .16em'},{backgroundSize:'100% .16em'}],520,420);
   later('.news-title',[{opacity:0,translate:'0 30%'},{opacity:1,translate:'0 0'}],320,880);later('.news-line',[{opacity:0},{opacity:1}],320,1120);
   on('.news-next',()=>{if(tooSoon())return;effect('place');fixed=null;draw();});$('.news-next').focus({preventScroll:true});return;
  }
  // A photograph that does not fit lies big on the page and is looked at there before another one can be chosen.
  const big=$('.news-frame > .news-photo');again.ask('news:'+at,{signal:s,pick:'.news-card',look:'.news-frame',name:'고른 사진',seen:()=>big,opened(){big.innerHTML='';}});
  const lay=()=>{$('.news-hint').textContent=lying.hint;big.innerHTML=lying.html;};if(again.resting)lay();
  const choose=card=>{
   if(tooSoon()||again.rests())return;const picked=story.cards.find(c=>c.id===card.dataset.photo);
   if(picked!==right){effect('retry');card.classList.remove('try-again');void card.offsetWidth;card.classList.add('try-again');setPose($('.news-magpie > .sp'),'magpie-puzzled');lying=picked;lay();again.miss('news:'+at);return;}
   from=card.querySelector('.news-photo').getBoundingClientRect();fixed=at;state.news=at+1;save();effect('success');draw();
  };
  on('.news-card',e=>choose(e.currentTarget));
  bindDrag(root,{signal:s,items:'.news-card',zones:'.news-frame',drop:choose});
  root.querySelectorAll('.news-card').forEach((el,i)=>play(el,[{opacity:0,translate:'0 40%'},{opacity:1,translate:'0 0'}],{duration:320,delay:120+i*110,fill:'backwards'},s));
  $('.st-board h2').focus({preventScroll:true}); // not a picture: its ring would point at an answer
 }
 // The front page comes out of the press on the left.
 function printed(){
  show({cls:'news-front',board:'',tray:go('작전실 켜러 가기 →','news-done'),front:reporter('magpie-nod'),
   paper:`<h2 class="news-name">우리의 기후 신문</h2>${STORIES.map((_,i)=>{const s=storyOf(i,state);return `<article class="news-article" style="--i:${i}"><span class="news-photo" aria-hidden="true">${s.cards.find(c=>c.id===s.right).html}</span><h3>${s.title}</h3></article>`;}).join('')}`});
  effect('collect');play(host.querySelector('.news-paper'),[{translate:'-86% 18%',scale:.24,rotate:'-9deg'},{translate:'-86% 18%',scale:.24,rotate:'5deg',offset:.22},{translate:'-50% 0',scale:1.03,rotate:'0deg',offset:.86},{translate:'-50% 0',scale:1,rotate:'0deg'}],{duration:1100,fill:'both'},controller.signal);
  on('.news-done',()=>{if(!tooSoon())onDone();});host.querySelector('.news-done').focus({preventScroll:true});
 }
}
