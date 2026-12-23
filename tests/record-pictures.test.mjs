import test from 'node:test';
import assert from 'node:assert/strict';
import {pictureChart,pictureKind,groupNames,kindRule} from '../src/record-pictures.js';
import {evidenceSites,observedSites,evidenceTransfer,evidenceContrast} from '../src/activity-data.js';

const shownSites=[...observedSites.map(i=>evidenceSites[i]),...evidenceTransfer.cards,evidenceSites.find(s=>s.id==='warm')];

test('every picture chart keeps the 가상 자료 badge and the one shared axis, 상대 단계 0~8',()=>{
 for(const site of shownSites){const html=pictureChart(site);
  assert.match(html,/<b>가상 자료 · 상대 단계 0~8<\/b>/,site.id);
  assert.ok(!/날 수|눈금|[0-9]일\b|℃|cm|mm|도씨/.test(html.replace(/<[^>]+>/g,' ')),site.id+': no private unit');
  for(const v of [...site.past,...site.now])assert.ok(Number.isInteger(v)&&v>=0&&v<=8,site.id);}
 for(const text of Object.values(kindRule))assert.ok(!/경향|근거|추세|기준점|장기적|확정/.test(text),text);
});

test('one picture is one step: suns are drawn exactly as often as the value, rulers are filled to it, zero stays empty',()=>{
 for(const site of shownSites){const html=pictureChart(site),all=[...site.past,...site.now];
  assert.equal((html.match(/class="pc-col"/g)||[]).length,8,site.id);
  assert.deepEqual([...html.matchAll(/class="pc-col" [^>]*style="--v:(\d)"/g)].map(m=>+m[1]),all,site.id);
  if(pictureKind(site)==='sun')assert.equal((html.match(/pc-sun/g)||[]).length,all.reduce((n,v)=>n+v,0),site.id);
  else assert.equal((html.match(/pc-fill/g)||[]).length,8,site.id);}
});

test('weather records say yesterday and today; long records say 30 years ago and these days with the example years',()=>{
 for(const site of shownSites){const names=groupNames(site);
  if(site.periods){assert.deepEqual(names.map(n=>n[0]),site.periods);for(const g of site.groups)assert.ok(pictureChart(site).includes(g));}
  else{assert.deepEqual(names,[['30년 전','1991~1994년'],['요즘','2021~2024년']]);assert.match(pictureChart(site),/1994년/);assert.match(pictureChart(site),/2024년/);}}
 assert.equal(evidenceContrast.cards.length,2);
});

test('columns that were not looked at yet are blank, and the reading task turns columns into named buttons',()=>{
 const site=evidenceSites[0],part=pictureChart(site,{shown:[[2,1,null,null],[null,null,null,null]]});
 assert.equal((part.match(/pc-sun/g)||[]).length,3);assert.equal((part.match(/pc-blank/g)||[]).length,6);assert.match(part,/2021년 아직 안 봤어요/);
 const find=pictureChart(site,{find:true});assert.deepEqual([...find.matchAll(/data-find="(\d)"/g)].map(m=>+m[1]),[0,1,2,3,4,5,6,7]);
 assert.match(find,/data-find="7" aria-label="2024년 해 8개"/);
 const snow=pictureChart(evidenceSites[2],{find:true});assert.match(snow,/data-find="7" aria-label="오늘 밤 눈 높이 7단계"/);
});
