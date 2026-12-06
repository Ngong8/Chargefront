// CP4-F1 / CP4-F-R1: locally generated, original SFX (no third-party material, no external dependencies).
// Usage: node tools/generate-sfx.mjs            -> writes SFX/PowerUpRelay.wav, PowerUpSample.wav, BayHatch.wav, DroneLaunch.wav
//        node tools/generate-sfx.mjs --measure  -> prints peak/RMS (dBFS) of every SFX/*.wav for loudness comparison
// Output: 16-bit PCM mono @ 48 kHz (the decode path and the <audio> fallback both accept it).
import {writeFileSync, readFileSync, readdirSync} from 'node:fs';
import {resolve} from 'node:path';

const SR = 48000, TAU = Math.PI * 2;
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const buf = (seconds) => new Float32Array(Math.ceil(seconds * SR));
const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
/* one-pole filters (state kept in closure) */
const lowpass = (fc) => { const a = 1 - Math.exp(-TAU * fc / SR); let y = 0; return (x) => (y += a * (x - y)); };
const highpass = (fc) => { const lp = lowpass(fc); return (x) => x - lp(x); };
const bandpass = (lo, hi) => { const h = highpass(lo), l = lowpass(hi); return (x) => l(h(x)); };
/* envelope: attack (smoothstep), exponential decay */
const env = (t, attack, decay) => smooth(t / attack) * Math.exp(-Math.max(0, t - attack) / decay);

function render(seconds, fn) { const b = buf(seconds); for (let i = 0; i < b.length; i++) b[i] = fn(i / SR, i); return b; }
function mix(...layers) { const n = Math.max(...layers.map(l => l.length)), out = new Float32Array(n); for (const l of layers) for (let i = 0; i < l.length; i++) out[i] += l[i]; return out; }
function finish(b, peak = 0.5) {
    // soft saturation (tanh) removes any hard peak, then normalise and add 6 ms in / 40 ms out fades
    let max = 0; for (let i = 0; i < b.length; i++) { b[i] = Math.tanh(b[i] * 1.2); max = Math.max(max, Math.abs(b[i])); }
    const g = peak / (max || 1), fin = Math.floor(0.006 * SR), fout = Math.floor(0.04 * SR);
    for (let i = 0; i < b.length; i++) { let f = 1; if (i < fin) f = i / fin; const r = b.length - 1 - i; if (r < fout) f = Math.min(f, r / fout); b[i] *= g * f; }
    return b;
}
function wav(b) {
    const data = Buffer.alloc(44 + b.length * 2);
    data.write('RIFF', 0); data.writeUInt32LE(36 + b.length * 2, 4); data.write('WAVEfmt ', 8); data.writeUInt32LE(16, 16);
    data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22); data.writeUInt32LE(SR, 24); data.writeUInt32LE(SR * 2, 28); data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34);
    data.write('data', 36); data.writeUInt32LE(b.length * 2, 40);
    for (let i = 0; i < b.length; i++) data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, b[i])) * 32767), 44 + i * 2);
    return data;
}
/* band-limited "saw-ish" tone: first harmonics only so nothing aliases or buzzes like a square chip */
const tone = (phase, harmonics = 5) => { let v = 0; for (let k = 1; k <= harmonics; k++) v += Math.sin(phase * k) / (k * k * 0.9 + 0.1); return v * 0.7; };

