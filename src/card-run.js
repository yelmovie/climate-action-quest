// Arcade run for 영향 연쇄 분석 (2026-12-22). The answer cards are the activity's own buttons, laid over the top of
// the run; the learner jumps into them in the order things happen. Touching a card presses it, so the chain order,
// hints and save stay in activity-screens-action.js. Tapping a card still works for anyone who skips the run.
import {bindRunInput} from './record-run.js';

// The world is 960 units wide; its height follows the box, so the ground sits 30 units above the bottom edge and
// the cards (laid out in CSS cqw units from the same 960) always hang 80 units above a standing head.
export const CARD_W=960;
const SPEED=4.6,JUMP=-10.4,G=.56,PW=38,PH=50;

/** One physics step on flat ground (frame = 1/60 s). */
export function stepCardRunner(p,input,ground){
 p.vx=input.dir*SPEED;
 if(input.jump&&p.ground>0){p.vy=JUMP;p.ground=0;input.jumped=true;}
 p.vy=Math.min(14,p.vy+G);p.x=Math.max(PW/2,Math.min(CARD_W-PW/2,p.x+p.vx));p.y+=p.vy;p.ground=Math.max(0,p.ground-1);
 if(p.y>=ground){p.y=ground;p.vy=0;p.ground=6;}
 return p;
}
/** Index of the first rect ({x,y,w,h} in world units) the runner's body overlaps, or -1. */
export const cardTouch=(p,rects)=>rects.findIndex(r=>r&&p.x+PW/2>r.x&&p.x-PW/2<r.x+r.w&&p.y>r.y&&p.y-PH<r.y+r.h);

// A card touch redraws the screen and remounts the run; the runner carries on from where it was.
let carry=null,carryAt=0;

export function mountCardRun(host,{background,player,cards,locked=()=>false,touch=()=>{},hop=()=>{}}){
 const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d'),abort=new AbortController(),signal=abort.signal;
 const scale=Math.min(2,globalThis.devicePixelRatio||1);let H=300,size='';
 const fit=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h||size===w+'x'+h)return;size=w+'x'+h;H=Math.max(230,CARD_W*h/w);canvas.width=CARD_W*scale;canvas.height=H*scale;ctx.setTransform(scale,0,0,scale,0,0);if(p.y>H-30||p.ground>0&&p.vy===0)p.y=H-30;};
 const bg=new Image();bg.src=background;const me=new Image();me.src=player;
 const p=carry&&performance.now()-carryAt<600?{...carry}:{x:CARD_W/2,y:H-30,vx:0,vy:0,ground:6,face:1};let frame=0,last=null,stars=[],airTouch=p.ground===0;
 const ctl=bindRunInput(host,canvas,locked,signal);
 // Card rectangles in world units, read from the laid-out buttons (they move only on resize or redraw).
 const rects=()=>{const c=canvas.getBoundingClientRect();if(!c.width)return [];const k=CARD_W/c.width;/* the world is scaled by width only */return [...host.querySelectorAll(cards)].map(el=>{if(el.hidden||el.disabled)return null;const r=el.getBoundingClientRect();return {el,x:(r.left-c.left)*k,y:(r.top-c.top)*k,w:r.width*k,h:r.height*k};});};
 const tick=()=>{
  if(signal.aborted)return;if(!canvas.isConnected){abort.abort();return;}
  frame++;fit();const input=ctl.input();stepCardRunner(p,input,H-30);if(input.jumped){ctl.used();hop();}
  if(p.vx)p.face=Math.sign(p.vx);
  // One card per jump: the run never strings two cards together by itself.
  if(p.ground>0)airTouch=false;
  const list=rects(),i=locked()||airTouch?-1:cardTouch(p,list),hit=i>=0?list[i].el:null;
  if(hit&&hit!==last){last=hit;airTouch=true;for(let k=0;k<10;k++)stars.push({x:p.x,y:p.y-PH,vx:(Math.random()-.5)*5,vy:-1-Math.random()*3,life:30});hit.click();}
  if(!hit)last=null;
  carry={...p};carryAt=performance.now();
  paint();requestAnimationFrame(tick);
 };
 function paint(){
  const G0=H-30;ctx.clearRect(0,0,CARD_W,H);ctx.fillStyle='#9fd3f0';ctx.fillRect(0,0,CARD_W,H);
  if(bg.complete&&bg.naturalWidth){const r=Math.max(CARD_W/bg.naturalWidth,H/bg.naturalHeight);ctx.drawImage(bg,(CARD_W-bg.naturalWidth*r)/2,H-bg.naturalHeight*r,bg.naturalWidth*r,bg.naturalHeight*r);ctx.fillStyle='rgba(240,248,252,.35)';ctx.fillRect(0,0,CARD_W,H);}
  ctx.fillStyle='#c9b48a';ctx.fillRect(0,G0,CARD_W,30);ctx.fillStyle='#e8dcbc';for(let x=10;x<CARD_W;x+=64)ctx.fillRect(x,G0+8,40,8);
  stars=stars.filter(s=>--s.life>0);for(const s of stars){s.x+=s.vx;s.y+=s.vy;ctx.fillStyle=`rgba(255,214,90,${s.life/30})`;ctx.beginPath();ctx.arc(s.x,s.y,4,0,7);ctx.fill();}
  const bob=p.ground>0&&p.vx?Math.abs(Math.sin(frame/5))*3:0;
  ctx.save();ctx.translate(p.x,p.y-bob);ctx.scale(p.face,1);
  if(me.complete&&me.naturalWidth)ctx.drawImage(me,-31,-(PH+22),62,PH+22);else{ctx.fillStyle='#b5713c';ctx.fillRect(-PW/2,-PH,PW,PH);}
  ctx.restore();
 }
 requestAnimationFrame(tick);
 return {destroy(){abort.abort();},player:p};
}
