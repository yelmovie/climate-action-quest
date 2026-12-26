import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {SHEETS} from '../src/stage-sheets.js';
import {sprite,cellAt,boardOf,stage,nearest,inside,keepDots,answersShown,tooSoon,loop} from '../src/stage-kit.js';
import {stages} from '../src/state.js';

const root=new URL('../',import.meta.url);

test('a sprite shows exactly one cell of its sheet, and an unknown pose fails loudly instead of showing a wrong picture',()=>{
 for(const [name,s] of Object.entries(SHEETS)){
  assert.equal(s.poses.length,s.cols*s.rows,name);assert.equal(new Set(s.poses).size,s.poses.length,name+': one name per cell');
  const cells=s.poses.map(p=>cellAt(name,p));assert.equal(new Set(cells).size,cells.length,name);
  assert.equal(cells[0],'0% 0%');assert.equal(cells.at(-1),`${s.cols>1?100:0}% ${s.rows>1?100:0}%`,name);
 }
 assert.throws(()=>cellAt('owl','unicorn'),/owl\/unicorn/);assert.throws(()=>cellAt('nothing','x'),/nothing/);
 const still=sprite('owl','owl-think','guest');assert.match(still,/class="sp guest"/);assert.match(still,/aria-hidden="true"/);assert.doesNotMatch(still,/cycle/);
 const run=sprite('squirrel',['basket-run1','basket-run2']);assert.match(run,/class="sp cycle/);assert.match(run,/--at2:/);
});

test('every sheet, board and backdrop named in scripts/stage-art.json ships as a picture and is credited',()=>{
 const cfg=JSON.parse(readFileSync(new URL('scripts/stage-art.json',root),'utf8')),credits=readFileSync(new URL('assets/CREDITS.md',root),'utf8');
 const files=[...Object.keys(cfg.sheets),...cfg.boards.names.map(n=>'board-'+n),...Object.keys(cfg.films).map(n=>'film-'+n),...Object.keys(cfg.single),...Object.keys(cfg.backgrounds).map(n=>'bg-'+n)];
 for(const f of files)assert.ok(existsSync(new URL(`assets/stages/${f}.webp`,root)),f);
 assert.deepEqual(readdirSync(new URL('assets/stages/',root)).filter(f=>!f.startsWith('._')&&f.endsWith('.webp')).map(f=>f.replace('.webp','')).filter(f=>!files.includes(f)),[],'no picture without a source');
 assert.match(credits,/assets\/stages/);
});

test('each of the five facilities opens on its own backdrop, and that picture ships and is credited',()=>{
 const names=stages.map(s=>s.background),credits=readFileSync(new URL('assets/CREDITS.md',root),'utf8');
 assert.equal(new Set(names).size,stages.length,names.join(' '));
 for(const n of names){assert.ok(existsSync(new URL(`assets/${n}.webp`,root)),n);assert.ok(credits.includes(`${n}.webp`),n);}
});

test('the stage puts the question on its own board and keeps scene pieces inside the picture box',()=>{
 const html=stage({art:'hill',board:boardOf('wood','<h2>질문</h2>'),scene:'<b>장면</b>',tray:'<button>답</button>',cls:'s1'});
 assert.match(html,/class="stage s1"/);assert.match(html,/bg-hill\.webp/);assert.match(html,/st-art[^>]*>[\s\S]*장면[\s\S]*<\/div>[\s\S]*board-wood\.webp[\s\S]*질문[\s\S]*st-tray[\s\S]*답/);
});

test('a dropped piece goes to the nearest place that is really under it, or nowhere',()=>{
 const zones=[{x:0,y:0,w:100,h:100},{x:120,y:0,w:100,h:100}];
 assert.equal(nearest(zones,{x:50,y:50}),0);assert.equal(nearest(zones,{x:180,y:20}),1);
 assert.equal(nearest(zones,{x:108,y:50}),0,'a near miss within the margin still lands');
 assert.equal(nearest(zones,{x:400,y:400}),-1);assert.equal(nearest([],{x:0,y:0}),-1);
 assert.equal(inside({x:0,y:0,w:10,h:10},{x:12,y:5},4),true);assert.equal(inside({x:0,y:0,w:10,h:10},{x:12,y:5},1),false);
});

test('words joined by a middle dot are kept on one line and nothing else is touched',()=>{
 assert.equal(keepDots('할 전기·연료·물건·숲을 찾아요.'),'할 <span class="st-keep">전기·연료·물건·숲을</span> 찾아요.');assert.equal(keepDots('점이 없는 글'),'점이 없는 글');
});

// 2026-12-24: under load a redraw took over 0.4 s, the queued second and third taps were handled after it and skipped two observation tools.
test('extra taps are told by the moment they were made, not by when a slow tablet gets round to them',()=>{
 const drawn=ms=>{const end=performance.now()+ms;while(performance.now()<end);},at=made=>{globalThis.event={timeStamp:made};try{return tooSoon(200);}finally{delete globalThis.event;}};
 answersShown();const shown=performance.now();drawn(260);
 assert.equal(at(shown+120),true,'a tap made 0.12 s after the change is still an extra tap');assert.equal(at(shown+240),false,'a tap made after the pause counts');
 assert.equal(tooSoon(200),false,'without an event the clock decides');
 answersShown();assert.equal(at(Date.now()),true,'browsers that stamp events with the wall clock keep the guard');
});

test('no frame runs time backwards: the first one is stamped with the start of its frame, which may lie before the loop began',()=>{
 let next;const steps=[],stop=new AbortController();globalThis.document={hidden:false};globalThis.requestAnimationFrame=fn=>{next=fn;return 1;};globalThis.cancelAnimationFrame=()=>{};
 try{loop(stop.signal,dt=>steps.push(dt));const t=performance.now();next(t-12);next(t+4);next(t+900);stop.abort();}
 finally{delete globalThis.document;delete globalThis.requestAnimationFrame;delete globalThis.cancelAnimationFrame;}
 assert.equal(steps[0],0);assert.equal(steps[1].toFixed(3),'0.016');assert.equal(steps[2],.05,'a long pause is one short step');
});
