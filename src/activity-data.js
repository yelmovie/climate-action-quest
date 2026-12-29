// All numbers below are invented teaching data, not measurements or forecasts.
export const activityTitles = ['도시 이상 신호 스캔','증거 판독실','도시 활동 스캐너','관련성 추적망','해수면 미래 실험','영향 연쇄 분석','오늘의 기후 선택','선택 비교와 실천','미래도시 설계','미래도시 대비 시험'];

// Multi-year records name example calendar years so a learner reads "which years" straight off the bars.
// The years are an example frame only: every value is still invented, not a measurement of those years.
export const exampleYears={past:[1991,1992,1993,1994],now:[2021,2022,2023,2024]};

// 2026-12-22: every record is drawn on one axis, 상대 단계 0~8. A unit names what was looked at, never a unit of its own
// (no count of days, no private scale), so a bar's number is read the same way on every chart.
export const evidenceSites = [
  {id:'summer',name:'더운 날 기록',x:18,y:27,past:[2,3,3,4],now:[5,6,7,8],unit:'한 해 여름의 매우 더운 날',climate:true,clue:'같은 지역에서 30년 전과 요즘에 여러 해 동안 센 기록이에요.',judgment:'매우 더운 날이 옛날보다 많아졌어요.',why:'30년 전보다 네 해 모두 더운 날이 더 많아요. 여러 해를 비교한 기록이라 이렇게 말할 수 있어요.'},
  {id:'rain',name:'비의 기록',x:86,y:46,past:[2,3,2,3],now:[4,5,5,6],unit:'한 해 동안 비가 많이 내린 날',climate:true,clue:'같은 관측소에서 30년 전과 요즘에 여러 해 동안 센 기록이에요.',judgment:'비가 많이 온 날이 옛날보다 많아졌어요.',why:'30년 전보다 네 해 모두 비가 많이 온 날이 더 많아요. 하루가 아니라 여러 해를 비교했어요.'},
  {id:'snow',name:'오늘의 눈',x:82,y:15,past:[0,0,0,0],now:[0,0,0,7],unit:'내린 눈의 양',periods:['어제','오늘'],groups:['아침','낮','저녁','밤'],climate:false,clue:'어제와 오늘, 이틀의 날씨만 적혀 있어요.',judgment:'눈이 왔으니 지구의 기후변화가 멈췄어요.',why:'눈이 온 것은 오늘 하루의 날씨예요. 기후가 달라졌는지는 여러 해의 기록을 봐야 알 수 있어요.'},
  {id:'flower',chartLabel:'꽃 피는 시기 · 낮을수록 일찍',chartContext:'한 장소 예시',name:'꽃 피는 때',x:47,y:50,past:[7,7,6,7],now:[5,5,4,4],unit:'꽃 피는 시기 · 막대가 낮을수록 일찍 피어요',climate:true,clue:'같은 꽃·같은 장소의 여러 해 가상 기록이에요. 다른 곳은 다를 수 있어요.',seenNote:'막대가 낮을수록 꽃이 일찍 피었다는 뜻이에요.',judgment:'이곳의 꽃이 옛날보다 일찍 피어요.',why:'같은 곳의 꽃이 30년 전보다 네 해 모두 일찍 피었어요. 다른 곳은 다를 수 있어서 다른 기록도 함께 봐야 해요.'},
  {id:'sea',name:'바닷물 기록',x:69,y:68,past:[2,2,3,2],now:[4,4,5,5],unit:'바닷물 높이',climate:true,clue:'같은 자리에서 30년 전과 요즘에 여러 해 동안 잰 가상 기록이에요.',judgment:'바닷물 높이가 옛날보다 높아졌어요.',why:'같은 자리에서 잰 바닷물이 30년 전보다 네 해 모두 높아요. 밀물 때 한 번만 잰 기록이 아니에요.'},
  {id:'cold',name:'이번 주 추위',x:20,y:60,past:[4,4,4,4],now:[4,2,3,4],unit:'하루 기온 · 높을수록 따뜻해요',periods:['지난주','이번 주'],groups:['월','화','수','목'],climate:false,clue:'지난주와 이번 주, 며칠의 날씨만 적혀 있어요.',judgment:'이번 주가 추웠으니 지구는 더워지지 않아요.',why:'이번 주 추위는 며칠 동안의 날씨예요. 지구가 더워지는지는 여러 해의 기록을 봐야 알 수 있어요.'},
  {id:'warm',name:'기온 기록',x:34,y:40,past:[2,3,2,3],now:[4,5,5,6],unit:'한 해 평균 기온',climate:true,clue:'같은 방법으로 30년 전과 요즘에 여러 해 동안 잰 기록이에요.',judgment:'한 해 평균 기온이 옛날보다 높아졌어요.',why:'30년 전보다 네 해 모두 평균 기온이 더 높아요. 한 해만 따뜻했던 것이 아니에요.'},
  {id:'storm',name:'어제의 소나기',x:44,y:14,past:[0,0,0,0],now:[0,0,0,6],unit:'내린 비의 양',periods:['그저께','어제'],groups:['아침','낮','저녁','밤'],climate:false,clue:'어제 한 번 내린 소나기 기록뿐이에요.',judgment:'어제 소나기가 왔으니 기후변화가 일어난 거예요.',why:'소나기 한 번은 어제 하루의 날씨예요. 기후가 달라졌는지는 여러 해의 기록을 봐야 알 수 있어요.'},
];

