// Arcade run for the 증거 판독실 (2026-12-22). The learner carries one record and runs it to a gate:
// the low 날씨 문 (a day or a few days) or the 기후 탑 that is reached only by climbing the stacked year steps.
// The run decides nothing: touching a gate presses the activity's own answer button, so grading, hints and the save stay in activity-screens-evidence.js.
import {bindDirectionPad,mapKeyDirection} from './map-controls.js';

// Touch pad under each run canvas: hold an arrow to move, tap 점프 (both at once works).
export const RUN_CONTROLS='<div class="run-controls"><div class="run-pad run-move"><button type="button" class="run-key" data-run-direction="left" aria-label="왼쪽으로"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M7 1 2 5 7 9z"/></svg></button><button type="button" class="run-key" data-run-direction="right" aria-label="오른쪽으로"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1 8 5 3 9z"/></svg></button></div><div class="run-pad run-act"><button type="button" class="run-key run-jump" data-run-jump aria-label="점프">점프</button></div></div>';

export const RUN_W=960,RUN_H=360,GROUND=300,VIEW_H=440;
// Year steps climb to the tower; each is one "해". Heights stay within one jump (max rise about 80).
export const RUN_STEPS=[{x:540,y:262,w:84},{x:624,y:222,w:84},{x:708,y:182,w:84},{x:792,y:142,w:84}];
export const RUN_GATES=[{answer:1,x:26,y:GROUND-92,w:64,h:92},{answer:0,x:884,y:142-96,w:62,h:96}];
export const RUN_START={x:430,y:GROUND};
const SPEED=4.2,JUMP=-10.4,G=.56,PW=38,PH=50;

/** One pure physics step (frame = 1/60 s). Exported for the self-check in tests. */
export function stepRunner(p,input){
 p.vx=input.dir*SPEED;
 if(input.jump&&p.ground>0){p.vy=JUMP;p.ground=0;input.jumped=true;}
 p.vy=Math.min(14,p.vy+G);
 const oldBottom=p.y,blocks=[...RUN_STEPS,{x:876,y:142,w:84}];p.x=Math.max(PW/2,Math.min(RUN_W-PW/2,p.x+p.vx));
 // Steps are solid blocks: from below their top the runner is stopped at the side and has to jump.
 for(const f of blocks)if(oldBottom>f.y+1&&p.x+PW/2>f.x&&p.x-PW/2<f.x+f.w)p.x=p.vx>0?f.x-PW/2:f.x+f.w+PW/2;
 p.y+=p.vy;p.ground=Math.max(0,p.ground-1);
 const floors=[{x:0,y:GROUND,w:RUN_W},...blocks];
 if(p.vy>=0)for(const f of floors){if(p.x+PW/2>f.x&&p.x-PW/2<f.x+f.w&&oldBottom<=f.y+.01&&p.y>=f.y){p.y=f.y;p.vy=0;p.ground=6;}}
 return p;
}
export const gateHit=p=>RUN_GATES.find(g=>p.x+PW/2>g.x&&p.x-PW/2<g.x+g.w&&p.y>g.y+10&&p.y-PH<g.y+g.h);

