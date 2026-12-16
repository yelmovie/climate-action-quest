// All numbers below are invented teaching data, not measurements or forecasts.
export const activityTitles = ['도시 이상 신호 스캔','증거 판독실','도시 활동 스캐너','관련성 추적망','해수면 미래 실험','영향 연쇄 분석','오늘의 기후 선택','선택 비교와 실천','미래도시 설계','미래도시 대비 시험'];

// Multi-year records name example calendar years so a learner reads "which years" straight off the bars.
// The years are an example frame only: every value is still invented, not a measurement of those years.
export const exampleYears={past:[1991,1992,1993,1994],now:[2021,2022,2023,2024]};

export const evidenceSites = [
  {id:'summer',name:'더운 날 기록',x:18,y:27,past:[2,3,3,4],now:[5,6,7,8],unit:'한 해 여름의 매우 더운 날 수',climate:true,clue:'같은 지역에서 30년 떨어진 여러 해를 짝지어 비교했어요.',judgment:'여러 해에 걸쳐 매우 더운 날이 늘어나는 경향이 있어요.',why:'하루가 아니라 여러 해의 기록을 같은 기준으로 비교했기 때문이에요.'},
  {id:'rain',name:'비의 기록',x:86,y:46,past:[2,3,2,3],now:[4,5,5,6],unit:'한 해 동안 많은 비가 내린 날 수',climate:true,clue:'같은 관측소에서 30년 떨어진 여러 해를 비교한 기록이에요.',judgment:'오랜 기간에 걸쳐 비가 많이 내린 날이 늘었어요.',why:'같은 기준의 긴 관측 기록은 변화의 경향을 찾는 자료가 돼요.'},
  {id:'snow',name:'오늘의 눈',x:82,y:15,past:[0,0,0,0],now:[0,0,0,7],unit:'내린 눈의 양',periods:['어제','오늘'],groups:['아침','낮','저녁','밤'],climate:false,clue:'어제와 오늘, 이틀의 날씨만 적혀 있어요.',judgment:'눈이 왔으니 지구의 기후변화가 멈췄어요.',why:'하루의 추위나 눈만으로 긴 기간의 기후변화를 판단할 수 없어요.'},
  {id:'flower',chartLabel:'꽃 피는 시기 · 낮을수록 일찍',chartContext:'한 장소 예시',name:'꽃 피는 때',x:47,y:50,past:[7,7,6,7],now:[5,5,4,4],unit:'꽃 피는 시기 · 막대가 낮을수록 일찍 피어요',climate:true,clue:'같은 꽃·같은 장소의 여러 해 가상 기록이에요. 다른 곳은 다를 수 있어요.',seenNote:'이 기록에서는 막대가 낮을수록 꽃이 일찍 피었다는 뜻이에요.',judgment:'꽃 피는 시기가 여러 해에 걸쳐 빨라지는 경향이 있어요.',why:'종류와 장소를 같게 두고 여러 해의 기록을 비교했어요. 다른 자료와도 함께 살펴야 해요.'},
  {id:'sea',name:'바닷물 기록',x:69,y:68,past:[2,2,3,2],now:[4,4,5,5],unit:'바닷물 높이 · 가상 눈금',climate:true,clue:'같은 기준점에서 오랜 기간 살펴본 가상 기록이에요.',judgment:'오랜 기간에 걸쳐 바닷물 높이가 달라졌어요.',why:'같은 기준점의 긴 기록을 비교해야 해요. 한 번의 밀물만 본 것은 아니에요.'},
  {id:'cold',name:'이번 주 추위',x:20,y:60,past:[4,4,4,4],now:[4,2,3,4],unit:'하루 기온 · 높을수록 따뜻해요',periods:['지난주','이번 주'],groups:['월','화','수','목'],climate:false,clue:'지난주와 이번 주, 며칠의 날씨만 적혀 있어요.',judgment:'이번 주 추웠으니 장기적인 온난화는 없어요.',why:'한 주의 날씨는 길게 나타나는 기후의 경향과 달라요.'},
  {id:'warm',name:'긴 기온 기록',x:34,y:40,past:[2,3,2,3],now:[4,5,5,6],unit:'한 해 평균 기온 · 가상 눈금',climate:true,clue:'같은 관측 기준으로 30년 떨어진 여러 해를 비교했어요.',judgment:'한 해 평균 기온이 여러 해에 걸쳐 높아지는 경향이 있어요.',why:'한두 해가 아니라 여러 해의 기록이 모두 같은 방향이면 긴 변화의 경향을 찾을 수 있어요.'},
  {id:'storm',name:'어제의 소나기',x:44,y:14,past:[0,0,0,0],now:[0,0,0,6],unit:'내린 비의 양',periods:['그저께','어제'],groups:['아침','낮','저녁','밤'],climate:false,clue:'어제 한 번 내린 소나기 기록뿐이에요.',judgment:'어제 소나기 한 번으로 기후변화를 확정할 수 있어요.',why:'한 번의 사건만으로 확정하지 않아요. 오랜 기록과 다른 근거도 필요해요.'},
];