/* Relay / major system power-up: contactor clunk, rising rotor spool, settled two-note chord. */
function powerUp({seed, dur, base, top, chord, thumpHz, peak = 0.22}) {
    const r = rng(seed), nz = bandpass(500, 2600), hum = lowpass(900);
    let phaseA = 0, phaseB = 0, phaseC = 0, phaseH = 0;
    return finish(render(dur, (t) => {
        const thump = Math.sin(TAU * (thumpHz * (1 + 0.8 * Math.exp(-t * 28))) * t) * env(t, 0.004, 0.09) * 1.0;
        const click = nz((r() * 2 - 1)) * env(t, 0.002, 0.03) * 1.6;
        const spoolP = smooth((t - 0.08) / (dur * 0.55)), f = base + (top - base) * spoolP * spoolP;
        phaseA += TAU * f / SR; phaseB += TAU * f * 1.004 / SR;
        const spoolAmp = smooth((t - 0.08) / 0.35) * Math.exp(-Math.max(0, t - dur * 0.62) / 0.28);
        const spool = (tone(phaseA, 6) + tone(phaseB, 6)) * 0.22 * spoolAmp * (0.9 + 0.1 * Math.sin(TAU * 11 * t));
        phaseH += TAU * 50 / SR;
        const mains = hum(Math.sin(phaseH) + 0.5 * Math.sin(2 * phaseH) + 0.25 * Math.sin(3 * phaseH)) * 0.25 * smooth(t / 0.2) * Math.exp(-Math.max(0, t - dur * 0.5) / 0.35);
        const tc = Math.max(0, t - dur * 0.5);
        phaseC += TAU * chord / SR;
        const settle = (Math.sin(phaseC) + 0.6 * Math.sin(phaseC * 1.5) + 0.2 * Math.sin(phaseC * 2)) * smooth(tc / 0.06) * Math.exp(-tc / 0.32) * 0.34 * (t > dur * 0.5 ? 1 : 0);
        return thump + click + spool + mains + settle;
    }), peak);
}
/* Drone bay hatch: hydraulic clunk + pneumatic hiss + latch tick. */
function bayHatch() {
    const r = rng(7), hiss = bandpass(1800, 7000), body = bandpass(120, 700);
    return finish(render(0.7, (t) => {
        const clunk = Math.sin(TAU * (95 * (1 + 0.5 * Math.exp(-t * 30))) * t) * env(t, 0.003, 0.07) * 1.1;
        const rattle = body(r() * 2 - 1) * env(t, 0.004, 0.06) * 1.2;
        const h = hiss(r() * 2 - 1) * smooth(t / 0.04) * Math.exp(-Math.max(0, t - 0.04) / 0.16) * 0.45;
        const tick = t > 0.32 ? bandpass(900, 3200)(r() * 2 - 1) * env(t - 0.32, 0.002, 0.025) * 0.5 : 0;
        return clunk + rattle + h + tick;
    }), 0.3);
}
/* Drone launch: rising rotor whine + filtered rush that passes and fades. */
function droneLaunch() {
    const r = rng(11), rush = lowpass(4200), rushHp = highpass(300);
    let p = 0, q = 0;
    return finish(render(1.1, (t) => {
        const u = smooth(t / 0.9), f = 260 + 900 * u * u;
        p += TAU * f / SR; q += TAU * f * 2.01 / SR;
        const a = smooth(t / 0.25) * Math.exp(-Math.max(0, t - 0.55) / 0.22);
        const whine = (Math.sin(p) + 0.35 * Math.sin(q)) * 0.3 * a * (0.85 + 0.15 * Math.sin(TAU * 24 * t));
        const wind = rushHp(rush(r() * 2 - 1)) * a * 0.7;
        const puff = bandpass(400, 2200)(r() * 2 - 1) * env(t, 0.003, 0.05) * 0.8;
        return whine + wind + puff;
    }), 0.22);
}

/* ───── CP4-F-R1 additions ───── */
/* Minimal PCM WAV reader (16/24-bit, any channel count) -> mono Float32 at the file's own rate (used only for the ESG-derived explosion variants). */
function readWavMono(file) {
    const d = readFileSync(resolve(file)); let off = 12, fmt = null, dataOff = 0, len = 0;
    while (off < d.length - 8) { const id = d.toString('ascii', off, off + 4), sz = d.readUInt32LE(off + 4); if (id === 'fmt ') fmt = {ch: d.readUInt16LE(off + 10), rate: d.readUInt32LE(off + 12), bits: d.readUInt16LE(off + 22)}; if (id === 'data') { dataOff = off + 8; len = Math.min(sz, d.length - dataOff); break; } off += 8 + sz + (sz & 1); }
    const bytes = fmt.bits / 8, n = Math.floor(len / bytes / fmt.ch), out = new Float32Array(n);
    for (let i = 0; i < n; i++) { let sum = 0; for (let c = 0; c < fmt.ch; c++) { const p = dataOff + (i * fmt.ch + c) * bytes; sum += fmt.bits === 16 ? d.readInt16LE(p) / 32768 : fmt.bits === 24 ? d.readIntLE(p, 3) / 8388608 : 0; } out[i] = sum / fmt.ch; }
    return {data: out, rate: fmt.rate};
}
/* linear-interpolation resample from `rate` to SR with a playback-speed factor (>1 = higher/shorter) */
function resample(src, rate, speed = 1) {
    const step = rate * speed / SR, n = Math.floor(src.length / step), out = new Float32Array(n);
    for (let i = 0; i < n; i++) { const p = i * step, k = Math.floor(p), f = p - k; out[i] = (src[k] || 0) * (1 - f) + (src[k + 1] || 0) * f; }
    return out;
}
const gainEnv = (b, fn) => { for (let i = 0; i < b.length; i++) b[i] *= fn(i / SR); return b; };
const ESG = () => readWavMono('SFX/GrenadeExplosion.wav');

