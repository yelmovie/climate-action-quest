// Arcade run for the 도시 활동 스캐너 (2026-12-22). Four resource boxes hang over the street; the learner reads the
// scene and jumps to knock the box of what that activity uses or protects. Knocking a box presses the activity's own
// resource button, so grading, hints and the save stay in activity-screens-evidence.js.
import {RUN_W,RUN_H,GROUND,VIEW_H,bindRunInput} from './record-run.js';

const SPEED=4.2,JUMP=-10.4,G=.56,PW=38,PH=50;
export const BOX_Y=106,BOX_H=64,BOX_W=196;
export const BOX_X=[22,256,490,724];
export const BLOCK_START={x:471,y:GROUND};

/** One physics step on flat ground; returns the index of a box hit from below, or -1. */
export function stepBlockRunner(p,input){
 p.vx=input.dir*SPEED;
 if(input.jump&&p.ground>0){p.vy=JUMP;p.ground=0;input.jumped=true;}
 p.vy=Math.min(14,p.vy+G);
 p.x=Math.max(PW/2,Math.min(RUN_W-PW/2,p.x+p.vx));
 const oldHead=p.y-PH;p.y+=p.vy;p.ground=Math.max(0,p.ground-1);
 let hit=-1;
 if(p.vy<0){const bottom=BOX_Y+BOX_H,head=p.y-PH;BOX_X.forEach((x,i)=>{if(hit<0&&oldHead>=bottom&&head<bottom&&p.x>x-6&&p.x<x+BOX_W+6){hit=i;p.y=bottom+PH;p.vy=1.5;}});}
 if(p.y>=GROUND){p.y=GROUND;p.vy=0;p.ground=6;}
 return hit;
}

const ICON={
 electricity(ctx,x,y){ctx.beginPath();ctx.moveTo(x+3,y-14);ctx.lineTo(x-7,y+2);ctx.lineTo(x,y+2);ctx.lineTo(x-3,y+14);ctx.lineTo(x+8,y-3);ctx.lineTo(x+1,y-3);ctx.closePath();ctx.fill();},
 'transport-fuel'(ctx,x,y){ctx.beginPath();ctx.moveTo(x,y-14);ctx.quadraticCurveTo(x+11,y,x+9,y+5);ctx.arc(x,y+5,9,0,Math.PI);ctx.quadraticCurveTo(x-11,y,x,y-14);ctx.fill();},
 production(ctx,x,y){ctx.fillRect(x-11,y-6,22,18);ctx.beginPath();ctx.moveTo(x-13,y-6);ctx.lineTo(x-7,y-14);ctx.lineTo(x+7,y-14);ctx.lineTo(x+13,y-6);ctx.closePath();ctx.fill();},
 forest(ctx,x,y){ctx.beginPath();ctx.moveTo(x,y-15);ctx.lineTo(x+12,y+5);ctx.lineTo(x-12,y+5);ctx.closePath();ctx.fill();ctx.fillRect(x-3,y+5,6,8);}
};
const TINT={electricity:'#f2b632','transport-fuel':'#6d8fd6',production:'#d9825b',forest:'#4f9d62'};

/**
 * boxes: [{id,name}] in button order. answer(i) is called once per knock. done() says the scene is solved;
 * then the right box glows and the run stops taking input until the next scene. Returns {destroy, player}.
 */