// 2026-12-18: the scan and the judging room use four of the eight records (two multi-year, two of a few days), in this order.
// Saves keep the original index (rec.open) and id (rec.collected); the full list stays for the films and charts.
export const observedSites=[0,2,5,4];

// 2026-12-24: each observation tool is its own small game. name/does say what the tool measures (met first, before any record);
// ask/says put the closing question in that record's own words. The answer ids (up/down/few) and the saves stay as they were.
export const observationTools={
 summer:{name:'백엽상',label:'더운 날',wonder:'이 하얀 상자로 무엇을 잴까요?',meet:'하얀 상자를 눌러 열어 봐요.',does:'백엽상 속 온도계로 공기의 온도를 재요',goal:'매우 더운 날마다 내려오는 해를 받아요!',how:'화면을 누른 채 바구니를 움직여요.',ask:'매우 더운 날은 30년 사이에 어떻게 달라졌나요?',says:{up:'훨씬 많아졌어요',down:'훨씬 적어졌어요',few:'거의 그대로예요'},found:'요즘 네 해 모두 30년 전보다 매우 더운 날이 많았어요!'},
 snow:{name:'눈 높이 자',label:'눈',wonder:'이 줄무늬 막대로 무엇을 잴까요?',meet:'줄무늬 막대를 눌러 봐요.',does:'눈 높이 자로 쌓인 눈의 높이를 재요',goal:'해를 끌어서 어제와 오늘을 보내요!',how:'하늘의 해를 왼쪽에서 오른쪽으로 끌면 시간이 흘러요.',ask:'어제와 오늘, 눈은 어떻게 내렸나요?',says:{up:'이틀 내내 쌓였어요',down:'쌓인 눈이 줄었어요',few:'한 번만 쌓였어요'},found:'눈은 오늘 밤에만 쌓였어요!'},
 cold:{name:'온도계',label:'추위',wonder:'친구들 옆의 긴 유리관으로 무엇을 잴까요?',meet:'온도계를 눌러 봐요.',does:'빨간 줄이 내려가면 더 추운 거예요',goal:'지난주보다 추운 날의 친구에게 목도리를 둘러 줘요!',how:'목도리를 친구에게 끌어요. 친구를 눌러도 돼요.',ask:'이번 주는 지난주와 무엇이 달랐나요?',says:{up:'날마다 더 따뜻했어요',down:'날마다 더 추웠어요',few:'이틀만 더 추웠어요'},found:'화요일과 수요일만 지난주보다 추웠어요!'},
 sea:{name:'물 높이 자',label:'바닷물',wonder:'벽에 세운 긴 자로 무엇을 잴까요?',meet:'긴 자를 눌러 봐요.',does:'물 높이 자로 바닷물의 높이를 재요',goal:'30년 전 가장 높았던 물 자국에 리본을 묶어요!',how:'리본을 물 자국으로 끌어요. 자국을 눌러도 돼요.',ask:'바닷물 높이는 30년 사이에 어떻게 달라졌나요?',says:{up:'더 높아졌어요',down:'더 낮아졌어요',few:'거의 그대로예요'},found:'요즘 네 해 모두 바닷물이 리본보다 높았어요!'}
};