// +1 check after the eight judgments: two invented records of the same (multi-year) period, only one moves the way the claim says.
export const evidenceTransfer={claim:'여러 해에 걸쳐 매우 더운 날이 늘어나는 경향이 있어요.',cards:[
  {id:'rise',unit:'한 해 여름의 매우 더운 날 수',past:[2,3,3,4],now:[5,6,7,8],supports:true},
  {id:'mixed',unit:'한 해 여름의 매우 더운 날 수',past:[4,5,4,5],now:[5,4,5,4],supports:false},
]};

export const humanSites = [
  {categoryId:'electricity',name:'교실의 빈자리',scene:'아무도 없는 교실에 조명이 켜져 있어요.',resource:'전기',mechanism:'쓰지 않는 전기 사용을 줄일 수 있어요.',answer:0,x:17,y:22},
  {categoryId:'transport-fuel',name:'등굣길 자동차',scene:'가까운 거리를 한 명씩 자동차로 가요.',resource:'연료',mechanism:'연료를 쓰는 이동과 관련이 있어요.',answer:1,x:38,y:20},
  {categoryId:'electricity',name:'집의 냉난방',scene:'창문을 연 채 냉방기를 계속 켜요.',resource:'전기',mechanism:'불필요한 에너지 사용이 늘 수 있어요.',answer:0,x:61,y:20},
  {categoryId:'production',name:'물건 만드는 곳',scene:'새 물건을 만들 때 원료와 에너지를 써요.',resource:'자원과 에너지',mechanism:'필요한 만큼 만들고 오래 쓰는 선택과 관련돼요.',answer:2,x:83,y:23},
  {categoryId:'forest',name:'숲의 변화',scene:'나무가 있던 공간을 넓게 없앴어요.',resource:'숲',mechanism:'이산화 탄소를 흡수하는 숲이 줄어들 수 있어요.',answer:3,x:87,y:50},
  {categoryId:'production',name:'학교 급식',scene:'먹을 수 있는 음식이 많이 남았어요.',resource:'자원과 에너지',mechanism:'음식을 만들고 운반한 자원과 에너지도 함께 낭비돼요.',answer:2,x:73,y:74},
  {categoryId:'transport-fuel',name:'공동 버스',scene:'여러 사람이 버스를 함께 타요.',resource:'연료',mechanism:'사람마다 따로 차를 타는 경우와 비교해 볼 수 있어요.',answer:1,x:51,y:72},
  {categoryId:'production',name:'고쳐 쓰는 가게',scene:'끈이 풀린 가방을 고쳐서 다시 써요.',resource:'자원과 에너지',mechanism:'새 물건을 만드는 자원과 에너지를 아낄 수 있어요.',answer:2,x:29,y:72},
  {categoryId:'forest',name:'초록 학교',scene:'학교 안 나무와 작은 숲을 돌봐요.',resource:'숲',mechanism:'숲을 보전하는 활동과 관련이 있어요.',answer:3,x:12,y:51},
  {categoryId:'electricity',name:'집의 대기전력',scene:'쓰지 않는 기기의 전원을 정리해요.',resource:'전기',mechanism:'필요 없는 전기 사용을 줄일 수 있어요.',answer:0,x:49,y:46},
];
// Parallel investigation topics, not a claim that electricity is separate from energy.
export const resourceCategories=[
 {id:'electricity',name:'조명·기기의 전기',guide:'전기도 에너지예요. 여기서는 조명·기기의 전기 사용을 조사해요.'},
 {id:'transport-fuel',name:'이동에 쓰는 연료',guide:'연료도 에너지와 관련돼요. 여기서는 이동할 때 쓰는 연료를 조사해요.'},
 {id:'production',name:'물건·음식 만들고 쓰기',guide:'여기서는 물건·음식을 만들고 쓰는 데 필요한 재료와 생산·운반 에너지를 함께 조사해요.'},
 {id:'forest',name:'숲의 보전·변화',guide:'여기서는 나무와 숲이 늘거나 줄어드는 변화, 숲을 돌보는 활동을 조사해요.'}
];
export const resourceNames=resourceCategories.map(category=>category.name);

