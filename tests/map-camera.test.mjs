import test from 'node:test';
import assert from 'node:assert/strict';
import {createMapCamera,bindMapCameraPointer} from '../src/map-camera.js';
import {bindTaps} from '../src/tap.js';
const player={x:840,y:470},bounds={width:1672,height:941},size=[1280,800];
const see=(c,p)=>({x:c.x+p.x*c.scale,y:c.y+p.y*c.scale});
const close=(a,b)=>assert.ok(Math.abs(a-b)<.05,`${a} versus ${b}`);
const same=(a,b)=>{close(a.x,b.x);close(a.y,b.y);};

test('overview fits the map; hand framing and magnification survive overview and a viewport resize',()=>{
 const c=createMapCamera(bounds);c.resize(...size,player);
 assert.ok(c.scale*bounds.width>size[0]&&c.scale*bounds.height>size[1]);
 const point={x:665,y:412};
 c.zoomAt(c.scale*1.4,point,{x:640,y:400},player);
 const center=c.world({x:640,y:400}),zoom=c.scale/Math.max(1280/1672,800/941);
 c.overview(player);
 assert.equal(c.mode,'overview');
 assert.ok(c.scale*bounds.width<=size[0]+.001&&c.scale*bounds.height<=size[1]+.001);
 c.resize(1050,760,player);
 c.overview(player);
 assert.equal(c.mode,'hand');same(c.world({x:525,y:380}),center);
 close(c.scale/Math.max(1050/1672,760/941),zoom);
 c.overview(player);c.follow(player);assert.equal(c.mode,'follow');
});

test('zoom holds the centered point between fingers and hand movement is immediate',()=>{
 const c=createMapCamera(bounds);c.resize(...size,player);
 const anchor={x:575,y:359},target={x:595,y:371},point=c.world(anchor);
 c.zoomAt(c.scale*1.4,point,target,player);
 same(see(c,point),target);
 const old={x:c.x,y:c.y};
 c.pan(old,26,-16,player);same(c,{x:old.x+26,y:old.y-16});
});

test('follow easing is frame-rate independent and reduced motion snaps immediately',()=>{
 const a=createMapCamera(bounds);const b=createMapCamera(bounds);const c=createMapCamera({...bounds,reduced:()=>true});
 for(const x of [a,b,c])x.resize(...size,player);
 const goal={x:956,y:530},start=a.x;
 a.update(goal,.04);b.update(goal,.02);b.update(goal,.02);c.update(goal,.001);
 same(a,b);assert.ok(a.x<start&&a.x>c.x);
 a.update(goal,3);same(a,c);
});