// 2026-12-22 side-by-side check: one cold snap (a few days) next to a multi-year record of the same quantity.
// Both cards are records from evidenceSites, so no new numbers; the claim is the sentence the long record already supports.
export const evidenceContrast={claim:evidenceSites.find(site=>site.id==='warm').judgment,cards:[
  {id:'cold',label:'심한 추위(한파) 한 번',supports:false},
  {id:'warm',label:'여러 해의 기록',supports:true},
]};

export const humanSites = [
  {categoryId:'electricity',name:'교실의 빈자리',scene:'아무도 없는 교실에 조명이 켜져 있어요.',resource:'전기',mechanism:'아무도 없을 때 불을 끄면 전기를 아낄 수 있어요.',answer:0,x:17,y:22},
  {categoryId:'transport-fuel',name:'등굣길 자동차',scene:'가까운 거리를 한 명씩 자동차로 가요.',resource:'연료',mechanism:'함께 타거나 걸으면 연료를 아낄 수 있어요.',answer:1,x:38,y:20},
  {categoryId:'electricity',name:'집의 냉난방',scene:'창문을 연 채 냉방기를 계속 켜요.',resource:'전기',mechanism:'창문을 닫고 켜면 전기를 아낄 수 있어요.',answer:0,x:61,y:20},
  {categoryId:'production',name:'물건 만드는 곳',scene:'공장에서 새 물건을 많이 만들어요.',resource:'물건',mechanism:'필요한 만큼만 만들고 오래 쓰면 아낄 수 있어요.',answer:2,x:83,y:23},
  {categoryId:'forest',name:'숲의 변화',scene:'나무가 있던 공간을 넓게 없앴어요.',resource:'숲',mechanism:'한 번 없어진 숲은 다시 자라는 데 오래 걸려요.',answer:3,x:87,y:50},
  {categoryId:'production',name:'학교 급식',scene:'먹을 수 있는 음식이 많이 남았어요.',resource:'음식',mechanism:'먹을 만큼만 받으면 버리는 음식을 줄일 수 있어요.',answer:2,x:73,y:74},
  {categoryId:'transport-fuel',name:'공동 버스',scene:'여러 사람이 버스를 함께 타요.',resource:'연료',mechanism:'따로 차를 탈 때보다 연료를 아낄 수 있어요.',answer:1,x:51,y:72},
  {categoryId:'production',name:'고쳐 쓰는 가게',scene:'가방에서 떨어진 손잡이 고리를 다시 달아요.',resource:'물건',mechanism:'고쳐 쓰면 새 물건을 덜 사도 돼요.',answer:2,x:29,y:72},
  {categoryId:'forest',name:'초록 학교',scene:'학교 안 나무와 작은 숲을 돌봐요.',resource:'숲',mechanism:'나무와 숲을 지키는 일이에요.',answer:3,x:12,y:51},
  {categoryId:'electricity',name:'집의 대기전력',scene:'쓰지 않는 기기의 전원을 정리해요.',resource:'전기',mechanism:'안 쓰는 기기의 전원을 끄면 전기를 아낄 수 있어요.',answer:0,x:49,y:46},
];
// 2026-12-18: the scanner visits five of the ten scenes, one or more for each topic. rec.open/collected keep these original indices.
export const scannedScenes=[0,1,5,7,8];
// Parallel investigation topics, not a claim that electricity is separate from energy.
export const resourceCategories=[
 {id:'electricity',name:'전기',guide:'전기도 에너지예요. 여기서는 조명·기기의 전기 사용을 조사해요.'},
 {id:'transport-fuel',name:'차에 넣는 연료',guide:'연료도 에너지와 관련돼요. 여기서는 이동할 때 쓰는 연료를 조사해요.'},
 {id:'production',name:'물건과 음식',guide:'여기서는 물건·음식을 만들고 쓰는 데 필요한 재료와 생산·운반 에너지를 함께 조사해요.'},
 {id:'forest',name:'나무와 숲',guide:'여기서는 나무와 숲이 늘거나 줄어드는 변화, 숲을 돌보는 활동을 조사해요.'}
];
export const resourceNames=resourceCategories.map(category=>category.name);

