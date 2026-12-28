import test from 'node:test';
import assert from 'node:assert/strict';
import {cityDistricts,facilities} from '../src/activity-data.js';
import {applyTool,residentPlan,townMap,residentScene,sceneArt} from '../src/island-board.js';
test('all six residents can be helped, all choices match artwork and each miss supports a retry',()=>{
 const frames=new Set();
 for(const [i,site] of cityDistricts.entries()){
  assert.equal(new Set(site.tools).size,3);
  assert.ok(site.tools.some(id=>!site.solutions[id]));
  assert.ok(Object.keys(site.solutions).every(id=>site.tools.includes(id)));
  frames.add(sceneArt(site,null).join('-'));
  for(const id of site.tools){
   assert.ok(facilities.some(f=>f.id===id));
   const r={plan:residentPlan([]),place:i,view:'choose'};
   assert.ok(residentScene(r).includes(site.line));
   const built=applyTool(r,id);
   assert.equal(built,!!site.solutions[id]);assert.equal(r.plan[i],built?id:null);
   if(built){
    frames.add(sceneArt(site,id).join('-'));
    assert.ok(residentScene(r).includes(site.solutions[id]));
    r.showBefore=true;assert.ok(residentScene(r).includes(site.line));assert.equal(r.plan[i],id);
   }else{
    assert.equal(r.view,'choose');assert.equal(r.miss,id);
    assert.ok(applyTool(r,Object.keys(site.solutions)[0]));
   }
  }
 }
 assert.equal(frames.size,14);
 assert.equal(facilities.some(f=>'cost' in f||'heat' in f||'rain' in f),false);
});
test('revisiting a location preserves the old choice until another solution is selected',()=>{
 const plan=residentPlan(['trees','pond','shade','refuge','shade','ground']);
 const r={plan,place:0,view:'choose'};
 assert.equal(applyTool(r,'ground'),false);assert.equal(plan[0],'trees');
 assert.equal(applyTool(r,'shade'),true);assert.equal(plan[0],'shade');
 assert.equal(applyTool(r,'trees'),false);
 assert.equal(residentPlan(['stones','shade',null,'refuge']).filter(Boolean).length,1);
 const html=townMap(plan);assert.doesNotMatch(html,/벽돌|불꽃|물방울/);assert.equal(html.match(/data-district=/g).length,6);
});
