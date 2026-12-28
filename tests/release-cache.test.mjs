import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,mkdir,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {runInNewContext} from 'node:vm';

test('a build pins the module graph and late-loaded styles together and recovers mixed legacy tabs',async t=>{
 const tmp=await mkdtemp(join(tmpdir(),'climate-release-'));
 t.after(()=>rm(tmp,{recursive:true,force:true}));
 for(const d of ['src','assets'])await mkdir(join(tmp,d));
 const input={'src/main.js':'import("./lesson.js");','src/lesson.js':'// lesson','src/late.css':'@import url("./town.css");','src/town.css':'.stage.town{}','index.html':'<link href="/src/late.css"><script src="./src/main.js"></script>','manifest.webmanifest':'{}'};
 for(const [file,body] of Object.entries(input))await writeFile(join(tmp,file),body);
 const read=file=>readFile(join(tmp,'dist',file),'utf8');
 const build=()=>execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/build.mjs',import.meta.url))],{cwd:tmp});
 build();
 const html=await read('index.html'),prefix=html.match(/app-[0-9a-f]{12}/)[0];
 assert.ok(html.includes('/'+prefix+'/main.js')&&html.includes('/'+prefix+'/late.css')&&!html.includes('/src/'));
 for(const file of ['lesson.js','town.css'])assert.equal(await read(prefix+'/'+file),input['src/'+file]);
 const script=await read('sw.js');
 async function activate({legacy=true,mixed=true,windows=1,visible=true}={}){
  const handlers={},redirects=[],deleted=[];
  const client={url:'https://example.test/#activity/2',visibilityState:visible?'visible':'hidden',navigate:async url=>redirects.push(url)};
  const self={location:{origin:'https://example.test'},addEventListener:(k,h)=>handlers[k]=h,
   clients:{matchAll:async()=>Array(windows).fill(client),claim:async()=>{}}};
  const caches={keys:async()=>['climate-0123456789ab','unrelated'],delete:async k=>deleted.push(k),
   open:async()=>({match:async path=>({text:async()=>path.endsWith('.js')?(legacy?'islandStage':'townMap'):(mixed?'.stage.town':'.isl-plot')})})};
  runInNewContext(script,{self,caches,URL});
  let job;handlers.activate({waitUntil:p=>{job=p;}});await job;
  assert.deepEqual(deleted,['climate-0123456789ab']);
  return redirects;
 }
 assert.deepEqual(await activate(),['https://example.test/?town='+prefix.slice(4)]);
 for(const opts of [{legacy:false},{mixed:false},{windows:2},{visible:false}])assert.deepEqual(await activate(opts),[]);
 await writeFile(join(tmp,'src/town.css'),'.stage.town{color:black}');
 build();assert.ok(!(await read('index.html')).includes(prefix));
});