// Stable reason IDs are shared by meaning. Each case has one reason that joins the scene to its result;
// the other two are plain facts about other scenes. todo: what we can do about it, said after the link is found.
export const relationReasons={
 'unused-electricity':'쓰지 않는 전기를 계속 써요.',
 'travel-fuel':'차가 움직일 때 연료를 태워요.',
 'cooling-demand':'더운 바깥 공기가 들어와 전기를 더 써요.',
 'production-inputs':'물건을 만드는 데 재료와 에너지가 들어요.',
 'forest-loss':'이산화 탄소를 빨아들이는 나무가 줄어요.',
 'food-resources':'음식을 만들고 옮길 때도 에너지를 써요.',
 'less-new-production':'새로 만들 물건이 줄어요.',
 'trees-absorb':'나무가 이산화 탄소를 빨아들여요.'
};
export const relationCases = [
 {id:'classroom',site:0,middleId:'unused-electricity',choices:['unused-electricity','production-inputs','travel-fuel'],end:'연료로 전기를 만들 때 온실 기체가 더 나와요.',todo:'쓰지 않는 불을 끄면 온실 기체를 줄일 수 있어요.'},
 {id:'commute',site:1,middleId:'travel-fuel',choices:['travel-fuel','forest-loss','food-resources'],end:'이산화 탄소 같은 온실 기체가 나와요.',todo:'가까운 길을 함께 걷거나 같이 타면 연료를 덜 태워요.'},
 {id:'meal',site:5,middleId:'food-resources',choices:['food-resources','unused-electricity','trees-absorb'],end:'먹지 않고 버린 음식 때문에도 온실 기체가 나와요.',todo:'먹을 만큼 받아 남기지 않으면 온실 기체를 줄일 수 있어요.'},
 {id:'school-forest',site:8,middleId:'trees-absorb',choices:['trees-absorb','cooling-demand','food-resources'],end:'공기 속 이산화 탄소를 줄이는 데 도움이 돼요.',todo:'나무를 심고 돌보는 것도 기후변화를 줄이는 방법이에요.'}
].map(item=>({...item,middle:relationReasons[item.middleId]}));

// 2026-12-22: the pledge records one action and one reason. Reasons and their links reuse the relation tracker's sentences.
export const practices=[
 {text:'안전하게 다시 쓸 물병 챙기기',reason:'things'},
 {text:'쓰지 않는 조명 확인하기',reason:'electricity'},
 {text:'먹을 만큼 받고 골고루 먹기',reason:'food'},
 {text:'고쳐 쓸 수 있는 물건 살펴보기',reason:'things'}
];
export const practiceReasons={
 electricity:{text:'전기를 덜 써요.',link:relationCases.find(item=>item.id==='classroom').todo},
 things:{text:relationReasons['less-new-production'],link:relationReasons['production-inputs']},
 food:{text:'버리는 음식이 줄어요.',link:relationCases.find(item=>item.id==='meal').todo}
};

export const coastDistricts=[
  {id:'beach',name:'모래 해변',height:1,kind:'environment'},
  {id:'road',name:'해안 도로',height:2,kind:'life'},
  {id:'wetland',name:'하구 습지',height:2,kind:'environment'},
  {id:'homes',name:'낮은 주택가',height:3,kind:'life'},
  {id:'park',name:'언덕 공원',height:4,kind:'environment'},
  {id:'school',name:'높은 학교',height:5,kind:'life'},
];
export const experimentLevels=[1,2,4];

// The three slots of every chain, in order.
export const effectLabels=['변화 · 달라진 일','영향 · 그래서 생긴 일','대응 · 우리가 할 일'];
export const effectChains=[
  {source:'해안 도로',parts:['물이 낮은 도로에 들어와요.','길을 지나기 어려워져요.','안전한 다른 길로 돌아가요.'],kind:'생활'},
  {source:'하구 습지',parts:['습지에 바닷물이 더 많이 들어와요.','습지 생물이 살 곳이 줄어들 수 있어요.','습지 생물이 살 곳을 살피고 지켜요.'],kind:'환경'},
  {source:'도시의 폭염',parts:['매우 더운 날이 이어져요.','밖에서 활동하기 어려워져요.','그늘과 시원한 쉼터를 마련해요.'],kind:'생활'},
  {source:'숲의 가뭄',parts:['비가 적게 오는 날이 이어져요.','흙이 말라 식물이 자라기 어려워져요.','숲에 물이 모자라지 않은지 살피고 나무를 돌봐요.'],kind:'환경'},
];