// Stable reason IDs are shared by meaning; each case explicitly lists its choices and accepted links.
export const relationReasons={
 'unused-electricity':'쓰지 않는 전기를 계속 사용해요.',
 'travel-fuel':'이동에 연료를 사용해요.',
 'cooling-demand':'바깥 공기가 들어와 냉방 에너지가 더 필요해요.',
 'production-inputs':'새 물건 생산에 원료와 에너지가 필요해요.',
 'forest-loss':'이산화 탄소를 흡수하는 나무가 줄어요.',
 'food-resources':'음식 생산과 운반에도 자원이 쓰여요.',
 'less-new-production':'새로 만들 물건과 자원 사용을 줄여요.',
 'trees-absorb':'나무가 이산화 탄소를 흡수해요.',
 'appearance-only':'사진 속 모습만으로 모든 영향을 확정해요.'
};
export const relationCases = [
 {id:'classroom',site:0,middleId:'unused-electricity',choices:['unused-electricity','production-inputs','appearance-only'],acceptedIds:['unused-electricity'],otherFeedback:'새 물건 생산에 자원과 에너지가 드는 것은 맞아요. 지금은 빈 교실의 조명 사용을 연결해요.',end:'전기를 아끼면 연료로 전기를 만들 때 나오는 온실 기체를 줄일 수 있어요.'},
 {id:'commute',site:1,middleId:'travel-fuel',choices:['travel-fuel','forest-loss','appearance-only'],acceptedIds:['travel-fuel'],otherFeedback:'나무가 줄면 이산화 탄소 흡수가 줄 수 있어요. 지금은 자동차 이동에 무엇을 쓰는지 연결해요.',end:'휘발유 같은 연료를 태우면 이산화 탄소가 나와요. 이동 방법에 따라 줄일 수 있어요.'},
 {id:'cooling',site:2,middleId:'cooling-demand',choices:['cooling-demand','food-resources','appearance-only'],acceptedIds:['cooling-demand'],otherFeedback:'음식 생산과 운반에도 자원이 쓰여요. 지금은 열린 창문과 냉방 에너지의 관계를 연결해요.',end:'창문을 닫고 알맞게 냉방하면 에너지와 온실 기체를 줄일 수 있어요.'},
 {id:'production',site:3,middleId:'production-inputs',choices:['production-inputs','less-new-production','appearance-only'],acceptedIds:['production-inputs','less-new-production'],alternativeFeedback:'맞아요. 물건을 오래 쓰면 새 물건과 자원 사용을 줄여 생산할 때 나오는 온실 기체도 줄일 수 있어요.',end:'물건을 오래 쓰면 만들 때 나오는 온실 기체를 줄일 수 있어요.'},
 {id:'forest-loss',site:4,middleId:'forest-loss',choices:['forest-loss','trees-absorb','appearance-only'],acceptedIds:['forest-loss','trees-absorb'],alternativeFeedback:'맞아요. 나무가 이산화 탄소를 흡수하므로 나무를 없애면 흡수할 나무가 줄어요. 이 성질도 숲을 지키는 이유와 이어져요.',end:'공기 중 이산화 탄소가 늘 수 있어 숲을 지켜야 해요.'},
 {id:'meal',site:5,middleId:'food-resources',choices:['food-resources','unused-electricity','appearance-only'],acceptedIds:['food-resources'],otherFeedback:'쓰지 않는 전기를 줄이는 것도 좋아요. 지금은 남은 음식을 만들고 운반할 때 쓰인 자원을 연결해요.',end:'먹을 만큼 준비하면 음식을 만들고 옮길 때 나오는 온실 기체를 줄여요.'},
 {id:'repair',site:7,middleId:'less-new-production',choices:['less-new-production','travel-fuel','appearance-only'],acceptedIds:['less-new-production'],otherFeedback:'이동에 연료가 쓰이는 것은 맞아요. 지금은 가방을 고치면 새 물건 생산이 어떻게 달라지는지 연결해요.',end:'새 물건을 만들 때 나오는 온실 기체를 줄이는 대응이에요.'},
 {id:'school-forest',site:8,middleId:'trees-absorb',choices:['trees-absorb','cooling-demand','appearance-only'],acceptedIds:['trees-absorb'],otherFeedback:'열린 창문은 냉방 에너지를 늘릴 수 있어요. 지금은 나무와 이산화 탄소의 관계를 연결해요.',end:'숲을 가꾸고 지키는 것도 기후변화 대응이에요.'}
].map(item=>({...item,middle:relationReasons[item.middleId]}));

