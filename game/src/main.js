// Granite & Aurora — match flow, turns, sweeping, drills and the HUD.
import {
TEE_X, STONES_PER_END, TEAMS, OPPONENTS, DRILLS, COMMENTARY,
MIN_SPEED, MAX_SPEED, weightName, pickLine
} from "./config.js";
import {
makeStone, cloneStones, stepPhysics, anyMoving, previewPath, speedOf, distanceToButton
} from "./physics.js";
import {
scoreEnd, lyingCount, hogLineViolation, freeGuardViolation,
nextHammer, throwingTeam, describeResult, endLabel, houseRanking, inHouse
} from "./rules.js";
import { chooseShot } from "./ai.js";
import { drawScene, screenToWorld } from "./render.js";
import { attachInput, dragToShot } from "./input.js";
import {
unlockAudio, updateStoneAudio, playClack, playRelease,
playCheer, playWhistle, playUiClick, playStoneStop, setSound
} from "./audio.js";
const canvas = document.getElementById("rink");
const ctx = canvas.getContext("2d");
const view = { width: canvas.width, height: canvas.height, cameraX: 27, scale: 30 };
const game = {
mode: "ai", opponent: OPPONENTS[1], drill: null,
phase: "menu", stones: [], delivered: null,
turnTeam: 0, hammer: 0, end: 1, totalEnds: 6,
scores: [[], []], stonesThrown: 0,
aim: null, sweepPower: 0, sweepHold: false, aiSweep: 0,
brushTrail: [], brushHeads: [], stoneTrails: [], particles: [],
commentary: [], time: 0, flash: 0, freeze: false,
drillAttempt: 0, drillScore: 0, beforeShot: null, shotKind: "",
aiTimer: 0, endTimer: 0, sound: true, previewAllowed: true
};
const el = (id) => document.getElementById(id);
function say(line) {
game.commentary.unshift(line);
game.commentary = game.commentary.slice(0, 4);
renderCommentary();
}
function totals() {
return game.scores.map((row) => row.reduce((a, b) => a + (b || 0), 0));
}
function isHumanTurn() {
if (game.mode === "2p" || game.mode === "drill") return true;
return game.turnTeam === 0;
}
function stonesLeft(team) {
let thrown = 0;
for (let i = 0; i < game.stonesThrown; i++) {
if (throwingTeam(game.hammer, i) === team) thrown++;
}
return STONES_PER_END - thrown;
}
function renderScoreboard() {
const [a, b] = totals();
let head = "<tr><th></th>";
for (let e = 1; e <= game.totalEnds; e++) {
head += "<th class=\"" + (e === game.end ? "current-end" : "") + "\">E" + e + "</th>";
}
head += "<th>Total</th></tr>";
let rows = "";
[0, 1].forEach((team) => {
const total = team === 0 ? a : b;
rows += "<tr><td class=\"team-name\" style=\"color:" + TEAMS[team].handleDark + "\">" +
TEAMS[team].name + (game.hammer === team ? " <span class=\"hammer\" title=\"Hammer — last stone\">⚒ hammer</span>" : "") + "</td>";
for (let e = 1; e <= game.totalEnds; e++) {
const v = game.scores[team][e - 1];
rows += "<td class=\"" + (e === game.end ? "current-end" : "") + "\">" + (v === undefined ? "·" : v) + "</td>";
}
rows += "<td class=\"total\">" + total + "</td></tr>";
});
el("matchboard").innerHTML = "<table class=\"score-table\">" + head + rows + "</table>";
}
function renderTurnCard() {
const team = TEAMS[game.turnTeam];
const pips = (t) => "●".repeat(Math.max(0, stonesLeft(t))) + "○".repeat(STONES_PER_END - Math.max(0, stonesLeft(t)));
let title;
if (game.mode === "drill" && game.drill) {
title = game.drill.name + " — stone " + Math.min(3, game.drillAttempt + 1) + " of 3";
} else {
title = endLabel(game.end, game.totalEnds) + " · " + team.name + " to throw";
}
el("turn-card").innerHTML =
"<div class=\"card-title\">" + (game.mode === "drill" ? "Training drill" : "On the sheet") + "</div>" +
"<div class=\"turn-big\" style=\"color:" + team.handleDark + "\">" + title + "</div>" +
"<div class=\"turn-sub\">Hammer: <strong>" + TEAMS[game.hammer].name + "</strong> (last stone) · " +
lyingCount(game.stones) + "<br>" +
"<span style=\"color:" + TEAMS[0].handleDark + "\">Aurora</span> <span class=\"stone-pips\">" + pips(0) + "</span> " +
"<span style=\"color:" + TEAMS[1].handleDark + "\">Granite</span> <span class=\"stone-pips\">" + pips(1) + "</span></div>";
}
function renderShotCard() {
const card = el("shot-card");
if (game.phase === "sliding") {
const mine = isHumanTurn() || game.mode === "2p";
card.innerHTML =
"<div class=\"card-title\">Stone away — " + game.shotKind + "</div>" +
"<div class=\"turn-big\">" + (game.sweepPower > 0.08
? "<span class=\"sweep-alert\">SWEEP! SWEEP!</span>"
: "Watching the line…") + "</div>" +
"<div class=\"turn-sub\">" + (mine
? "Wiggle the mouse side to side, alternate <strong>A / D</strong>, or hold the button to brush. Sweeping carries the stone farther and holds it straighter."
: TEAMS[game.turnTeam].name + " sweepers are judging the weight.") + "</div>";
return;
}
if (game.phase !== "aim" || !game.aim) {
card.innerHTML =
"<div class=\"card-title\">Shot calling</div>" +
"<div class=\"turn-big\">" + (game.phase === "menu" ? "Pick a match to begin" : "Between stones") + "</div>" +
"<div class=\"turn-sub\">Drag back to set weight, aim with the mouse, choose the turn of the handle, then release. " +
"Draws, guards, freezes, raises and takeouts all play by real house scoring.</div>";
return;
}
const aim = game.aim;
const pct = ((aim.speed - MIN_SPEED) / (MAX_SPEED - MIN_SPEED)) * 100;
card.innerHTML =
"<div class=\"card-title\">Weight — " + weightName(aim.speed) + " (" + aim.speed.toFixed(2) + " m/s)</div>" +
"<div class=\"weight-meter\"><div class=\"weight-needle\" style=\"left:" + pct + "%\"></div></div>" +
"<div class=\"weight-scale\"><span>Guard</span><span>Draw</span><span>Hack</span><span>Takeout</span><span>Peel</span></div>" +
"<div class=\"shot-controls\">" +
(isHumanTurn()
? "<button type=\"button\" id=\"spin-in\" class=\"" + (aim.spin > 0 ? "active" : "") + "\">↻ In-turn</button>" +
"<button type=\"button\" id=\"spin-out\" class=\"" + (aim.spin < 0 ? "active" : "") + "\">↺ Out-turn</button>" +
"<button type=\"button\" id=\"btn-deliver\" class=\"primary\">Deliver stone</button>"
: "") +
"<span class=\"turn-sub\">" + (isHumanTurn()
? "Move mouse to aim · drag back + release, or Space" + (game.previewAllowed ? " · dotted line is the called path" : " · no preview at this level — trust the broom")
: TEAMS[game.turnTeam].name + " skip is calling the shot…") + "</span></div>";
const spinIn = el("spin-in"), spinOut = el("spin-out"), deliver = el("btn-deliver");
if (spinIn) spinIn.onclick = () => { game.aim.spin = 1; refreshAim(); };
if (spinOut) spinOut.onclick = () => { game.aim.spin = -1; refreshAim(); };
if (deliver) deliver.onclick = () => { if (isHumanTurn()) deliverStone(); };
}
function renderCommentary() {
el("commentary-card").innerHTML =
"<div class=\"card-title\">From the skip's box</div><ul>" +
game.commentary.map((line) => "<li>" + line + "</li>").join("") + "</ul>";
}
function renderHud() {
renderScoreboard();
renderTurnCard();
renderShotCard();
renderCommentary();
}
function showBanner(title, sub) {
const banner = el("banner");
banner.innerHTML = "<h2>" + title + "</h2><p>" + sub + "</p>";
banner.hidden = false;
}
function hideBanner() { el("banner").hidden = true; }
function openOverlay(html) {
const overlay = el("overlay");
overlay.innerHTML = "<div class=\"panel\">" + html + "</div>";
overlay.classList.add("open");
}
function closeOverlay() {
el("overlay").classList.remove("open");
el("overlay").innerHTML = "";
}
function showMenu() {
game.phase = "menu";
const cards = OPPONENTS.map((opp, i) =>
"<button type=\"button\" class=\"mode-card\" data-opp=\"" + i + "\"><strong>" + opp.name + "</strong>" +
"<span>" + opp.title + " · " + opp.ends + " ends</span><span>" + opp.blurb + "</span></button>"
).join("");
const drills = DRILLS.map((d, i) =>
"<button type=\"button\" data-drill=\"" + i + "\">" + d.name + "</button>"
).join("");
openOverlay(
"<h2>Granite &amp; Aurora</h2>" +
"<p>Championship curling on Sheet 4: real house scoring, hammer and blank ends, free guards, " +
"curl that grows as the stone slows, and sweeping that genuinely bends the line. " +
"You throw crimson for <strong>Aurora</strong>; Granite throws gold.</p>" +
"<h3>Play a match</h3><div class=\"mode-grid\">" + cards + "</div>" +
"<div class=\"choice-row\"><button type=\"button\" id=\"mode-2p\" class=\"primary\">Two players, one sheet (6 ends)</button></div>" +
"<h3>Training drills — three stones each</h3><div class=\"choice-row\">" + drills + "</div>" +
"<h3>How a stone is thrown</h3>" +
"<p><strong>Aim</strong> with the mouse — the cross is the skip's broom. <strong>Drag back and release</strong> " +
"(or use ↑ ↓ and Space) to set weight from guard to peel. <strong>Q / E</strong> flips the handle turn; " +
"the stone curls toward its rotation. While it slides, <strong>wiggle the mouse or alternate A / D</strong> " +
"to sweep: brushing carries it farther and holds it straighter.</p>"
);
document.querySelectorAll("[data-opp]").forEach((btn) => {
btn.onclick = () => startMatch("ai", OPPONENTS[Number(btn.dataset.opp)]);
});
document.querySelectorAll("[data-drill]").forEach((btn) => {
btn.onclick = () => startDrill(DRILLS[Number(btn.dataset.drill)]);
});
el("mode-2p").onclick = () => startMatch("2p", null);
renderHud();
}
function startMatch(mode, opponent) {
unlockAudio();
game.mode = mode;
game.opponent = opponent || OPPONENTS[1];
game.drill = null;
game.totalEnds = mode === "2p" ? 6 : opponent.ends;
game.previewAllowed = mode === "2p" || opponent.id === "club";
game.end = 1;
game.hammer = Math.random() < 0.5 ? 0 : 1;
game.scores = [[], []];
closeOverlay();
say(TEAMS[game.hammer].name + " wins the draw for hammer. " + endLabel(1, game.totalEnds) + " — good curling!");
startEnd();
}
function startDrill(drill) {
unlockAudio();
game.mode = "drill";
game.drill = drill;
game.previewAllowed = true;
game.totalEnds = 1;
game.end = 1;
game.hammer = 0;
game.scores = [[], []];
game.drillAttempt = 0;
game.drillScore = 0;
closeOverlay();
say(drill.brief);
setupDrillStones();
}
function setupDrillStones() {
game.stones = game.drill.setup.map((s) => makeStone(s.team, s.x, s.y));
game.stonesThrown = 0;
game.turnTeam = 0;
game.brushTrail = [];
game.stoneTrails = [];
beginAim();
}
function startEnd() {
game.stones = [];
game.stonesThrown = 0;
game.delivered = null;
game.brushTrail = [];
game.stoneTrails = [];
game.particles = [];
hideBanner();
nextTurn();
}
function nextTurn() {
game.turnTeam = throwingTeam(game.hammer, game.stonesThrown);
beginAim();
if (!isHumanTurn()) {
game.aiTimer = 1.15;
}
}
function beginAim() {
game.phase = "aim";
game.delivered = null;
game.sweepPower = 0;
game.aim = {
angle: 0, speed: 6.9, spin: 1,
targetX: TEE_X, targetY: 0, preview: null
};
refreshAim();
renderHud();
}
function refreshAim() {
if (!game.aim) return;
const aim = game.aim;
// The skip's broom is where the stone should finish: aim off-line by the
// expected curl so the handle turn bends it back onto the broom.
const curlEst = aim.spin * 1.02 * Math.pow(6.9 / aim.speed, 0.7);
aim.angle = Math.atan2(aim.targetY - curlEst, aim.targetX);
if (game.previewAllowed && isHumanTurn()) {
aim.preview = previewPath(game.stones, game.turnTeam, aim.angle, aim.speed, aim.spin).points;
} else {
aim.preview = null;
}
renderShotCard();
}
function deliverStone(shot) {
if (game.phase !== "aim") return;
unlockAudio();
const aim = shot || game.aim;
game.beforeShot = cloneStones(game.stones);
const stone = makeStone(game.turnTeam, 0, 0);
stone.vx = Math.cos(aim.angle) * aim.speed;
stone.vy = Math.sin(aim.angle) * aim.speed;
stone.spin = aim.spin;
stone.moving = true;
game.stones.push(stone);
game.delivered = stone;
game.shotKind = shot && shot.label ? shot.label : weightName(aim.speed);
game.phase = "sliding";
game.sweepPower = 0;
game.aiSweep = shot && shot.sweep ? shot.sweep : 0;
game.stoneTrails.push({ points: [{ x: 0, y: 0 }] });
playRelease();
say(TEAMS[game.turnTeam].name + " delivers — " + game.shotKind.toLowerCase() + ", " +
(aim.spin > 0 ? "in-turn." : "out-turn."));
renderHud();
}
function finishStone() {
const delivered = game.delivered;
playStoneStop();
game.sweepPower = 0;
updateStoneAudio(0, 0);
if (game.mode === "drill") { finishDrillStone(delivered); return; }
const thrownBefore = game.stonesThrown;
game.stonesThrown++;
let note = null;
const violation = freeGuardViolation(game.beforeShot, game.stones, delivered.team, thrownBefore);
if (violation) {
game.stones = game.beforeShot;
note = "Free guard zone! The guard is restored and the delivered stone is removed.";
playWhistle();
} else if (hogLineViolation(delivered)) {
delivered.removed = true;
note = "Hogged stone — it never crossed the hog line, so it comes off.";
playWhistle();
}
const ranked = houseRanking(game.stones);
if (note) say(note);
else if (ranked.length && ranked[0].id === delivered.id) say(pickLine(COMMENTARY.drawGood, game.time * 7));
else if (delivered.removed) say(pickLine(COMMENTARY.miss, game.time * 5));
else if (inHouse(delivered)) say("In the house. " + lyingCount(game.stones) + " for " + TEAMS[ranked[0].team].name + ".");
else say(pickLine(COMMENTARY.guard, game.time * 3));
game.delivered = null;
if (game.stonesThrown >= STONES_PER_END * 2) {
finishEnd();
} else {
nextTurn();
}
renderHud();
}
function finishEnd() {
const result = scoreEnd(game.stones);
game.scores[0][game.end - 1] = result.team === 0 ? result.points : 0;
game.scores[1][game.end - 1] = result.team === 1 ? result.points : 0;
game.hammer = nextHammer(game.hammer, result);
game.phase = "endSummary";
game.endTimer = 4.2;
game.flash = 1;
playCheer(result.points >= 2);
const [a, b] = totals();
showBanner(describeResult(result, ["Aurora", "Granite"]),
endLabel(game.end, game.totalEnds) + " complete · Aurora " + a + " — " + b + " Granite · " +
TEAMS[game.hammer].name + " has hammer next");
say(describeResult(result, ["Aurora", "Granite"]));
renderHud();
}
function advanceAfterEnd() {
hideBanner();
const [a, b] = totals();
if (game.end >= game.totalEnds && a !== b) {
finishMatch(a, b);
return;
}
if (game.end >= game.totalEnds && a === b) {
say("All square — we play an extra end for the Aurora Cup!");
game.totalEnds++;
}
game.end++;
startEnd();
}
function finishMatch(a, b) {
game.phase = "matchOver";
const winner = a > b ? "Aurora" : "Granite";
playCheer(true);
openOverlay(
"<h2>" + winner + " takes the match " + Math.max(a, b) + "–" + Math.min(a, b) + "</h2>" +
"<p>" + (game.mode === "2p"
? "A fine sheet of curling from both skips. Shake hands and go again?"
: a > b
? "You out-called " + game.opponent.name + " on Sheet 4. The clubhouse is buying."
: game.opponent.name + " edges it this time. The ice will be there tomorrow.") + "</p>" +
"<div class=\"choice-row\">" +
"<button type=\"button\" id=\"rematch\" class=\"primary\">Rematch</button>" +
"<button type=\"button\" id=\"to-menu\">Match menu</button></div>"
);
el("rematch").onclick = () => startMatch(game.mode, game.opponent);
el("to-menu").onclick = showMenu;
renderHud();
}
function finishDrillStone(delivered) {
const drill = game.drill;
let points = 0;
let verdict = "";
const d = distanceToButton(delivered);
if (drill.target === "button") {
points = delivered.removed ? 0 : Math.max(0, Math.round(10 - d * 5));
verdict = "Finished " + d.toFixed(2) + " m from the button.";
} else if (drill.target === "guard") {
const good = !delivered.removed && delivered.x > TEE_X - 4.6 && delivered.x < TEE_X - 1.7 && Math.abs(delivered.y) < 1.3;
points = good ? 8 : 2;
verdict = good ? "A proper guard on the centre line." : "That guard is not where the skip asked.";
} else if (drill.target === "takeout" || drill.target === "double") {
const foesLeft = game.stones.filter((s) => s.team === 1 && !s.removed).length;
points = (drill.target === "double" ? (2 - foesLeft) * 5 : (foesLeft === 0 ? 7 : 0)) + (inHouse(delivered) ? 3 : 0);
verdict = foesLeft === 0 ? "House cleared!" : foesLeft + " Granite stone(s) still standing.";
} else if (drill.target === "freeze") {
const target = game.stones.find((s) => s.team === 1);
const gap = target ? Math.hypot(delivered.x - target.x, delivered.y - target.y) : 9;
points = gap < 0.42 ? 10 : gap < 0.8 ? 6 : 2;
verdict = "Gap to shot stone: " + Math.max(0, gap - 0.292).toFixed(2) + " m.";
} else if (drill.target === "raise") {
const raised = game.stones.filter((s) => s.team === 0 && inHouse(s)).length;
points = raised ? 10 : 2;
verdict = raised ? "Raised in for shot stone!" : "The guard stayed short.";
}
game.drillScore += points;
game.drillAttempt++;
say(verdict + " +" + points + " points (total " + game.drillScore + ").");
if (points >= 8) playCheer(false);
game.delivered = null;
if (game.drillAttempt >= 3) {
game.phase = "drillOver";
const stars = game.drillScore >= 24 ? "★★★" : game.drillScore >= 16 ? "★★☆" : game.drillScore >= 8 ? "★☆☆" : "☆☆☆";
try {
const key = "ga-drill-" + drill.id;
const best = Number(localStorage.getItem(key) || 0);
if (game.drillScore > best) localStorage.setItem(key, String(game.drillScore));
} catch (err) { /* storage unavailable on some hosts */ }
openOverlay(
"<h2>" + drill.name + " — " + stars + "</h2>" +
"<p>You scored <strong>" + game.drillScore + " / 30</strong>. " + drill.brief + "</p>" +
"<div class=\"choice-row\"><button type=\"button\" id=\"drill-again\" class=\"primary\">Run it again</button>" +
"<button type=\"button\" id=\"to-menu\">Match menu</button></div>"
);
el("drill-again").onclick = () => startDrill(drill);
el("to-menu").onclick = showMenu;
} else {
setupDrillStones();
}
renderHud();
}
function addSweepStroke() {
if (game.phase !== "sliding" || !game.delivered) return;
if (game.mode === "ai" && game.delivered.team !== 0) return;
game.sweepPower = Math.min(1, game.sweepPower + 0.34);
}
attachInput(canvas, {
onMove(p, dragging) {
if (game.phase === "aim" && isHumanTurn() && !dragging) {
const w = screenToWorld(view, p.x, p.y);
game.aim.targetX = Math.max(8, Math.min(TEE_X + 2, w.x));
game.aim.targetY = Math.max(-2.2, Math.min(2.2, w.y));
refreshAim();
}
},
onDrag(dx, dy) {
if (game.phase !== "aim" || !isHumanTurn()) return;
const shot = dragToShot(dx, dy);
game.aim.speed = MIN_SPEED + shot.power * (MAX_SPEED - MIN_SPEED);
game.aim.targetY = Math.max(-2.2, Math.min(2.2, game.aim.targetY + shot.trim * 0.02));
refreshAim();
},
onPress() {
unlockAudio();
if (game.phase === "sliding") game.sweepHold = true;
},
onRelease(dx) {
game.sweepHold = false;
if (game.phase === "aim" && isHumanTurn() && dx < -36) deliverStone();
},
onSweepStroke: addSweepStroke,
onWheel(deltaY) {
if (game.phase !== "aim" || !isHumanTurn()) return;
game.aim.speed = Math.max(MIN_SPEED, Math.min(MAX_SPEED, game.aim.speed - Math.sign(deltaY) * 0.07));
refreshAim();
},
onKey(key) {
unlockAudio();
if (game.phase === "sliding" && (key === "a" || key === "d")) addSweepStroke();
if (game.phase !== "aim" || !isHumanTurn()) return;
if (key === "arrowup") game.aim.targetY -= 0.06;
else if (key === "arrowdown") game.aim.targetY += 0.06;
else if (key === "arrowleft") game.aim.speed = Math.max(MIN_SPEED, game.aim.speed - 0.08);
else if (key === "arrowright") game.aim.speed = Math.min(MAX_SPEED, game.aim.speed + 0.08);
else if (key === "q") game.aim.spin = -1;
else if (key === "e") game.aim.spin = 1;
else if (key === " ") { deliverStone(); return; }
else return;
game.aim.targetY = Math.max(-2.2, Math.min(2.2, game.aim.targetY));
refreshAim();
},
onKeyUp() {}
});
el("btn-menu").onclick = () => { playUiClick(); showMenu(); };
el("btn-help").onclick = () => {
playUiClick();
openOverlay(
"<h2>How to play</h2>" +
"<p>Two teams throw eight stones each per end, alternating. The team whose stone finishes closest " +
"to the button scores one point for every stone closer than the opponent's best. Only stones in the " +
"house count. The team that scores gives up the hammer (last stone); a blank end keeps it.</p>" +
"<p><strong>Hog line:</strong> a stone that stops short of the far hog line without touching another " +
"stone is removed. <strong>Free guard zone:</strong> among the first four stones, an opponent guard " +
"cannot be knocked out of play.</p>" +
"<p><strong>Throwing:</strong> aim with the mouse, drag back and release for weight, Q / E for the " +
"handle turn. The stone curls toward its rotation, more as it slows. <strong>Sweeping</strong> — wiggle " +
"the mouse, alternate A / D, or hold the button — carries it farther and holds it straighter.</p>" +
"<div class=\"choice-row\"><button type=\"button\" id=\"help-close\" class=\"primary\">Back to the ice</button></div>"
);
el("help-close").onclick = () => { closeOverlay(); if (game.phase === "menu") showMenu(); };
};
el("btn-sound").onclick = (event) => {
game.sound = !game.sound;
setSound(game.sound);
event.target.textContent = game.sound ? "Sound on" : "Sound off";
};
function updateCamera(dt) {
let targetX = 27, targetScale = 30;
if (game.phase === "aim") { targetX = 19.4; targetScale = 29; }
else if (game.phase === "sliding" && game.delivered) {
targetX = Math.max(11, Math.min(TEE_X - 1.5, game.delivered.x + 4.6));
targetScale = 56;
} else if (game.phase === "endSummary" || game.phase === "matchOver") {
targetX = TEE_X - 2.2; targetScale = 60;
}
const k = Math.min(1, dt * 2.6);
view.cameraX += (targetX - view.cameraX) * k;
view.scale += (targetScale - view.scale) * k;
}
let lastTime = performance.now();
let trailTimer = 0;
function frame(now) {
const dt = Math.min(0.05, (now - lastTime) / 1000);
lastTime = now;
game.time += dt;
game.flash = Math.max(0, game.flash - dt * 0.7);
if (!game.freeze) {
if (game.phase === "aim" && !isHumanTurn() && game.mode === "ai") {
game.aiTimer -= dt;
if (game.aiTimer <= 0) {
const shot = chooseShot(game.stones, game.turnTeam, game.opponent, game.stonesThrown, game.hammer === game.turnTeam);
game.aim = { angle: shot.angle, speed: shot.speed, spin: shot.spin, targetX: TEE_X, targetY: 0, preview: null };
say(game.opponent.name + " calls: " + shot.label + ".");
deliverStone(shot);
}
}
if (game.phase === "sliding") {
if (game.sweepHold && (game.mode !== "ai" || game.delivered.team === 0)) {
game.sweepPower = Math.min(1, game.sweepPower + dt * 1.8);
}
if (game.mode === "ai" && game.delivered && game.delivered.team === 1) {
const sp = speedOf(game.delivered);
game.sweepPower = sp > 1.2 && sp < 6.4 ? game.aiSweep : game.sweepPower * 0.9;
}
game.sweepPower = Math.max(0, game.sweepPower - dt * 1.15);
const events = [];
const sweep = game.delivered && game.sweepPower > 0.03
? { stoneId: game.delivered.id, power: game.sweepPower } : null;
// Time-warp the slide a little: same resting places, livelier pace.
stepPhysics(game.stones, dt * 1.75, sweep, events);
for (const ev of events) {
if (ev.type === "hit") {
playClack(ev.strength);
for (let i = 0; i < 14; i++) {
game.particles.push({
x: (ev.a.x + ev.b.x) / 2, y: (ev.a.y + ev.b.y) / 2,
vx: (Math.random() - 0.5) * 1.6, vy: (Math.random() - 0.5) * 1.6,
life: 0.7, size: 1.6 + Math.random() * 2.4
});
}
if (ev.strength > 2.2) say(pickLine(COMMENTARY.takeout, game.time * 9));
}
}
trailTimer += dt;
if (game.delivered && trailTimer > 0.1) {
trailTimer = 0;
const trail = game.stoneTrails[game.stoneTrails.length - 1];
if (trail) trail.points.push({ x: game.delivered.x, y: game.delivered.y });
if (game.sweepPower > 0.08) {
game.brushTrail.push({
x: game.delivered.x + 0.75, y: game.delivered.y, life: 1, angle: 0
});
if (Math.random() < 0.4) sayOnceSweep();
}
renderShotCard();
}
const fastest = Math.max(0, ...game.stones.filter((s) => !s.removed).map(speedOf));
updateStoneAudio(fastest, game.sweepPower);
if (!anyMoving(game.stones)) finishStone();
}
if (game.phase === "endSummary") {
game.endTimer -= dt;
if (game.endTimer <= 0) advanceAfterEnd();
}
}
for (const t of game.brushTrail) t.life -= dt * 0.16;
game.brushTrail = game.brushTrail.filter((t) => t.life > 0);
for (const pt of game.particles) {
pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt * 1.4;
}
game.particles = game.particles.filter((pt) => pt.life > 0);
game.brushHeads = [];
if (!game.freeze) updateCamera(dt);
drawScene(ctx, view, game);
requestAnimationFrame(frame);
}
let sweepSaidAt = -10;
function sayOnceSweep() {
if (game.time - sweepSaidAt < 6) return;
sweepSaidAt = game.time;
say(pickLine(COMMENTARY.sweep, game.time * 4));
}
// Staged scenes for screenshots: real game state, frozen mid-action.
function stageShot(n) {
game.freeze = true;
closeOverlay();
const put = (team, x, y, angle) => {
const s = makeStone(team, x, y);
s.angle = angle || 0.6;
game.stones.push(s);
return s;
};
const trail = (x0, y0, x1, y1) => {
for (let i = 0; i <= 12; i++) {
game.brushTrail.push({ x: x0 + (x1 - x0) * i / 12, y: y0 + (y1 - y0) * i / 12, life: 0.55 + i / 26, angle: 0 });
}
};
if (n === 1) {
game.mode = "ai"; game.opponent = OPPONENTS[1]; game.totalEnds = 6; game.end = 5;
game.scores = [[2, 0, 1, 0], [0, 2, 0, 1]]; game.hammer = 0; game.turnTeam = 0;
game.stonesThrown = 13;
put(1, TEE_X - 0.35, 0.42, 1.2); put(0, TEE_X + 0.62, -0.55, 2.4);
put(1, TEE_X + 0.95, 0.72, 0.3); put(0, TEE_X - 2.85, -0.68, 1.8);
put(1, TEE_X - 3.35, 0.85, 2.9); put(0, TEE_X - 1.15, 1.28, 0.9);
const delivered = put(0, TEE_X - 4.9, -0.18, 0.4);
delivered.vx = 3.4; delivered.vy = 0.12; delivered.moving = true; delivered.spin = 1;
game.delivered = delivered; game.phase = "sliding"; game.shotKind = "Draw to the button";
game.sweepPower = 0.92;
game.stoneTrails = [{ points: [{ x: 12, y: -0.75 }, { x: 20, y: -0.55 }, { x: 27, y: -0.35 }, { x: TEE_X - 4.9, y: -0.18 }] }];
trail(TEE_X - 7.6, -0.3, TEE_X - 4.1, -0.16);
view.cameraX = TEE_X - 5.2; view.scale = 56;
say("The sweepers are on it — hard! Aurora drawing for shot with hammer in the fifth.");
say("Granite lies one, tucked behind the corner guard.");
} else if (n === 2) {
game.mode = "ai"; game.opponent = OPPONENTS[0]; game.totalEnds = 4; game.end = 3;
game.scores = [[1, 0], [0, 2]]; game.hammer = 1; game.turnTeam = 0;
game.stonesThrown = 8; game.previewAllowed = true;
put(1, TEE_X - 0.3, 0.35, 1.1); put(0, TEE_X + 0.7, -0.6, 2.2);
put(1, TEE_X - 3.0, -0.8, 0.4); put(0, TEE_X - 3.5, 0.9, 2.7);
put(1, TEE_X + 1.05, 0.85, 1.6); put(0, TEE_X - 1.25, -1.3, 0.2);
game.phase = "aim";
game.aim = { angle: 0, speed: 7.0, spin: 1, targetX: TEE_X - 0.4, targetY: -0.15, preview: null };
game.aim.angle = Math.atan2(game.aim.targetY - 1.0, game.aim.targetX);
game.aim.preview = previewPath(game.stones, 0, game.aim.angle, game.aim.speed, 1).points;
trail(TEE_X - 5.4, 0.55, TEE_X - 3.6, 0.88);
view.cameraX = 19.4; view.scale = 29;
say("Skip's broom is on the button. In-turn draw, draw weight.");
say("Granite guards the centre; Aurora must curl around it.");
} else if (n === 3) {
game.mode = "ai"; game.opponent = OPPONENTS[2]; game.totalEnds = 8; game.end = 7;
game.scores = [[2, 0, 1, 0, 2, 0, 2], [0, 1, 0, 2, 0, 1, 0]]; game.hammer = 1; game.turnTeam = 1;
game.stonesThrown = 16;
put(0, TEE_X - 0.22, 0.18, 0.8); put(0, TEE_X + 0.55, -0.48, 2.1);
put(1, TEE_X + 0.92, 0.66, 1.4); put(0, TEE_X - 1.05, -0.95, 2.8);
put(1, TEE_X - 2.7, 0.72, 0.5); put(1, TEE_X + 1.35, -0.25, 1.9);
put(0, TEE_X - 3.3, -0.55, 1.2);
game.phase = "endSummary";
trail(TEE_X - 4.6, 0.3, TEE_X - 1.4, 0.16);
view.cameraX = TEE_X - 2.4; view.scale = 60;
showBanner("Aurora scores 2", "End 7 of 8 complete · Aurora 7 — 4 Granite · Granite has hammer in the eighth");
say("A deuce against the hammer — that is a steal the club will talk about.");
} else {
game.mode = "ai"; game.opponent = OPPONENTS[2]; game.totalEnds = 8; game.end = 8;
game.scores = [[2, 0, 1, 0, 2, 0, 2], [0, 1, 0, 2, 0, 1, 0]]; game.hammer = 0; game.turnTeam = 0;
game.stonesThrown = 15;
put(1, TEE_X - 0.28, 0.3, 1.3); put(0, TEE_X + 0.68, -0.62, 2.5);
put(1, TEE_X + 0.98, 0.78, 0.6); put(0, TEE_X - 2.9, 0.8, 1.7);
put(1, TEE_X - 3.4, -0.85, 2.9);
const delivered = put(0, TEE_X - 1.55, 0.22, 0.3);
delivered.vx = 6.8; delivered.vy = 0.05; delivered.moving = true; delivered.spin = -1;
game.delivered = delivered; game.phase = "sliding"; game.shotKind = "Takeout for the win";
game.sweepPower = 0.85;
for (let i = 0; i < 22; i++) {
game.particles.push({
x: TEE_X - 1.35 + (Math.random() - 0.5) * 0.5,
y: 0.24 + (Math.random() - 0.5) * 0.5,
vx: 0, vy: 0, life: 0.85, size: 1.8 + Math.random() * 2.6
});
}
trail(TEE_X - 4.4, 0.34, TEE_X - 1.7, 0.23);
view.cameraX = TEE_X - 3.2; view.scale = 58;
say("Last stone of the match — Aurora throwing takeout weight at shot stone!");
say("Soren Kold lies one. Remove it and the Aurora Cup is yours.");
}
renderHud();
}
const shotParam = new URLSearchParams(location.search).get("shot");
if (shotParam) stageShot(Number(shotParam));
else showMenu();
renderHud();
requestAnimationFrame(frame);
