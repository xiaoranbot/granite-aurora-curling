// The skip's brain: candidate shots are simulated with the real physics and
// scored by the position they leave, then execution error is added by level.
import { TEE_X, HOUSE_RADIUS, STONE_RADIUS, HOG_LINE_X } from "./config.js";
import { simulateShot, distanceToButton, speedToReach } from "./physics.js";
import { houseRanking, inHouse, isGuard, scoreEnd } from "./rules.js";
function positionValue(stones, team) {
const result = scoreEnd(stones);
let value = 0;
if (!result.blank) {
value += result.team === team ? result.points * 3 : -result.points * 3;
}
for (const s of stones) {
if (s.removed) continue;
const d = distanceToButton(s);
if (inHouse(s)) value += (s.team === team ? 1 : -1) * Math.max(0, 2.2 - d) * 1.4;
else if (isGuard(s)) value += (s.team === team ? 0.55 : -0.55);
}
const shot = houseRanking(stones)[0];
if (shot) value += shot.team === team ? 1.2 : -1.2;
return value;
}
function aimAt(tx, ty, spin, speed) {
// Aim off-line by the expected curl so the stone bends onto the target.
const curlOffset = spin * 0.85 * Math.min(1.4, 6.8 / speed);
const dy = ty - curlOffset;
return Math.atan2(dy, tx);
}
function candidates(stones, team, aggression) {
const list = [];
const foe = team === 0 ? 1 : 0;
const house = houseRanking(stones);
const foeStones = house.filter((s) => s.team === foe);
const ownStones = house.filter((s) => s.team === team);
// Draws: button, behind cover, and to the wings of the house.
const drawTargets = [
{ x: TEE_X, y: 0 }, { x: TEE_X - 0.5, y: 0.45 }, { x: TEE_X - 0.5, y: -0.45 },
{ x: TEE_X + 0.55, y: 0.5 }, { x: TEE_X + 0.55, y: -0.5 },
{ x: TEE_X - 1.0, y: 0 }, { x: TEE_X + 0.2, y: 0.95 }, { x: TEE_X + 0.2, y: -0.95 }
];
for (const t of drawTargets) {
for (const spin of [1, -1]) {
list.push({
kind: "draw", label: "Draw",
angle: aimAt(t.x, t.y, spin, 6.9),
speed: speedToReach(t.x) * 1.005, spin
});
}
}
// Guards: centre and corner, protecting a stone already in the house.
for (const gy of [0, 0.75, -0.75, 1.25, -1.25]) {
const gx = TEE_X - 3.1;
list.push({
kind: "guard", label: "Guard",
angle: aimAt(gx, gy, gy >= 0 ? -1 : 1, 6.4),
speed: speedToReach(gx) * 1.01, spin: gy >= 0 ? -1 : 1
});
}
// Takeouts and peels on opponent stones, hit-and-roll angles included.
for (const target of foeStones.slice(0, 4)) {
for (const roll of [0, 0.35, -0.35]) {
const speed = 8.6 + aggression * 1.1;
list.push({
kind: "takeout", label: roll === 0 ? "Takeout" : "Hit and roll",
angle: Math.atan2(target.y + roll * STONE_RADIUS, target.x),
speed, spin: roll >= 0 ? 1 : -1
});
}
}
// Freeze onto shot stone when the opponent lies shot.
if (house.length && house[0].team === foe) {
const t = house[0];
for (const spin of [1, -1]) {
list.push({
kind: "freeze", label: "Freeze",
angle: aimAt(t.x - STONE_RADIUS * 2.05, t.y, spin, 6.9),
speed: speedToReach(t.x - STONE_RADIUS * 2) * 1.01, spin
});
}
}
// Raise an own guard into the house.
for (const g of stones.filter((s) => s.team === team && isGuard(s))) {
list.push({
kind: "raise", label: "Raise",
angle: Math.atan2(g.y, g.x), speed: 7.9, spin: g.y >= 0 ? -1 : 1
});
}
// Clearing an opponent guard late in the end.
for (const g of stones.filter((s) => s.team === foe && isGuard(s)).slice(0, 2)) {
list.push({
kind: "peel", label: "Peel the guard",
angle: Math.atan2(g.y, g.x), speed: 9.4, spin: 1
});
}
if (!ownStones.length && !foeStones.length) {
// Empty house: still consider the plain draw to the button first.
list.sort((a, b) => (a.kind === "draw" ? -1 : 1) - (b.kind === "draw" ? -1 : 1));
}
return list;
}
export function chooseShot(stones, team, opponent, stonesThrown, hasHammer) {
const before = positionValue(stones, team);
let best = null;
for (const cand of candidates(stones, team, opponent.aggression)) {
const sim = simulateShot(stones, team, cand.angle, cand.speed, cand.spin, 0.22);
let value = positionValue(sim.stones, team);
// Strategy seasoning: with hammer, blanking beats a forced single late;
// without hammer, stealing or forcing one is worth extra.
const result = scoreEnd(sim.stones);
if (hasHammer && result.blank) value += 0.7;
if (!hasHammer && !result.blank && result.team === team) value += 1.1;
if (cand.kind === "guard" && stonesThrown < 6) value += 0.35;
if (cand.kind === "takeout") value += opponent.aggression * 0.5;
const gain = value - before;
if (!best || gain > best.gain) best = { ...cand, gain, value };
}
// Execution error: the skip calls it, the arm does its best.
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
best.angle += gauss() * opponent.errorAngle;
best.speed += gauss() * opponent.errorSpeed;
best.sweep = 0.35 + Math.random() * 0.5;
return best;
}
export function shotCallLabel(shot) {
return shot.label;
}
export { HOUSE_RADIUS, HOG_LINE_X };