export const coastDistricts=[
  {id:'beach',name:'모래 해변',height:1,kind:'environment'},
  {id:'road',name:'해안 도로',height:2,kind:'life'},
  {id:'wetland',name:'하구 습지',height:2,kind:'environment'},
  {id:'homes',name:'낮은 주택가',height:3,kind:'life'},
  {id:'park',name:'언덕 공원',height:4,kind:'environment'},
  {id:'school',name:'높은 학교',height:5,kind:'life'},
];
export const experimentLevels=[1,2,3,2,4,3];

export const effectChains=[
  {source:'해안 도로',parts:['물이 낮은 도로에 들어와요.','길을 지나기 어려워져요.','안전한 다른 길이 필요해요.'],kind:'생활'},
  {source:'하구 습지',parts:['물의 범위가 달라져요.','습지의 환경이 바뀌어요.','그곳 생물의 서식지를 살펴야 해요.'],kind:'환경'},
  {source:'낮은 주택가',parts:['낮은 주택가로 물이 들어와요.','생활 공간을 쓰기 어려워져요.','안전하게 대피할 준비가 필요해요.'],kind:'생활'},
  {source:'모래 해변',parts:['물이 닿는 범위가 넓어져요.','해안 생물의 생활 터전이 줄어들 수 있어요.','해안 생물의 터전을 살피고 보호해요.'],kind:'환경'},
  {source:'도시의 폭염',parts:['매우 더운 날이 이어져요.','밖에서 활동하기 어려워져요.','그늘과 시원한 쉼터가 필요해요.'],kind:'생활'},
  {source:'숲의 가뭄',parts:['비가 적게 오는 날이 이어져요.','흙 속 물이 부족해 식물이 자라기 어려워져요.','숲의 물 상태를 살피고 나무를 돌봐요.'],kind:'환경'},
  {source:'많은 비',parts:['짧은 시간에 비가 많이 와요.','낮은 길에 물이 모여요.','통행을 멈추고 안전한 곳으로 가요.'],kind:'생활'},
  {source:'기온 변화',parts:['따뜻한 시기가 달라져요.','꽃 피는 때가 달라질 수 있어요.','꽃과 곤충의 관계도 살펴야 해요.'],kind:'환경'},
];

