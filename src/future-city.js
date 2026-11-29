// Future-city props on the map: a cleared district gets three things that make it safer and greener.
// A plot whose district is not cleared yet shows a staked, empty building site. The map workbench (map-repair.js)
// may choose a district's three items; its saved layout (mapRepairLayouts) wins over the default set.
// Items 0..2 follow the workbench order: 나무 공원, 빗물 정원, 태양광 지붕.
const NAMES=['tree-park','rain-garden','solar','roof-garden','flood-wall','wind-turbine'];
// Per stage id (5 = 중앙 작전실): [x, y, default item] in map pixels; x,y is where the prop stands.
export const FUTURE_PLOTS=[
 [[540,292,5],[330,352,2],[578,410,0]],
 [[760,274,3],[1005,268,0],[1080,307,2]],
 [[1215,302,1],[1425,330,3],[1365,444,4]],
 [[1060,584,2],[1585,647,3],[1100,724,1]],
 [[588,567,0],[700,527,2],[566,697,1]],
 [[432,580,5],[215,818,4]],
];
const HEIGHT=[78,70,72,70,60,92];
export function loadFutureProps(){return NAMES.map(name=>{const image=new Image();image.decoding='async';image.src=`/assets/future-city/${name}.webp`;return image;});}
const ready=image=>!!(image?.complete&&image.naturalWidth);
// Repaint key: changes when a prop image arrives or a workbench layout is saved.
export function futureKey(images,layouts){return images.filter(ready).length+JSON.stringify(layouts||{});}
export function plotItem(id,slot,layouts){const chosen=layouts?.[id]?.[slot];return Number.isInteger(chosen)&&chosen>=0&&chosen<3?chosen:FUTURE_PLOTS[id][slot][2];}
const clamp01=v=>Math.min(1,Math.max(0,v));
// Overshoot a little, then settle: the prop "grows" out of its plot.
const pop=k=>k>=1?1:1+2.2*(k-1)**3+1.2*(k-1)**2;
export function paintFutureCity(ctx,{images,plot,sparkle,completed,progress=()=>1,layouts={}}){
 FUTURE_PLOTS.forEach((plots,id)=>{
  const amount=completed(id)?progress(id):0;
  plots.forEach(([x,y],slot)=>{
   // The props of a district come up one after another: staked empty plot → gold flash → grown prop.
   const k=clamp01(amount*1.45-slot*.22);
   if(k<1&&ready(plot)){const w=66,h=w*plot.naturalHeight/plot.naturalWidth;ctx.save();ctx.globalAlpha=1-k;ctx.drawImage(plot,x-w/2,y-h*.72,w,h);ctx.restore();}
   const kind=plotItem(id,slot,layouts),image=images[kind];
   if(k<=0||!ready(image))return;
   const s=pop(k),h=HEIGHT[kind]*s,w=h*image.naturalWidth/image.naturalHeight;
   ctx.save();ctx.globalAlpha=Math.min(1,k*2.5);
   if(k<1){const g=ctx.createRadialGradient(x,y-h/2,0,x,y-h/2,h);g.addColorStop(0,'rgba(255,226,140,.7)');g.addColorStop(1,'rgba(255,226,140,0)');ctx.fillStyle=g;ctx.fillRect(x-h,y-h*1.5,h*2,h*2);}
   ctx.drawImage(image,x-w/2,y-h,w,h);
   if(k<1&&ready(sparkle))for(let n=0;n<4;n++){const a=n*1.7+slot,r=h*(.35+.6*k),size=22*Math.sin(k*Math.PI);ctx.globalAlpha=Math.sin(k*Math.PI);ctx.drawImage(sparkle,x+Math.cos(a)*r-size/2,y-h*.55+Math.sin(a)*r*.7-size/2,size,size);}
   ctx.restore();
  });
 });
}