// Each safe option describes a consequence in this situation. Safety is a prerequisite, never a score.
export const dailyCases=[
  {time:'아침',situation:'햇빛이 밝은 방이에요. 책을 읽으려 해요.',options:[
    ['햇빛이 충분한 창가에서 읽어요.','less','전기를 덜 써요','햇빛만으로 책이 잘 보이면 조명에 쓰는 전기를 아낄 수 있어요.'],
    ['방의 모든 불을 켜요.','more','전기를 더 써요','방 안의 불을 다 켜면 필요 없는 곳까지 전기를 써요.'],
    ['어두운 곳에서 눈을 찡그리며 읽어요.','unsafe']]},
  {time:'등교',situation:'가깝고 안전한 길이에요. 함께 갈 어른이 있어요.',options:[
    ['어른과 함께 걸어요.','less','연료를 쓰지 않아요','가까운 길을 걸으면 연료를 태울 때 나오는 온실 기체를 줄일 수 있어요.'],
    ['자동차를 타고 가요.','more','연료를 써요','이 차는 연료를 태워서 온실 기체가 나와요.'],
    ['차가 많은 길을 혼자 급히 건너요.','unsafe']]},
  {time:'교실',situation:'이동 수업을 가서 교실이 비게 돼요.',options:[
    ['선생님과 확인한 뒤 불을 꺼요.','less','전기를 아낄 수 있어요','빈 교실의 불을 끄면 전기를 아낄 수 있어요.'],
    ['빈 교실의 불을 켜 둬요.','more','전기를 더 써요','빈 교실에도 전등을 켜 두면 전기를 낭비해요.'],
    ['젖은 손으로 전기 기기를 만져요.','unsafe']]},
  {time:'점심',situation:'급식을 먹기 전, 먹을 양을 고를 수 있어요.',options:[
    ['먹을 만큼 받고 부족하면 더 받아요.','less','버릴 음식이 적어요','먹을 만큼 받고 모자라면 더 받아서 버리는 음식을 줄여요.'],
    ['많이 받은 뒤 남은 음식을 버려요.','more','버릴 음식이 많아요','남은 음식을 버리면 음식을 만드는 데 쓴 물과 에너지도 낭비돼요.'],
    ['자원을 아끼려고 점심을 굶어요.','unsafe']]},
  {time:'쉬는 시간',situation:'밖이 매우 더워요. 목도 말라요.',options:[
    ['물을 마시고 그늘에서 쉬어요.','protect','건강을 지켜요','아주 더울 때는 물을 마시고 그늘에서 쉬어요. 건강과 안전이 먼저예요.'],
    ['시원한 실내 쉼터에서 쉬어요.','protect','건강을 지켜요','더울 때는 시원한 곳에서 쉬어야 해요. 건강과 안전이 먼저예요.'],
    ['전기를 아끼려고 더위를 계속 참아요.','unsafe']]},
  {time:'미술 시간',situation:'종이 한쪽 면은 아직 깨끗해요.',options:[
    ['깨끗한 뒷면을 연습에 써요.','less','종이를 아낄 수 있어요','뒷면도 쓰면 새 종이를 아낄 수 있어요.'],
    ['매번 새 종이를 꺼내요.','more','새 종이를 써요','매번 새 종이를 쓰면 종이를 더 많이 만들게 돼요.'],
    ['친구의 필요한 종이를 빼앗아요.','unsafe']]},
  {time:'방과 후',situation:'가방 끈이 풀렸어요. 고치면 다시 쓸 수 있어요.',options:[
    ['어른과 함께 고쳐서 써요.','less','새 천을 덜 써요','가방을 고쳐 쓰면 새 가방을 만들 때 드는 천과 에너지를 아낄 수 있어요.'],
    ['바로 새 가방을 사요.','more','새 천이 더 필요해요','새 가방을 만들려면 천과 에너지가 더 필요해요.'],
    ['풀린 끈으로 무거운 짐을 들어요.','unsafe']]},
  {time:'집에서',situation:'방 안에 아무도 없는데 냉방 중이에요.',options:[
    ['어른과 확인한 뒤 필요한 만큼만 사용해요.','less','전기를 아낄 수 있어요','건강을 지키며 필요할 때만 냉방해요.'],
    ['빈방을 계속 강하게 냉방해요.','more','전기를 더 써요','빈방까지 냉방하면 전기를 더 써요.'],
    ['아픈 가족이 있어도 냉방을 무조건 꺼요.','unsafe']]},
  {time:'저녁',situation:'내일 쓸 물병을 준비해요.',options:[
    ['씻어서 안전하게 다시 쓸 물병을 챙겨요.','less','물병을 다시 써요','물병을 씻어 다시 쓰면 새 물병을 만들 재료를 아낄 수 있어요.'],
    ['매번 새 일회용 물병을 준비해요.','more','새 물병을 써요','일회용 물병을 매번 새로 만들려면 재료가 더 필요해요.'],
    ['씻지 않은 더러운 물병을 써요.','unsafe']]},
  {time:'잠들기 전',situation:'사용을 마친 전기 기기가 있어요.',options:[
    ['어른과 안전하게 전원을 정리해요.','less','전기를 아낄 수 있어요','어른과 안전하게 확인하면서 전기를 아낄 수 있어요.'],
    ['필요 없는 기기를 계속 켜 둬요.','more','전기를 더 써요','사용하지 않는 기기를 계속 켜 두면 전기를 더 써요.'],
    ['혼자 위험한 전선을 고쳐요.','unsafe']]},
];
// 2026-12-18: the day plays five of the ten scenes; rec.choices keeps each answer at its scene's original index.
export const dailyRounds=[0,1,3,4,6];
export const compareCaseIndices=[0,1,3,6];

