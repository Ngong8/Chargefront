// CP4-F1-D runtime audio verification for the new / changed SFX keys. Loads the game from file:// (the Edge compatibility
// path: <audio>-element fallback pools) or http (Web Audio decode path, `http` argument). Reports, per key:
// file registered, Web Audio buffer decoded, fallback pool ready, request admitted by the mixer and actually started.
// This proves routing and playback only; it cannot judge loudness/character by ear — that stays a manual listening review.
//   CF_ARTIFACT_DIR=<fresh dir> node tests/cp4f-audio.mjs [firefox] [http]
import assert from 'node:assert/strict';
import {mkdirSync, writeFileSync, existsSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createServer} from 'node:http';
import {campaignClick} from './menu-helpers.mjs';

const name = process.argv.includes('firefox') ? 'firefox' : 'edge', viaHttp = process.argv.includes('http');
const out = resolve(process.env.CF_ARTIFACT_DIR || '_playtest/m43/cp4/f-20261113/audio-' + name + (viaHttp ? '-http' : '-file'));
assert(!existsSync(out), 'Use a fresh evidence directory'); mkdirSync(out, {recursive: true});
const pkg = process.env.PLAYWRIGHT_PACKAGE || 'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1105-1297-0_26.1105.1297.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright/index.mjs';
const {chromium, firefox} = await import(pathToFileURL(pkg).href);
const report = {browser: name, mode: viaHttp ? 'http' : 'file', errors: [], keys: {}};
let server = null, url;
if (viaHttp) {
    const root = resolve('.');
    server = createServer((req, res) => { try { const p = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!p.startsWith(root)) throw 0;
        res.setHeader('Content-Type', p.endsWith('.html') ? 'text/html' : p.endsWith('.js') ? 'text/javascript' : p.endsWith('.wav') ? 'audio/wav' : 'application/octet-stream'); res.end(readFileSync(p)); } catch { res.statusCode = 404; res.end(); } });
    await new Promise((r) => server.listen(0, '127.0.0.1', r)); url = `http://127.0.0.1:${server.address().port}/chargefront.html`;
} else url = pathToFileURL(resolve('chargefront.html')).href;
const browser = await (name === 'edge'
    ? chromium.launch({headless: true, executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', args: ['--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']})
    : firefox.launch({headless: true, executablePath: process.env.FIREFOX_PATH || 'C:/Users/User/AppData/Local/ms-playwright/firefox-1572/firefox/firefox.exe'}));
const page = await browser.newPage({viewport: {width: 1280, height: 720}});
page.on('pageerror', (e) => report.errors.push(e.message));
try {
    await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 120000});
    await page.waitForFunction(() => !!window.__cf?.renderer, undefined, {timeout: 120000});
    await campaignClick(page); await page.locator('[data-sound-mode="full"]').click(); await page.locator('#btn-sound-start').click();
    await page.waitForFunction(() => __cf.intro && !__cf.intro.prewarmPending, undefined, {timeout: 120000}); await page.keyboard.press('Enter');
    await page.waitForTimeout(4000);   // let the Web Audio decode / fallback warm-up settle
    const keys = ['relayOnline', 'sampleOnline', 'bayHatch', 'droneLaunch', 'accessOk', 'slidingDoor'];
    report.registered = await page.evaluate((k) => k.map((x) => __cf.sfxKeys.includes(x)), keys);
    for (const key of keys) {
        const r = await page.evaluate(async (k) => {
            const before = __cf.sfxMixStats ? {...__cf.sfxMixStats()} : null;
            __cf.playSfx(k, 0.6, 1);
            await new Promise((res) => setTimeout(res, 250));
            const after = __cf.sfxMixStats ? {...__cf.sfxMixStats()} : null;
            return {before, after, info: __cf.sfxKeyInfo ? __cf.sfxKeyInfo(k) : null};
        }, key);
        report.keys[key] = r;
        console.log(key.padEnd(12), JSON.stringify(r.info), 'requested', r.after && r.before ? r.after.requested - r.before.requested : '?', 'started', r.after && r.before ? r.after.started - r.before.started : '?', 'dropped', r.after && r.before ? r.after.dropped - r.before.dropped : '?');
    }
    report.passed = report.errors.length === 0 && Object.values(report.keys).every((k) => k.after && k.after.started - k.before.started >= 1);
} catch (e) { report.failure = String(e.stack || e); report.passed = false; }
writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
await browser.close(); if (server) await new Promise((r) => server.close(r));
console.log((report.passed ? 'PASS' : 'FAIL') + ' CP4-F audio', name, report.mode, report.failure || '');
if (!report.passed) process.exitCode = 1;
