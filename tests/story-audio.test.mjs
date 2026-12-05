import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../src/audio.js';

test('Suno music starts on the first gesture, switches to the final theme and respects ducking, mute, hidden and close boundaries', () => {
 // Levels glide over 0.2 s; level() is the level being reached (the test below checks the glide itself).
 const level = p => p.target ?? p.volume;
 const original = { document: globalThis.document, Audio: globalThis.Audio };
 const doc = new EventTarget();
 doc.hidden = false;
 globalThis.document = doc;
 const players = [];
 globalThis.Audio = class extends EventTarget {
  constructor(src){ super(); this.src = src; this.paused = true; this.currentTime = 0; this.volume = 1; players.push(this); }
  play(){ this.paused = false; return Promise.resolve(); }
  pause(){ this.paused = true; }
 };
 const track = name => players.find(p => p.src.endsWith(name));
 let audio;
 try {
  audio = createAudio({ getItem(){ return null; }, setItem(){} });
  audio.duckVoice(true); // Safe before the first user gesture.
  assert.equal(players.length, 0);
  audio.unlock();
  const main = track('/assets/audio/bgm/main-theme.mp3');
  assert.equal(main.paused, false);
  assert.equal(main.loop, true);
  assert.equal(level(main), .5 * .75);
  audio.duckVoice(false);
  assert.equal(level(main), .5);
  audio.quiet(true);
  assert.equal(main.paused, false);
  assert.equal(level(main), .5 * .75);
  audio.quiet(false);

  audio.music('final');
  const final = track('/assets/audio/bgm/final-theme-lv.mp3');
  assert.equal(main.paused, true);
  assert.equal(final.paused, false);
  assert.equal(final.loop, false);
  final.paused = true; final.dispatchEvent(new Event('ended'));
  assert.equal(final.paused, true); // The final theme plays once;
  assert.equal(main.paused, false); // the main theme then carries on underneath instead of silence.
  assert.equal(level(main), .5 * .85);
  audio.duckVoice(true);
  assert.equal(level(main), .5 * .75);
  audio.duckVoice(false);
  audio.save();
  assert.deepEqual([final.paused, main.paused, level(main)], [true, false, .5 * .85]);
  audio.music('main');
  assert.equal(main.paused, false);
  assert.equal(level(main), .5); // Leaving the ending restores the usual size.

  audio.mapFinale(true);
  assert.equal(main.paused, true);
  assert.equal(final.paused, false);
  assert.equal(final.currentTime, 0);
  final.paused = true; final.dispatchEvent(new Event('ended'));
  assert.deepEqual([main.paused, level(main)], [false, .5 * .85]); // Staying in the map finale past the theme.
  audio.mapFinale(false);
  assert.equal(final.paused, true);
  assert.equal(main.paused, false);
  assert.equal(level(main), .5);

  audio.settings.bgm = false;
  audio.save();
  assert.equal(main.paused, true);
  audio.settings.bgm = true;
  audio.save();
  assert.equal(main.paused, false);
  doc.hidden = true;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(main.paused, true);
  doc.hidden = false;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(main.paused, false);
 } finally {
  audio?.dispose();
  assert.equal(players.every(p => p.paused), true);
  Object.assign(globalThis, original);
 }
});

test('music level changes glide instead of jumping, and reading time steps the music back', async () => {
 const original = { document: globalThis.document, Audio: globalThis.Audio };
 const doc = new EventTarget(); doc.hidden = false; globalThis.document = doc;
 const players = [];
 globalThis.Audio = class extends EventTarget {
  constructor(src){ super(); this.src = src; this.paused = true; this.currentTime = 0; this.volume = 1; players.push(this); }
  play(){ this.paused = false; return Promise.resolve(); }
  pause(){ this.paused = true; }
 };
 let audio;
 try {
  audio = createAudio({ getItem(){ return null; }, setItem(){} });
  audio.unlock();
  const main = players[0];
  assert.equal(main.volume, .5); // a starting track takes its level at once
  audio.focus(true);
  assert.equal(main.target, .5 * .85);
  assert.ok(main.volume > .5 * .85); // not a jump
  await new Promise(done => setTimeout(done, 260));
  assert.ok(Math.abs(main.volume - .5 * .85) < 1e-9);
  audio.duckVoice(true); // a voice ducks further than reading time
  assert.equal(main.target, .5 * .75);
  audio.duckVoice(false); audio.focus(false);
  assert.equal(main.target, .5);
 } finally { audio?.dispose(); Object.assign(globalThis, original); }
});

test('with Web Audio the music level goes through one GainNode per track (iPad Safari ignores el.volume)', () => {
 const original = { document: globalThis.document, Audio: globalThis.Audio, AudioContext: globalThis.AudioContext, location: globalThis.location };
 const doc = new EventTarget(); doc.hidden = false; globalThis.document = doc;
 globalThis.location = { href: 'https://game.test/', origin: 'https://game.test' };
 const players = [], sources = [];
 globalThis.Audio = class extends EventTarget {
  constructor(src){ super(); this.src = src; this.paused = true; this.currentTime = 0; this.volume = 1; players.push(this); }
  play(){ this.paused = false; return Promise.resolve(); }
  pause(){ this.paused = true; }
 };
 // A fake context: setValueAtTime / linearRampToValueAtTime record the planned value.
 globalThis.AudioContext = class {
  constructor(){ this.state = 'running'; this.currentTime = 0; this.destination = {}; }
  resume(){ this.state = 'running'; return Promise.resolve(); }
  suspend(){ return Promise.resolve(); }
  close(){ return Promise.resolve(); }
  decodeAudioData(){ return Promise.reject(new Error('no data')); }
  createGain(){ const ctx = this, gain = { value: 1, planned: 1, cancelScheduledValues(){}, setValueAtTime(v){ this.planned = v; }, linearRampToValueAtTime(v){ this.planned = v; } }; return { context: ctx, gain, connect(){}, disconnect(){} }; }
  createMediaElementSource(el){ sources.push(el); return { connect(){} }; }
 };
 let audio;
 try {
  audio = createAudio({ getItem(){ return null; }, setItem(){} });
  audio.unlock();
  const main = players[0];
  assert.ok(main.gainNode, 'the main theme is routed through a GainNode');
  assert.equal(main.volume, 1);
  assert.equal(main.gainNode.gain.planned, .5);
  audio.duckVoice(true); assert.equal(main.gainNode.gain.planned, .5 * .75);
  audio.duckVoice(false); audio.focus(true); assert.equal(main.gainNode.gain.planned, .5 * .85);
  audio.focus(false); audio.settings.volume = 80; audio.save(); assert.equal(main.gainNode.gain.planned, .8);
  audio.music('final'); audio.music('main');
  assert.equal(sources.filter(el => el === main).length, 1, 'an element is connected only once');
  assert.equal(main.volume, 1);
 } finally { audio?.dispose(); Object.assign(globalThis, original); }
});