export const facilities=[
 {id:'trees',name:'그늘나무',reason:'나뭇잎이 햇빛을 가려 줘요.'},
 {id:'shade',name:'그늘 쉼터',reason:'지붕 아래에서 뜨거운 햇빛을 피할 수 있어요.'},
 {id:'pond',name:'빗물 정원',reason:'낮은 정원에 빗물을 잠시 모아 둬요.'},
 {id:'refuge',name:'길 막고 대피',reason:'위험한 길을 막고 안전한 곳으로 대피해요.'},
 {id:'ground',name:'물이 스며드는 길',reason:'길바닥 틈으로 빗물이 스며들어요.'},
];
// Each row in the story artwork pairs one resident's problem with a possible solution.
export const cityDistricts=[
 {id:'school',name:'학교 앞',friend:'다람쥐',line:'학교 앞에서 친구를 기다리는데 햇볕이 따가워!',scene:['heat',0],tools:['trees','ground','shade'],solutions:{trees:'나무 그늘에서 친구를 기다릴 수 있어!',shade:'지붕이 햇빛을 가려 줘서 시원해!'},alternate:{shade:['test',2,0]}},
 {id:'homes',name:'주택가',friend:'강아지',line:'비가 오면 집 앞에 물이 고여. 빗물이 갈 곳이 필요해!',scene:['rain',0],tools:['shade','pond','ground'],solutions:{pond:'낮은 정원에 빗물이 모여서 길에 물이 덜 고여!',ground:'길 틈새로 빗물이 스며들어 걷기 편해졌어!'},alternate:{ground:['test',2,1]}},
 {id:'square',name:'버스 정류장',friend:'토끼',line:'버스를 기다릴 때 햇빛을 가려 줄 지붕이 있으면 좋겠어!',scene:['heat',1],tools:['pond','shade','ground'],solutions:{shade:'이제 지붕 아래에서 버스를 기다릴 수 있어!'}},
 {id:'river',name:'강변 산책길',friend:'수달',line:'강물이 넘쳐서 산책길이 잠겼어. 사람들이 들어오면 위험해!',scene:['rain',1],tools:['ground','shade','refuge'],solutions:{refuge:'길을 막았어. 물이 빠질 때까지 안전한 곳에 있을게!'}},
 {id:'market',name:'마을 시장',friend:'곰',line:'햇볕이 너무 뜨거워. 과일 가게 위를 가려 줄래?',scene:['heat',2],tools:['shade','pond','ground'],solutions:{shade:'가게에 그늘이 생겨서 손님도 나도 한결 시원해!'}},
 {id:'park',name:'놀이터',friend:'고양이',line:'비가 그쳐도 바닥에 물이 고여. 땅으로 스며들면 좋겠어!',scene:['rain',2],tools:['trees','ground','shade'],solutions:{ground:'길바닥 틈으로 물이 스며들어서 웅덩이가 줄었어!'}},
];
export const cityWeather={
 heat:{name:'폭염',pose:'sun-hot',district:5,line:'길에 물은 덜 고이는데, 햇볕이 뜨거워서 벤치에 앉기 힘들어!',scene:['test',0],tools:['pond','shade','ground'],solutions:{shade:'똑같이 더운 날에도 그늘 아래에서 쉴 수 있어!'}},
 rain:{name:'큰비',pose:'storm',district:2,line:'지붕은 있는데 버스에 타는 길에 물이 고였어. 바닥을 바꿔 줄래?',scene:['test',1],tools:['ground','shade','trees'],solutions:{ground:'같은 양의 비가 와도 길에 물이 덜 고여!'}}
};
// One prediction opens each stage that had none (stage 3 already predicts in the coast model). Any choice is accepted;
// the activity says the guess back once the learner has seen the evidence (activity-rules.js guessRecap).
export const stageGuesses={
 0:{question:'요즘은 매우 더운 날이 얼마나 될까요?',how:`해를 옆으로 끌어 ${exampleYears.now[0]}년 줄을 채워요. 해가 많을수록 더운 날이 많아요.`,options:['더 많아졌다고','더 적어졌다고','거의 그대로라고']},
 2:{question:'전기·연료·물건·숲과 이어진 곳은 어디일까요?',how:'이어졌을 것 같은 사진을 모두 눌러 불을 켜요.',options:['몇 곳만 이어졌다고','절반쯤 이어졌다고','거의 모두 이어졌다고']},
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
 {code:'4과16-03',objective:'주민의 불편을 듣고 장소에 맞는 대응 시설을 고른다.'},
 {code:'4과16-03',objective:'같은 조건으로 다시 시험해 도시 설계의 개선을 확인한다.'},
];
export const contentReview={needsReview:true,source:'2022 개정 과학과 교육과정 [4과16-01~03], 경기도교육청 초등 깊이있는 수업 프레임워크 부록(2026-11-08 확인)',reviewer:null,note:'수치는 게임 속 가상 교육 자료이며 실제 관측·예측이 아니다.'};

