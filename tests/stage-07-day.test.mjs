import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyCases,dailyRounds} from '../src/activity-data.js';
import {voiceLines} from '../src/voice-lines.js';
import {SHEETS} from '../src/stage-sheets.js';
import {SCENES,dayHints,lesson,spotOf} from '../src/stage-07-day.js';

const each=fn=>SCENES.forEach((scene,round)=>fn(scene,dailyCases[dailyRounds[round]],round));

test('the three spots of every picture are its three choices, from left to right',()=>{
 assert.deepEqual(SCENES.map(s=>[s.art,s.places.join('')]),[['day-morning','210'],['day-road','102'],['day-lunch','120'],['day-heat','021'],['day-bag','012']]);
 assert.equal(SCENES.length,dailyRounds.length);
 each((scene,item)=>{
  assert.deepEqual([...scene.places].sort(),[0,1,2]);
  assert.equal(item.options.filter(o=>o[1]==='unsafe').length,1,'one spot of each picture gives up safety');
 });
});

test('explain a consequence directly, including both safe ways to cool down',()=>{
 each((scene,item)=>item.options.forEach(([,impact,,reason],i)=>{
  const text=lesson(item,i);
  if(impact==='unsafe')return assert.equal(text,voiceLines['retry-6'].text);
  assert.ok(text.includes(reason));assert.doesNotMatch(text,/하트|연기 돌|상자/);
  if(impact==='protect')assert.equal(text,reason);
  else assert.match(text,impact==='less'?/지구에 주는 부담이 줄어요/:/지구에 주는 부담이 커져요/);
 }));
});

test('help goes from the voiced line to the scene and then to the unsafe pick, and never names a safe one',()=>{
 each((scene,item)=>{
  const at=item.options.findIndex(o=>o[1]==='unsafe'),hints=dayHints(item,at);
  assert.equal(hints[0],voiceLines['retry-6'].text);assert.ok(hints[1].includes(item.situation));assert.ok(hints[2].includes(item.options[at][0]));
  for(const o of item.options)if(o[1]!=='unsafe')assert.ok(hints.every(h=>!h.includes(o[0])));
 });
});

test('the squirrel stands on the painted floor and every pose is in the sheets',()=>{
 each((scene,item)=>{
  assert.ok([scene.idle,scene.ouch[0]].every(p=>SHEETS.squirrel.poses.includes(p)));
  scene.places.forEach((choice,at)=>{const [x,y]=spotOf(scene,at);assert.ok(x>8&&x<92&&y>=66&&y<=90,`${scene.art} ${at}: ${x},${y}`);});
  for(const [,,,,look] of [...scene.air,...scene.fx.flat()])if(look?.includes('/')){const [sheet,pose]=look.split('/');assert.ok(SHEETS[sheet].poses.includes(pose),look);}
 });
});
