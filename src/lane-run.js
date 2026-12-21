// Lane runs (2026-12-22, round 4). Activity 7 (오늘의 기후 선택) is a three-way road: each lane ends at one of the
// day's choices, and running to the end of a lane presses that choice. Activity 8 (선택 비교) is a two-lane race:
// lane A and lane B carry one hurdle for every step of the choice's 기후 부담 and 사용 자원 bars, so the wasteful
// choice is literally the harder road. Reaching a finish presses the activity's own button or card, so the answer,
// hints and save stay in activity-screens-action.js; tapping those still works without running.
import {bindRunInput} from './record-run.js';

export const LANE_W=960,BLOCK_W=44,BLOCK_H=34;
const SPEED=4.6,JUMP=-10.4,G=.56,PW=38,PH=50,FINISH=LANE_W-72;

export const laneControls=jump=>`<div class="run-controls lane-controls"><div class="run-pad run-move"><button type="button" class="run-key" data-run-direction="left" aria-label="왼쪽으로"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M7 1 2 5 7 9z"/></svg></button><button type="button" class="run-key" data-run-direction="right" aria-label="오른쪽으로"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1 8 5 3 9z"/></svg></button></div><div class="run-pad run-act"><button type="button" class="run-key" data-run-lane="-1" aria-label="위 길로"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 7 5 2 9 7z"/></svg></button><button type="button" class="run-key" data-run-lane="1" aria-label="아래 길로"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 3 5 8 9 3z"/></svg></button>${jump?'<button type="button" class="run-key run-jump" data-run-jump aria-label="점프">점프</button>':''}</div></div>`;

/** Hurdles for one lane: one smoke cloud per 기후 부담 step and one crate per 사용 자원 step, spread evenly. */
export function laneHurdles([burden,,resource],from=230,to=780){
 const kinds=[];for(let i=0;i<Math.max(burden,resource);i++){if(i<burden)kinds.push('smoke');if(i<resource)kinds.push('crate');}
 return kinds.map((kind,i)=>({kind,x:Math.round(kinds.length===1?(from+to)/2:from+(to-from-BLOCK_W)*i/(kinds.length-1))}));
}

/** One physics step in a lane (frame = 1/60 s). p.h is the height above the lane floor (negative = up). */
export function stepLaneRunner(p,input,blocks=[]){
 p.vx=input.dir*SPEED;
 if(input.jump&&p.ground>0){p.vy=JUMP;p.ground=0;input.jumped=true;}
 p.vy=Math.min(14,p.vy+G);
 const old=p.h,over=b=>p.x+PW/2>b.x&&p.x-PW/2<b.x+BLOCK_W;p.x=Math.max(PW/2,Math.min(LANE_W-PW/2,p.x+p.vx));
 // Hurdles are solid: from below their top the runner stops at the side and has to jump.
 for(const b of blocks)if(old>-BLOCK_H+1&&over(b))p.x=(p.vx?p.vx>0:p.x<b.x+BLOCK_W/2)?b.x-PW/2:b.x+BLOCK_W+PW/2;
 p.h+=p.vy;p.ground=Math.max(0,p.ground-1);
 if(p.vy>=0){if(p.h>=0){p.h=0;p.vy=0;p.ground=6;}for(const b of blocks)if(over(b)&&old<=-BLOCK_H+.01&&p.h>=-BLOCK_H){p.h=-BLOCK_H;p.vy=0;p.ground=6;}}
 return p;
}
export const laneFinished=(p,goal)=>p.x+PW/2>=goal;