// One visible idea per activity. Longer explanations and talk prompts live in the existing help.
export const activityLearning=[
 {standard:'4과16-01',lead:'자료는 ',key:'같은 기준',tail:'으로 길게 비교해요.',detail:'같은 장소에서 같은 방법으로 모은 기록을 비교해요. 오늘의 날씨와 여러 해의 기록은 구별해서 살펴요.',question:'두 기록에서 무엇이 달라졌나요? 어느 그림을 보고 알았나요?',bridge:'모은 기록을 들고 다음 활동에서 하루의 기록과 여러 해의 기록을 나눠 봐요.'},
 {standard:'4과16-01',lead:'하루 날씨만으로는 ',key:'긴 변화',tail:'를 알기 어려워요.',detail:'한 번의 눈·추위·소나기만으로 기후변화를 판단하지 않아요. 긴 기간의 기록과 다른 자료를 함께 살펴요.',question:'이 판단을 뒷받침하는 기록은 어느 기간의 자료인가요?',bridge:'긴 기록을 살펴봤어요. 이제 우리 생활의 어떤 활동이 기후변화와 관련되는지 조사해요.'},
 {standard:'4과16-01',lead:'생활 속 ',key:'에너지·자원',tail:' 사용을 찾아요.',detail:'전기는 에너지의 한 형태예요. 연료를 태우면 에너지를 얻어요. 물건과 음식을 만들 때도 재료와 에너지가 쓰여요. 숲의 변화도 함께 살펴요.',question:'이 장면에서 쓰는 것은 무엇인가요? 어디에서 찾았나요?',bridge:'조사한 장면을 다음 활동의 연결 고리로 이어 봐요.'},
 {standard:'4과16-01',lead:'',key:'불필요한 사용 줄이기',tail:'도 기후 대응이에요.',detail:'생활에 필요한 에너지와 자원은 쓰되 낭비를 줄여요. 온실 기체는 지구를 따뜻하게 하는 작용이 있는 공기 속 기체예요. 전기를 만드는 방법에 따라 나오는 양이 달라요.',words:'온실 기체는 지구를 따뜻하게 하는 작용이 있는 공기 속 기체예요.',question:'처음 활동과 마지막 설명을 이어 주는 이유를 내 말로 말해 볼까요?',bridge:'인간 활동과의 관계를 찾았어요. 다음에는 물의 높이가 달라질 때 생활과 환경에 생기는 영향을 실험해요.'},
 {standard:'4과16-02',lead:'',key:'땅 높이와 수위',tail:'를 함께 비교해요.',detail:'수위는 물 표면의 높이예요. 이 모형에서는 낮은 곳부터 물이 닿아요. 실제 해안에는 밀물·파도·둑 등 다른 조건도 있어요. 실험의 한 단계는 실제 몇 년이나 몇 미터를 뜻하지 않아요.',words:'수위는 물 표면의 높이예요. 실제 해안에는 밀물·파도·둑 등 다른 조건도 있어요. 실험의 한 단계는 실제 몇 년이나 몇 미터를 뜻하지 않아요.',question:'내 예상과 달랐던 구역은 어디인가요? 땅 높이와 수위로 설명해 볼까요?',bridge:'모형에서 물이 닿은 곳을 바탕으로 다음 활동에서 사람과 생물의 영향을 생각해요.'},
 {standard:'4과16-02',lead:'',key:'변화 → 영향 → 대응',tail:'으로 이어 생각해요.',detail:'환경이 바뀌면 사람과 생물의 생활도 영향을 받아요. 장소와 조건에 따라 영향이 달라요. 한 번의 폭우나 폭염만 보고 기후가 변했다고 말할 수는 없어요.',question:'같은 변화가 사람과 생물에게 각각 어떤 영향을 줄까요?',bridge:'영향을 알아봤으니 우리 생활에서 안전하게 할 수 있는 대응을 찾아요.'},
 {standard:'4과16-03',lead:'',key:'건강과 안전',tail:'을 먼저 지켜요.',detail:'건강과 안전을 지키면서 필요 없는 사용을 줄여요. 한 번의 행동으로 오늘의 날씨가 바로 바뀌지는 않아요.',words:'지구에 주는 부담은 전기나 연료, 물건을 쓰고 버리면서 환경에 미치는 영향을 말해요.',question:'이 선택은 몸을 보호하면서 무엇의 낭비를 줄이나요?',bridge:'내가 기록한 선택을 다음 활동에서 다른 선택과 나란히 비교해요.'},
 {standard:'4과16-03',lead:'',key:'한 가지 선택',tail:'만 바꿔 비교해요.',detail:'장소와 상황은 같게 두고 생활의 선택만 바꿔요. 생활 만족을 지키면서 자원 사용을 줄일 수 있어요.',words:'지구에 주는 부담은 전기나 연료, 물건을 쓰고 버리면서 환경에 미치는 영향을 말해요.',question:'어떤 선택이 지구에 주는 부담을 줄였나요? 왜 그렇게 생각하나요?',bridge:'약속은 생활에서 직접 실천하고 돌아봐요. 다음에는 우리 동네가 함께 할 수 있는 대응을 설계해요.'},
 {standard:'4과16-03',lead:'',key:'구역의 위험',tail:'에 맞는 시설을 골라요.',detail:'저류지는 빗물을 잠시 모아 두는 곳이에요. 시설마다 돕는 일이 달라요. 대피소는 사람이 피할 공간을 마련해요. 시설을 놓아도 날씨 자체가 바뀌지는 않아요.',words:'빗물 정원은 빗물을 잠시 모아 두는 작은 저류지 역할을 해요. 대피는 안전한 곳으로 피하는 일이에요.',question:'이 구역에는 왜 이 시설이 필요할까요? 다른 시설과 비교해 볼까요?',bridge:'내가 만든 설계를 다음 활동에서 더위와 많은 비 조건으로 시험해요.'},
 {standard:'4과16-03',lead:'',key:'같은 조건',tail:'으로 다시 시험해요.',detail:'같은 날씨로 다시 시험하면, 새로 만든 시설이 어떤 도움이 됐는지 알 수 있어요.',words:'폭염은 매우 심한 더위예요. 게임 속 날씨는 비교를 위해 만든 가상 상황이에요.',question:'같은 비가 왔을 때 정류장 앞길이 어떻게 달라졌나요?',bridge:'열 활동의 기록이 최종 보고로 이어져요. 친구와 까닭을 나누고 생활 속 실천도 계속해요.'}
];
