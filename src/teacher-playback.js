// One in-memory preference per open game. No teacher setting is written into student records.
export function createTeacherPlayback(){
 let enabled=false,speed=1,driver=null,settings=null;
 function sync(){
  if(!driver)return;
  driver.setVisible(!settings&&!document.hidden);
  driver.setSpeed(speed);
  if(enabled)driver.play();else driver.pause();
 }
 function connect(controller,index){
  if(![0,4,9].includes(index))return ()=>{};
  driver=controller;sync();
  return ()=>{if(driver===controller)driver=null;};
 }
 function panel(){
  return `<div class="teacher-playback" role="group" aria-label="탐구 자동재생">
   <button type="button" class="button secondary playback-toggle" data-playback aria-pressed="${enabled}">자동재생 <span>${enabled?'켜짐':'꺼짐'}</span></button>
   <label class="playback-speed">재생 속도<select aria-label="재생 속도">${[.5,1,2].map(n=>`<option value="${n}" ${n===speed?'selected':''}>${n}배</option>`).join('')}</select></label>
   <p>활동 1·5·10의 관찰과 실험을 자동으로 진행해요. 예상과 답은 직접 골라요.</p>
  </div>`;
 }
 function bind(d){
  settings=d;
  driver?.setVisible(false);
  const toggle=d.querySelector('[data-playback]');
  function render(){
   toggle.setAttribute('aria-pressed',String(enabled));
   toggle.querySelector('span').textContent=enabled?'켜짐':'꺼짐';
  }
  toggle.onclick=()=>{enabled=!enabled;render();};
  d.querySelector('.playback-speed select').onchange=e=>{speed=Number(e.target.value);};
  d.addEventListener('close',()=>{if(settings===d){settings=null;sync();}},{once:true});
  return ()=>{enabled=false;speed=1;render();d.querySelector('.playback-speed select').value='1';};
 }
 function pause(controller){if(controller===driver)enabled=false;controller.pause();}
 return {connect,panel,bind,pause};
}
