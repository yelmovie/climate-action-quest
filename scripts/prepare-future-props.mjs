// Authoring only: cut the generated sheets (originals kept in references) into small WebP sprites.
// Each sheet is a 3x2 grid unless it holds one wide piece. node scripts/prepare-future-props.mjs
import {createRequire} from 'node:module';
import {existsSync} from 'node:fs';
import {mkdir} from 'node:fs/promises';
const require=createRequire(import.meta.url);
let sharp;try{sharp=require('sharp');}catch{sharp=createRequire(process.env.MEDIA_PACKAGE||'/Volumes/T7 Shield/iscreammedia_sc34/2 animal/package.json')('sharp');}
const from='references/generated/map-upgrade-20261130/';
// [sheet, output folder, max width, max height, names...] (one name = the whole sheet, trimmed)
const sheets=[
 ['future-props-sheet','future-city',200,176,'solar','roof-garden','rain-garden','flood-wall','tree-park','wind-turbine'],
 ['medals','map-upgrade',224,224,'medal-0','medal-1','medal-2','medal-3','medal-4','medal-5'],
 ['bits1','map-upgrade',128,128,'badge-check','badge-lock','bead','sparkle','needle','workbench'],
 ['bits2','map-upgrade',256,160,'snow-card','plot','fog','ribbon','burst','pin'],
 ['weather','map-upgrade',144,144,'w-sun','w-cloud','w-rain','w-snow','w-wind','leaf'],
 ['particles','map-upgrade',256,160,'p-rain','p-splash','p-flake','p-dot','p-swoosh','p-cloud'],
 ['board','map-upgrade',1120,300,'board'],
 ['trendline','map-upgrade',800,200,'trendline'],
];
for(const [sheet,folder,width,height,...names] of sheets){
 const src=from+sheet+'.png';if(!existsSync(src)){console.log('missing',src);continue;}
 await mkdir('assets/'+folder,{recursive:true});
 const meta=await sharp(src).metadata(),cw=Math.floor(meta.width/3),ch=Math.floor(meta.height/2);
 for(const [i,name] of names.entries()){
  const cell=names.length===1?await sharp(src).png().toBuffer():await sharp(src).extract({left:(i%3)*cw,top:Math.floor(i/3)*ch,width:cw,height:ch}).png().toBuffer();
  const out=`assets/${folder}/${name}.webp`;
  // Generated sheets carry a faint glow haze around each piece: drop near-transparent pixels so the trim is tight.
  let piece=cell;if(folder==='map-upgrade'){const {data,info}=await sharp(cell).ensureAlpha().raw().toBuffer({resolveWithObject:true});for(let k=3;k<data.length;k+=4)if(data[k]<44)data[k]=0;piece=await sharp(data,{raw:info}).png().toBuffer();}
  await sharp(piece).trim({threshold:8}).resize({width,height,fit:'inside'}).webp({quality:88,alphaQuality:100,effort:5}).toFile(out);
  const m=await sharp(out).metadata();console.log(out,m.width,m.height);
 }
}
