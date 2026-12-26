import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {facilities,cityDistricts,CITY_BUDGET} from '../src/activity-data.js';
import {evaluateCity,planCost} from '../src/activity-core.js';
import {PLOTS,boxOf,leftOn,easedOn,place,stillTapping,brickRows,plotsHtml} from '../src/island-board.js';
import {muchLeft} from '../src/stage-09-island.js';
import {cityTestGaps,PLOT_LIMIT} from '../src/activity-rules.js';

const good=['shade','pond','shade','pond','trees','trees'];

test('six plots lie inside the painting in the order of the districts and never touch each other',()=>{
 const boxes=PLOTS.map((_,i)=>boxOf(i));
 assert.equal(boxes.length,cityDistricts.length);
 for(const b of boxes)assert.ok(b.x>0&&b.y>0&&b.x+b.w<100&&b.y+b.h<100);
 for(const row of [[0,1,2],[3,4,5]])assert.deepEqual([...row].sort((a,b)=>boxes[a].x-boxes[b].x),row,'left to right');
 for(let i=0;i<3;i++)assert.ok(boxes[i].y+boxes[i].h<boxes[i+3].y,'the back row stays behind the front row');
 for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){const a=boxes[i],b=boxes[j];assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,`${i} and ${j} overlap`);}
 // The two smallest stages: a phone lying down (820 wide) and a phone upright (374 wide, picture at 1.6).
 for(const w of [820,374*1.6])for(const b of boxes)assert.ok(b.w/100*w>=48&&b.h/100*w*9/16>=48,`a finger fits on a ${w} wide picture`);
});

test('the pictures on a plot are exactly the numbers of evaluateCity',()=>{
 for(const id of [null,...facilities.map(f=>f.id)]){
  const plan=cityDistricts.map(()=>id),heat=evaluateCity(plan,'heat').districts,rain=evaluateCity(plan,'rain').districts;
  cityDistricts.forEach((d,i)=>{
   const left=leftOn(id,i),eased=easedOn(id,i);
   assert.deepEqual(left,{heat:heat[i].risk,rain:rain[i].risk});
   assert.deepEqual({heat:left.heat+eased.heat,rain:left.rain+eased.rain},{heat:d.heat,rain:d.rain});
   if(id)assert.ok(left.heat+left.rain<=4,'one row of pictures is enough once something is built');
  });
 }
});

test('placing: a facility goes in, the same one again comes out, another one takes its place',()=>{
 const empty=Array(6).fill(null);
 assert.deepEqual(place(empty,2,undefined),{plan:empty,kind:'choose'},'a plot without a chosen facility changes nothing');
 const one=place(empty,2,'shade');assert.equal(one.kind,'built');assert.deepEqual(one.plan,[null,null,'shade',null,null,null]);assert.deepEqual(empty,Array(6).fill(null),'the plan it was given stays as it was');
 assert.deepEqual(place(one.plan,2,'shade'),{plan:empty,kind:'emptied'});
 assert.deepEqual(place(one.plan,2,'pond'),{plan:[null,null,'pond',null,null,null],kind:'built'});
});

test('a burst of taps on a plot that was just built or emptied counts as one, a slow tap counts again',()=>{
 let last={plot:2,tool:'shade',at:1000};
 for(const now of [1200,1640,2080]){last=stillTapping(last,2,'shade',now);assert.ok(last,'every tap of the burst starts the time anew');}
 assert.equal(stillTapping(last,2,'shade',2530),null,'after a rest of 450 ms the tap counts again');
 assert.equal(stillTapping({plot:2,tool:'shade',at:1000},3,'shade',1100),null,'another plot is built at once');
 assert.equal(stillTapping({plot:2,tool:'shade',at:1000},2,'pond',1100),null,'another facility takes its place at once');
});

test('bricks: never more than 18, and a city that is too dear stays as it was',()=>{
 const full=['refuge','refuge','refuge','refuge',null,null];assert.equal(planCost(full),16);
 assert.deepEqual(place(full,4,'refuge'),{plan:full,kind:'short'});
 assert.equal(place(full,4,'shade').kind,'built','two bricks are still there');
 assert.deepEqual(place(good,1,'refuge').plan[1],'refuge');assert.equal(planCost(place(good,1,'refuge').plan),17);
 const all=['refuge',...good.slice(1)];assert.equal(planCost(all),CITY_BUDGET);
 assert.deepEqual(place(all,1,'refuge'),{plan:all,kind:'short'},'the facility that stood there stays');
 const dear=Array(6).fill('refuge');assert.equal(place(dear,0,'refuge').kind,'emptied','taking out always works, also in a save that is too dear');
});

test('too few bricks: every facility on the island, and no bare plot, says that a tap takes it out',()=>{
 const plan=['shade','refuge',null,'refuge',null,null],plots=out=>plotsHtml(plan,{out}).split('</button>').slice(0,6);
 plots(true).forEach((html,i)=>{assert.equal(html.includes('>빼기</b>'),!!plan[i]);assert.equal(/aria-label="[^"]*누르면 빠져요/.test(html),!!plan[i]);});
 for(const html of plots(false))assert.doesNotMatch(html,/빼기|빠져요/);
});

test('the pile is one picture per brick and shrinks from the top',()=>{
 assert.deepEqual(brickRows(CITY_BUDGET),[6,5,4,3]);
 for(let n=0;n<=CITY_BUDGET;n++){const rows=brickRows(n);assert.equal(rows.reduce((a,b)=>a+b,0),n);rows.slice(1).forEach((v,i)=>assert.ok(!v||rows[i]===6-i,'a row starts only on a full one'));}
});

test('words on the two island screens stay easy',async()=>{
 for(const file of ['island-board.js','stage-09-island.js','stage-10-storm.js']){
  const text=await readFile(new URL('../src/'+file,import.meta.url),'utf8');
  assert.doesNotMatch(text,/경향|근거|추세|기준점|장기적|확정/,file);
 }
});

test('a plan that leaves much danger names the plots to look at; a careful plan is kept at once',()=>{
 assert.deepEqual(muchLeft(good),[]);
 const same=muchLeft(cityDistricts.map(()=>'trees'));assert.deepEqual(same.map(m=>cityDistricts[m.i].name),['낮은 주택가','강변 산책길']);
 for(const f of facilities)for(const {i,line} of muchLeft(cityDistricts.map(()=>f.id))){
  const left=leftOn(f.id,i);assert.ok(Math.max(left.heat,left.rain)>PLOT_LIMIT);assert.ok(line.startsWith(cityDistricts[i].name)&&line.includes(`${left.heat>PLOT_LIMIT?left.heat:left.rain}단계`),line);
  assert.ok(facilities.every(x=>!line.includes(x.name)),'it never says what to build');
 }
});
