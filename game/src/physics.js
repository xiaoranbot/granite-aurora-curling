// Stone physics: sliding friction, spin-driven curl, sweeping and collisions.
// Pure functions over plain stone objects so the AI can simulate candidate
// shots with exactly the same model the live game uses.
import {
FRICTION, CURL_ACCEL, RESTITUTION, STONE_RADIUS,
SHEET_HALF_WIDTH, BACK_LINE_X, TEE_X
} from "./config.js";
export function makeStone(team, x, y) {
return {
team, x, y, vx: 0, vy: 0, spin: 0,
moving: false, removed: false, touched: false,
angle: Math.random() * Math.PI * 2, id: Math.random().toString(36).slice(2, 9)
};
}
export function cloneStones(stones) {
return stones.map((s) => ({ ...s }));
}
export function speedOf(s) {
return Math.hypot(s.vx, s.vy);
}
export function anyMoving(stones) {
return stones.some((s) => s.moving && !s.removed);
}
// Advance every stone by dt seconds. sweep = { stoneId, power 0..1 } applies
// brushing to one moving stone: less friction, straighter line.
export function stepPhysics(stones, dt, sweep, events) {
const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
const h = dt / sub;
for (let i = 0; i < sub; i++) stepOnce(stones, h, sweep, events);
}
function stepOnce(stones, h, sweep, events) {
for (const s of stones) {
if (s.removed || !s.moving) continue;
const sp = speedOf(s);
if (sp <= 0.001) { stopStone(s); continue; }
const sweeping = sweep && sweep.stoneId === s.id && sweep.power > 0;
const friction = FRICTION * (sweeping ? 1 - 0.38 * sweep.power : 1);
// Curl grows as the stone slows: lateral acceleration perpendicular to travel.
const curlScale = Math.min(2.6, 3.4 / (sp + 1.1));
const curl = CURL_ACCEL * s.spin * curlScale * (sweeping ? 1 - 0.62 * sweep.power : 1);
const ux = s.vx / sp, uy = s.vy / sp;
s.vx += (-ux * friction - uy * curl) * h;
s.vy += (-uy * friction + ux * curl) * h;
if (speedOf(s) <= friction * h * 1.15 && sp < 0.14) { stopStone(s); continue; }
s.x += s.vx * h;
s.y += s.vy * h;
s.angle += s.spin * h * 1.4;
if (Math.abs(s.y) > SHEET_HALF_WIDTH + STONE_RADIUS || s.x > BACK_LINE_X + STONE_RADIUS || s.x < -2.5) {
s.removed = true; s.moving = false; s.vx = 0; s.vy = 0;
if (events) events.push({ type: "out", stone: s });
}
}
collide(stones, events);
}
function stopStone(s) {
s.vx = 0; s.vy = 0; s.moving = false; s.spin = 0;
}
function collide(stones, events) {
for (let i = 0; i < stones.length; i++) {
for (let j = i + 1; j < stones.length; j++) {
const a = stones[i], b = stones[j];
if (a.removed || b.removed) continue;
const dx = b.x - a.x, dy = b.y - a.y;
const dist = Math.hypot(dx, dy);
const minDist = STONE_RADIUS * 2;
if (dist === 0 || dist >= minDist) continue;
const nx = dx / dist, ny = dy / dist;
const overlap = (minDist - dist) / 2;
a.x -= nx * overlap; a.y -= ny * overlap;
b.x += nx * overlap; b.y += ny * overlap;
const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
const rel = rvx * nx + rvy * ny;
if (rel >= 0) continue;
const impulse = -(1 + RESTITUTION) * rel / 2;
a.vx -= impulse * nx; a.vy -= impulse * ny;
b.vx += impulse * nx; b.vy += impulse * ny;
a.touched = true; b.touched = true;
if (speedOf(a) > 0.02) a.moving = true;
if (speedOf(b) > 0.02) b.moving = true;
if (events) events.push({ type: "hit", a, b, strength: Math.abs(rel) });
}
}
}
// Simulate a delivered stone on a cloned sheet until everything rests.
// Returns the final stones; used by the AI and the aim preview.
export function simulateShot(stones, team, angle, speed, spin, sweepPower) {
const sim = cloneStones(stones);
const stone = makeStone(team, 0, 0);
stone.vx = Math.cos(angle) * speed;
stone.vy = Math.sin(angle) * speed;
stone.spin = spin;
stone.moving = true;
sim.push(stone);
const sweep = sweepPower ? { stoneId: stone.id, power: sweepPower } : null;
let t = 0;
while (anyMoving(sim) && t < 30) {
stepPhysics(sim, 1 / 60, sweep, null);
t += 1 / 60;
}
return { stones: sim, delivered: stone, seconds: t };
}
// Path points for the dotted aim preview (club difficulty only).
export function previewPath(stones, team, angle, speed, spin) {
const sim = cloneStones(stones);
const stone = makeStone(team, 0, 0);
stone.vx = Math.cos(angle) * speed;
stone.vy = Math.sin(angle) * speed;
stone.spin = spin;
stone.moving = true;
sim.push(stone);
const points = [{ x: 0, y: 0 }];
let t = 0;
while (anyMoving(sim) && t < 30) {
stepPhysics(sim, 1 / 30, null, null);
t += 1 / 30;
if (Math.floor(t * 10) !== Math.floor((t - 1 / 30) * 10)) {
points.push({ x: stone.x, y: stone.y });
}
if (stone.removed) break;
}
return { points, rest: { x: stone.x, y: stone.y, removed: stone.removed } };
}
// Ideal centre-line speed to stop at a given x with no collisions.
export function speedToReach(x) {
return Math.sqrt(2 * FRICTION * Math.max(0, x));
}
export function distanceToButton(s) {
return Math.hypot(s.x - TEE_X, s.y);
}
export function stoneInPlay(s) {
return !s.removed && Math.abs(s.y) <= SHEET_HALF_WIDTH + STONE_RADIUS;
}
