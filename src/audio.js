import { createThemeEffects } from './theme-effects.js';
import {SOUND_KEY} from './state.js';
// Suno tracks (originals in references/suno). The final theme is level matched to the main theme (+2.6 dB, 2026-12-05). The main theme loops; the final theme plays once, then the main theme carries on quietly.
const tracks={main:'/assets/audio/bgm/main-theme.mp3',final:'/assets/audio/bgm/final-theme-lv.mp3'};
// Map encounter cues from the shared CC0 library (assets/CREDITS.md). Wind carries the swing and the
// villain's exit, matching the climate unit; the hit lands 80 ms after the press (the swing's wind-up).
const sfx=name=>`/assets/audio/sfx/${name}.mp3`;
const swing={src:sfx('wind-whoosh-02'),gain:.55};
// Levels (2026-12-05, earshot momentary max at the default effect size 25): feedback and minor cues sit within 2 LU
// of their group (activity feedback about -34, villain minor cues about -35); the hit crescendo, the rare card and the
// set jingle are louder on purpose, footsteps stay soft.
export const MAP_CUES={
 'map-hit-1':[swing,{src:sfx('hit-light-01'),at:.08,gain:.75,rate:1.08}],
 'map-hit-2':[swing,{src:sfx('hit-light-01'),at:.08,gain:.9,rate:.9}],
 'map-hit-3':[swing,{src:sfx('hit-heavy-03'),at:.08},{src:sfx('wind-whoosh-03'),at:.3,gain:.6,rate:.85}],
 // Last villain: the jingle ends (~2.75 s) before the map finale opens the final theme (2.92 s).
 'map-victory':[swing,{src:sfx('hit-heavy-03'),at:.08},{src:sfx('wind-whoosh-03'),at:.3,gain:.6,rate:.85},{src:sfx('victory-jingle-04'),at:.45,gain:.8,rate:1.05}],
 'map-contact':[{src:sfx('hurt-bump-01'),gain:1}],
 // A wrong answer to a villain's concept question: the activities' own try-again cue, not a bump.
 'map-retry':[{src:sfx('wrong-glide-01'),gain:.64}],
 'map-appear':[{src:sfx('villain-appear-03'),gain:.56}],
 // A map node opens: a quick airy swipe, then small bells 0.12 s later.
 'map-open':[{src:sfx('open-03'),gain:.61},{src:sfx('twinkle-03'),at:.12,gain:.48}],
};
// Map footsteps, alternated: 0.6 of the effect size (0.15 at the default 25).
export const STEP_CUES={
 'map-step-1':[{src:sfx('step-01'),gain:.6}],
 'map-step-2':[{src:sfx('step-02'),gain:.6}],
};
// Celebration jingles are left to finish: the map finale and its final theme wait for them (celebrating()).
const JINGLES=['map-victory','card-complete'];
// Achievement card cues (map-reward-cards.js), same CC0 library: fly in and out, reveal (the two rarest
// cards take the longer jingle), land in the slot, full set.
export const CARD_CUES={
 'card-whoosh':[{src:sfx('wind-whoosh-03'),gain:.8}],
 'card-reveal':[{src:sfx('reward-01'),gain:.8}],
 'card-epic':[{src:sfx('reward-03'),gain:.8}],
 'card-slot':[{src:sfx('pickup-01'),gain:.8}],
 'card-complete':[{src:sfx('victory-jingle-01'),gain:.8}],
};
// Activity cues, same CC0 library: each kind of handling has its own short sound (collect = a notebook page and a
// small bell, experiment = water for the coast model, test = wind for the city test). Taps stay the interface tone.
export const ACTIVITY_CUES={
 success:[{src:sfx('correct-04'),gain:.64}],
 // Wrong answer (2026-12-06): a soft low glide down, coded (no library sound read as "wrong"; retry-01 read as a
 // success chime). Same gain as success: -19.5 vs -18.2 LUFS played, villain hit -18.5.
 retry:[{src:sfx('wrong-glide-01'),gain:.64}],
 collect:[{src:sfx('page-01'),gain:.9},{src:sfx('twinkle-02'),at:.12,gain:.5}],
 connect:[{src:sfx('pickup-02'),gain:1}],
 place:[{src:sfx('drop-01'),gain:1}],
 experiment:[{src:sfx('water-splash-04'),gain:.9}],
 test:[{src:sfx('wind-whoosh-03'),gain:.8}],
 hint:[{src:sfx('open-01'),gain:.76}],
};
// Answer outcomes: one at a time (theme-effects `single`), so quick taps never lay a chime over the wrong-answer glide.
export const ANSWER_CUES=['success','retry','collect'];
const MIX='20261205';
export function createAudio(storage){
 // Mix standard of 2026-12-05 (_shared/AUDIO-MIX-STANDARD-20261205.md, earshot): with lines at about -13.6 LUFS the
 // music sits 6-8 LU under them, 8-10 LU while a line plays. Music size 50 by default; mix marks saves made under it.
 let settings={bgm:true,sfx:true,voice:true,volume:50,sfxVolume:25,mix:MIX},quiet=false,voiceQuiet=false,focused=false,unlocked=false,last=0,scene='main',finale=false,finalDone=false,stepTurn=0,ringUntil=0;
 const players={};
 // Effects follow their own size; the music size applies to the background tracks only.
 const effects=createThemeEffects('climate',()=>({enabled:settings.sfx,muted:quiet,volume:settings.sfxVolume/100}),{samples:{...MAP_CUES,...CARD_CUES,...STEP_CUES,...ACTIVITY_CUES},single:ANSWER_CUES});
 try{const s=JSON.parse(storage.getItem(SOUND_KEY));if(s){settings.bgm=s.bgm!==false;settings.sfx=s.sfx!==false;settings.volume=Number.isFinite(s.volume)?Math.max(0,Math.min(100,s.volume)):50;
 // Saves from before the split kept one shared size; start the effect size from it.
 settings.sfxVolume=Number.isFinite(s.sfxVolume)?Math.max(0,Math.min(100,s.sfxVolume)):settings.volume;
 // The old music default (25) moves to the new one once; any other size the user picked stays.
 if(s.mix!==MIX&&settings.volume===25)settings.volume=50;
 // Voices followed the effect switch until they got their own: older saves carry that value over.
 settings.voice=typeof s.voice==='boolean'?s.voice:settings.sfx;}}catch{}
 const want=()=>finale?'final':scene;
 function player(name){
  let a=players[name];
  if(!a){a=new Audio(tracks[name]);a.loop=name==='main';a.preload='auto';a.addEventListener('ended',()=>{if(name==='final'){finalDone=true;syncMusic();}});players[name]=a;}
  return a;
 }
 // Music level changes glide over 0.2 s instead of jumping (voice ducking, focus, quiet films, leaving the ending).
 // a.target is the level being reached; a paused track takes it at once.
 // iPad Safari ignores el.volume, so the music runs through a GainNode on the effects' AudioContext: one per element,
 // same origin only. Without Web Audio (or if the hookup fails) el.volume is used as before.
 function gainOf(a){
  if(a.gainNode!==undefined)return a.gainNode;
  const ctx=effects.context;if(!ctx)return null;
  a.gainNode=null;
  try{if(new URL(a.src,location.href).origin===location.origin){const g=ctx.createGain();ctx.createMediaElementSource(a).connect(g);g.connect(ctx.destination);a.volume=1;a.gainNode=g;}}catch{}
  return a.gainNode;
 }
 function fade(a,target){
  clearInterval(a.fading);a.target=target;
  const g=gainOf(a);
  if(g){const p=g.gain,t=g.context.currentTime;p.cancelScheduledValues(t);
   // value is assigned too: a scheduled set does not show in p.value until the context has rendered, and a duck in the
   // same instant (a voice on the very first tap) would then glide down from the node's full default (2026-12-22).
   if(a.paused){p.value=target;p.setValueAtTime(target,t);}else{p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(target,t+.2);}
   return;}
  if(a.paused||Math.abs(a.volume-target)<.001){a.volume=target;return;}
  const from=a.volume,start=performance.now();
  a.fading=setInterval(()=>{const k=Math.min(1,(performance.now()-start)/200);a.volume=from+(target-from)*k;if(k===1)clearInterval(a.fading);},20);
 }
 function syncMusic(){
  // After the 30-second final theme the ending, certificate and map finale are not left silent:
  // the main theme carries on a little lower (×0.85) until the screen or dialog is left.
  const rest=want()==='final'&&finalDone,name=rest?'main':want();
  for(const key in players)if(key!==name)players[key].pause();
  if(!unlocked||!settings.bgm||document.hidden){players[name]?.pause();return;}
  const a=player(name);
  // Ducked under character voices and concept films instead of stopping.
  // A line or a narrated film ducks the music to ×0.75 (-2.5 dB); reading time (activities, the villain question) and the
  // rest after the final theme step it back to ×0.85 (-1.4 dB). At size 50: main -19.9 / -22.4 / -21.3 LUFS.
  fade(a,Math.max(0,Math.min(1,settings.volume/100))*(quiet||voiceQuiet?.75:focused||rest?.85:1));
  // A suspended context (after the tab was hidden) would keep the routed music silent.
  if(a.gainNode&&a.gainNode.context.state==='suspended')a.gainNode.context.resume().catch(()=>{});
  if(a.paused)a.play().catch(()=>{});
 }
 function setTrack(nextScene,nextFinale){
  const before=want();scene=nextScene;finale=nextFinale;
  if(want()==='final'&&before!=='final'){finalDone=false;if(players.final)players.final.currentTime=0;}
  syncMusic();
 }
 function stopEffect(){effects.stop();ringUntil=0;}
 // The first gesture also fetches the small map and card cue files (~160 KB) so the first villain greeting is ready.
 function unlock(){unlocked=true;effects.unlock();effects.prepare();syncMusic();}
 // false: sound is not possible yet (no gesture, or the audio context is still waking) and the caller may try again.
 // Interface tones replace one another; fight and reward cues and footsteps are never cut by them (theme-effects.js).
 function effect(name='success'){
  if(!unlocked)return false;
  if(!settings.sfx||quiet||document.hidden)return;
  const now=performance.now();if(name==='tap'&&now-last<100)return;last=now;
  const length=effects.play(name);
  if(typeof length==='number'&&JINGLES.includes(name))ringUntil=now+length*1000;
  return length;
 }
 // One footstep, alternating the two files with a slightly different speed each time; half size under a voice.
 function step(){
  if(!unlocked||!settings.sfx||quiet||document.hidden)return false;
  return effects.step('map-step-'+(stepTurn++%2+1),{gain:voiceQuiet?.5:1,rate:1+(Math.random()*2-1)*.06});
 }
 const visibility=()=>{syncMusic();if(document.hidden)stopEffect();};document.addEventListener('visibilitychange',visibility);
 // A blocked first play() is retried on the next tap.
 const retry=()=>{if(unlocked)syncMusic();};document.addEventListener('pointerdown',retry);
 return {settings,unlock,effect,step,stopSteps:()=>effects.stopStep(),prepareEffects:kinds=>effects.prepare(kinds),
  celebrating:()=>performance.now()<ringUntil,
  music(name){setTrack(name==='final'?'final':'main',finale);},
  // The finale opens after the last card's jingle has finished (map-encounters.js celebrating), so nothing is cut here.
  mapFinale(open){setTrack(scene,!!open);},
  duckVoice(value){voiceQuiet=value;syncMusic();},
  focus(value){if(focused!==!!value){focused=!!value;syncMusic();}},
  // A concept film mutes new effects; the completion tone that is already ringing is left to finish.
  quiet(value){quiet=value;syncMusic();},
  save(){effects.sync();syncMusic();if(!settings.sfx)stopEffect();try{storage.setItem(SOUND_KEY,JSON.stringify(settings));}catch{}},
  // The header button covers music, effects and voices together.
  anyOn:()=>settings.bgm||settings.sfx||settings.voice,
  // true once a gesture has happened: before it, a voice is not tried at all (the browser would refuse it).
  ready:()=>unlocked,
  toggle(){const on=!(settings.bgm||settings.sfx||settings.voice);settings.bgm=on;settings.sfx=on;settings.voice=on;this.save();if(on)effect('tap');},
  dispose(){effects.dispose();for(const key in players)players[key].pause();stopEffect();document.removeEventListener('visibilitychange',visibility);document.removeEventListener('pointerdown',retry);}};
}
