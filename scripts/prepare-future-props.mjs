// Authoring only: cut the six future-city props out of the generated 3x2 sheet (original kept in references).
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
let sharp;try{sharp=require('sharp');}catch{sharp=createRequire(process.env.MEDIA_PACKAGE||'/Volumes/T7 Shield/iscreammedia_sc34/2 animal/package.json')('sharp');}
const src='references/generated/map-upgrade-20261130/future-props-sheet.png';
const names=['solar','roof-garden','rain-garden','flood-wall','tree-park','wind-turbine'];
for(const [i,name] of names.entries()){
 const cell=await sharp(src).extract({left:(i%3)*512,top:Math.floor(i/3)*512,width:512,height:512}).png().toBuffer();
 const out=`assets/future-city/${name}.webp`;
 await sharp(cell).trim({threshold:8}).resize({height:176,width:200,fit:'inside'}).webp({quality:86,alphaQuality:100,effort:5}).toFile(out);
 const m=await sharp(out).metadata();console.log(out,m.width,m.height,m.hasAlpha);
}
