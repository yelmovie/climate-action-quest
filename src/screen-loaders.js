const styles = new Map();
export function loadStyle(name, anchor) {
  if (styles.has(name)) return styles.get(name);
  const promise = new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL(name, import.meta.url);
    link.onload = resolve;
    link.onerror = () => {
      styles.delete(name);
      link.remove();
      reject(new Error(`Stylesheet unavailable: ${name}`));
    };
    document.head.insertBefore(link, document.getElementById(anchor));
  });
  styles.set(name, promise);
  return promise;
}

// Each illustrated stage brings its own style; the pictures load with the screen that shows them.
const STAGE_STYLES = ['stage-01-tools', 'stage-02-records', 'stage-03-drone', 'stage-04-bridge', 'stage-05-tank', 'stage-06-theater', 'stage-07-day', 'stage-08-scale', 'stage-09-island', 'stage-10-storm'];

export async function loadActivity(index) {
  const [module] = await Promise.all([
    import('./activities.js'),
    // These are the activity's dependencies. Request them together on entry
    // so a slow connection doesn't pay one round trip for each import level.
    import('./activity-data.js'),
    import('./activity-guide.js'),
    import('./activity-playback.js'),
    import('./stage-kit.js'),
    import('./stage-sheets.js'),
    import('./record-pictures.js'),
    import('./island-board.js'),
    loadStyle('./activity-screen.css', 'glass-style'),
    loadStyle('./stage-kit.css', 'glass-style'),
    loadStyle(`./${STAGE_STYLES[index]}.css`, 'glass-style'),
  ]);
  return module;
}

export async function loadNews() {
  const [module] = await Promise.all([import('./finale-news.js'), loadStyle('./stage-kit.css', 'glass-style'), loadStyle('./finale-news.css', 'glass-style')]);
  return module;
}

export function waitForScreen(pending, signal, deadline = 10000) {
  return new Promise((resolve, reject) => {
    const finish = settle => value => {
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
      settle(value);
    };
    const fail = finish(reject);
    const cancel = () => fail(signal.reason);
    const timer = setTimeout(() => fail(new Error('Screen load timed out')), deadline);
    if (signal.aborted) cancel();
    else signal.addEventListener('abort', cancel, { once: true });
    pending.then(finish(resolve), fail);
  });
}

export async function loadMapArt(parrot, walk, signal) {
  const request = new AbortController();
  const cancel = () => request.abort();
  if (signal.aborted) cancel();
  else signal.addEventListener('abort', cancel, { once: true });
  const image = async (src, priority = 'auto') => {
    const picture = new Image();
    picture.fetchPriority = priority;
    picture.src = src;
    const detach = () => picture.removeAttribute('src');
    if (request.signal.aborted) detach();
    else request.signal.addEventListener('abort', detach, { once: true });
    try { await picture.decode(); return picture; }
    finally { request.signal.removeEventListener('abort', detach); }
  };
  try {
    return await waitForScreen(Promise.all([
      image('/assets/village.webp', 'high'), image('/assets/field-team.webp'), image(parrot),
      // The standing portrait is a usable fallback for the optional walking sheet.
      waitForScreen(image(walk), request.signal, 2500).catch(() => null),
    ]), request.signal, 20000);
  } finally {
    signal.removeEventListener('abort', cancel);
    request.abort();
  }
}
