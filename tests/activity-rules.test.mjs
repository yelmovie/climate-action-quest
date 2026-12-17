import test from 'node:test';
import assert from 'node:assert/strict';
import {humanSites,resourceCategories,relationCases,relationReasons} from '../src/activity-data.js';
import {gradeResource,gradeRelation,savedRelationId,cityTestCriteria,cityTestFeedback} from '../src/activity-rules.js';

const relation=id=>relationCases.find(item=>item.id===id);
test('investigation topics separate use contexts while keeping electricity inside energy',()=>{
 const expected=['electricity','transport-fuel','electricity','production','forest','production','transport-fuel','production','forest','electricity'];
 for(const [i,site] of humanSites.entries()){
  assert.equal(gradeResource(site,expected[i]).accepted,true,site.name);
  for(const category of resourceCategories)assert.equal(gradeResource(site,category.id).accepted,category.id===expected[i],site.name+' / '+category.id);
 }
 assert.ok(resourceCategories.every(item=>item.name!=='자원과 에너지'));
 const retry=gradeResource(humanSites[0],'production');
 assert.match(retry.feedback,/전기도 에너지/);
 assert.match(retry.feedback,/조명·기기의 전기 사용/);
 assert.match(retry.feedback,/장면에 직접 적힌 활동/);
 assert.equal(gradeResource(humanSites[0],'unknown').accepted,false);
 assert.match(gradeResource(humanSites[7],'electricity').feedback,/만들고 쓰는 데 필요한 재료/);
});

test('each relation has exactly one reason that joins the scene to its result, independent of order',()=>{
 for(const item of relationCases){
  assert.equal(item.choices.length,3);assert.equal(new Set(item.choices).size,3);
  assert.ok(item.choices.every(id=>Object.hasOwn(relationReasons,id)),item.id);
  for(const choices of [item.choices,[...item.choices].reverse()]){
   const graded=choices.map(id=>gradeRelation({...item,choices},id));
   assert.deepEqual(graded.map(g=>g.accepted),choices.map(id=>id===item.middleId),item.id);
   assert.deepEqual(graded.map(g=>g.text),choices.map(id=>relationReasons[id]));
  }
  // After the link: what we can do. After a miss: reread the scene, without the answer.
  assert.equal(gradeRelation(item,item.middleId).feedback,item.todo);
  const wrong=gradeRelation(item,item.choices[1]).feedback;
  assert.match(wrong,/장면 글을 다시/);assert.ok(!wrong.includes(item.middle));
  // The scene and the result never print the answer card itself.
  assert.ok(!item.end.includes(item.middle.slice(0,-1))&&!humanSites[item.site].scene.includes(item.middle.slice(0,-1)),item.id);
 }
 assert.equal(gradeRelation(relation('classroom'),'trees-absorb').accepted,false);
 assert.equal(gradeRelation(relation('classroom'),'unknown').accepted,false);
});

test('in-progress choices retain their meaning; a removed card simply asks again',()=>{
 const item=relation('repair');
 assert.equal(savedRelationId(item,{selected:0,checked:false}),'less-new-production');
 assert.equal(gradeRelation(item,savedRelationId(item,{selected:0})).accepted,true);
 assert.equal(savedRelationId(item,{selectedId:'appearance-only',checked:false}),null);
 assert.equal(savedRelationId(item,{checked:true}),item.middleId);
 assert.equal(savedRelationId({...item,choices:[...item.choices].reverse()},{selectedId:'less-new-production'}),'less-new-production');
 assert.equal(savedRelationId(item,{selectedId:'unknown',checked:true}),null);
 assert.equal(savedRelationId(item,{}),null);
});

const results=(heat,rain)=>({heat:{total:heat},rain:{total:rain}});
test('city criteria explain totals immediately below, equal to, and above the first sum',()=>{
 const before=results(2,15);
 assert.deepEqual([cityTestCriteria(before,results(8,8)).total,cityTestCriteria(before,results(8,8)).passed],[16,true]);
 assert.deepEqual([cityTestCriteria(before,results(8,9)).total,cityTestCriteria(before,results(8,9)).passed],[17,true]);
 const nine=cityTestCriteria(before,results(9,9));
 assert.equal(nine.total,18);assert.equal(nine.limit,17);assert.equal(nine.totalExcess,1);
 assert.equal(nine.heatExcess,0);assert.equal(nine.rainExcess,0);assert.equal(nine.passed,false);
 assert.equal(cityTestCriteria(results(10,10),results(11,7)).heatExcess,1);
 assert.equal(cityTestCriteria(results(10,10),results(7,11)).rainExcess,1);
 assert.equal(cityTestCriteria(before,{}).ready,false);
});

test('the 9/9 rejection explains the actual excess instead of asking for an arbitrary higher score',()=>{
 const feedback=cityTestFeedback(results(2,15),results(9,9));
 assert.match(feedback,/가상 점수/);assert.match(feedback,/둘을 더하면 18/);assert.match(feedback,/첫 설계의 17까지/);assert.match(feedback,/더한 값을 1 더 줄여/);
 assert.match(cityTestFeedback(results(2,15),results(8,9)),/세 가지 약속을 모두 지켰/);
});