/* Hostile DRONE destruction: ESG blast thinned (high-passed), pitched up and truncated -> small mechanical burst; plus
   metallic debris pings, a short electrical crackle and a casing clatter tail. Dry, ~0.85 s, clearly smaller than the ESG. */
function droneBurst() {
    const {data, rate} = ESG(), core = resample(data, rate, 1.5), r = rng(101), hp = highpass(280), hp2 = highpass(280), crack = bandpass(2500, 9000), clat = bandpass(1400, 5200);
    const ring = [[1870, 0.09, 0.12], [3130, 0.06, 0.1], [4620, 0.04, 0.07], [2440, 0.05, 0.16]];
    return finish(render(0.9, (t, i) => {
        const body = hp(hp2(core[i] || 0)) * env(t, 0.002, 0.11) * 1.5;
        let pings = 0; for (const [f, a, d] of ring) pings += Math.sin(TAU * f * t) * a * env(Math.max(0, t - 0.015), 0.001, d);
        const zap = crack(r() * 2 - 1) * env(t, 0.001, 0.035) * 0.55;
        const clatter = t > 0.16 ? clat(r() * 2 - 1) * (r() > 0.93 ? 1 : 0.12) * Math.exp(-(t - 0.16) / 0.2) * 0.5 : 0;
        return body + pings + zap + clatter;
    }), 0.5);
}
/* Biological RUNNER detonation: ESG blast pitched down and low-passed (wet, heavy), a sub thump, and a wet splatter tail of
   band-limited, bubbling noise. Longer and bassier than the drone and softer-edged than the ESG. ~1.5 s. */
function runnerBurst() {
    const {data, rate} = ESG(), core = resample(data, rate, 0.82), r = rng(202), lp = lowpass(2600), lp2 = lowpass(2600), wet = bandpass(250, 1500), spl = bandpass(900, 3600);
    let ph = 0;
    return finish(render(1.5, (t, i) => {
        const body = lp(lp2(core[i] || 0)) * smooth(t / 0.004) * Math.exp(-t / 0.55) * 1.15;
        ph += TAU * (46 * (1 + 1.2 * Math.exp(-t * 9))) / SR;
        const thump = Math.sin(ph) * env(t, 0.003, 0.2) * 1.1;
        const bubble = 0.55 + 0.45 * Math.sin(TAU * (28 + 14 * Math.sin(t * 9)) * t);
        const slush = wet(r() * 2 - 1) * bubble * smooth((t - 0.03) / 0.05) * Math.exp(-Math.max(0, t - 0.05) / 0.42) * 0.8;
        const splat = t > 0.05 ? spl(r() * 2 - 1) * (r() > 0.96 ? 1 : 0.1) * Math.exp(-(t - 0.05) / 0.3) * 0.55 : 0;
        return body + thump + slush + splat;
    }), 0.6);
}
/* Pickup: clean equipment latch - a soft filtered click, a short gentle two-partial glide (sine only, no square/saw edge) and an airy tail. */
function pickupSoft() {
    const r = rng(303), click = bandpass(1800, 6500), air = bandpass(3000, 9000);
    let p1 = 0, p2 = 0;
    return finish(render(0.32, (t) => {
        const f = 520 + 240 * smooth(t / 0.12); p1 += TAU * f / SR; p2 += TAU * f * 1.5 / SR;
        const tone = (Math.sin(p1) + 0.25 * Math.sin(p2)) * smooth(t / 0.012) * Math.exp(-Math.max(0, t - 0.03) / 0.07) * 0.5;
        const tick = click(r() * 2 - 1) * env(t, 0.001, 0.012) * 0.9;
        const shimmer = air(r() * 2 - 1) * env(Math.max(0, t - 0.01), 0.01, 0.07) * 0.12;
        return tone + tick + shimmer;
    }), 0.34);
}
/* Rescue / revive: medical-device feel - low pulse, a soft rising two-voice swell resolving to a fifth, and a faint airy sparkle. ~0.85 s. */
function reviveSoft() {
    const r = rng(404), air = bandpass(3500, 9500), lp = lowpass(1800);
    let pa = 0, pb = 0;
    return finish(render(0.85, (t) => {
        const f = 220 * Math.pow(1.5, smooth((t - 0.12) / 0.4)); pa += TAU * f / SR; pb += TAU * f * 1.0035 / SR;
        const swell = lp(Math.sin(pa) + Math.sin(pb) + 0.2 * Math.sin(pa * 2)) * smooth((t - 0.05) / 0.25) * Math.exp(-Math.max(0, t - 0.4) / 0.22) * 0.42;
        const pulse = Math.sin(TAU * 62 * t) * (env(t, 0.004, 0.07) + 0.7 * env(Math.max(0, t - 0.17), 0.004, 0.07) * (t > 0.17 ? 1 : 0)) * 0.7;
        const sparkle = air(r() * 2 - 1) * (r() > 0.9 ? 1 : 0.2) * smooth((t - 0.3) / 0.1) * Math.exp(-Math.max(0, t - 0.32) / 0.2) * 0.22;
        return swell + pulse + sparkle;
    }), 0.38);
}
/* ESG grenade throw: pin/lever click, a short arm-swing air whoosh (noise through a sweeping low-pass minus a fixed low-pass, rising then
   falling as the arm passes) and a low cloth/body swish. No tones. */
