import assert from 'node:assert/strict';
import {LOOK_FIRST} from '../src/look-again.js';

/** For the browser checks: after a miss the answers rest. Every lit piece of evidence is pressed once more, then they open again.
 *  hint: what the guide line has to say then. Until then it names the lit place and never sends the child to an answer. */
export async function lookAgain(page,press='click',hint){
 const lit=page.locator('.look-here'),line=page.locator('.activity-feedback');await page.locator('.st-shut').waitFor();
 if(await line.count())assert.doesNotMatch(await line.innerText(),/골라|찾아|끼워/);
 if(hint)assert.equal(await line.innerText(),LOOK_FIRST);
 while(await lit.count())await lit.first()[press]();
 await page.locator('.st-shut').waitFor({state:'detached'});
 if(hint)assert.match(await line.innerText(),hint);
}
