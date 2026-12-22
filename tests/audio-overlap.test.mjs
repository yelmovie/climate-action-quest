import test from 'node:test';
import assert from 'node:assert/strict';
import { createThemeEffects } from '../src/theme-effects.js';
import { createAudio, ACTIVITY_CUES, ANSWER_CUES, MAP_CUES } from '../src/audio.js';

// 2026-12-22 sound overlap audit (probe + earshot, .tmp/audio-overlap-20261222).

test('an answer cue replaces the answer cue still ringing; fight and reward cues keep ringing together', async () => {
 const original = { document: globalThis.document, fetch: globalThis.fetch, AudioContext: globalThis.AudioContext };
 const doc = new EventTarget(); doc.hidden = false; globalThis.document = doc;
 const started = [];
 globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });
 const param = () => ({ value: 1, setValueAtTime(){}, linearRampToValueAtTime(){}, exponentialRampToValueAtTime(){} });
 globalThis.AudioContext = class {
  constructor(){ this.state = 'running'; this.currentTime = 0; this.destination = {}; }
  createGain(){ return { gain: param(), connect(){}, disconnect(){} }; }
  createOscillator(){ return { frequency: param(), connect(){}, disconnect(){}, start(){}, stop(){} }; }
  createBufferSource(){ const s = { playbackRate: param(), connect(g){ return g; }, disconnect(){}, start(){ started.push(this); }, stop(){ this.stopped = true; } }; return s; }
  decodeAudioData(){ return Promise.resolve({ duration: .6 }); }
  suspend(){ return Promise.resolve(); } resume(){ return Promise.resolve(); } close(){ return Promise.resolve(); }
 };
 try {
  const effects = createThemeEffects('climate', () => ({ muted: false, enabled: true, volume: .25 }), { samples: { ...ACTIVITY_CUES, ...MAP_CUES }, single: ANSWER_CUES });
  effects.unlock(); effects.prepare(); await new Promise(r => setTimeout(r, 0));
  effects.play('retry'); const wrong = started.at(-1);
  effects.play('success'); const right = started.at(-1);
  assert.equal(wrong.stopped, true, 'the wrong-answer glide stops when the right-answer chime starts');
  effects.play('map-hit-1');
  assert.notEqual(right.stopped, true, 'a fight cue does not cut the answer cue');
  effects.play('collect');
  assert.equal(right.stopped, true, 'the next activity cue replaces the chime');
  assert.ok(started.slice(-4, -2).every(s => !s.stopped), 'the fight cue rings on under the activity cue');
  effects.dispose();
 } finally { Object.assign(globalThis, original); }
});

test('a voice on the very first tap ducks the music from its set level, never from the full default', () => {
 const original = { document: globalThis.document, Audio: globalThis.Audio, AudioContext: globalThis.AudioContext, location: globalThis.location };
 const doc = new EventTarget(); doc.hidden = false; globalThis.document = doc;
 globalThis.location = { href: 'https://game.test/', origin: 'https://game.test' };
 const froms = [];
 globalThis.Audio = class extends EventTarget {
  constructor(src){ super(); this.src = src; this.paused = true; this.currentTime = 0; this.volume = 1; }
  play(){ this.paused = false; return Promise.resolve(); }
  pause(){ this.paused = true; }
 };
 // Like a real AudioParam before the first render: value only changes when it is assigned, scheduled sets do not show yet.
 globalThis.AudioContext = class {
  constructor(){ this.state = 'running'; this.currentTime = 0; this.destination = {}; }
  resume(){ return Promise.resolve(); } suspend(){ return Promise.resolve(); } close(){ return Promise.resolve(); }
  decodeAudioData(){ return Promise.reject(new Error('no data')); }
  createGain(){ return { context: this, gain: { value: 1, cancelScheduledValues(){}, setValueAtTime(v){ froms.push(v); }, linearRampToValueAtTime(){} }, connect(){}, disconnect(){} }; }
  createMediaElementSource(){ return { connect(){} }; }
 };
 let audio;
 try {
  audio = createAudio({ getItem(){ return null; }, setItem(){} });
  audio.unlock(); audio.duckVoice(true);
  assert.ok(froms.length >= 2);
  assert.ok(froms.every(v => v <= .5), `music levels scheduled: ${froms}`);
 } finally { audio?.dispose(); Object.assign(globalThis, original); }
});