// Metrics: [climate burden, comfort, resources], relative to this game only.
export const dailyCases=[
  {time:'아침',situation:'햇빛이 밝은 방이에요. 책을 읽으려 해요.',options:[['자연 빛이 충분한 자리에서 읽어요.',[1,3,1]],['방의 모든 불을 켜요.',[3,3,3]],['어두운 곳에서 눈을 찡그리며 읽어요.',[0,0,0],true]],reason:'눈에 편안한 밝기를 지키며 불필요한 전기를 줄여요.'},
  {time:'등교',situation:'가깝고 안전한 길이에요. 함께 갈 어른이 있어요.',options:[['어른과 함께 걸어요.',[1,3,1]],['한 사람씩 자동차를 타요.',[3,3,3]],['차가 많은 길을 혼자 급히 건너요.',[0,0,0],true]],reason:'안전한 조건에서 걷거나 함께 타는 방법을 비교해요.'},
  {time:'교실',situation:'이동 수업을 가서 교실이 비게 돼요.',options:[['선생님과 확인한 뒤 불을 꺼요.',[1,3,1]],['빈 교실의 불을 켜 둬요.',[3,3,3]],['젖은 손으로 전기 기기를 만져요.',[0,0,0],true]],reason:'사람이 없는 곳의 불필요한 전기 사용을 줄여요.'},
  {time:'점심',situation:'급식을 먹기 전, 먹을 양을 고를 수 있어요.',options:[['먹을 만큼 받고 부족하면 더 받아요.',[1,3,1]],['많이 받은 뒤 남은 음식을 버려요.',[3,3,3]],['자원을 아끼려고 점심을 굶어요.',[0,0,0],true]],reason:'충분히 먹으면서 음식물 낭비를 줄일 수 있어요.'},
  {time:'쉬는 시간',situation:'밖이 매우 더워요. 목도 말라요.',options:[['물과 그늘에서 쉬며 몸을 보호해요.',[2,3,2]],['시원한 실내 쉼터에서 쉬어요.',[2,3,2]],['전기를 아끼려고 더위를 계속 참아요.',[0,0,0],true]],reason:'폭염에는 건강과 안전이 먼저예요. 물과 쉼터를 이용해요.'},
  {time:'미술 시간',situation:'종이 한쪽 면은 아직 깨끗해요.',options:[['깨끗한 뒷면을 연습에 써요.',[1,3,1]],['매번 새 종이를 꺼내요.',[3,3,3]],['친구의 필요한 종이를 빼앗아요.',[0,0,0],true]],reason:'쓸 수 있는 물건을 다시 쓰면 자원을 아낄 수 있어요.'},
  {time:'방과 후',situation:'자주 쓰던 가방 끈이 조금 풀렸어요.',options:[['어른과 함께 고쳐서 써요.',[1,3,1]],['바로 새 가방을 사요.',[3,3,3]],['찢어진 끈으로 무거운 것을 무리해 들어요.',[0,0,0],true]],reason:'안전하게 수리해 오래 쓰는 방법을 먼저 살펴요.'},
  {time:'집에서',situation:'방 안에 아무도 없는데 냉방 중이에요.',options:[['어른과 확인한 뒤 필요한 만큼만 사용해요.',[1,3,1]],['빈방을 계속 강하게 냉방해요.',[3,3,3]],['아픈 가족이 있어도 냉방을 무조건 꺼요.',[0,0,0],true]],reason:'사람의 건강을 지키면서 불필요한 사용을 줄여요.'},
  {time:'저녁',situation:'내일 쓸 물병을 준비해요.',options:[['씻어서 안전하게 다시 쓸 물병을 챙겨요.',[1,3,1]],['매번 새 일회용 물병을 준비해요.',[3,3,3]],['씻지 않은 더러운 물병을 써요.',[0,0,0],true]],reason:'위생을 지키며 다시 쓰는 생활 도구를 골라요.'},
  {time:'잠들기 전',situation:'사용을 마친 전기 기기가 있어요.',options:[['어른과 안전하게 전원을 정리해요.',[1,3,1]],['필요 없는 기기를 계속 켜 둬요.',[3,3,3]],['혼자 위험한 전선을 고쳐요.',[0,0,0],true]],reason:'필요 없는 전기 사용을 줄이되 전기 안전을 지켜요.'},
];
export const compareCaseIndices=[0,1,3,6];