function grenadeThrow() {
    const r = rng(505), clk = bandpass(1500, 5000), low = lowpass(420);
    let y = 0, base = 0;
    return finish(render(0.5, (t) => {
        const click = t > 0.02 ? clk(r() * 2 - 1) * env(t - 0.02, 0.0008, 0.018) * 0.9 : 0;
        const fc = 900 + 3200 * Math.sin(Math.PI * smooth((t - 0.05) / 0.3)), a = 1 - Math.exp(-TAU * fc / SR), n = r() * 2 - 1;
        y += a * (n - y); base += (1 - Math.exp(-TAU * 380 / SR)) * (y - base);
        const whoosh = (y - base) * smooth((t - 0.05) / 0.12) * Math.exp(-Math.max(0, t - 0.2) / 0.1) * 3.2;
        const swish = low(n) * smooth((t - 0.04) / 0.1) * Math.exp(-Math.max(0, t - 0.15) / 0.14) * 1.1;
        return click + whoosh + swish;
    }), 0.34);
}
/* ───── CP4-F-R2 additions ───── */
/* Acid spit (replaces the CP4-F-R1 version, which still had a clean tonal "gloop"): wet mouth transient (lip pop), a short pressurised
   liquid expulsion (band-limited noise broken into irregular droplets/spray) and a few small bubble pops in the wake. Tonal content is limited to
   very short, quickly-decaying bubble resonances. Two seeded variants. */
function acidSpit(seed) {
    const r = rng(seed), pop = bandpass(600, 2600), spray = bandpass(1100, 5200), wet = bandpass(250, 900), air = bandpass(4500, 9500);
    const bubbles = []; for (let i = 0; i < 5; i++) bubbles.push({t0: 0.09 + i * 0.045 + r() * 0.03, f: 380 + r() * 520, a: 0.18 + r() * 0.15, d: 0.012 + r() * 0.012});
    let droplet = 0.4, dropT = 0;
    return finish(render(0.5, (t) => {
        const lip = pop(r() * 2 - 1) * env(t, 0.0006, 0.007) * 1.5;                         // wet lip/mouth "tk"
        if (t > dropT) { dropT = t + 0.004 + r() * 0.012; droplet = 0.25 + r() * 0.75; }    // irregular spray pulses
        const sp = spray(r() * 2 - 1) * droplet * smooth((t - 0.006) / 0.012) * Math.exp(-Math.max(0, t - 0.02) / 0.075) * 1.0;
        const body = wet(r() * 2 - 1) * smooth((t - 0.005) / 0.02) * Math.exp(-Math.max(0, t - 0.03) / 0.09) * 0.8;
        const mist = air(r() * 2 - 1) * (r() > 0.85 ? 1 : 0.15) * smooth((t - 0.03) / 0.04) * Math.exp(-Math.max(0, t - 0.05) / 0.12) * 0.28;
        let pops = 0; for (const b of bubbles) { const u = t - b.t0; if (u > 0 && u < b.d * 8) pops += Math.sin(TAU * b.f * (1 + 2.5 * u) * u) * b.a * Math.exp(-u / b.d); }
        return lip + sp + body + mist + pops;
    }), 0.4);
}
/* PX-4 plasma burst: the ESG blast, brightened (high-passed, pitched x1.3, truncated) plus an electrical character - a falling FM zap, dense
   crackle and an ionised sizzle tail. Smaller and more energetic than the ESG, brighter/thinner than the Runner's wet burst. ~0.85 s. */
