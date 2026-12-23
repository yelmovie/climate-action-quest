import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyCases,dailyRounds,dailyMetrics} from '../src/activity-data.js';
import {voiceLines} from '../src/voice-lines.js';
import {SHEETS} from '../src/stage-sheets.js';
import {SCENES,PILES,pileOf,dayWords,dayHints,lesson,spotOf} from '../src/stage-07-day.js';

const each=fn=>SCENES.forEach((scene,round)=>fn(scene,dailyCases[dailyRounds[round]],round));

test('the three spots of every picture are its three choices, from left to right',()=>{
 assert.deepEqual(SCENES.map(s=>[s.art,s.places.join('')]),[['day-morning','210'],['day-road','102'],['day-lunch','120'],['day-heat','021'],['day-bag','012']]);
 assert.equal(SCENES.length,dailyRounds.length);
 each((scene,item)=>{
  assert.deepEqual([...scene.places].sort(),[0,1,2]);
  assert.equal(item.options.filter(o=>o[2]).length,1,'one spot of each picture gives up safety');
 });
});

test('smoke, hearts and crates pile up exactly as high as the bars stood; danger piles up nothing',()=>{
 assert.equal(PILES.length,dailyMetrics.length);
 each((scene,item)=>item.options.forEach(o=>assert.deepEqual(pileOf(o),o[2]?[]:o[1])));
 assert.equal(dayWords([1,3,1]),'기후 부담 작아요. 건강·생활 잘 지켜요. 사용 자원 조금 써요.');
 assert.equal(dayWords([3,3,3]),'기후 부담 커요. 건강·생활 잘 지켜요. 사용 자원 많이 써요.');
});

test('help goes from the voiced line to the scene and then to the unsafe pick, and never names a safe one',()=>{
 each((scene,item)=>{
  const at=item.options.findIndex(o=>o[2]),hints=dayHints(item,at);
  assert.equal(hints[0],voiceLines['retry-6'].text);assert.ok(hints[1].includes(item.situation));assert.ok(hints[2].includes(item.options[at][0]));
  for(const o of item.options)if(!o[2])assert.ok(hints.every(h=>!h.includes(o[0])));
  item.options.forEach((o,i)=>{if(!o[2])assert.equal(lesson(item,i),o[1][0]===3?'이 선택은 기후 부담이 크고 자원도 많이 써요. 다른 선택과 비교해 봐요.':item.reason);});
 });
});

test('the squirrel stands on the painted floor and every pose is in the sheets',()=>{
 for(const pose of PILES)assert.ok(SHEETS.gauges.poses.includes(pose));
 each((scene,item)=>{
  assert.ok([scene.idle,scene.ouch[0]].every(p=>SHEETS.squirrel.poses.includes(p)));
  scene.places.forEach((choice,at)=>{const [x,y]=spotOf(scene,at,item.options[choice][2]);assert.ok(x>8&&x<92&&y>=66&&y<=90,`${scene.art} ${at}: ${x},${y}`);});
  for(const [,,,,look] of [...scene.air,...scene.fx.flat()])if(look?.includes('/')){const [sheet,pose]=look.split('/');assert.ok(SHEETS[sheet].poses.includes(pose),look);}
 });
});