/** targets: element per lane (top to bottom). A target inside .run-view is the lane's finish sign; otherwise a flag is drawn. */
export function mountLaneRun(host,{targets,blocks=[],labels=[],start=0,background,player,locked=()=>false,hop=()=>{},lane:laneSound=()=>{}}){
 const canvas=host.querySelector('canvas'),view=host.querySelector('.run-view'),ctx=canvas.getContext('2d'),abort=new AbortController(),signal=abort.signal;
 const n=targets().length||1,scale=Math.min(2,globalThis.devicePixelRatio||1);let H=300,size='';
 const fit=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h||size===w+'x'+h)return;size=w+'x'+h;H=Math.max(160,LANE_W*h/w);canvas.width=LANE_W*scale;canvas.height=H*scale;ctx.setTransform(scale,0,0,scale,0,0);};
 const bg=new Image();bg.src=background;const me=new Image();me.src=player;
 const p={x:48,h:0,vx:0,vy:0,ground:6,face:1,lane:Math.min(n-1,start),vis:Math.min(n-1,start)};let frame=0,fired=false,stars=[];
 const floor=i=>(i+1)*H/n-12;
 const ctl=bindRunInput(host,canvas,locked,signal,{upJumps:false});
 const move=d=>{if(locked()||p.h!==0)return;const next=Math.max(0,Math.min(n-1,p.lane+d));if(next!==p.lane){p.lane=next;laneSound();}};
 host.addEventListener('click',e=>{const b=e.target.closest('[data-run-lane]');if(b)move(+b.dataset.runLane);},{signal});
 canvas.addEventListener('pointerdown',e=>{const r=canvas.getBoundingClientRect();if(!r.height||locked()||p.h!==0)return;const i=Math.floor((e.clientY-r.top)/r.height*n);if(i>=0&&i<n&&i!==p.lane){p.lane=i;laneSound();}},{signal});
 document.addEventListener('keydown',e=>{if(!canvas.isConnected||e.target.closest?.('input,select,textarea,button'))return;if(e.key==='ArrowUp'||e.key==='ArrowDown'||e.code==='KeyW'||e.code==='KeyS'){e.preventDefault();if(!e.repeat)move(e.key==='ArrowUp'||e.code==='KeyW'?-1:1);}},{signal});
 const goal=i=>{const el=targets()[i];if(el&&view.contains(el)&&!el.hidden){const c=canvas.getBoundingClientRect(),r=el.getBoundingClientRect();if(c.width)return (r.left-c.left)*LANE_W/c.width;}return FINISH;};
 const tick=()=>{
  if(signal.aborted)return;if(!canvas.isConnected){abort.abort();return;}
  frame++;fit();const input=ctl.input();stepLaneRunner(p,input,blocks[p.lane]||[]);if(input.jumped){ctl.used();hop();}
  if(p.vx)p.face=Math.sign(p.vx);p.vis+=(p.lane-p.vis)*.25;
  const g=goal(p.lane);
  if(!locked()&&!fired&&laneFinished(p,g)){fired=true;for(let k=0;k<12;k++)stars.push({x:p.x,y:floor(p.lane)-PH,vx:(Math.random()-.5)*5,vy:-1-Math.random()*3,life:30});targets()[p.lane]?.click();}
  if(p.x+PW/2<g-60)fired=false;
  paint();requestAnimationFrame(tick);
 };
 function paint(){
  ctx.clearRect(0,0,LANE_W,H);ctx.fillStyle='#9fd3f0';ctx.fillRect(0,0,LANE_W,H);
  if(bg.complete&&bg.naturalWidth){const r=Math.max(LANE_W/bg.naturalWidth,H/bg.naturalHeight);ctx.drawImage(bg,(LANE_W-bg.naturalWidth*r)/2,H-bg.naturalHeight*r,bg.naturalWidth*r,bg.naturalHeight*r);ctx.fillStyle='rgba(240,248,252,.45)';ctx.fillRect(0,0,LANE_W,H);}
  const lh=H/n;
  for(let i=0;i<n;i++){
   const top=i*lh+lh*.42,y0=floor(i);
   // The road forks from one start: each lane's left end narrows into the shared start post.
   ctx.fillStyle=i===p.lane?'#d9c494':'#c9b48a';ctx.beginPath();ctx.moveTo(0,H/2-14);ctx.lineTo(110,top);ctx.lineTo(LANE_W,top);ctx.lineTo(LANE_W,y0+10);ctx.lineTo(110,y0+10);ctx.lineTo(0,H/2+14);ctx.closePath();ctx.fill();
   ctx.fillStyle='rgba(255,255,255,.55)';for(let x=140;x<LANE_W-20;x+=70)ctx.fillRect(x,y0+2,36,4);
   if(labels[i]){ctx.fillStyle='rgba(45,58,74,.85)';ctx.beginPath();ctx.arc(128,top+(y0+10-top)/2,17,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.font='800 20px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(labels[i],128,top+(y0+10-top)/2+1);}
   for(const b of blocks[i]||[]){
    if(b.kind==='smoke'){ctx.fillStyle='rgba(110,116,124,.92)';for(const [dx,dy,r] of [[10,-10,12],[24,-20,14],[36,-10,11],[22,-6,12]]){ctx.beginPath();ctx.arc(b.x+dx,y0+dy,r,0,7);ctx.fill();}}
    else{ctx.fillStyle='#a8743e';ctx.fillRect(b.x,y0-BLOCK_H,BLOCK_W,BLOCK_H);ctx.strokeStyle='#6d4824';ctx.lineWidth=3;ctx.strokeRect(b.x+1.5,y0-BLOCK_H+1.5,BLOCK_W-3,BLOCK_H-3);ctx.beginPath();ctx.moveTo(b.x+4,y0-BLOCK_H+4);ctx.lineTo(b.x+BLOCK_W-4,y0-4);ctx.moveTo(b.x+BLOCK_W-4,y0-BLOCK_H+4);ctx.lineTo(b.x+4,y0-4);ctx.stroke();}
   }
   const el=targets()[i];if(!(el&&view.contains(el))){const fx=FINISH+20;ctx.fillStyle='#4a3a2a';ctx.fillRect(fx,y0-70,5,70);for(let r=0;r<3;r++)for(let c=0;c<4;c++){ctx.fillStyle=(r+c)%2?'#fff':'#2d3a4a';ctx.fillRect(fx+5+c*10,y0-70+r*10,10,10);}}
  }
  stars=stars.filter(s=>--s.life>0);for(const s of stars){s.x+=s.vx;s.y+=s.vy;ctx.fillStyle=`rgba(255,214,90,${s.life/30})`;ctx.beginPath();ctx.arc(s.x,s.y,4,0,7);ctx.fill();}
  // Nearer (lower) lanes draw the runner a little larger: a cheap depth cue for the fork.
  const depth=n>1?.82+.18*p.vis/(n-1):1,y=(p.vis+1)*H/n-12+p.h,bob=p.ground>0&&p.vx?Math.abs(Math.sin(frame/5))*3:0;
  ctx.save();ctx.translate(p.x,y-bob);ctx.scale(p.face*depth,depth);
  if(me.complete&&me.naturalWidth)ctx.drawImage(me,-31,-(PH+22),62,PH+22);else{ctx.fillStyle='#b5713c';ctx.fillRect(-PW/2,-PH,PW,PH);}
  ctx.restore();
 }
 requestAnimationFrame(tick);
 return {destroy(){abort.abort();},player:p};
}