export const facilities=[
  {id:'trees',name:'도시숲',cost:3,heat:2,rain:1,reason:'나무 그늘과 빗물이 스며드는 땅을 함께 마련해요.'},
  {id:'shade',name:'그늘 쉼터',cost:2,heat:3,rain:0,reason:'햇빛을 가려 더울 때 안전하게 쉬어요.'},
  {id:'pond',name:'빗물 저류지',cost:3,heat:0,rain:3,reason:'비가 올 때 빗물을 잠시 모아 두어요.'},
  {id:'refuge',name:'안전 대피소',cost:4,heat:2,rain:2,reason:'더위와 많은 비에 사람이 안전하게 머물 공간을 마련해요.'},
  {id:'ground',name:'빗물 흡수 길',cost:2,heat:0,rain:2,reason:'빗물이 땅으로 스며들도록 돕는 길이에요.'},
];
export const cityDistricts=[
  {id:'school',name:'학교 앞',heat:4,rain:1,clue:'햇빛이 강하고 학생이 많이 다녀요.'},
  {id:'homes',name:'낮은 주택가',heat:2,rain:4,clue:'지대가 낮아 빗물이 모이기 쉬워요.'},
  {id:'square',name:'버스 광장',heat:4,rain:2,clue:'넓은 포장 바닥에 그늘이 적어요.'},
  {id:'river',name:'강변 산책길',heat:1,rain:4,clue:'강 가까이의 낮은 길이에요.'},
  {id:'market',name:'마을 시장',heat:3,rain:2,clue:'사람이 많고 더울 때 쉴 곳이 부족해요.'},
  {id:'park',name:'언덕 공원',heat:2,rain:2,clue:'휴식 공간과 빗물 관리가 모두 필요해요.'},
];
export const CITY_BUDGET=18;

// One prediction opens each stage that had none (stage 3 already predicts in the coast model). Any choice is accepted;
// the activity says the guess back once the learner has seen the evidence (activity-rules.js guessRecap).
export const stageGuesses={
 0:{question:`같은 곳에서 ${exampleYears.past[0]}~${exampleYears.past.at(-1)}년과 ${exampleYears.now[0]}~${exampleYears.now.at(-1)}년에 ‘매우 더운 날’을 세었어요(예시 자료). 30년 뒤에는 어떻게 됐을까요?`,options:['더 많아졌을 것 같아요','더 적어졌을 것 같아요','거의 그대로일 것 같아요']},
 2:{question:'도시의 여러 생활 모습 가운데 전기·연료·물건·숲과 이어진 것은 얼마나 될까요?',options:['몇 곳뿐일 것 같아요','절반쯤일 것 같아요','거의 모두일 것 같아요']},
 6:{question:'하루 동안, 건강과 안전을 지키면서 기후 부담도 줄이는 선택은 얼마나 있을까요?',options:['거의 없을 것 같아요','몇 번 있을 것 같아요','대부분 있을 것 같아요']},
 8:{question:'시설 하나가 더위와 많은 비를 모두 막아 줄까요?',options:['하나로 둘 다 막아 줘요','시설마다 덜어 주는 것이 달라요','시설은 아무것도 못 막아요']},
};

