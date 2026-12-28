import {evidenceSites,observedSites,observationTools,scannedScenes,dailyCases,dailyRounds} from './activity-data.js';

// Describe the next deliberate action separately from the last result.
export function activityAction(index,r){
 if(r.workComplete&&r.done)return '다음 탐구 버튼을 눌러 기록을 이어 가요.';
 switch(index){
  case 0:{const site=evidenceSites[observedSites.includes(r.open)?r.open:observedSites[0]],tool=observationTools[site.id];return r.collected?.length===observedSites.length?'관측 마무리를 눌러요.':r.collected?.includes(site.id)?'다음 도구를 눌러요.':r.compared?.includes(site.id)?'그림표를 보고 알맞은 말을 눌러요.':r.reveal>0?tool.how:tool.meet;}
  case 1:return r.round>=observedSites.length?(r.workComplete||r.contrast?.ok?'기록 제출 버튼을 눌러요.':'봐야 할 기록에 동그라미를 쳐요. 눌러도 돼요.'):r.checked?'까닭을 읽고 다음 기록을 눌러요.':r.found?'도장을 쪽지로 끌거나 눌러서 찍어요.':'찾은 칸에 빨간 색연필로 동그라미를 쳐요. 눌러도 돼요.';
  case 2:return r.collected?.length===scannedScenes.length?'조사 마무리를 눌러요.':r.collected?.includes(r.open||0)?'찾은 것을 확인하고 다음 조사 지점을 눌러요.':r.spotted?.includes(r.open||0)?'드론을 알맞은 캡슐로 끌고 가요. 캡슐을 눌러도 날아가요.':'드론을 움직여 찾아요. 찾으면 그 위에 잠깐 멈추거나 눌러요.';
  case 3:return r.round>=4?'연구 기록 제출하기를 눌러요.':r.checked?'이어진 다리를 보고 다음 기차를 눌러요.':'까닭이 적힌 널빤지를 다리로 끌거나 눌러요.';
  case 4:return r.ran?'물이 어디까지 올랐는지 보고 다음을 눌러요.':r.prediction?.length?'등불을 얼음에 대거나, 실험 시작을 눌러요.':'물이 닿을 것 같은 땅에 깃발을 꽂아요. 땅을 눌러도 돼요.';
  case 5:return r.checked?'이야기를 다시 읽고 다음 필름을 눌러요.':[0,1,2].every(i=>Number.isInteger(r.order?.[i]))?'필름을 눌러 빼거나, 끌어서 자리를 바꿔요.':r.order?.length?'그다음에 일어난 일의 필름을 끼워요.':'먼저 일어난 일의 필름부터 영사기에 끼워요.';
  case 6:return r.picked===undefined?'지구에 주는 부담을 생각하며 다람쥐를 옮기거나 그림을 눌러요.':dailyCases[dailyRounds[r.round||0]]?.options[r.picked]?.[1]==='unsafe'?'몸을 지키는 다른 곳으로 데려가요.':'다른 곳과 견주어 보거나, 다음을 눌러요.';
  case 7:return r.round>=4?(r.practice===undefined?'직접 실천할 행동 하나를 눌러요.':!r.practiceReason?'그 행동을 하는 까닭 한 가지를 눌러요.':'실천 약속을 수첩에 담기를 눌러요.'):r.checked?'까닭을 읽고 다음 버튼을 눌러요.':r.forecast!==undefined?'빨간 핀을 누르거나 당겨요.':'지구에 부담을 덜 주는 그림을 눌러요.';
  case 8:return r.plan?.filter(Boolean).length===6?'섬을 다시 살펴보고 설계 저장을 눌러요.':r.tool?'지을 땅을 눌러요. 지은 시설을 다시 누르면 빠져요.':'땅의 불꽃과 물방울을 보고, 줄여 줄 시설을 골라요.';
  case 9:return r.phase===5?(r.note?.limitOk?'시험 기록 제출을 눌러요.':r.note?.reliefOk?'아직 남아 있는 걱정을 눌러요.':Number.isInteger(r.note?.district)?'이 시설로 줄어든 것을 눌러요.':'설명할 구역 하나를 눌러요.'):r.phase===2?(Number.isInteger(r.selected)?'이 땅에 지을 시설을 골라요. 다 고쳤으면 다시 시험하기를 눌러요.':'비버를 고칠 땅으로 끌고 가요. 땅을 눌러도 가요.'):r.phase===4?'두 섬을 비교하고 버튼을 눌러요.':r.before?.heat?'남은 더위와 빗물을 보고 설계 고치기를 눌러요.':'해와 먹구름을 섬으로 끌거나 눌러요. 버튼을 누르면 함께 가요.';
  default:return '';
 }
}

