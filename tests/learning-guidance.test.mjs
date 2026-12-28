import test from 'node:test';
import assert from 'node:assert/strict';
import {activityLearning,activityStandards} from '../src/activity-data.js';
import {activityAction, activityGuide} from '../src/activity-guide.js';
import {voiceLines} from '../src/voice-lines.js';

test('each activity has a short concept, a reasoning prompt and an explicit learning bridge',()=>{
  assert.equal(activityLearning.length,10);
  activityLearning.forEach((lesson,index)=>{
    assert.equal(lesson.standard,activityStandards[index].code);
    for(const field of ['key','detail','question','bridge'])assert.ok(lesson[field]?.trim(),`${index} ${field}`);
    assert.ok((lesson.lead+lesson.key+lesson.tail).length<=42,`${index} compact concept`);
  });
  assert.match(activityLearning[1].detail,/하루|한 번/);
  assert.match(activityLearning[2].detail,/연료를 태우면 에너지를 얻어요/);
  assert.match(activityLearning[4].detail,/밀물|파도/);
  assert.match(activityLearning[5].detail,/한 번/);
  assert.match(activityLearning[7].bridge,/직접 실천/);
  assert.match(activityLearning[9].detail,/같은 날씨/);
  assert.match(activityLearning[9].words,/가상/);
});

test('next actions identify the missing step and exact touch target',()=>{
  assert.match(activityAction(0,{collected:[]}),/하얀 상자를 눌러/);
  assert.match(activityAction(0,{collected:['summer'],open:2}),/줄무늬 막대를 눌러/);
  assert.match(activityAction(0,{collected:['summer'],open:2,reveal:20}),/해를 왼쪽에서 오른쪽으로/);
  assert.match(activityAction(0,{collected:['summer'],compared:['summer','snow'],open:2,reveal:100}),/알맞은 말/);
  assert.match(activityAction(0,{collected:['summer'],open:0}),/다음 도구/);
  assert.match(activityAction(1,{spanOk:true,checked:false}),/동그라미/);
  assert.match(activityAction(1,{found:true}),/도장/);
  assert.match(activityAction(3,{}),/널빤지/);
  assert.match(activityAction(4,{prediction:[]}),/깃발/);
  assert.match(activityAction(4,{prediction:['beach']}),/실험 시작/);
  assert.match(activityAction(5,{order:[]}),/먼저 일어난/);
  assert.match(activityAction(5,{order:[0]}),/그다음/);
  assert.match(activityAction(5,{order:[2,0,1]}),/빼거나|자리를 바꿔요/);
  assert.match(activityAction(8,{plan:[]}),/느낌표/);
  assert.match(activityAction(8,{plan:[],place:1,view:'choose'}),/그림으로 끌어요/);
  assert.match(activityAction(8,{plan:['trees','pond','shade','refuge','shade','ground']}),/설계를 저장/);
  assert.match(activityAction(9,{weather:"heat",view:"map"}),/느낌표/);assert.match(activityAction(9,{weather:"heat",view:"choose",place:5}),/시설을 누르거나/);
  assert.match(activityAction(7,{round:4,practice:0,practiceReason:'things'}),/실천 약속/);
});

test('each activity help recording reads the standalone deeper hint', () => {
  for (let i=0; i<10; i++) {
    for (const record of i===4 ? [{}, {ran:true}] : [{}]) {
      const id=i===4 ? (record.ran ? 'hint-4b' : 'hint-4a') : 'hint-'+i;
      assert.equal(voiceLines[id].text, activityGuide(i,record).deeper, id);
    }
  }
});
