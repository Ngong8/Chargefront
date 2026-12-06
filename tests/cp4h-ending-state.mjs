import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync('chargefront.html','utf8'),context=vm.createContext({});
vm.runInContext(html.match(/function endingPresentation\([^]*?\n}/)[0],context);
for(const mode of ['campaign','endless'])for(const success of [false,true])for(const eligible of [false,true])for(const finalDeath of [false,true]){
 const kind=context.endingPresentation(mode,success,eligible,finalDeath);
 const expected=success?(mode==='campaign'?'campaign_epilogue':'endless_extraction'):mode==='endless'&&eligible&&finalDeath?'emergency_recovery':'game_over';assert.equal(kind,expected);
}
assert(html.includes('if (phase !== P.DEAD && phase !== P.DONE || resultScreen) return;'));
assert(html.includes('if(endingTransition||resultScreen)return;'));
assert(html.includes("document.removeEventListener('keydown',T.input,true)"));
console.log('PASS 32 terminal selection combinations; only confirmed eligible Endless defeat selects emergency recovery');
