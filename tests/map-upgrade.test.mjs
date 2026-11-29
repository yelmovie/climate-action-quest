import test from 'node:test';
import assert from 'node:assert/strict';
import {pickWeather,trendSegments,WEATHER} from '../src/map-weather.js';
import {FUTURE_PLOTS,plotItem,paintFutureCity} from '../src/future-city.js';
import {freshState} from '../src/state.js';
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))};};
test('today\'s weather never repeats the previous visit and survives a broken storage',()=>{
 const store=memory();let last=null;
 for(let i=0;i<40;i++){const w=pickWeather(store,()=>i%10/10);assert.notEqual(w.id,last);last=w.id;}
 assert.ok(WEATHER.includes(pickWeather({getItem(){throw 0;},setItem(){throw 0;}},()=>.99)));
});
test('climate band follows records and villain fights, never the weather',()=>{
 const s=freshState();assert.deepEqual(trendSegments(s),Array(5).fill('unseen'));
 s.completed=[0,1,2,3];s.mapHits={0:3,1:2};
 assert.deepEqual(trendSegments(s),['clear','covered','unseen','unseen','unseen']);
});
const stub=()=>{const calls={drawImage:0,ellipse:0};return {calls,ctx:new Proxy({},{get:(_,k)=>k in calls?()=>calls[k]++:k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true})};};
test('cleared districts grow their props; others keep empty sites; workbench layout wins',()=>{
 const image={complete:true,naturalWidth:20,naturalHeight:20},images=Array(6).fill(image);
 const {calls,ctx}=stub();paintFutureCity(ctx,{images,completed:id=>id===1});
 assert.equal(calls.drawImage,FUTURE_PLOTS[1].length);
 const all=stub();paintFutureCity(all.ctx,{images,plot:image,completed:id=>id===1});
 assert.equal(all.calls.drawImage,FUTURE_PLOTS.flat().length,'every other plot shows the empty site');
 assert.equal(plotItem(2,0,{2:{0:2}}),2);assert.equal(plotItem(2,0,{2:{0:9}}),FUTURE_PLOTS[2][0][2]);
});
