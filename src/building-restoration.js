// Same map-space compositing contract across the science maps; each facade is traced on its own terrain art.
const facades = [[0, [[110,122],[117,96],[134,78],[136,61],[152,45],[178,42],[194,45],[219,40],[224,56],[205,72],[215,96],[218,127],[202,145],[146,147],[118,137]], [[137,106,9,17],[159,104,9,18],[180,104,9,17]], [176,75,'beam']],
  [1, [[357,99],[364,74],[393,61],[422,49],[445,39],[463,43],[487,58],[509,74],[517,111],[505,129],[476,143],[425,143],[386,132],[359,115]], [[388,101,12,16],[409,107,10,16],[471,98,12,16],[490,103,10,17]], [453,68,'web']],
  [2, [[605,157],[623,132],[643,113],[662,97],[697,96],[725,109],[760,116],[788,127],[813,152],[818,182],[787,206],[749,209],[697,195],[648,185],[619,169]], [[648,150,11,18],[682,142,12,19],[730,148,15,21],[749,156,9,16]], [787,178,'fan']],
  [3, [[587,332],[599,310],[626,290],[652,274],[698,278],[722,302],[740,314],[748,342],[729,373],[682,379],[637,373],[607,356]], [[624,338,13,17],[643,333,9,21],[697,337,13,19]], [712,312,'sprout']],
  [4, [[350,335],[352,309],[361,282],[385,274],[407,249],[445,249],[464,263],[480,280],[503,290],[516,315],[506,350],[475,369],[418,378],[373,367]], [[374,326,13,20],[403,332,14,19],[460,325,11,21],[479,329,11,19]], [436,283,'solar']],
  [5, [[48,327],[51,303],[74,281],[93,268],[121,272],[149,276],[175,289],[198,310],[204,344],[181,374],[140,385],[89,383],[58,358]], [[73,326,15,22],[102,327,13,20],[156,324,12,22],[176,331,11,19]], [131,305,'core']]];
const meeting = [349,190];
const clamp01 = value => Math.min(1, Math.max(0, value));
function halo(ctx,x,y,r,color,opacity) {
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,`rgba(${color},${opacity})`);g.addColorStop(1,`rgba(${color},0)`);
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
}
// A district that is not restored yet loses its colour: the map art itself is redrawn grey and cool inside a
// feathered outline of the building (no hard polygon edge), then fades out as the restoration progresses.
let mask,scratch;
function fade(ctx,art,shape,alpha,sx,sy){
  const xs=shape.map(p=>p[0]*sx),ys=shape.map(p=>p[1]*sy),pad=46;
  const x0=Math.max(0,Math.floor(Math.min(...xs)-pad)),y0=Math.max(0,Math.floor(Math.min(...ys)-pad));
  const w=Math.ceil(Math.max(...xs)+pad)-x0,h=Math.ceil(Math.max(...ys)+pad)-y0;
  mask??=document.createElement('canvas');scratch??=document.createElement('canvas');
  mask.width=scratch.width=w;mask.height=scratch.height=h;
  const m=mask.getContext('2d'),c=scratch.getContext('2d');
  // Only the blurred shadow of the outline lands on the mask: the outline itself is drawn far off canvas.
  m.shadowColor='#000';m.shadowBlur=26;m.shadowOffsetX=10000;m.beginPath();
  shape.forEach(([px,py],i)=>{const x=px*sx-x0-10000,y=py*sy-y0;i?m.lineTo(x,y):m.moveTo(x,y);});m.closePath();m.fill();m.fill();
  c.drawImage(mask,0,0);
  c.globalCompositeOperation='source-in';c.drawImage(art,x0,y0,w,h,0,0,w,h);
  c.globalCompositeOperation='saturation';c.fillStyle='#808080';c.fillRect(0,0,w,h);
  c.globalCompositeOperation='multiply';c.fillStyle='#8f9db4';c.fillRect(0,0,w,h);
  c.globalCompositeOperation='destination-in';c.drawImage(mask,0,0);
  ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(scratch,x0,y0);ctx.restore();
}

// Only a newly recorded clear passed from the activity flow animates. Restored art itself is derived from the save.
export function buildingReveal(reduced, ids=[]) {
  let start;
  return now => {
    start ??= now;
    const eased=clamp01((now-start-120)/1150);
    return id=>!reduced&&ids.includes(id)?1-(1-eased)**3:1;
  };
}
export function paintRestoredBuildings(ctx,{width,height,completed,progress=()=>1,art,burst}) {
  const sx=width/850,sy=height/478;
  let count=0,active=0;
  for(const [id,shape,,[x,y]] of facades){
    const on=completed(id),amount=on?progress(id):0;count+=amount;
    if(amount<1&&art?.naturalWidth)fade(ctx,art,shape,.9*(1-amount),sx,sy);
    if(amount>0){
      const glow=Math.sin(amount*Math.PI);active=Math.max(active,amount<1?glow:0);
      ctx.save();ctx.scale(sx,sy);ctx.globalAlpha=amount;halo(ctx,x,y+14,80,'255,211,114',.2+.3*glow);ctx.restore();
      // A golden ring rolls out from the building while its colour returns.
      if(amount<1&&burst?.naturalWidth){const r=(60+260*amount);ctx.save();ctx.globalAlpha=glow;ctx.drawImage(burst,x*sx-r,y*sy-r*.62,r*2,r*1.24);ctx.restore();}
    }
  }
  // Light gathers in the common square as records accumulate, even when animation is disabled.
  if(count>0){ctx.save();ctx.scale(sx,sy);halo(ctx,meeting[0],meeting[1],count>=facades.length?130:Math.max(1,16*count),'255,222,141',.024*count+active*.14);ctx.restore();}
}
