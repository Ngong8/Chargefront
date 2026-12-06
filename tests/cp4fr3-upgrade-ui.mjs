// CP4-F-R3: Endless upgrade terminal layout. Draws the real terminal with the three longest upgrade cards at several viewport sizes / zoom levels, logs every
// hudText/hudPill draw call and checks that each text's measured extent stays inside its card; saves screenshots. `CF_SRC=<html>` renders a preserved older build
// (the "before" images); without it the current build is tested.
//   CF_ARTIFACT_DIR=<fresh dir> [CF_SRC=...] node tests/cp4fr3-upgrade-ui.mjs [firefox]
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const expose = `window.__ui={set:(i)=>{const L=[...ENDLESS_RELAY_UPGRADES].filter(u=>u.tier<=3).sort((a,b)=>(b.name+' '+((u2=>u2.next?u2.next():u2.desc)(b)||'')).length-(a.name+' '+((u2=>u2.next?u2.next():u2.desc)(a)||'')).length);endlessUpgradeOffers=[L[0],L[1],L[2]];},
 log:[],rec:false,armed:false};
{const d=drawEndlessUpgradeMenu;drawEndlessUpgradeMenu=function(W,H){window.__ui.rec=window.__ui.armed;try{return d.apply(this,arguments);}finally{window.__ui.rec=false;}};}
{const t=hudText,p=hudPill;hudText=function(text,pos,size,color,align){if(window.__ui.rec)window.__ui.log.push({k:'t',text:String(text),x:pos.x,y:pos.y,size,align});return t.apply(this,arguments);};
 hudPill=function(cx,cy,w,h){if(window.__ui.rec)window.__ui.log.push({k:'p',cx,cy,w,h});return p.apply(this,arguments);};}`;
const S = await openSession({tag: 'fr3-upgrade-ui', expose, sourceHtml: process.env.CF_SRC ? readFileSync(process.env.CF_SRC, 'utf8') : undefined}), {page} = S;
const SIZES = [[1920, 1080], [1280, 720], [1024, 600], [800, 500], [640, 400]];
try {
    await S.boot();
    await page.evaluate(() => { __cf.startEndlessMode(); });
    await page.waitForTimeout(2500);
    await page.evaluate(() => { __cf.setInvulnerable(true); __cf.pause(true); __cf.hideViewmodel(true); __ui.set(); __cf.craft && 0; });
    const results = [];
    for (const [w, h] of SIZES) {
        await page.setViewportSize({width: w, height: h}); await page.waitForTimeout(700);
        await page.evaluate(() => { __cf.openUpgrades(); __ui.set(); __ui.log.length = 0; __ui.armed = true; });
        await page.waitForTimeout(450);
        const log = await page.evaluate(() => { const l = __ui.log.slice(); __ui.armed = false; return l; });
        await page.screenshot({path: S.out + '/upgrade-' + w + 'x' + h + '.png'});
        // overflow check: each text must lie inside the card pill that contains its anchor x/y
        const measure = await page.evaluate((log) => {
            const ctx = document.createElement('canvas').getContext('2d'); const out = {pills: 0, texts: 0, over: []};
            const pills = log.filter((e) => e.k === 'p' && e.w < 300);
            out.pills = pills.length;
            for (const e of log) if (e.k === 't') {
                ctx.font = e.size + 'px "Glitch Slap"'; const tw = ctx.measureText(e.text).width;
                const left = e.align === 'left' ? e.x : e.align === 'right' ? e.x - tw : e.x - tw / 2, right = left + tw;
                const card = pills.find((c) => Math.abs(e.y - c.cy) < c.h / 2 && e.x >= c.cx - c.w / 2 - 2 && e.x <= c.cx + c.w / 2 + 2);
                if (!card) continue; out.texts++;
                if (left < card.cx - card.w / 2 + 2 || right > card.cx + card.w / 2 - 2) out.over.push({text: e.text, left: +left.toFixed(1), right: +right.toFixed(1), card: [+(card.cx - card.w / 2).toFixed(1), +(card.cx + card.w / 2).toFixed(1)], size: e.size});
            }
            return out;
        }, log);
        results.push({w, h, ...measure});
        await page.evaluate(() => { if (__cf.upgradeMenu) __cf.openUpgrades; });
    }
    S.rec('upgrade_ui', {results}, (r) => { if (!process.env.CF_SRC) for (const x of r.results) { assert(x.texts > 6, 'cards not drawn at ' + x.w); assert.equal(x.over.length, 0, 'text overflow at ' + x.w + 'x' + x.h + ': ' + JSON.stringify(x.over)); } });
} catch (e) { S.report.failure = String(e.stack || e); console.error(e); }
await S.close();
