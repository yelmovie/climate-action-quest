// Illustrations describe places and objects. All values, controls and judgments stay in DOM.
const objects={
  trees:'나무 그늘과 흙바닥을 갖춘 도시숲',
  shade:'지붕 아래 벤치가 있는 그늘 쉼터',
  pond:'빗물을 잠시 모으는 낮은 저류지',
  refuge:'안전하게 머물 수 있는 대피소',
  ground:'물 스며드는 틈과 자갈층이 있는 빗물 흡수 길',
  beach:'모래와 바닷물이 만나는 해변',
  road:'바다 가까이에 놓인 해안 도로',
  wetland:'갈대와 얕은 물이 있는 하구 습지',
  homes:'해안 가까이 모여 있는 주택',
  park:'나무와 산책길이 있는 언덕 공원',
  school:'운동장이 있는 학교',
};
const scenes={
  'coast-landscape':'낮은 해안과 높은 언덕이 이어진 마을의 설명용 그림',
  'rain-safety':'많은 비로 물이 고인 낮은 길을 피해 어른과 높은 길로 이동하는 장면',
  'snow-day':'눈이 내리는 하루의 학교와 관측 장면',
  observe:'날씨를 꾸준히 관측하는 기상 관측소',
  classroom:'아무도 없는 교실에 켜져 있는 조명',
  commute:'자동차와 버스, 보행자가 함께 있는 등굣길',
  cooling:'창문과 냉방기를 살펴볼 수 있는 방',
  workshop:'재료와 에너지로 물건을 만드는 작업장',
  forest:'나무가 남은 곳과 숲이 줄어든 곳',
  drought:'비가 적어 땅이 마른 숲',
  meal:'먹을 양과 남은 음식을 살펴보는 급식실',
  reuse:'종이와 물건을 다시 활용하는 책상',
  repair:'아이가 가방을 잡고 어른이 손잡이 고리 한쪽을 바느질로 고정하는 장면',
  bottle:'깨끗하게 씻어 다시 쓰는 물병',
  heat:'더운 날 그늘과 물을 이용하는 쉼터',
  power:'어른과 안전하게 전원을 정리하는 장면',
  home:'밝은 자연 빛이 들어오는 집 안',
  bus:'여러 사람이 함께 타고 있는 버스',
  'school-forest':'학생들이 어린 나무를 돌보는 학교 숲',
  blossom:'꽃을 찾아온 벌과 나비를 살펴보는 봄 언덕',
};
export const conceptArt=Object.freeze(Object.fromEntries([
  ...Object.entries(objects).map(([id,alt])=>[id,Object.freeze({src:`/assets/concept-art/${id}.webp`,alt,kind:'object'})]),
  ...Object.entries(scenes).map(([id,alt])=>['scene-'+id,Object.freeze({src:`/assets/concept-art/scene-${id}${id==='observe'?'-v2':''}.webp`,alt,kind:'scene'})]),
]));
export const humanArt=['scene-classroom','scene-commute','scene-cooling','scene-workshop','scene-forest','scene-meal','scene-bus','scene-repair','scene-school-forest','scene-power'];
// A place illustration is context, not a generated prediction of flooding or drought.
export const effectArt=['road','wetland','scene-heat','scene-drought'];
export const chapterArt=['scene-observe','scene-classroom','scene-coast-landscape','scene-home','trees'];
// The card of each activity on its facility screen. All ten differ, so a finished activity never looks like the next one.
export const activityArt=['scene-observe','scene-snow-day','scene-commute','scene-meal','scene-coast-landscape','scene-drought','scene-home','scene-repair','trees','scene-rain-safety'];
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function artImage(id,className='',decorative=false){
  const art=conceptArt[id];if(!art)return '';
  return `<img class="concept-art art-${art.kind} ${escape(className)}" src="${art.src}" alt="${decorative?'':escape(art.alt)}" width="${art.kind==='scene'?960:512}" height="${art.kind==='scene'?540:384}" loading="lazy" decoding="async" draggable="false">`;
}
