// CP5 WP6: cold start timing (fresh browser per run): navigation -> __cf.renderer ready -> 60 frames rendered; plus Endless start (arena build). Test tooling only.
import { openSession } from '../../../../tests/helpers/cp4d-session.mjs';
const S = await openSession({ tag: 'startup', expose: 'window.__suEndless=()=>{const t=performance.now();campaignProfile.campaignComplete=true;__cf.startEndlessMode({});return performance.now()-t;};' });
try {
  const t0 = Date.now(); await S.boot(); const ready = Date.now() - t0;
  const nav = await S.page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd }; });
  await S.page.waitForFunction(() => (window.__cfPerf?.summary().frames || 0) >= 60, undefined, { timeout: 120000 });
  const firstFrames = Date.now() - t0;
  const endless = await S.page.evaluate(() => __suEndless());
  console.log('STARTUP', JSON.stringify({ readyMs: ready, framesMs: firstFrames, dcl: Math.round(nav.dcl), load: Math.round(nav.load), endlessStartMs: Math.round(endless) }));
} catch (e) { S.report.failure = e.stack; console.error(e); } finally { await S.close(); }