// Hints explain manipulation and reasoning without selecting an answer.
export function activityGuide(index,r){
 const has=k=>Array.isArray(r[k])&&r[k].length>0;
 const basic=[
  r.collected?.length===observedSites.length?'관측 기록이 모였어! 관측 마무리로 발견을 정리해 봐!':has('collected')?'수첩에 담았어! 다음 도구로도 달라진 점을 찾아봐!':'도구를 눌러 무엇을 재는지 알아보고, 그 도구로 기록을 모아 봐!',
  r.round>=observedSites.length?'두 기록 가운데 이 말을 하려면 봐야 할 기록에 동그라미를 쳐 봐. 눌러도 돼!':r.checked?'까닭을 읽었으면 다음 기록을 살펴보자!':r.found?'이 기록만 보고 쪽지처럼 써도 될까? 알맞은 도장을 찍어 봐!':'물음에 맞는 칸을 찾아 빨간 색연필로 동그라미를 쳐 봐. 눌러도 돼!',
  r.collected?.length===scannedScenes.length?'다섯 곳의 조사를 마쳤어! 조사 마무리로 기록을 정리해 봐!':r.collected?.includes(r.open||0)?'하나 찾았어! 다음 곳으로 드론을 날려 보자!':r.spotted?.includes(r.open||0)?'여기서 무엇을 쓰거나 돌보고 있는지 생각해 보고, 알맞은 캡슐로 드론을 끌고 가!':'드론을 움직이면 가려진 곳이 보여. 물음에 맞는 것을 찾으면 그 위에 잠깐 멈춰 봐!',
  r.checked?'다리가 이어졌어! 활동, 까닭, 결과를 차례로 읽어 봐!':'까닭이 적힌 널빤지를 끊어진 다리로 끌어 봐. 눌러도 돼!',
  r.ran?'내 예상과 물이 닿은 곳을 비교해 봐. 다르게 나타난 곳이 새로운 발견이야!':!has('prediction')?'먼저 물이 닿을 것 같은 땅에 깃발을 꽂아 봐. 여러 곳에 꽂아도 돼!':'깃발을 꽂았구나! 등불로 얼음을 녹여서 어디까지 닿는지 봐!',
  r.checked?'변화에서 대응까지 이어졌어! 다음 필름도 돌려 보자!':'먼저 일어난 일의 필름부터 칸에 끼워 봐. 끌어도 되고 눌러도 돼!',
  r.picked===undefined?'다람쥐를 옮기며 지구에 주는 부담이 어떻게 달라지는지 살펴봐!':'다른 곳에도 데려가 보고 안전한 선택을 기록해 봐!',
  r.round>=4?'직접 해 볼 실천 하나를 골라 내 약속으로 남겨 봐!':'어느 쪽이 지구에 부담을 덜 줄지 예상하고 빨간 핀을 뽑아 봐!',
  r.tool?'고른 시설을 여러 땅에 이어서 지을 수 있어. 잘못 지었으면 그 땅을 한 번 더 눌러 봐!':'시설 카드를 땅으로 끌어 봐. 카드를 누르고 땅을 눌러도 돼!',
  r.phase===2?'비버를 위험이 남은 땅으로 보내고, 그 땅에 알맞은 시설을 골라 봐!':'해와 먹구름을 섬으로 보내서 우리 도시를 시험해 봐!'
 ];
 const deeper=[
  '도구를 눌러 무엇을 재는지 알아봐. 이전 기간과 나중 기간의 그림을 하나씩 짝지어 보면, 달라진 곳이 보일 거야!',
  '그림 아래에 적힌 글자를 봐. 몇 년인지 적혀 있을까, 요일이 적혀 있을까? 며칠 날씨만 보고 긴 변화를 말할 수 있을까?',
  '물건의 겉모습만 보지 말고, 작동하거나 만들어질 때 무엇을 쓰는지 생각해 봐!',
  '왼쪽 그림에서 무엇을 쓰거나 지키는지 생각해 봐. 그 까닭이 오른쪽 결과로 이어지면 다리가 놓여!',
  r.ran?'땅 높이와 물 높이를 비교해 봐. 내 예상이 달라도 새로운 발견이야!':'여러 구역을 예상해도 돼. 예상은 점수가 아니니 실험으로 확인해 봐!',
  '필름을 두 장씩 이어서 읽어 봐. 앞 장면 때문에 다음 장면이 이어지면 차례가 맞는 거야!',
  '건강과 안전은 지키면서, 무엇을 덜 쓸 수 있는지 찾아봐.',
  '비교할 때 다른 조건은 같게 두어요. 생활의 선택 한 가지만 바꾸어 결과를 나란히 봐요.',
  '땅마다 불꽃과 물방울이 몇 개인지 세어 봐. 그걸 줄여 주는 시설을 지으면 돼. 벽돌이 모자라면 바꿔도 좋아!',
  '처음과 같은 날씨 조건이어야 공정하게 비교할 수 있어. 좋은 설계는 바꾸지 않고 다시 확인해도 돼!'
 ];
 const water=[4,5,9].includes(index);
 return {name:water?'물방울':'잎새',character:water?'otter':'parrot',basic:basic[index],deeper:deeper[index]};
}
