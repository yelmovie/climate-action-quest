import {facilities,cityDistricts,cityWeather} from './activity-data.js';
import {normalizePlan} from './activity-core.js';
import {artImage} from './concept-art.js';
import {sprite,picture,bindDrag,wait} from './stage-kit.js';
import {voiceLines} from './voice-lines.js';

export const suitable=(site,id)=>Object.hasOwn(site.solutions,id);
export const residentPlan=plan=>normalizePlan(plan).map((id,i)=>suitable(cityDistricts[i],id)?id:null);
const names=Object.fromEntries(facilities.map(f=>[f.id,f.name]));
const nameAt=(i,id)=>i===4&&id==='shade'?'가게 그늘막':names[id];
const sky=k=>k?`<div aria-hidden="true" class="town-sky sky-${k}">${sprite('weather',cityWeather[k].pose)}</div>`:'';
export function townMap(plan,{weather,checked={},testing=false}={}){
 const mission=cityWeather[weather],done=checked.heat&&checked.rain;
 const title=mission?'도움이 필요한 이웃을 찾아 줘!':testing?(done?'두 날씨 모두 확인했어!':'어떤 날씨로 시험할까?'):plan.every(Boolean)?'모두 도와줬어!':'우리 마을을 도와줘!';
 const preload=(testing?['test']:['heat','rain','test']).map(name=>'<img alt="" hidden loading="eager" src="'+picture('town-'+name)+'">').join('')+
  facilities.map(({id})=>artImage(id,'',true).replace('loading="lazy"','hidden loading="eager"')).join('');
 const signs=cityDistricts.map(({name},i)=>{
  const need=mission?mission.district===i:!plan[i],tag=need?'!':'✓';
  const ids=[plan[i],...Object.keys(cityWeather).filter(k=>checked[k]&&cityWeather[k].district===i).map(k=>checked[k])].filter(Boolean);
  const contents=`<strong><i aria-hidden="true">${tag}</i>${name}</strong>${ids.length?`<small>${ids.map(id=>nameAt(i,id)).join(' + ')}</small>`:''}`;
  const attrs=`class="town-sign ${need?'calling':'settled'}" style="--x:${[18,50,82][i%3]}%;--y:${i<3?37:80}%;--bx:${i%3*50}%;--by:${i<3?12:92}%"`;
  return testing&&!need?`<div ${attrs}>${contents}</div>`:`<button ${attrs} data-district="${i}" aria-label="${name} ${need?'도와주기':'다시 보기'}">${contents}</button>`;
 }).join('');
 const weatherButtons=testing&&!mission&&!done?`<div class="town-weather">${Object.entries(cityWeather).map(([k,w])=>`<button data-weather="${k}" ${checked[k]?'disabled':''}>${sprite('weather',w.pose)}${w.name}${checked[k]?' 확인 완료':' 시작'}</button>`).join('')}</div>`:'';
 return `<div class="stage town" style="--art:url(${picture('town-coast')})"><div class="town-world ${weatherButtons?'with-weather':''}"><div class="town-land">${sky(weather)}${signs}</div><h2>${sprite('beaver',plan.every(Boolean)&&!mission?'joy':'hello')}${title}</h2>${weatherButtons}</div><div hidden aria-hidden="true">${preload}</div></div>`;
}
function retryLine(i,id,k){
 if(!k&&i===3)return '강물이 넘쳤어. 지금은 사람들이 길에 들어가지 않게 해야 해!';
 if(k==='rain')return '지붕은 이미 있어. 바닥에 고인 물이 어디로 갈 수 있을까?';
 if(k==='heat'||i===0||i===2||i===4)return '빗물이 빠져도 햇볕은 여전히 따가워. 무엇으로 햇빛을 가릴까?';
 return id==='shade'?'지붕 밖에 내린 비는 길에 고여. 물이 갈 곳을 만들어 줄래?':'그늘보다 바닥에 고인 물을 줄일 방법이 필요해!';
}
export function sceneArt(site,id){
 if(!suitable(site,id))return [...site.scene,0];
 return site.alternate?.[id]||[...site.scene,1];
}
export function residentScene(rec){
 const i=rec.place,d=cityDistricts[i],mission=cityWeather[rec.weather],site=mission||d;
 const result=rec.view==='result',ready=rec.view==='ready',id=mission?rec.checked[rec.weather]:rec.plan[i];
 const after=result&&!rec.showBefore;
 const [art,row,col]=sceneArt(site,after?id:null);
 const line=after?site.solutions[id]:ready?(rec.weather==='heat'?'벤치에 그늘막을 달았어. 다시 더워지면 어떨까?':'물이 스며드는 길로 바꿨어. 큰비가 또 오면 어떨까?'):site.tools.includes(rec.miss)?retryLine(i,rec.miss,rec.weather):site.line;
 const controls=result?`<button class="compare-scene" aria-pressed="${!!rec.showBefore}">${after?'바꾸기 전 보기':'바꾼 뒤 보기'}</button>${mission?'':'<button class="rebuild">다시 고르기</button>'}<button class="back-town good">마을로</button>`:
 ready?`<button class="retest good">${mission.name} 다시 시험하기</button>`:
 site.tools.map(key=>`<button data-quiet data-tool="${key}" class="${key===rec.miss?'try-again':''}">${artImage(key,'',true).replace('loading="lazy"','loading="eager"')}<span>${nameAt(i,key)}</span></button>`).join('');
 return `<div class="stage town" style="--art:url(${picture('town-coast')})"><div class="town-close ${result?'review':''}">
 <div class="town-top">${!mission&&!result?'<button class="back-town">‹ 마을로</button>':''}<span>${d.name} · ${d.friend}</span><p aria-live="polite">${line}</p></div>
 <div class="build-zone"><div role="img" aria-label="${d.name} ${after?'바꾼 뒤':'바꾸기 전'}" class="town-picture" data-art="${art}" style="--scene:url(${picture('town-'+art)});--sx:${col?99.5:0.5}%;--sy:${[.4,50,99.6][row]}%">${ready?'':sky(rec.weather)}${result?`<b>${after?'바꾼 뒤':'바꾸기 전'}</b>`:''}</div>
 ${sprite('beaver',after?'joy':ready?['hammer1','hammer2']:'hello','town-helper')}
 </div><div class="town-tools">${controls}</div></div></div>`;
}
export function applyTool(rec,id){
 const site=cityWeather[rec.weather]||cityDistricts[rec.place];
 if(!site||rec.view!=='choose'||!site.tools.includes(id))return false;
 if(!suitable(site,id)){rec.miss=id;return false;}
 rec.miss=null;rec.showBefore=false;rec.feedback='';
 if(rec.weather){rec.addition=id;rec.view='ready';}
 else{rec.plan[rec.place]=id;rec.view='result';}
 return true;
}
export function bindStory(ctx){
 const {host,rec,on,draw,commit,signal,effect,announce}=ctx;
 const scene=host.querySelector('.town-picture');
 if(scene){
  const art=new Image();
  art.src=picture('town-'+scene.dataset.art);
  if(!art.complete){
   scene.classList.add('drawing');
   art.decode().catch(()=>{}).finally(()=>{if(!signal.aborted)scene.classList.remove('drawing');});
  }
 }
 const go=patch=>{Object.assign(rec,{feedback:'',showBefore:false,miss:null},patch);commit();draw();};
 on('[data-district]','click',e=>{
  const place=Number(e.currentTarget.dataset.district);
  effect('tap');go({place,view:rec.weather||!rec.plan[place]?'choose':'result'});
 });
 on('.back-town','click',()=>go({place:null,weather:null,addition:null,view:'map'}));
 on('.compare-scene','click',()=>go({showBefore:!rec.showBefore}));
 on('.rebuild','click',()=>go({view:'choose'}));
 if(rec.view!=='choose')return;
 const root=host.querySelector('.town-close');
 let busy=false;
 async function choose(el){
  if(busy||signal.aborted)return;
  const id=el.dataset.tool;
  if(!applyTool(rec,id)){
   const hint=ctx.index===8?voiceLines['retry-8'].text:'이미 있는 시설과 다른 방법을 찾아봐요.';
   rec.feedback=ctx.tier('neighbor-'+rec.place,[hint,'이웃의 말을 읽고 다른 시설을 골라요.']);
   effect('retry');commit();draw();announce(rec.feedback);return;
  }
  busy=true;commit();effect('success');
  root.classList.add('building');
  root.querySelector('.town-helper').outerHTML=sprite('beaver',['hammer1','hammer2'],'town-helper');
  await wait(540,signal);
  if(!signal.aborted)draw();
 }
 on('[data-tool]','click',e=>choose(e.currentTarget));
 bindDrag(root,{signal,items:'[data-tool]',zones:'.build-zone',drop:choose});
}
