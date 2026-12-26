import assert from 'node:assert/strict';
import {LOOK_FIRST} from '../src/look-again.js';

/** For the browser checks: after a miss the answers rest. Every lit piece of evidence is pressed once more, then they open again.
 *  hint: what the guide line has to say then. Until then it names the lit place and never sends the child to an answer. */
export async function lookAgain(page,press='click',hint){
 const lit=page.locator('.look-here'),line=page.locator('.activity-feedback');await page.locator('.st-shut').waitFor();
 // While a plank falls or a scale tips nothing is lit yet, and the guide line does not send the child to a light that is not there.
 assert.ok(await page.evaluate(first=>document.querySelector('.activity-feedback')?.innerText!==first||document.querySelector('.look-here')?.checkVisibility(),LOOK_FIRST),'the guide line names the light before it shines');
 await lit.first().waitFor();
 if(await line.count())assert.doesNotMatch(await line.innerText(),/골라|찾아|끼워/);
 if(hint)assert.equal(await line.innerText(),LOOK_FIRST);
 // Pressing an answer must never count as looking, so no light or tag lies over one. Asked by place: click() on the answer itself does not show it.
 // The box of the drone is empty at its corners: near the edge of a box a light counts only where the answer itself can be met as well. While it flies it lets presses through.
 await page.locator('.s3-away').waitFor({state:'detached'});
 assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.stage [aria-disabled=true]:not(.look-here)')].filter(el=>{const r=el.getBoundingClientRect(),at=[.1,.3,.5,.7,.9];
  return at.some(x=>at.some(y=>{const here=document.elementsFromPoint(r.left+r.width*x,r.top+r.height*y);return here[0]?.closest('.look-here')&&(Math.max(Math.abs(x-.5),Math.abs(y-.5))<.3||here.some(q=>el.contains(q)));}));}).map(el=>el.getAttribute('aria-label')||el.textContent.trim()||el.className)),[],'a light lies over an answer');
 while(await lit.count())await lit.first()[press]();
 await page.locator('.st-shut').waitFor({state:'detached'});
 if(hint)assert.match(await line.innerText(),hint);
}