function plasmaBurst() {
    const {data, rate} = ESG(), core = resample(data, rate, 1.3), r = rng(707), hp = highpass(180), hp2 = highpass(180), crk = bandpass(1800, 8500), siz = bandpass(5000, 11000);
    let ph = 0;
    return finish(render(0.85, (t, i) => {
        const body = hp(hp2(core[i] || 0)) * env(t, 0.002, 0.14) * 1.3;
        const f = 2400 * Math.exp(-t * 9) + 260; ph += TAU * (f + 380 * Math.sin(TAU * 90 * t)) / SR;
        const zap = Math.sin(ph) * env(t, 0.001, 0.09) * 0.75;
        const crackle = crk(r() * 2 - 1) * (r() > 0.78 ? 1 : 0.1) * smooth(t / 0.004) * Math.exp(-t / 0.16) * 0.9;
        const sizzle = siz(r() * 2 - 1) * (r() > 0.9 ? 1 : 0.2) * smooth((t - 0.05) / 0.05) * Math.exp(-Math.max(0, t - 0.1) / 0.28) * 0.35;
        return body + zap + crackle + sizzle;
    }), 0.55);
}
/* ROOK Bulwark: armour plating locking on - heavy plate clank, low resonant field hum rising as the field closes, and a metallic ring. ~0.95 s. */
function abilityBulwark() {
    const r = rng(811), clank = bandpass(180, 1600), lp = lowpass(700);
    let ph = 0;
    return finish(render(0.95, (t) => {
        const hit = (u, a) => (u > 0 ? Math.sin(TAU * 140 * u) * env(u, 0.002, 0.07) * a + clank(r() * 2 - 1) * env(u, 0.001, 0.025) * a * 0.9 : 0);
        const f = 70 + 55 * smooth((t - 0.08) / 0.5); ph += TAU * f / SR;
        const hum = lp(Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.25 * Math.sin(3 * ph)) * smooth((t - 0.06) / 0.35) * Math.exp(-Math.max(0, t - 0.55) / 0.25) * 0.55;
        const ring = (Math.sin(TAU * 523 * t) * 0.18 + Math.sin(TAU * 1318 * t) * 0.08) * env(Math.max(0, t - 0.12), 0.002, 0.28) * (t > 0.12 ? 1 : 0);
        return hit(t, 1.0) + hit(t - 0.16, 0.7) + hum + ring;
    }), 0.4);
}
/* VEX Medic Pulse: a soft radial healing pulse - low whump, a slow expanding airy "ring" (band noise whose centre rises) and two gentle bell partials. ~0.9 s. */
function abilityMedic() {
    const r = rng(822), lp = lowpass(1500);
    let y = 0, base = 0;
    return finish(render(0.9, (t) => {
        const whump = Math.sin(TAU * (78 * (1 + 0.5 * Math.exp(-t * 18))) * t) * env(t, 0.006, 0.12) * 0.9;
        const fc = 600 + 3800 * smooth((t - 0.04) / 0.55), a = 1 - Math.exp(-TAU * fc / SR), n = r() * 2 - 1;
        y += a * (n - y); base += (1 - Math.exp(-TAU * 500 / SR)) * (y - base);
        const ring = (y - base) * smooth((t - 0.04) / 0.18) * Math.exp(-Math.max(0, t - 0.3) / 0.2) * 2.4;
        const bell = lp(Math.sin(TAU * 659 * t) * 0.5 + Math.sin(TAU * 988 * t) * 0.35) * smooth((t - 0.1) / 0.02) * Math.exp(-Math.max(0, t - 0.12) / 0.3) * 0.35;
        return whump + ring + bell;
    }), 0.36);
}
/* KADE Target Designator: tactical paint - a scanner tick, a quick rising sweep (noise through a rising band) and two crisp sine locking pings. ~0.65 s. */
function abilityDesignate() {
    const r = rng(833), tick = bandpass(2500, 7500);
    let y = 0, base = 0;
    return finish(render(0.65, (t) => {
        const ticks = tick(r() * 2 - 1) * (env(t, 0.0008, 0.01) + 0.7 * env(Math.max(0, t - 0.07), 0.0008, 0.01) * (t > 0.07 ? 1 : 0)) * 0.9;
        const fc = 800 + 5200 * smooth((t - 0.04) / 0.22), a = 1 - Math.exp(-TAU * fc / SR), n = r() * 2 - 1;
        y += a * (n - y); base += (1 - Math.exp(-TAU * 900 / SR)) * (y - base);
        const sweep = (y - base) * smooth((t - 0.04) / 0.06) * Math.exp(-Math.max(0, t - 0.2) / 0.05) * 2.2;
        const ping = (u, f, a2) => (u > 0 ? (Math.sin(TAU * f * u) + 0.2 * Math.sin(TAU * f * 2.01 * u)) * env(u, 0.0015, 0.09) * a2 : 0);
        return ticks + sweep + ping(t - 0.26, 1760, 0.5) + ping(t - 0.34, 2637, 0.55);
    }), 0.34);
}
/* Commander SURGE: energy discharge - sub boom, a rising charge whoosh into a crackling shockwave. ~1.0 s. */
function abilitySurge() {
    const r = rng(844), crk = bandpass(1500, 8000), lp = lowpass(900);
    let ph = 0, y = 0, base = 0;
    return finish(render(1.0, (t) => {
        const boomT = Math.max(0, t - 0.32), boom = Math.sin(TAU * (52 * (1 + 1.4 * Math.exp(-boomT * 10))) * boomT) * env(boomT, 0.004, 0.22) * (t > 0.32 ? 1.2 : 0);
        const fc = 300 + 5000 * smooth(t / 0.34), a = 1 - Math.exp(-TAU * fc / SR), n = r() * 2 - 1;
        y += a * (n - y); base += (1 - Math.exp(-TAU * 250 / SR)) * (y - base);
        const charge = (y - base) * smooth(t / 0.3) * (t < 0.34 ? 1 : Math.exp(-(t - 0.34) / 0.05)) * 1.6;
        ph += TAU * (160 + 900 * smooth(t / 0.34)) / SR;
        const whine = lp(Math.sin(ph)) * smooth(t / 0.2) * (t < 0.34 ? 1 : Math.exp(-(t - 0.34) / 0.05)) * 0.25;
        const crackle = t > 0.32 ? crk(r() * 2 - 1) * (r() > 0.82 ? 1 : 0.1) * Math.exp(-(t - 0.32) / 0.22) * 0.8 : 0;
        return boom + charge + whine + crackle;
    }), 0.42);
}
/* ───── CP4-M-R6 additions: replacements for the ZzFX placeholders (a menu wind gust was added and then removed again) ───── */

