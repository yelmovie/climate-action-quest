import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
const require=createRequire(import.meta.url),{chromium}=require('../.tools/node_modules/playwright-core');
const browser=await chromium.launch({executablePath:process.env.CHROME||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),headless:true,args:['--mute-audio']});
const page=await browser.newPage({viewport:{width:1280,height:800},serviceWorkers:'block'}),base=process.env.BASE_URL||'http://127.0.0.1:5357',checks=[];
await page.addInitScript(()=>{const Native=window.Audio;window.voicePlayers=[];window.musicPlayers=[];window.Audio=function(...args){const a=new Native(...args);(String(args[0]).includes('/audio/bgm/')?window.musicPlayers:window.voicePlayers).push(a);return a;};});
const playing=()=>page.evaluate(()=>window.voicePlayers.filter(a=>!a.paused).length);
// Music levels glide over 0.2 s (audio.js fade): read them once the glide has settled.
const music=async()=>{await page.waitForTimeout(300);return page.evaluate(()=>{const a=window.musicPlayers.find(a=>!a.paused);return a?(a.gainNode?a.gainNode.gain.value:a.volume):0;});};
// The guide voices live in settings since the 2026-11-22 title screen (우당탕 양식).
const openSettings=async()=>{if(!await page.locator('dialog[open] [data-guide-voice]').count()){await page.locator('[data-settings]').click();await page.locator('dialog[open] [data-guide-voice]').waitFor();}};
const start=async()=>{await openSettings();await page.locator('dialog[open] [data-voice="welcome-1"]').click();await page.waitForFunction(()=>window.voicePlayers.some(a=>!a.paused&&a.currentTime>.05));};
try{
 await page.goto(base+'/#home');await start();assert.equal(await playing(),1);const full=await page.evaluate(()=>JSON.parse(localStorage.getItem('climate-future:sound:v1')||'{}').volume??50)/100;assert.ok(Math.abs(await music()-full*.75)<1e-3);checks.push('background music ducks to three quarters (2026-12-05 mix standard) during actual voice playback');
 await page.locator('dialog[open] [data-voice="welcome-1"]').click();assert.equal(await playing(),0);assert.ok(Math.abs(await music()-full)<1e-3);checks.push('stop restores background music volume');
 await start();await page.locator('dialog[open] [data-voice="home-bubble-new"]').click();assert.ok(await playing()<=1);checks.push('switch to second voice leaves only one media player active');
 await page.keyboard.press('Escape');await page.locator('[data-sound]').click();assert.equal(await playing(),0);await openSettings();await page.locator('dialog[open] [data-voice="welcome-1"]').click();assert.equal(await playing(),0);assert.match(await page.locator('dialog[open] [data-guide-voice]').innerText(),/소리를 켜면/);await page.keyboard.press('Escape');await page.locator('[data-sound]').click();checks.push('global mute stops and blocks voices');
 await start();await page.locator('dialog[open] #replay-story').click();await page.locator('.story-film, .story-dialog').first().waitFor();assert.ok(await playing()<=1);await page.keyboard.press('Escape');assert.equal(await playing(),0);checks.push('story replacement and Escape clean up media');
 await start();await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});assert.equal(await playing(),0);await page.evaluate(()=>delete document.hidden);checks.push('simulated visibilitychange stops native playback');
 await start();await page.evaluate(()=>{location.hash='map';});await page.locator('.map-screen').waitFor();assert.equal(await playing(),0);checks.push('hash route change stops native playback');
 await page.goto(base+'/#home');await page.route('**/assets/audio/voices/welcome-1-lv.mp3',r=>r.abort());await openSettings();await page.locator('dialog[open] [data-voice="welcome-1"]').click();await page.getByText('음성을 불러오지 못했어요. 화면의 글을 읽고 계속할 수 있어요.',{exact:true}).waitFor();assert.equal(await playing(),0);checks.push('network failure leaves text and learning controls available');
 await mkdir('.tmp/voice-check',{recursive:true});await writeFile('.tmp/voice-check/controls.json',JSON.stringify({checks,humanListening:false},null,2));console.log(checks);
}finally{await browser.close();}
