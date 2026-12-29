/** A child's tap is not always a click. A tablet sends none once the finger has slid about 8px, nor while a palm or the thumb that holds the tablet lies on the glass:
 *  then the button the tap began on is pressed here, when the finger lets go. */
export const SLIDE=14; // so far a finger may slide and has tapped; beyond that it drags
const PALM=130; // shortcut: about the height of a palm print on a 10 inch tablet (22mm), measure it on a real one
let letGoAt=-1e9,tapped=null;
/** The click that follows this let-go at once is not a second answer. */
export const dropClick=e=>{letGoAt=e.timeStamp;};
/** Did the finger that has just let go tap? For the map, which takes the fingers itself. */
export const isTap=e=>e===tapped;
export function bindTaps(doc){
 const down=new Map(),under=({x,y})=>doc.elementFromPoint(x,y)?.closest('button:not(:disabled,.st-held),summary'),side=({x})=>Math.abs(x/doc.documentElement.clientWidth-.5)>.45;
 // Of two touches the one well above the other is the fingertip over its own palm. What has lain at the side for half a second is the thumb that holds the tablet.
 const taps=(a,b)=>!side(a.now)&&(side(b.now)&&a.time-b.time>500||a.now.y<b.now.y-PALM);
 doc.addEventListener('pointerdown',e=>{
  letGoAt=-1e9;if(e.pointerType==='mouse')return;
  if(e.isPrimary)down.forEach((o,id)=>{if(o.type===e.pointerType)down.delete(id);}); // the first touch on the glass: whatever was not seen to let go is gone
  const from={x:e.clientX,y:e.clientY},t={from,now:from,far:0,time:e.timeStamp,type:e.pointerType,el:under(from)};
  for(const o of down.values()){t.two=o.two=true;if(!taps(t,o))t.out=true;if(!taps(o,t))o.out=true;}
  down.set(e.pointerId,t);
 },true);
 doc.addEventListener('pointermove',e=>{const t=down.get(e.pointerId);if(!t)return;t.now={x:e.clientX,y:e.clientY};t.far=Math.max(t.far,Math.hypot(t.now.x-t.from.x,t.now.y-t.from.y));},true);
 for(const type of ['pointerup','pointercancel'])doc.addEventListener(type,e=>{
  const t=down.get(e.pointerId);down.delete(e.pointerId);
  if(type!=='pointerup'||!t)return;
  // A control that handled this release (e.g. attack) owns the gesture. A resting palm must not open a facility.
  if(e.defaultPrevented){dropClick(e);for(const other of down.values())other.out=true;return;}
  if(t.out||t.far>SLIDE||e.timeStamp-t.time>500)return;
  tapped=e;if(!t.el||!t.two&&t.far<8||under(t.from)!==t.el)return;
  dropClick(e);t.el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,detail:1}));
 });
 doc.addEventListener('click',e=>{if(e.isTrusted&&e.detail&&e.timeStamp-letGoAt<350){e.preventDefault();e.stopImmediatePropagation();}},true);
}