/* T: hand a cartridge to a squadmate. Two dry metal-on-polymer clacks (case seated, latch), then a short soft confirmation pip (a
   perfect fifth, sine only). ~0.36 s. Distinct from the pickup glide, the access chime and the ability cues. */
function cartridgeGive() {
    const r = rng(901), c1 = bandpass(900, 4200), c2 = bandpass(1400, 5600), c3 = bandpass(2400, 7600);
    return finish(render(0.36, (t) => {
        const clack = (u, f, a, nz) => (u > 0 ? Math.sin(TAU * f * (1 + 0.35 * Math.exp(-u * 45)) * u) * env(u, 0.0006, 0.028) * a * 0.6 + nz(r() * 2 - 1) * env(u, 0.0005, 0.011) * a : 0);
        const hit = clack(t, 180, 1.0, c1) + clack(t - 0.072, 250, 0.75, c2) + c3(r() * 2 - 1) * env(Math.max(0, t - 0.0), 0.0004, 0.004) * 0.4;
        const u = t - 0.15, pipEnv = u > 0 ? smooth(u / 0.004) * Math.exp(-u / 0.085) : 0;
        const pip = (Math.sin(TAU * 880 * t) + 0.55 * Math.sin(TAU * 1320 * t) + 0.12 * Math.sin(TAU * 1760 * t)) * pipEnv * 0.32;
        return hit + pip;
    }), 0.36);
}
/* Spitter acid hitting ground / cover: a wet slap (low-passed noise + falling thump), an irregular spray of droplets, two tiny post-splash drips
   and a short hiss. The long sizzle is already the separate AlienAcidPool cue, so this one is the short, sharp "splat". Two seeded variants. ~0.45 s. */