export function mountBlockRun(host,{background,player,boxes,right=()=>-1,done=()=>false,answer=()=>{},hop=()=>{}}){
 const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d'),abort=new AbortController(),signal=abort.signal;
 const scale=Math.min(2,globalThis.devicePixelRatio||1);canvas.width=RUN_W*scale;canvas.height=VIEW_H*scale;ctx.scale(scale,scale);
 const bg=new Image();bg.src=background;const me=new Image();me.src=player;
 const p={...BLOCK_START,vx:0,vy:0,ground:6,face:1},bump=boxes.map(()=>0),miss=boxes.map(()=>0);let frame=0,spark=[];
 const ctl=bindRunInput(host,canvas,done,signal);
 const tick=()=>{
  if(signal.aborted)return;if(!canvas.isConnected){abort.abort();return;}
  frame++;const input=ctl.input(),hit=stepBlockRunner(p,input);if(input.jumped){ctl.used();hop();}
  if(p.vx)p.face=Math.sign(p.vx);
  if(hit>=0&&!done()){bump[hit]=12;answer(hit);if(done()){for(let k=0;k<14;k++)spark.push({x:BOX_X[hit]+BOX_W/2,y:BOX_Y,vx:(Math.random()-.5)*5,vy:-2-Math.random()*4,life:40});}else miss[hit]=30;}
  paint();requestAnimationFrame(tick);
 };
 function paint(){
  ctx.clearRect(0,0,RUN_W,VIEW_H);ctx.fillStyle='#86c3ec';ctx.fillRect(0,0,RUN_W,VIEW_H);
  if(bg.complete&&bg.naturalWidth){const r=Math.max(RUN_W/bg.naturalWidth,VIEW_H/bg.naturalHeight);ctx.drawImage(bg,(RUN_W-bg.naturalWidth*r)/2,(VIEW_H-bg.naturalHeight*r)/2,bg.naturalWidth*r,bg.naturalHeight*r);ctx.fillStyle='rgba(235,245,250,.45)';ctx.fillRect(0,0,RUN_W,VIEW_H);}
  ctx.save();ctx.translate(0,VIEW_H-RUN_H);
  ctx.fillStyle='rgba(88,92,100,.94)';ctx.fillRect(0,GROUND,RUN_W,RUN_H-GROUND);ctx.fillStyle='#f3efe2';for(let x=20;x<RUN_W;x+=90)ctx.fillRect(x,GROUND+26,46,6);
  const solved=done()?right():-1;
  boxes.forEach((b,i)=>{
   const x=BOX_X[i],y=BOX_Y-(bump[i]>0?Math.sin(bump[i]/12*Math.PI)*12:0)+(miss[i]>0?Math.sin(miss[i])*2:0),on=i===solved,off=miss[i]>0;
   bump[i]=Math.max(0,bump[i]-1);miss[i]=Math.max(0,miss[i]-1);
   if(on){ctx.fillStyle='rgba(255,236,140,.55)';round(x-10,y-10,BOX_W+20,BOX_H+20,16);ctx.fill();}
   ctx.fillStyle=off?'#9aa1a8':TINT[b.id]||'#888';round(x,y,BOX_W,BOX_H,12);ctx.fill();
   ctx.fillStyle='rgba(255,255,255,.9)';round(x+6,y+6,BOX_W-12,BOX_H-12,9);ctx.fill();
   ctx.fillStyle=off?'#9aa1a8':TINT[b.id]||'#888';ICON[b.id]?.(ctx,x+24,y+BOX_H/2);
   ctx.fillStyle='#2d3a4a';ctx.font='800 23px "NanumSquareNeo",system-ui,sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(b.name,x+44,y+BOX_H/2+1,BOX_W-52);ctx.textBaseline='alphabetic';
  });
  spark=spark.filter(s=>--s.life>0);for(const s of spark){s.x+=s.vx;s.y+=s.vy;s.vy+=.18;ctx.fillStyle=`rgba(120,200,110,${s.life/40})`;ctx.beginPath();ctx.ellipse(s.x,s.y,6,3,s.life/6,0,7);ctx.fill();}
  const bob=p.ground>0&&p.vx?Math.abs(Math.sin(frame/5))*3:0;
  ctx.save();ctx.translate(p.x,p.y-bob);ctx.scale(p.face,1);
  if(me.complete&&me.naturalWidth)ctx.drawImage(me,-31,-(PH+22),62,PH+22);else{ctx.fillStyle='#b5713c';ctx.fillRect(-PW/2,-PH,PW,PH);}
  ctx.restore();ctx.restore();
 }
 function round(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
 requestAnimationFrame(tick);
 return {destroy(){abort.abort();},player:p};
}