// Learning design as data (PRD 표와 같은 매핑). words: plain definitions and model limits shown before the concept is found (never the conclusion). Content review stays open until a teacher signs off.
export const activityStandards=[
 {code:'4과16-01',objective:'여러 해의 같은 기준 기록을 비교해 기후변화 현상의 경향을 찾는다.'},
 {code:'4과16-01',objective:'하루의 날씨와 긴 기간의 기후 자료를 구별하고 판단의 근거를 말한다.'},
 {code:'4과16-01',objective:'생활 속 활동에 쓰이는 에너지·연료·자원·숲을 연결한다.'},
 {code:'4과16-01',objective:'활동과 기후변화 사이의 중간 연결 고리를 설명한다.'},
 {code:'4과16-02',objective:'땅의 높이와 수위로 물이 닿는 곳을 예상하고 모형 결과와 비교한다.'},
 {code:'4과16-02',objective:'환경 변화가 사람과 생물의 생활에 주는 영향을 차례로 연결한다.'},
 {code:'4과16-03',objective:'건강과 안전을 지키며 필요 없는 에너지·자원 사용을 줄이는 선택을 한다.'},
 {code:'4과16-03',objective:'한 가지 조건만 바꾸어 두 생활 선택의 결과를 비교한다.'},
 {code:'4과16-03',objective:'구역의 위험에 맞는 대응 시설을 한정된 자원 안에서 배치한다.'},
 {code:'4과16-03',objective:'같은 조건으로 다시 시험해 도시 설계의 개선을 확인한다.'},
];
export const contentReview={needsReview:true,source:'2022 개정 과학과 교육과정 [4과16-01~03], 경기도교육청 초등 깊이있는 수업 프레임워크 부록(2026-11-08 확인)',reviewer:null,note:'수치는 게임 속 가상 교육 자료이며 실제 관측·예측이 아니다.'};

