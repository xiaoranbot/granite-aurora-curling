// Procedural rink audio with WebAudio: stone rumble, granite clacks,
// sweeping swish, skip calls and crowd swells. No audio files needed.
let ctx = null;
let master = null;
let rumbleGain = null;
let rumbleFilter = null;
let sweepGain = null;
export let soundOn = true;
export function setSound(on) {
soundOn = on;
if (master) master.gain.value = on ? 0.9 : 0;
}
function ensureContext() {
if (ctx) { if (ctx.state === "suspended") ctx.resume(); return ctx; }
const AC = window.AudioContext || window.webkitAudioContext;
if (!AC) return null;
ctx = new AC();
master = ctx.createGain();
master.gain.value = soundOn ? 0.9 : 0;
master.connect(ctx.destination);
startRumble();
startSweepNoise();
return ctx;
}
function noiseBuffer(seconds) {
const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
const data = buffer.getChannelData(0);
for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
return buffer;
}
function startRumble() {
const src = ctx.createBufferSource();
src.buffer = noiseBuffer(2);
src.loop = true;
rumbleFilter = ctx.createBiquadFilter();
rumbleFilter.type = "lowpass";
rumbleFilter.frequency.value = 160;
rumbleGain = ctx.createGain();
rumbleGain.gain.value = 0;
src.connect(rumbleFilter).connect(rumbleGain).connect(master);
src.start();
}
function startSweepNoise() {
const src = ctx.createBufferSource();
src.buffer = noiseBuffer(2);
src.loop = true;
const filter = ctx.createBiquadFilter();
filter.type = "bandpass";
filter.frequency.value = 2400;
filter.Q.value = 0.7;
sweepGain = ctx.createGain();
sweepGain.gain.value = 0;
src.connect(filter).connect(sweepGain).connect(master);
src.start();
}
// Called every frame with the fastest stone speed and sweeping power.
export function updateStoneAudio(speed, sweeping) {
if (!ctx) return;
const t = ctx.currentTime;
rumbleGain.gain.setTargetAtTime(Math.min(0.34, speed * 0.045), t, 0.08);
rumbleFilter.frequency.setTargetAtTime(110 + speed * 46, t, 0.1);
sweepGain.gain.setTargetAtTime(sweeping * 0.16, t, 0.05);
}
export function unlockAudio() { ensureContext(); }
export function playClack(strength) {
if (!ensureContext()) return;
const t = ctx.currentTime;
const osc = ctx.createOscillator();
osc.type = "triangle";
osc.frequency.setValueAtTime(1900 + strength * 500, t);
osc.frequency.exponentialRampToValueAtTime(700, t + 0.09);
const gain = ctx.createGain();
gain.gain.setValueAtTime(Math.min(0.5, 0.12 + strength * 0.16), t);
gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
osc.connect(gain).connect(master);
osc.start(t);
osc.stop(t + 0.16);
const src = ctx.createBufferSource();
src.buffer = noiseBuffer(0.08);
const hp = ctx.createBiquadFilter();
hp.type = "highpass";
hp.frequency.value = 2600;
const ng = ctx.createGain();
ng.gain.setValueAtTime(Math.min(0.3, strength * 0.1), t);
ng.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
src.connect(hp).connect(ng).connect(master);
src.start(t);
}
export function playRelease() {
if (!ensureContext()) return;
const t = ctx.currentTime;
const osc = ctx.createOscillator();
osc.type = "sine";
osc.frequency.setValueAtTime(320, t);
osc.frequency.exponentialRampToValueAtTime(150, t + 0.22);
const gain = ctx.createGain();
gain.gain.setValueAtTime(0.08, t);
gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
osc.connect(gain).connect(master);
osc.start(t);
osc.stop(t + 0.3);
}
export function playCheer(big) {
if (!ensureContext()) return;
const t = ctx.currentTime;
const src = ctx.createBufferSource();
src.buffer = noiseBuffer(2.4);
const filter = ctx.createBiquadFilter();
filter.type = "bandpass";
filter.frequency.setValueAtTime(900, t);
filter.frequency.linearRampToValueAtTime(1400, t + 0.5);
filter.Q.value = 0.45;
const gain = ctx.createGain();
gain.gain.setValueAtTime(0.0001, t);
gain.gain.exponentialRampToValueAtTime(big ? 0.34 : 0.18, t + 0.35);
gain.gain.exponentialRampToValueAtTime(0.001, t + 2.3);
src.connect(filter).connect(gain).connect(master);
src.start(t);
src.stop(t + 2.4);
}
export function playWhistle() {
if (!ensureContext()) return;
const t = ctx.currentTime;
for (const offset of [0, 0.22]) {
const osc = ctx.createOscillator();
osc.type = "square";
osc.frequency.value = 2350;
const gain = ctx.createGain();
gain.gain.setValueAtTime(0.0001, t + offset);
gain.gain.exponentialRampToValueAtTime(0.05, t + offset + 0.02);
gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.16);
osc.connect(gain).connect(master);
osc.start(t + offset);
osc.stop(t + offset + 0.2);
}
}
export function playStoneStop() {
if (!ensureContext()) return;
const t = ctx.currentTime;
const osc = ctx.createOscillator();
osc.type = "sine";
osc.frequency.setValueAtTime(210, t);
osc.frequency.exponentialRampToValueAtTime(120, t + 0.18);
const gain = ctx.createGain();
gain.gain.setValueAtTime(0.05, t);
gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
osc.connect(gain).connect(master);
osc.start(t);
osc.stop(t + 0.22);
}
export function playUiClick() {
if (!ensureContext()) return;
const t = ctx.currentTime;
const osc = ctx.createOscillator();
osc.type = "sine";
osc.frequency.value = 880;
const gain = ctx.createGain();
gain.gain.setValueAtTime(0.06, t);
gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
osc.connect(gain).connect(master);
osc.start(t);
osc.stop(t + 0.1);
}
