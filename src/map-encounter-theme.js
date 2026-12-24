const base='/assets/map-encounters/';
// [prop, greeting, second greeting, after question 1, after question 2, goodbye]. A child often hears only one of them (2026-12-24: 「스티커 주문은
// 취소」 answered a line nobody had heard), so each says one thing about this place in plain words and needs no other line.
const story = [
  ["file", "눈 내린 날만 보여 주고 지구가 식었다고 속이려 했는데!", "다음에 눈이 오면 또 속여 봐야지!", "앗, 여러 해 기록을 보면 다 들키는데!", "같은 곳에서 잰 기록끼리 비교하다니, 똑똑하잖아!", "내가 졌어! 가려 둔 여러 해 기록을 돌려줄게."],
  ["light", "빈 교실 불은 내가 몰래 켜 뒀는데, 네가 찾아냈구나!", "다음엔 학교 불을 전부 켜 둘 테다!", "앗, 전기를 펑펑 쓰는 걸 들켰다!", "물건을 만들 때도 에너지가 드는 걸 알다니!", "내가 졌어! 이제 안 쓰는 불은 꼭 끌게."],
  ["wave", "육지 얼음이 녹아도 바다는 그대로라고 속이려 했는데!", "내 비밀 기지도 바닷가에 있는데… 괜찮겠지?", "앗, 낮은 땅부터 잠기는 걸 알고 있네!", "수위가 물 높이라는 것도 알고 있잖아!", "내가 졌어! 내 기지는 높은 곳으로 옮길래."],
  ["vent", "아무리 더워도 무조건 참으라고 속이려 했는데!", "내 실천 계획은 장난 횟수 줄이기… 일단 하루만!", "앗, 몸도 지키고 전기도 아끼다니!", "하나만 바꿔서 비교할 줄도 알잖아!", "내가 졌어! 나도 약속 하나 지켜 볼게."],
  ["drop", "내가 큰비를 몰고 왔는데, 벌써 준비해 뒀잖아!", "그 도시에 악당 연구실도 하나쯤은 있겠지?", "앗, 빗물을 모아 둘 곳까지 알고 있었어!", "더운 곳에 그늘이 필요한 것도 알잖아!", "내가 졌어! 나도 이런 도시에서 살고 싶다."],
];
// One concept question per hit (the stage's two activities). options[0] is the answer; the screen shuffles them.
// A hint points back to where the answer was seen and never says it.
export const encounterQuiz = [
  [
    {q:'기후가 변했는지 알아보려면 어떤 기록을 봐야 할까요?', options:['여러 해 동안 모은 기록','이번 주 일주일의 기온 기록','올여름 가장 더웠던 날 하루의 기록'], hint:'하루 날씨는 금방 바뀌어요. 관측 수첩에서 긴 기간을 모은 기록을 떠올려 봐요.'},
    {q:'두 기록을 바르게 비교하는 방법은 무엇일까요?', options:['같은 장소에서 같은 방법으로 잰 기록끼리 비교해요','더 많이 달라 보이는 기록끼리 골라 비교해요','최근 기록 하나와 옛날 기록 하나만 비교해요'], hint:'비교할 때는 기준이 같아야 해요. 관측 수첩에서 무엇을 같게 두었는지 떠올려 봐요.'},
    {q:'오늘 갑자기 눈이 많이 왔어요. 이것만으로 기후변화를 알 수 있을까요?', options:['아니요, 여러 해 기록과 함께 살펴봐야 해요','네, 눈이 많이 왔으니 지구가 식고 있어요','네, 이번 겨울 내내 추우면 알 수 있어요'], hint:'눈 한 번은 날씨일까요, 기후일까요? 증거 판독실의 판단을 떠올려 봐요.'},
  ],
  [
    {q:'냉방기를 켤 때 쓰는 것은 무엇일까요?', options:['전기 에너지','바깥의 시원한 바람','냉방기 안에 들어 있는 얼음'], hint:'스위치를 켜면 무엇이 있어야 기계가 움직이는지 떠올려 봐요.'},
    {q:'물건과 음식을 만들 때 쓰이는 것은 무엇일까요?', options:['재료와 에너지','재료만 쓰이고 에너지는 안 쓰여요','공장에서만 쓰이고 음식에는 안 쓰여요'], hint:'도시 활동 스캐너에서 공장과 농장 장면을 떠올려 봐요.'},
    {q:'생활 속 기후 대응으로 알맞은 것은 무엇일까요?', options:['쓰지 않는 전등 끄기','더운 날에도 냉방기를 아예 쓰지 않기','새 물건을 자주 사서 바꾸기'], hint:'필요한 것은 쓰고, 필요 없는 사용은 어떻게 하기로 했는지 떠올려 봐요.'},
  ],
  [
    {q:'모형에서 수위가 높아지면 어디부터 물이 닿을까요?', options:['땅이 낮은 곳','바다에서 먼 곳','건물이 많은 곳'], hint:'수위를 한 칸 올렸을 때 먼저 잠긴 구역의 땅 높이를 떠올려 봐요.'},
    {q:'수위는 무엇을 뜻할까요?', options:['물 표면의 높이','물의 깊이 가운데 가장 깊은 곳','물이 흐르는 빠르기'], hint:'수위를 올렸을 때 물의 무엇이 달라졌는지 떠올려 봐요.'},
    {q:'기후변화를 생각하는 순서로 알맞은 것은 무엇일까요?', options:['변화 → 영향 → 대응','영향 → 변화 → 대응','변화 → 대응 → 영향'], hint:'영향 연쇄 분석에서 필름을 어떤 순서로 끼웠는지 떠올려 봐요.'},
  ],
  [
    {q:'아주 더운 날, 알맞은 선택은 무엇일까요?', options:['몸을 지키면서 필요 없는 전기만 줄여요','더워도 냉방기를 아예 꺼요','모든 방의 냉방기를 켜 둬요'], hint:'오늘의 기후 선택에서 가장 먼저 지킨 것이 무엇이었는지 떠올려 봐요.'},
    {q:'두 선택을 공정하게 비교하려면 어떻게 할까요?', options:['장소와 상황은 같게 두고 선택 하나만 바꿔요','장소와 선택을 모두 바꿔요','아무 조건이나 마음대로 바꿔요'], hint:'선택 비교에서 같게 둔 것과 바꾼 것을 떠올려 봐요.'},
    {q:'전기를 한 번 아끼면 오늘 날씨가 바로 바뀔까요?', options:['아니요, 날씨는 바로 바뀌지 않아요','네, 우리 동네가 바로 조금 시원해져요','네, 반 친구 모두 아끼면 바로 바뀌어요'], hint:'오늘의 날씨와 오랜 기간의 기후를 나눠 생각해 봐요.'},
  ],
  [
    {q:'비가 많이 올 때 빗물을 잠시 모아 두는 시설은 무엇일까요?', options:['빗물 저류지','도시숲','빗물 흡수 길'], hint:'미래도시 설계에서 시설마다 돕는 일을 다시 떠올려 봐요.'},
    {q:'햇빛이 강하고 더운 구역에 알맞은 시설은 무엇일까요?', options:['그늘 쉼터','빗물 흡수 길','빗물 저류지'], hint:'더위를 줄이려면 무엇을 가려야 할지 생각해 봐요.'},
    {q:'고친 설계가 나아졌는지 확인하려면 어떻게 할까요?', options:['처음과 같은 더위·빗물 조건으로 다시 시험해요','시설을 더 많이 놓았으니 시험하지 않아도 돼요','이번에는 비만 조금 오는 날로 시험해요'], hint:'미래도시 대비 시험에서 두 설계를 어떤 조건으로 비교했는지 떠올려 봐요.'},
  ],
];
export const encounterLook = {palette:'#ffcc8e', effect:'trend', art:{left:base+'villain-poses-left.png',right:base+'villain-poses-right.png',frames:6}};
export function encounterStage(index,id,name,point){
  const [prop,one,two,hitOne,hitTwo,finish]=story[index];
  return {id:String(id),name,speaker:"날씨 바꿔치기 악당",x:point.x,y:point.y,lines:[one,two],prop,hit:[hitOne,hitTwo],finish,quiz:encounterQuiz[index]};
}
export function loadEncounterActor(name){const image=new Image();image.src=base+name+'.png';return image;}
export function drawEncounterActor(context,image,point,size,pose,{native=1}={}){
  if(!pose||!image.complete||!image.naturalWidth)return false;
  const cell=image.naturalHeight;
  const index=pose.kind==='attack'?4+Number(pose.frame>0):Math.min(3,pose.frame);
  context.save();
  context.translate(point.x+pose.dx,point.y);
  context.scale(pose.direction*native,1);
  const side=size/.84;
  context.drawImage(image,index*cell,0,cell,cell,-side/2,-side*.935,side,side);
  context.restore();
  return true;
}