function acidImpact(seed) {
    const r = rng(seed), slap = lowpass(2200), spray = bandpass(1300, 6200), hiss = bandpass(4200, 9800);
    const drips = []; for (let i = 0; i < 3; i++) drips.push({t0: 0.1 + i * 0.07 + r() * 0.04, f: 520 + r() * 700, a: 0.14 + r() * 0.12});
    let drop = 0.5, dropT = 0;
    return finish(render(0.45, (t) => {
        const thump = Math.sin(TAU * (130 * (1 + 0.9 * Math.exp(-t * 34))) * t) * env(t, 0.0012, 0.05) * 0.85;
        const sl = slap(r() * 2 - 1) * env(t, 0.0008, 0.026) * 1.9;
        if (t > dropT) { dropT = t + 0.003 + r() * 0.011; drop = 0.2 + r() * 0.8; }
        const sp = spray(r() * 2 - 1) * drop * smooth((t - 0.004) / 0.008) * Math.exp(-Math.max(0, t - 0.014) / 0.07) * 1.05;
        const hs = hiss(r() * 2 - 1) * (r() > 0.8 ? 1 : 0.2) * smooth((t - 0.02) / 0.04) * Math.exp(-Math.max(0, t - 0.06) / 0.14) * 0.28;
        let dr = 0; for (const d of drips) { const u = t - d.t0; if (u > 0 && u < 0.08) dr += Math.sin(TAU * d.f * (1 + 3 * u) * u) * d.a * Math.exp(-u / 0.012); }
        return thump + sl + sp + hs + dr;
    }), 0.5);
}
/* Kamikaze Runner arming: a short, clean, urgent double-pip (odd-harmonic triangle-ish tone, a quick relay tick in front). The game raises its
   playback rate by 3.5 % per beep, so the series rises like a countdown. ~0.15 s. No chip-tune square wave. */
function runnerArm() {
    const r = rng(902), tick = bandpass(1800, 6000);
    let p = 0;
    return finish(render(0.15, (t) => {
        const f = t < 0.066 ? 1040 * (1 - 0.04 * smooth(t / 0.05)) : 1320 * (1 - 0.04 * smooth((t - 0.066) / 0.05));
        p += TAU * f / SR;
        const tri = Math.sin(p) + Math.sin(3 * p) / 9 + Math.sin(5 * p) / 25 + Math.sin(2 * p) * 0.12;
        const e1 = smooth(t / 0.003) * Math.exp(-t / 0.032) * (t < 0.066 ? 1 : 0), u = t - 0.066, e2 = u > 0 ? smooth(u / 0.003) * Math.exp(-u / 0.038) : 0;
        const click = tick(r() * 2 - 1) * (env(t, 0.0004, 0.004) + 0.6 * env(Math.max(0, u), 0.0004, 0.004) * (u > 0 ? 1 : 0)) * 0.6;
        return tri * (e1 + 0.9 * e2) * 0.8 + click;
    }), 0.48);
}
/* Harvester ambush start: a low warning stinger that sits underneath the boss roar: sub boom, two falling horn pulses (band-limited saw into a
   low-pass, slow tremolo), a metallic rattle at the hit and a fading 55 Hz drone. ~1.25 s. */
