import {mkdir,cp,readFile,writeFile,readdir,rm} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root=resolve('.'),dist=join(root,'dist');
for(const file of await readdir(join(root,'src')))if(!file.startsWith('._')&&file.endsWith('.js'))execFileSync(process.execPath,['--check',join(root,'src',file)],{stdio:'pipe'});
// Start from an empty dist so moved or deleted assets never linger in the deploy or the offline cache list.
await rm(dist,{recursive:true,force:true});
await mkdir(dist,{recursive:true});
// Jua is only used when concept videos are rendered (films/ has its own copy); the web screens never load it.
for(const p of ['index.html','manifest.webmanifest','src','assets'])await cp(join(root,p),join(dist,p),{recursive:true,filter:path=>{const name=path.split(/[\\/]/).pop();return !name.startsWith('._')&&!/^jua-.*\.woff2$/.test(name);}});
const files=[];
// exFAT drives add macOS "._*" metadata files while copying; they must never enter the offline cache list.
async function walk(dir,prefix=''){for(const f of await readdir(dir,{withFileTypes:true})){if(f.name.startsWith('._'))continue;const rel=prefix+'/'+f.name;if(f.isDirectory())await walk(join(dir,f.name),rel);else if(!f.name.endsWith('.md')&&f.name!=='sw.js')files.push(rel);}}
await walk(dist);
const hash=createHash('sha256');
hash.update(await readFile(new URL(import.meta.url)));
for(const f of files.sort())hash.update(await readFile(join(dist,f)));
const version=hash.digest('hex').slice(0,12);
// A document, its module graph and lazy styles must share one release, even if
// an older service worker still controls the first navigation after deployment.
// Keep the /src URLs for already open pages. Only cache the versioned copy offline.
const release='app-'+version;
const shell=join(dist,'index.html');
const html=(await readFile(shell,'utf8')).replaceAll('/src/', '/'+release+'/');
await cp(join(dist,'src'),join(dist,release),{recursive:true});
await writeFile(shell,html);
const cacheFiles=files.map(file=>file==='/index.html'?'/':file.replace('/src/','/'+release+'/'));
await writeFile(join(dist,'sw.js'),`const CACHE='climate-${version}'; const FILES=${JSON.stringify(cacheFiles)};
const BUILD='${version}';
const isGameCache=k=>/^climate-[a-f0-9]{12}$/.test(k);
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const old=(await caches.keys()).filter(k=>isGameCache(k)&&k!==CACHE);
 const existing=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 // The old app had no update listener. Detect the specific incompatible pair
 // (original island module and new town stylesheet), not just an old cache.
 const mixed=await Promise.all(old.map(async k=>{
  const cache=await caches.open(k);
  const [code,style]=await Promise.all([cache.match('/src/stage-09-island.js'),cache.match('/src/island-board.css')]);
  if(!code||!style)return false;
  return !(await code.text()).includes('townMap')&&(await style.text()).includes('.stage.town');
 }));
 await self.clients.claim();
 await Promise.all(old.map(k=>caches.delete(k)));
 // A WindowClient's hash can still name the first screen of a running game.
 // Resume from the game's saved route instead. Never guess which of several tabs to move.
 if(existing.length===1&&mixed.some(Boolean)){
  const client=existing[0],u=new URL(client.url);
  if(client.visibilityState==='visible'&&u.origin===self.location.origin&&u.pathname==='/'&&!u.searchParams.has('town')){
   u.hash='';u.searchParams.set('town',BUILD);
   client.navigate(u.href).catch(()=>{});
  }
 }
})()));
self.addEventListener('message',e=>{
 if(e.data?.type==='BUILD'&&e.ports[0])e.ports[0].postMessage(BUILD);
});
let preparation;
const listeners=new Set();
async function prepare(report){
 const cache=await caches.open(CACHE);
 let done=0;
 // A few concurrent requests keep the explicit download moving without flooding the connection.
 for(let i=0;i<FILES.length;i+=4)await Promise.all(FILES.slice(i,i+4).map(async file=>{
  if(!(await cache.match(file)))await cache.add(file);
  report({type:'CACHE_PROGRESS',done:++done,total:FILES.length});
 }));
}
self.addEventListener('message',e=>{
 const port=e.ports[0];if(e.data?.type!=='CACHE_ALL'||!port)return;
 listeners.add(port);
 preparation??=prepare(data=>listeners.forEach(listener=>listener.postMessage(data))).finally(()=>preparation=null);
 e.waitUntil(preparation.then(()=>port.postMessage({type:'CACHE_READY'}),()=>port.postMessage({type:'CACHE_ERROR'})).finally(()=>{listeners.delete(port);port.close();}));
});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;e.respondWith((async()=>{
 const cache=await caches.open(CACHE);
 if(e.request.mode==='navigate'&&new URL(e.request.url).pathname==='/'){
  try{
   const doc=await fetch(e.request,{cache:'no-cache'});
   if(doc.ok){
    await cache.put('/',doc.clone()).catch(()=>{});
    return doc;
   }
   return await cache.match('/')||doc;
  }catch{return await cache.match('/')||Response.error();}
 }
 const cached=await cache.match(e.request);
 if(cached){
  const range=e.request.headers.get('range');
  if(range){const bytes=await cached.arrayBuffer(),match=/^bytes=(\\d*)-(\\d*)$/.exec(range),start=match?(match[1]?Number(match[1]):Math.max(0,bytes.byteLength-Number(match[2]))):NaN,end=match&&match[1]&&match[2]?Math.min(bytes.byteLength-1,Number(match[2])):bytes.byteLength-1;
   if(!match||(!match[1]&&!match[2])||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=bytes.byteLength||end<start)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+bytes.byteLength}});
   return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':cached.headers.get('content-type')||'application/octet-stream','Content-Range':'bytes '+start+'-'+end+'/'+bytes.byteLength,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}});
  }return cached;
 }
 try{
  const response=await fetch(e.request);
  const key=e.request.mode==='navigate'&&new URL(e.request.url).pathname==='/'?'/':e.request;
  if(response.ok&&response.status===200&&!e.request.headers.has('range'))await cache.put(key,response.clone()).catch(()=>{});
  return response;
 }catch{return e.request.mode==='navigate'?await cache.match('/')||Response.error():Response.error();}
})())});`);
console.log(`배포본 준비: dist · ${files.length} files · cache ${version}`);
