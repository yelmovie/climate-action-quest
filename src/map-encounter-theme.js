const base='/assets/map-encounters/';
// [prop, greeting, second greeting, first hit, second hit, goodbye]. A child often hears only one of them (2026-12-24: 「스티커 주문은
// 취소」 answered a line nobody had heard), so each says one thing about this place in plain words and needs no other line.
const story = [
  ["file", "눈 내린 날만 보여 주고 지구가 식었다고 속이려 했는데!", "다음에 눈이 오면 또 속여 봐야지!", "앗, 여러 해 기록을 보면 다 들키는데!", "같은 곳에서 잰 기록끼리 비교하다니, 똑똑하잖아!", "내가 졌어! 가려 둔 여러 해 기록을 돌려줄게."],
  ["light", "빈 교실 불은 내가 몰래 켜 뒀는데, 네가 찾아냈구나!", "다음엔 학교 불을 전부 켜 둘 테다!", "앗, 전기를 펑펑 쓰는 걸 들켰다!", "물건을 만들 때도 에너지가 드는 걸 알다니!", "내가 졌어! 이제 안 쓰는 불은 꼭 끌게."],
  ["wave", "육지 얼음이 녹아도 바다는 그대로라고 속이려 했는데!", "내 비밀 기지도 바닷가에 있는데… 괜찮겠지?", "앗, 낮은 땅부터 잠기는 걸 알고 있네!", "수위가 물 높이라는 것도 알고 있잖아!", "내가 졌어! 내 기지는 높은 곳으로 옮길래."],
  ["vent", "아무리 더워도 무조건 참으라고 속이려 했는데!", "내 실천 계획은 장난 횟수 줄이기… 일단 하루만!", "앗, 몸도 지키고 전기도 아끼다니!", "하나만 바꿔서 비교할 줄도 알잖아!", "내가 졌어! 나도 약속 하나 지켜 볼게."],
  ["drop", "내가 큰비를 몰고 왔는데, 벌써 준비해 뒀잖아!", "그 도시에 악당 연구실도 하나쯤은 있겠지?", "앗, 빗물을 모아 둘 곳까지 알고 있었어!", "더운 곳에 그늘이 필요한 것도 알잖아!", "내가 졌어! 나도 이런 도시에서 살고 싶다."],
];
export const encounterLook = {palette:'#ffcc8e', effect:'trend', art:{left:base+'villain-poses-left.png',right:base+'villain-poses-right.png',frames:6}};
export function encounterStage(index,id,name,point){
  const [prop,one,two,hitOne,hitTwo,finish]=story[index];
  return {id:String(id),name,speaker:"날씨 바꿔치기 악당",x:point.x,y:point.y,lines:[one,two],prop,hit:[hitOne,hitTwo],finish};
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