// 2026-12-26: a tap that slid 8px, or any tap while a palm lay on the map, switched the hand mode on, and from then on no tap made the hero walk.
// As little of a page as the map needs: an event goes down from the window to what it meets and up again.
test('a tap walks or opens a place, also when it slides up to 14px or a palm lies on the map; a longer way moves the map',()=>{
 const spot=more=>{const heard=[];return {heard,addEventListener:(type,fn,o)=>heard.push({type,fn,down:o===true||!!o?.capture}),closest:()=>null,...more};};
 const page={window:spot(),document:spot({documentElement:{clientWidth:1280},elementFromPoint:x=>x===700?place:ground}),Node:Object,MouseEvent:class{constructor(type,o){Object.assign(this,o);}}},kept=Object.keys(page).map(k=>[k,globalThis[k]]);Object.assign(globalThis,page);
 const stop=new AbortController(),taken=new Set();let clock=0,asked=false,opened=0,shown;
 const send=(target,type,o)=>{let on=true;const path=[page.window,page.document,...target===page.window?[]:[surface,target]],halt=()=>{on=false;},e={type,target,timeStamp:clock,preventDefault(){},stopPropagation:halt,stopImmediatePropagation:halt,...o};
  for(const down of [true,false])for(const n of down?path:path.toReversed())for(const l of [...n.heard])if(on&&l.type===type&&l.down===down)l.fn(e);return on;};
 const surface=spot({contains:()=>true,classList:{add(){},remove(){}},setPointerCapture:id=>taken.add(id),getBoundingClientRect:()=>({left:0,top:0}),clientHeight:800}),ground=spot(),place=spot({closest:q=>q.startsWith('button')?place:null,dispatchEvent:e=>send(place,'click',{detail:e.detail,isTrusted:false})});
 place.addEventListener('click',()=>opened++);
 try{
  const camera=createMapCamera(bounds),walks=[];camera.resize(...size,player);bindTaps(page.document);
  bindMapCameraPointer(surface,{camera,player:()=>player,blocked:()=>asked,onStart(){},onMove(){shown=camera.mode;},onTap:e=>e.target.closest('button')||walks.push(e.clientX),signal:stop.signal});
  const finger=(pointerId,isPrimary=true,pointerType='touch')=>(type,clientX,clientY,target=ground)=>{if(taken.delete(pointerId)&&pointerType==='touch')send(ground,'lostpointercapture',{pointerId});return send(target,'pointer'+type,{pointerId,isPrimary,pointerType,button:0,clientX,clientY});},hand=finger(1),second=finger(2,false),seen=()=>[walks.splice(0).length,opened,opened=0].slice(0,2);
  const slide=(dx,target=ground,hold=90,by=hand)=>{const x=target===place?700:640;by('down',x,300,target);by('move',x+dx,300,target);clock+=hold;by('up',x+dx,300,target);return seen();};
  for(const dx of [0,8,-14])assert.deepEqual(slide(dx),[1,0]);assert.equal(camera.mode,'follow');
  assert.deepEqual([slide(5,place),slide(10,place),slide(10,place,900),slide(10,place,90,finger(9,true,'mouse'))],[[0,0],[0,1],[0,0],[0,0]],'the browser sends the click of the first and of a mouse');
  assert.deepEqual([slide(0,ground,90,finger(9,true,'mouse')),slide(0,ground,900)],[[1,0],[1,0]],'a mouse and a slow finger walk too');
  // What a touch met holds it until the map takes it: the browser says so before the next event, and the finger is still there.
  const from=camera.x;hand('down',640,300);for(let x=620;x>=560;x-=20)hand('move',x,300);assert.equal(Math.round(camera.x-from),-80,'the map goes as far as the finger');hand('up',560,300);assert.deepEqual(seen(),[0,0]);camera.follow(player);clock+=600;
  // A palm lies on the map: the finger above it walks and opens, the palm that leaves does nothing, and the hand mode stays off.
  hand('down',640,700);for(const [target,x,want] of [[ground,500,[1,0]],[place,700,[0,1]],[ground,500,[1,0]]]){second('down',x,300,target);hand('move',642,701);second('move',x+3,300,target);clock+=90;second('up',x+3,300,target);assert.deepEqual(seen(),want);}
  hand('up',642,701);assert.deepEqual([seen(),camera.mode],[[0,0],'follow']);
  // A palm slides, and it moves the map: the finger that taps then takes the map back to the hero. Unless the hand mode was on before.
  const slid=(...more)=>{hand('down',640,700);for(const by of more)by('down',760,720);for(let x=650;x<=680;x+=10)hand('move',x,700);clock+=700;};
  for(const [target,x,want] of [[ground,500,[1,0]],[place,700,[0,1]]]){slid();assert.equal(camera.mode,'hand');for(let i=0;i<2;i++){finger(3,false)('down',x,300,target);hand('move',684,700);finger(3,false)('up',x,300,target);assert.deepEqual([seen(),camera.mode,shown],[want,'follow','follow']);}hand('move',690,700);hand('up',690,700);assert.deepEqual([seen(),camera.mode],[[0,0],'follow']);}
  camera.hand(player);slid();second('down',700,300,place);second('up',700,300,place);hand('up',680,700);assert.deepEqual([seen(),camera.mode],[[0,1],'hand']);camera.follow(player);
  // The palm touches the glass in two places: the finger is the third touch.
  hand('down',640,700);second('down',740,720);for(const [target,x,want] of [[ground,500,[1,0]],[place,700,[0,1]]]){finger(3,false)('down',x,300,target);finger(3,false)('up',x,300,target);assert.deepEqual([seen(),camera.mode],[want,'follow']);}second('up',740,720);hand('up',640,700);assert.deepEqual(seen(),[0,0]);
  hand('down',500,300);second('down',560,310);second('up',560,310);hand('up',500,300);assert.deepEqual([seen(),camera.mode],[[0,0],'follow'],'two fingertips at once mean nothing');
  // Two fingers that spread do enlarge the map, and what lies under them is not opened.
  const before=camera.scale;hand('down',700,300,place);second('down',700,600);second('move',700,640);hand('move',700,290,place);hand('up',700,290,place);second('up',700,640);assert.deepEqual([seen(),camera.mode,camera.scale>before*1.1],[[0,0],'hand',true]);
  camera.follow(player);const near=camera.scale;hand('down',600,300);second('down',700,300);hand('move',590,300);second('move',710,300);assert.ok(camera.scale>near*1.1,'both spread alike: the middle stays where it was');hand('up',590,300);second('up',710,300);assert.deepEqual(seen(),[0,0]);
  camera.follow(player);hand('down',600,300);second('down',700,300);hand('move',580,300);const half=camera.scale;finger(3,false)('down',640,600);finger(3,false)('up',640,600);second('move',740,300);assert.ok(camera.scale>half*1.1,'a palm that brushes the map does not end it');hand('up',580,300);second('move',800,300);second('up',800,300);assert.deepEqual(seen(),[0,0]);
  camera.follow(player);hand('down',600,300);second('down',700,300);for(let d=10;d<=40;d+=10){hand('move',600+d,300);second('move',700+d,300);}hand('up',640,300);second('up',740,300);assert.deepEqual([seen(),camera.mode],[[0,0],'hand'],'two fingers side by side move the map');
  // The browser may send a click where the map was let go; a tablet sends none, and the next one is a press of its own: the first answer in a question that opened meanwhile.
  const click=(wait,o)=>{clock+=wait;return send(place,'click',{isTrusted:true,detail:1,...o});};
  assert.deepEqual(slide(40),[0,0]);assert.equal(click(5),false);slide(40);assert.equal(click(600),true);
  seen();camera.follow(player);hand('down',500,300);asked=true;hand('up',500,300);assert.deepEqual(seen(),[0,0],'a question has opened meanwhile');asked=false;clock+=600;
  hand('down',640,300);hand('move',680,300);asked=true;assert.equal(click(600,{isTrusted:false}),true,'the palm that moved the map still lies there');
 }finally{stop.abort();for(const [k,v] of kept)if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
});