// One visible idea per activity. Longer explanations and talk prompts live in the existing help.
export const activityLearning=[
 {standard:'4과16-01',lead:'자료는 ',key:'같은 기준',tail:'으로 길게 비교해요.',detail:'같은 장소에서 같은 방법으로 모은 기록을 비교해요. 오늘의 날씨와 여러 해의 기록은 구별해서 살펴요.',question:'두 기록에서 무엇이 달라졌나요? 어느 막대가 근거인가요?',bridge:'모은 관측 수첩으로 다음 활동에서 판단의 근거를 찾아요.'},
 {standard:'4과16-01',lead:'하루 날씨만으로는 ',key:'긴 변화',tail:'를 알기 어려워요.',detail:'한 번의 눈·추위·소나기만으로 기후변화를 판단하지 않아요. 긴 기간의 기록과 다른 자료를 함께 살펴요.',question:'이 판단을 뒷받침하는 기록은 어느 기간의 자료인가요?',bridge:'긴 기록을 살펴봤어요. 이제 우리 생활의 어떤 활동이 기후변화와 관련되는지 조사해요.'},
 {standard:'4과16-01',lead:'생활 속 ',key:'에너지·자원',tail:' 사용을 찾아요.',detail:'전기는 에너지의 한 형태예요. 연료를 태우면 에너지를 얻어요. 물건과 음식을 만들 때도 재료와 에너지가 쓰여요. 숲의 변화도 함께 살펴요.',question:'이 장면에서 쓰는 것은 무엇인가요? 어디에서 찾았나요?',bridge:'조사한 장면을 다음 활동의 연결 고리로 이어 봐요.'},
 {standard:'4과16-01',lead:'',key:'불필요한 사용 줄이기',tail:'도 기후 대응이에요.',detail:'생활에 필요한 에너지와 자원은 쓰되 낭비를 줄여요. 온실 기체는 지구를 따뜻하게 하는 작용이 있는 공기 속 기체예요. 전기를 만드는 방법에 따라 나오는 양이 달라요.',words:'온실 기체는 지구를 따뜻하게 하는 작용이 있는 공기 속 기체예요.',question:'처음 활동과 마지막 설명을 이어 주는 이유를 내 말로 말해 볼까요?',bridge:'인간 활동과의 관계를 찾았어요. 다음에는 물의 높이가 달라질 때 생활과 환경에 생기는 영향을 실험해요.'},
 {standard:'4과16-02',lead:'',key:'땅 높이와 수위',tail:'를 함께 비교해요.',detail:'수위는 물 표면의 높이예요. 이 모형에서는 낮은 곳부터 물이 닿아요. 실제 해안에는 밀물·파도·둑 등 다른 조건도 있어요. 실험의 한 단계는 실제 몇 년이나 몇 미터를 뜻하지 않아요.',words:'수위는 물 표면의 높이예요. 실제 해안에는 밀물·파도·둑 등 다른 조건도 있어요. 실험의 한 단계는 실제 몇 년이나 몇 미터를 뜻하지 않아요.',question:'내 예상과 달랐던 구역은 어디인가요? 땅 높이와 수위로 설명해 볼까요?',bridge:'모형에서 물이 닿은 곳을 바탕으로 다음 활동에서 사람과 생물의 영향을 생각해요.'},
 {standard:'4과16-02',lead:'',key:'변화 → 영향 → 대응',tail:'으로 이어 생각해요.',detail:'환경이 바뀌면 사람과 생물의 생활도 영향을 받아요. 장소와 조건에 따라 영향이 달라요. 한 번의 폭우나 폭염만으로 기후변화를 확정하지 않아요.',question:'같은 변화가 사람과 생물에게 각각 어떤 영향을 줄까요?',bridge:'영향을 알아봤으니 우리 생활에서 안전하게 할 수 있는 대응을 찾아요.'},
 {standard:'4과16-03',lead:'',key:'건강과 안전',tail:'을 먼저 지켜요.',detail:'기후 부담은 이 게임에서 선택을 비교하는 표시예요. 건강·생활은 지키고 필요 없는 사용을 줄여요. 한 번의 행동으로 오늘의 날씨가 바로 바뀌지는 않아요.',words:'기후 부담은 이 게임에서 선택을 비교하는 표시예요.',question:'이 선택은 몸을 보호하면서 무엇의 낭비를 줄이나요?',bridge:'내가 기록한 선택을 다음 활동에서 다른 선택과 나란히 비교해요.'},
 {standard:'4과16-03',lead:'',key:'한 가지 선택',tail:'만 바꿔 비교해요.',detail:'장소와 상황은 같게 두고 생활의 선택만 바꿔요. 건강·생활을 지키면서 기후 부담과 자원 사용이 어떻게 달라지는지 봐요.',words:'기후 부담은 이 게임에서 선택을 비교하는 표시예요.',question:'같게 둔 조건과 바꾼 선택을 각각 말해 볼까요?',bridge:'약속은 생활에서 직접 실천하고 돌아봐요. 다음에는 우리 동네가 함께 할 수 있는 대응을 설계해요.'},
 {standard:'4과16-03',lead:'',key:'구역의 위험',tail:'에 맞는 시설을 골라요.',detail:'저류지는 빗물을 잠시 모아 두는 곳이에요. 시설마다 돕는 일이 달라요. 대피소는 사람이 피할 공간을 마련해요. 시설을 놓아도 날씨 자체가 바뀌지는 않아요.',words:'저류지는 빗물을 잠시 모아 두는 곳이에요. 대피소는 사람이 피할 공간을 마련해요.',question:'이 구역에는 왜 이 시설이 필요할까요? 다른 시설과 비교해 볼까요?',bridge:'내가 만든 설계를 다음 활동에서 더위와 많은 비 조건으로 시험해요.'},
 {standard:'4과16-03',lead:'',key:'같은 조건',tail:'으로 다시 시험해요.',detail:'처음 설계와 검토한 설계를 같은 더위·빗물 조건에서 비교해요. 숫자는 게임의 가상 영향 단계예요. 실제 피해량이나 재난이 일어날 가능성을 뜻하지 않아요.',words:'숫자는 게임의 가상 영향 단계예요. 실제 피해량이나 재난이 일어날 가능성을 뜻하지 않아요.',question:'어느 구역의 영향이 줄었나요? 어떤 시설이 도움이 되었나요?',bridge:'열 활동의 기록이 최종 보고로 이어져요. 친구와 근거를 나누고 생활 속 실천도 계속해요.'}
];