function ambushAlert() {
    const r = rng(903), horn = lowpass(1500), rattle = bandpass(250, 1900), lp = lowpass(180);
    let ph = 0, pd = 0;
    return finish(render(1.25, (t) => {
        const boom = Math.sin(TAU * (46 * (1 + 1.1 * Math.exp(-t * 7))) * t) * env(t, 0.004, 0.3) * 1.3;
        const pulse = (u, a) => { if (u <= 0 || u > 0.55) return 0; const f = 330 - 80 * smooth(u / 0.4); return a * smooth(u / 0.03) * Math.exp(-Math.max(0, u - 0.28) / 0.1) * (0.85 + 0.15 * Math.sin(TAU * 13 * u)); };
        const fq = t < 0.6 ? 330 - 80 * smooth((t - 0.04) / 0.4) : 300 - 80 * smooth((t - 0.6) / 0.4);
        ph += TAU * fq / SR;
        const hornAmp = pulse(t - 0.04, 0.5) + pulse(t - 0.6, 0.42);
        const hornSig = horn(tone(ph, 8) + 0.6 * tone(ph * 1.003, 8)) * hornAmp;
        const rat = rattle(r() * 2 - 1) * env(t, 0.003, 0.09) * 0.8;
        pd += TAU * 55 / SR;
        const drone = lp(Math.sin(pd) + 0.5 * Math.sin(2 * pd)) * smooth(t / 0.15) * Math.exp(-Math.max(0, t - 0.5) / 0.35) * 0.45;
        return boom + hornSig + rat + drone;
    }), 0.55);
}


if (process.argv.includes('--measure')) {
    for (const f of readdirSync('SFX').filter(n => n.endsWith('.wav')).sort()) {
        const d = readFileSync(resolve('SFX', f)); const ch = d.readUInt16LE(22), bits = d.readUInt16LE(34); let off = 12, dataOff = 0, len = 0;
        while (off < d.length - 8) { const id = d.toString('ascii', off, off + 4), sz = d.readUInt32LE(off + 4); if (id === 'data') { dataOff = off + 8; len = Math.min(sz, d.length - dataOff); break; } off += 8 + sz + (sz & 1); }
        if (bits !== 16 && bits !== 24) { console.log(f.padEnd(28), 'bits', bits); continue; }
        const bw = bits / 8; let peak = 0, sum = 0, n = 0; for (let i = dataOff; i + bw <= dataOff + len; i += bw) { const v = bits === 16 ? d.readInt16LE(i) / 32768 : d.readIntLE(i, 3) / 8388608; peak = Math.max(peak, Math.abs(v)); sum += v * v; n++; }
        const db = (x) => (20 * Math.log10(x || 1e-9)).toFixed(1);
        console.log(f.padEnd(28), 'ch', ch, 'peak', db(peak), 'dBFS  rms', db(Math.sqrt(sum / n)), 'dBFS  dur', (n / ch / d.readUInt32LE(24)).toFixed(2) + 's');
    }
} else {
    const out = {
        'PowerUpRelay.wav': powerUp({seed: 21, dur: 1.7, base: 70, top: 210, chord: 196, thumpHz: 62, peak: 0.4}),   // CP4-F-R1: peak 0.22 -> 0.40 (+5.2 dB)
        'PowerUpSample.wav': powerUp({seed: 33, dur: 2.1, base: 55, top: 165, chord: 164.8, thumpHz: 52}),
        'BayHatch.wav': bayHatch(),
        'DroneLaunch.wav': droneLaunch(),
        'DroneBurst.wav': droneBurst(),
        'RunnerBurst.wav': runnerBurst(),
        'PickupSoft.wav': pickupSoft(),
        'ReviveSoft.wav': reviveSoft(),
        // GrenadeThrow / CartridgeGive / RunnerArm are now hand-authored (GrenadeThrow.wav, CartridgeGive_0-2.wav, RunnerArm_0-2.wav);
        // their procedural versions were renamed '(deprecated)' and must not be regenerated over them.
        'AcidSpit0.wav': acidSpit(601),
        'AcidSpit1.wav': acidSpit(602),
        'PlasmaBurst.wav': plasmaBurst(),
        'AbilityBulwark.wav': abilityBulwark(),
        'AbilityMedic.wav': abilityMedic(),
        'AbilityDesignate.wav': abilityDesignate(),
        'AbilitySurge.wav': abilitySurge(),
        'AcidImpact0.wav': acidImpact(951),
        'AcidImpact1.wav': acidImpact(952),
        'AmbushAlert.wav': ambushAlert(),
    };
    for (const [name, b] of Object.entries(out)) { writeFileSync(resolve('SFX', name), wav(b)); console.log('wrote SFX/' + name, (b.length / SR).toFixed(2) + 's'); }
}
