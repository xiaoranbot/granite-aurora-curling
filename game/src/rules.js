// Curling rules: house scoring, hog line, free guard zone, hammer and ends.
import {
HOUSE_RADIUS, STONE_RADIUS, HOG_LINE_X, TEE_X, FREE_GUARD_STONES
} from "./config.js";
import { distanceToButton } from "./physics.js";
export function inHouse(s) {
return !s.removed && distanceToButton(s) <= HOUSE_RADIUS + STONE_RADIUS;
}
export function isGuard(s) {
return !s.removed && !inHouse(s) && s.x > HOG_LINE_X && s.x < TEE_X;
}
// Stones in the house ranked by distance to the button, closest first.
export function houseRanking(stones) {
return stones.filter(inHouse).sort((a, b) => distanceToButton(a) - distanceToButton(b));
}
export function shotStone(stones) {
const ranked = houseRanking(stones);
return ranked.length ? ranked[0] : null;
}
// Score an end: the team owning shot stone counts every stone closer to the
// button than the opponent's best. Returns { team, points } or a blank end.
export function scoreEnd(stones) {
const ranked = houseRanking(stones);
if (!ranked.length) return { team: -1, points: 0, blank: true };
const winner = ranked[0].team;
let points = 0;
for (const s of ranked) {
if (s.team !== winner) break;
points++;
}
return { team: winner, points, blank: false };
}
// Live count if the end stopped now — shown on the scoreboard as "lying".
export function lyingCount(stones) {
const result = scoreEnd(stones);
if (result.blank) return "Blank house";
return result.points + (result.points === 1 ? " lying" : " lying");
}
// Hog-line rule: a delivered stone that stops short of the far hog line
// without touching another stone is removed from play.
export function hogLineViolation(delivered) {
return !delivered.removed && !delivered.touched && delivered.x - STONE_RADIUS < HOG_LINE_X;
}
// Free guard zone: among the first stones of the end, an opponent guard
// outside the house may not be removed from play.
export function freeGuardViolation(before, after, deliveredTeam, stonesThrown) {
if (stonesThrown >= FREE_GUARD_STONES) return null;
for (const prev of before) {
if (prev.team === deliveredTeam || prev.removed) continue;
if (!isGuard(prev)) continue;
const now = after.find((s) => s.id === prev.id);
if (now && now.removed) return prev;
}
return null;
}
// Hammer: the team that did not score keeps/gets last stone; a blank end
// leaves the hammer where it was.
export function nextHammer(currentHammer, result) {
if (result.blank) return currentHammer;
return result.team === 0 ? 1 : 0;
}
// Who throws next: teams alternate, the hammer team throws last, so the
// non-hammer team opens the end.
export function throwingTeam(hammer, stonesThrown) {
const opener = hammer === 0 ? 1 : 0;
return stonesThrown % 2 === 0 ? opener : hammer;
}
export function describeResult(result, teamNames) {
if (result.blank) return "Blank end — hammer stays put.";
const name = teamNames[result.team];
if (result.points === 1) return name + " scores a single.";
if (result.points === 2) return name + " scores a deuce.";
return name + " scores " + result.points + " — a crooked number!";
}
export function countInHouse(stones, team) {
return stones.filter((s) => s.team === team && inHouse(s)).length;
}
export function endLabel(end, totalEnds) {
if (end > totalEnds) return "Extra end";
return "End " + end + " of " + totalEnds;
}
