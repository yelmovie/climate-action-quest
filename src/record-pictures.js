import {exampleYears} from './activity-data.js';
import {pairName,periodNames,count} from './activity-rules.js';
import {escapeText} from './activity-core.js';
import {picture} from './stage-kit.js';

/** A record drawn as pictures instead of bars: suns that pile up, snow on a ruler, a thermometer, water on a pole.
 *  One picture (or one line of the ruler) is one step of the shared 0-8 scale; every value is invented teaching data. */
const KINDS={snow:'snow',sea:'tide',cold:'thermo',warm:'thermo'};
export const pictureKind=site=>KINDS[site.id]||'sun';
const TOOL={snow:'one-ruler',tide:'one-pole',thermo:'one-thermo'},FILL={snow:'snow',tide:'water'};
const face=name=>`style="background-image:url(${picture(name)})"`;
export const kindWords={sun:n=>`해 ${n}개`,snow:n=>`눈 높이 ${n}단계`,tide:n=>`물 높이 ${n}단계`,thermo:n=>`온도 ${n}단계`};
export const kindRule={sun:'해가 많을수록 매우 더운 날이 많아요',snow:'높을수록 눈이 많이 쌓였어요',tide:'높을수록 바닷물이 높아요',thermo:'빨간 줄이 낮을수록 추워요'};
/** The two periods in a child's words, with the exact example years under them. */
export const groupNames=site=>periodNames(site).map((name,late)=>site.periods?[name,'']:[late?'요즘':'30년 전',name]);
export const columnName=(site,late,i)=>site.groups?.[i]||`${(late?exampleYears.now:exampleYears.past)[i]}년`;
export const spoken=(site,late,i)=>site.periods?`${site.periods[late?1:0]} ${pairName(site,i).replace(/^[월화수목]$/,'$&요일')}`:columnName(site,late,i);

// Three wrong tries: pair the pictures, one pair read out as a model, then how many pairs differ. The direction stays the learner's to say.
export function pictureHints(site){
 const words=kindWords[pictureKind(site)],moved=site.past.filter((v,i)=>v!==site.now[i]).length;
 return ['왼쪽 그림과 오른쪽 그림을 하나씩 짝지어 봐요. 같은가요, 다른가요?',`맨 앞의 짝부터 봐요. ${spoken(site,0,0)} ${words(site.past[0])}, ${spoken(site,1,0)} ${words(site.now[0])}. 나머지도 이렇게 둘씩 견줘요.`,`네 짝 가운데 서로 다른 짝은 ${count(moved)} 짝이에요. ${moved>2?'그 짝들은 모두 같은 쪽으로 달라졌나요?':'나머지 때는 어땠나요?'}`];
}

const well=(kind,v,big)=>kind==='sun'?`<span class="pc-stack">${`<i class="pc-sun" ${face('one-sun')}></i>`.repeat(v)}</span>`
 :`<i class="pc-tool" ${face(TOOL[kind])}></i><i class="pc-fill" ${FILL[kind]?face(FILL[kind]):''}></i>${big?`<span class="pc-value">${v}</span>`:''}`;
/** shown: per period the values that are already on the chart (null = not looked at yet). find: columns become buttons. */
export function pictureChart(site,{shown=[site.past,site.now],find=false,values=true,badge=true,focus=''}={}){
 const kind=pictureKind(site),names=groupNames(site);
 const column=(late,i)=>{
  const v=shown[late][i],blank=v===null||v===undefined,label=blank?`${spoken(site,late,i)} 아직 안 봤어요`:`${spoken(site,late,i)} ${kindWords[kind](v)}`,tag=find?'button type="button"':'span';
  return `<${tag} class="pc-col${blank?' pc-blank':''}" ${find?`data-find="${late*4+i}"`:'role="img"'} aria-label="${escapeText(label)}" style="--v:${blank?0:v}"><span class="pc-well">${well(kind,blank?0:v,values&&!blank)}</span><b aria-hidden="true">${escapeText(columnName(site,late,i)).replace(/^(\d\d)(\d\d)년$/,'<i>$1</i>$2<small>년</small>')}</b></${find?'button':'span'}>`;
 };
 return `<div class="pc pc-kind-${kind}" data-focus="${focus}">${[0,1].map(late=>`<div class="pc-group ${late?'pc-now':'pc-past'}" role="group" aria-label="${escapeText(names[late].join(' ').trim())}"><h3>${escapeText(names[late][0])}${names[late][1]?`<small>${escapeText(names[late][1])}</small>`:''}</h3><div class="pc-cols">${[0,1,2,3].map(i=>column(late,i)).join('')}</div></div>`).join('')}${badge?`<p class="pc-badge"><b>가상 자료 · 상대 단계 0~8</b><span class="pc-rule"> · ${escapeText(kindRule[kind])}</span></p>`:''}</div>`;
}