/** Touch pad (hold), jump button and keyboard (arrows, Space) for any run canvas in host. Shared with block-run.js. */
export function bindRunInput(host,canvas,locked,signal,{upJumps=true}={}){
 let pad=null,jumpAt=-1;const keys=new Map();
 bindDirectionPad(host,'[data-run-direction]',b=>b.dataset.runDirection,{signal,blocked:locked,press:d=>{pad=d;},release:()=>{pad=null;},tap:d=>{pad=d;setTimeout(()=>{if(pad===d)pad=null;},300);}});
 host.addEventListener('pointerdown',e=>{if(e.target.closest('[data-run-jump]')&&!locked()){e.preventDefault();jumpAt=performance.now();}},{signal});
 host.addEventListener('click',e=>{if(e.detail===0&&e.target.closest('[data-run-jump]'))jumpAt=performance.now();},{signal});
 document.addEventListener('keydown',e=>{if(locked()||!canvas.isConnected||e.target.closest?.('input,select,textarea'))return;const d=mapKeyDirection(e);if(d==='left'||d==='right'){e.preventDefault();keys.set(e.code||e.key,d);}else if((e.code==='Space'||d==='up'&&upJumps)&&!e.target.closest?.('button')){e.preventDefault();if(!e.repeat)jumpAt=performance.now();}},{signal});
 document.addEventListener('keyup',e=>keys.delete(e.code||e.key),{signal});
 const dir=()=>{let x=0;for(const d of new Set([...keys.values(),pad].filter(Boolean)))x+=d==='left'?-1:d==='right'?1:0;return Math.sign(x);};
 return {input:()=>({dir:locked()?0:dir(),jump:!locked()&&jumpAt>=0&&performance.now()-jumpAt<160}),used(){jumpAt=-1;}};
}

