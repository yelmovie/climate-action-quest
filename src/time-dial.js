/** Clock dial drawn over the time range input (2026-12-11). The input stays the real control: keyboard keys,
 *  autoplay and the saved record all go through its value and its input/change events. The dial draws that value
 *  as a clock and turns a finger circling the face into it. Presentation only: the period names stay in the chart legend. */
const ticks=Array.from({length:12},(_,i)=>`<line class="td-tick${i%3?'':' td-quarter'}" y1="-47" y2="${i%3?-42:-39}" transform="rotate(${i*30})"/>`).join('');
const SWEEP=2*Math.PI*24;
const clamp=v=>Math.max(0,Math.min(100,v));

export function mountTimeDial(input,{effect=()=>{}}={}){
  const holder=input.parentElement;
  if(!holder||holder.querySelector('.time-dial'))return;
  const dial=document.createElement('span');dial.className='time-dial';
  dial.innerHTML=`<svg viewBox="-64 -72 128 136" aria-hidden="true" focusable="false"><rect class="td-crown" x="-9" y="-72" width="18" height="12" rx="4"/><circle class="td-bezel" r="58"/><circle class="td-face" r="50"/><circle class="td-sweep" r="24" transform="rotate(-90)"/>${ticks}<path class="td-hint" d="M9-53.4A54 54 0 0 1 53.4-9"/><path class="td-hint td-hint-head" d="m46-17 7.4 8 5-9.6"/><line class="td-hour" y2="-25"/><g class="td-hand"><line y2="-37"/><circle class="td-knob" cy="-37" r="8"/></g><circle class="td-cap" r="4.5"/></svg>`;
  [...holder.childNodes].forEach(node=>{if(node.nodeType===3)node.remove();});
  input.before(dial);dial.append(input);
  const sweep=dial.querySelector('.td-sweep');
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let step=Math.floor(Number(input.value)/100*12);
  const render=()=>{
    const turn=clamp(Number(input.value))/100,now=Math.floor(turn*12);
    dial.style.setProperty('--turn',String(turn));
    sweep.style.strokeDasharray=`${turn*SWEEP} ${SWEEP}`;
    dial.classList.toggle('td-started',turn>0);
    // Each hour mark the hand passes gives the face a small tick, like a wound clock.
    if(now>step&&!still)dial.animate([{transform:'scale(1)'},{transform:'scale(1.035)'},{transform:'scale(1)'}],{duration:130});
    step=now;
  };
  const send=type=>input.dispatchEvent(new Event(type,{bubbles:true}));
  let last=null,moved=0,pos=0,busy=false;
  const set=value=>{
    const before=Math.floor(pos/25);pos=clamp(value);
    if(Math.floor(pos/25)>before&&pos<100)effect('tap');
    input.value=String(Math.round(pos));send('input');
  };
  // The full face rings gold before the next question replaces the clock.
  const finish=()=>{busy=true;set(100);dial.classList.add('td-done');setTimeout(()=>{if(input.isConnected)send('change');busy=false;},still?0:520);};
  // A tap winds the hand on by a quarter turn, so the clock also works without dragging.
  const wind=target=>{
    busy=true;const from=pos,start=performance.now(),length=still?1:360;
    const run=time=>{
      if(!input.isConnected)return;
      const t=Math.min(1,(time-start)/length);set(from+(target-from)*(1-(1-t)**3));
      if(t<1){requestAnimationFrame(run);return;}
      if(target>=100)finish();else{send('change');busy=false;}
    };
    requestAnimationFrame(run);
  };
  const angle=event=>{
    const box=dial.getBoundingClientRect(),x=event.clientX-(box.left+box.width/2),y=event.clientY-(box.top+box.height*72/136);
    return Math.hypot(x,y)<box.width*.08?null:Math.atan2(x,-y)*180/Math.PI;
  };
  dial.addEventListener('pointerdown',event=>{
    if(busy||event.button>0)return;
    event.preventDefault();try{dial.setPointerCapture(event.pointerId);}catch{/* a scripted pointer has nothing to capture */}
    last=angle(event);moved=0;pos=clamp(Number(input.value));dial.classList.add('td-held');input.focus({preventScroll:true});
  });
  dial.addEventListener('pointermove',event=>{
    if(!dial.classList.contains('td-held')||busy)return;
    const now=angle(event);if(now===null)return;
    if(last===null){last=now;return;}
    let delta=now-last;if(delta>180)delta-=360;if(delta<-180)delta+=360;
    last=now;moved+=Math.abs(delta);
    if(moved<6)return;
    if(pos+delta/3.6>=100){dial.classList.remove('td-held');finish();}else set(pos+delta/3.6);
  });
  const release=()=>{
    if(!dial.classList.contains('td-held'))return;
    dial.classList.remove('td-held');last=null;
    if(busy)return;
    if(moved<6)wind(Math.min(100,(Math.floor(pos/25)+1)*25));else if(pos>=90)wind(100);else send('change');
  };
  dial.addEventListener('pointerup',release);dial.addEventListener('pointercancel',release);
  // The wrapping label would re-send the tap to the input as a click.
  dial.addEventListener('click',event=>event.preventDefault());
  input.addEventListener('input',render);
  render();
}
