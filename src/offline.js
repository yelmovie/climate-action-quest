let registration;
export function registerOffline() {
  return registration ??= (async () => {
    if (!('serviceWorker' in navigator)) return null;
    const response = await fetch('/sw.js', { method: 'HEAD' });
    if (!response.ok) return null;
    await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'});
    return navigator.serviceWorker.ready;
  })().catch(error => {
    registration = undefined;
    throw error;
  });
}

export async function prepareOffline(onProgress) {
  const worker = (await registerOffline())?.active;
  if (!worker) throw new Error('Offline preparation requires the deployment build');
  return new Promise((resolve, reject) => {
    const { port1, port2 } = new MessageChannel();
    let timer;
    function end(error) {
      clearTimeout(timer);
      port1.close();
      if (error) reject(error);
      else resolve();
    }
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => end(new Error('Offline download timed out')), 30000);
    };
    port1.onmessage = ({ data }) => {
      if (data.type === 'CACHE_PROGRESS') { resetTimer(); onProgress?.(data.done, data.total); }
      else end(data.type === 'CACHE_READY' ? null : new Error('Offline download failed'));
    };
    resetTimer();
    worker.postMessage({ type: 'CACHE_ALL' }, [port2]);
  });
}

// Check the release on entry, including an old tab restored from the back/forward cache.
// A running game is never interrupted just because the browser found a new worker.
export function outdatedRelease(){
 const worker=navigator.serviceWorker?.controller;
 const version=new URL(import.meta.url).pathname.split('/')[1];
 if(!worker||!version.startsWith('app-'))return Promise.resolve(false);
 return new Promise(resolve=>{
  const {port1,port2}=new MessageChannel();
  const end=changed=>{clearTimeout(timer);port1.close();resolve(changed);};
  const timer=setTimeout(()=>end(false),500);
  port1.onmessage=e=>end(typeof e.data==='string'&&/^[0-9a-f]{12}$/.test(e.data)&&'app-'+e.data!==version);
  try{worker.postMessage({type:'BUILD'},[port2]);}catch{end(false);}
 });
}