/** Mounts the run into host. answer(i) is called once per gate touch; locked() stops input after a right answer. */
export function mountRecordRun(host,{background,player,card,at=null,locked=()=>false,answer=()=>{},hop=()=>{}}){
 const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d'),abort=new AbortController(),signal=abort.signal;
 const scale=Math.min(2,globalThis.devicePixelRatio||1);canvas.width=RUN_W*scale;canvas.height=VIEW_H*scale;ctx.scale(scale,scale);
 const bg=new Image();bg.src=background;const me=new Image();me.src=player;
 const p={x:(at||RUN_START).x,y:(at||RUN_START).y,vx:0,vy:0,ground:6,face:1};let touched=null,frame=0,dust=[];
 const ctl=bindRunInput(host,canvas,locked,signal);
 const tick=()=>{
  if(signal.aborted)return;if(!canvas.isConnected){abort.abort();return;}
  frame++;const input=ctl.input();
  const wasGround=p.ground>0;stepRunner(p,input);if(input.jumped){ctl.used();hop();}
  if(p.vx)p.face=Math.sign(p.vx);
  if(!wasGround&&p.ground>0||p.ground>0&&p.vx&&frame%9===0)dust.push({x:p.x-p.face*14,y:p.y,life:18});
  const gate=locked()?null:gateHit(p);
  if(gate&&touched!==gate){touched=gate;answer(gate.answer);}
  if(!gate)touched=null;
  paint();requestAnimationFrame(tick);
 };
 function paint(){
  ctx.clearRect(0,0,RUN_W,VIEW_H);
  if(bg.complete&&bg.naturalWidth){const r=Math.max(RUN_W/bg.naturalWidth,VIEW_H/bg.naturalHeight);ctx.fillStyle='#86c3ec';ctx.fillRect(0,0,RUN_W,VIEW_H);ctx.drawImage(bg,(RUN_W-bg.naturalWidth*r)/2,VIEW_H-60-bg.naturalHeight*r*.8,bg.naturalWidth*r,bg.naturalHeight*r);}else{ctx.fillStyle='#cfe6f3';ctx.fillRect(0,0,RUN_W,VIEW_H);}
  // The world is drawn in RUN_H coordinates; the extra sky above gives the labels room.
  ctx.save();ctx.translate(0,VIEW_H-RUN_H);
  ctx.fillStyle='rgba(73,112,64,.92)';ctx.fillRect(0,GROUND,RUN_W,RUN_H-GROUND);ctx.fillStyle='#8cc069';ctx.fillRect(0,GROUND,RUN_W,7);
  // Weather door: a single day, so it stands on the ground.
  const door=RUN_GATES[0],tower=RUN_GATES[1],t=frame/60;
  ctx.save();ctx.translate(door.x+door.w/2,door.y+door.h/2+Math.sin(t*2)*2);
  cloud(0,-door.h/2+6,'#ffffff');ctx.fillStyle='#5aa2d8';round(-door.w/2+8,-door.h/2+16,door.w-16,door.h-16,12);ctx.fill();
  ctx.fillStyle='#ffd55a';ctx.beginPath();ctx.arc(0,-4,11,0,7);ctx.fill();ctx.restore();
  label('날씨 문',door.x+door.w/2,door.y-14,'하루·며칠');
  // Year steps: stacked years lead up to the climate tower.
  RUN_STEPS.forEach((s,i)=>{ctx.fillStyle=['#c98b4f','#b77a43','#a56b3a','#935d32'][i];round(s.x,s.y,s.w,GROUND-s.y,6);ctx.fill();ctx.fillStyle='#fff3dc';round(s.x+6,s.y+6,s.w-12,22,4);ctx.fill();ctx.fillStyle='#6b4222';ctx.font='700 16px "NanumSquareNeo",system-ui,sans-serif';ctx.textAlign='center';ctx.fillText(`${i+1}번째 해`,s.x+s.w/2,s.y+23);});
  ctx.fillStyle='#7a4c2a';round(876,142,84,GROUND-142,6);ctx.fill();
  ctx.fillStyle='#3f7a5a';round(tower.x,tower.y,tower.w,tower.h,10);ctx.fill();ctx.fillStyle='#bfe8c9';round(tower.x+10,tower.y+14,tower.w-20,tower.h-24,8);ctx.fill();
  ctx.strokeStyle='#3f7a5a';ctx.lineWidth=3;for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(tower.x+16,tower.y+30+i*18);ctx.lineTo(tower.x+tower.w-16,tower.y+30+i*18);ctx.stroke();}
  label('기후 탑',tower.x+tower.w/2-10,tower.y-14,'여러 해');
  dust=dust.filter(d=>--d.life>0);for(const d of dust){ctx.fillStyle=`rgba(255,250,235,${d.life/18})`;ctx.beginPath();ctx.arc(d.x,d.y-4,6-d.life/4,0,7);ctx.fill();}
  // The learner, carrying the record overhead.
  const squash=p.ground>0?1:1.06,bob=p.ground>0&&p.vx?Math.abs(Math.sin(frame/5))*3:0;
  ctx.save();ctx.translate(p.x,p.y-bob);ctx.scale(p.face,1);
  if(me.complete&&me.naturalWidth)ctx.drawImage(me,-31,-(PH+22)*squash,62,(PH+22)*squash);else{ctx.fillStyle='#b5713c';ctx.fillRect(-PW/2,-PH,PW,PH);}
  ctx.restore();
  ctx.fillStyle='#fffdf6';ctx.strokeStyle='#5b4a33';ctx.lineWidth=2;round(p.x-22,p.y-PH-52-bob,44,26,5);ctx.fill();ctx.stroke();
  ctx.fillStyle=card.climate===undefined?'#999':'#5b4a33';[4,7,5,9].forEach((h,i)=>ctx.fillRect(p.x-15+i*8,p.y-PH-30-bob-h,5,h));
  ctx.restore();
 }
 function round(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
 function cloud(x,y,c){ctx.fillStyle=c;for(const [dx,dy,r] of [[-18,4,14],[0,-4,18],[18,4,14]]){ctx.beginPath();ctx.arc(x+dx,y+dy,r,0,7);ctx.fill();}}
 function label(text,x,y,sub){ctx.textAlign='center';ctx.font='700 22px "NanumSquareNeo",system-ui,sans-serif';ctx.lineWidth=5;ctx.strokeStyle='rgba(255,255,255,.92)';ctx.strokeText(text,x,y-18);ctx.fillStyle='#2d3a4a';ctx.fillText(text,x,y-18);ctx.font='700 17px "NanumSquareNeo",system-ui,sans-serif';ctx.strokeText(sub,x,y+2);ctx.fillStyle='#4b5b6b';ctx.fillText(sub,x,y+2);}
 requestAnimationFrame(tick);
 return {destroy(){abort.abort();},player:p};
}
