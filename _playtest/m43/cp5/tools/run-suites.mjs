// CP5 sequential suite runner (test tooling only; never touches production files or real saves).
// Usage: node _playtest/m43/cp5/tools/run-suites.mjs <manifest.txt> <runDir> [edge|firefox|node] [--only=a,b]
// Manifest lines: "<suite-name> | <test file> [args...] [| precreate]"; '#' comments allowed.
// Each suite gets a fresh CF_ARTIFACT_DIR under <runDir>/art/<suite> (pre-created only when flagged).
// Writes <runDir>/summary.tsv (name, PASS/FAIL/TIMEOUT, exit code, seconds) and <runDir>/logs/<suite>.log.
import { spawn } from 'node:child_process';
import { readFileSync, mkdirSync, appendFileSync, createWriteStream, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const [manifest, runDirArg, mode = 'edge'] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const timeoutS = Number((process.argv.find(a => a.startsWith('--timeout=')) || '--timeout=900').slice(10));
const runDir = resolve(runDirArg);
mkdirSync(resolve(runDir, 'logs'), { recursive: true });
mkdirSync(resolve(runDir, 'art'), { recursive: true });
const env = {
    ...process.env,
    PLAYWRIGHT_PACKAGE: process.env.PLAYWRIGHT_PACKAGE || 'C:/Users/User/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs',
    PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH || 'C:/Users/User/AppData/Local/Temp/claude/s/346356141625/scratchpad/pw-browsers',
};
const lines = readFileSync(manifest, 'utf8').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
for (const line of lines) {
    const [name, cmd, flag = ''] = line.split('|').map(s => s.trim());
    if (only.length && !only.includes(name)) continue;
    const args = cmd.split(/\s+/);
    if (mode === 'firefox' && !args.includes('firefox')) args.push('firefox');
    const art = resolve(runDir, 'art', name);
    if (flag.includes('precreate')) mkdirSync(art, { recursive: true });
    const log = createWriteStream(resolve(runDir, 'logs', name + '.log'));
    const t0 = Date.now();
    const code = await new Promise(done => {
        const child = spawn(process.execPath, args, { cwd: process.cwd(), env: { ...env, CF_ARTIFACT_DIR: art } });
        let timedOut = false;
        const timer = setTimeout(() => { timedOut = true; child.kill(); }, timeoutS * 1000);
        child.stdout.pipe(log, { end: false }); child.stderr.pipe(log, { end: false });
        child.on('close', c => { clearTimeout(timer); done(timedOut ? 'TIMEOUT' : c); });
    });
    log.end();
    const status = code === 0 ? 'PASS' : code === 'TIMEOUT' ? 'TIMEOUT' : 'FAIL';
    appendFileSync(resolve(runDir, 'summary.tsv'), [name, status, code, Math.round((Date.now() - t0) / 1000)].join('\t') + '\n');
    console.log(status, name, Math.round((Date.now() - t0) / 1000) + 's');
}
appendFileSync(resolve(runDir, 'summary.tsv'), 'DONE\n');
