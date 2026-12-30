// Top-down rink rendering: pebbled ice, painted house, granite stones,
// animated sweepers with a visible brush trail, arena boards and crowd.
import {
TEE_X, SHEET_HALF_WIDTH, HOUSE_RADIUS, STONE_RADIUS,
HOG_LINE_X, BACK_LINE_X, TEAMS
} from "./config.js";
import { houseRanking } from "./rules.js";
export const SCALE = 46;
function scaleOf(view) { return view.scale || SCALE; }
export function worldToScreen(view, x, y) {
const scale = scaleOf(view);
return {
x: view.width / 2 + (x - view.cameraX) * scale,
y: view.height / 2 - 18 + y * scale
};
}
export function screenToWorld(view, px, py) {
const scale = scaleOf(view);
return {
x: view.cameraX + (px - view.width / 2) / scale,
y: (py - (view.height / 2 - 18)) / scale
};
}
function seeded(n) {
const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
return v - Math.floor(v);
}
export function drawScene(ctx, view, game) {
ctx.clearRect(0, 0, view.width, view.height);
drawArena(ctx, view, game);
drawIce(ctx, view);
drawHouse(ctx, view);
drawLines(ctx, view);
drawAim(ctx, view, game);
drawBrushTrail(ctx, view, game);
drawStoneTrails(ctx, view, game);
for (const s of game.stones) if (!s.removed) drawStone(ctx, view, s, game);
drawSweepers(ctx, view, game);
drawSkip(ctx, view, game);
drawParticles(ctx, view, game);
drawMinimap(ctx, view, game);
if (game.flash > 0) {
ctx.fillStyle = "rgba(255,243,207," + (game.flash * 0.22) + ")";
ctx.fillRect(0, 0, view.width, view.height);
}
}
function drawArena(ctx, view, game) {
const grad = ctx.createLinearGradient(0, 0, 0, view.height);
grad.addColorStop(0, "#16324f");
grad.addColorStop(0.5, "#22486b");
grad.addColorStop(1, "#122a44");
ctx.fillStyle = grad;
ctx.fillRect(0, 0, view.width, view.height);
// Aurora glow through the club windows.
for (let i = 0; i < 5; i++) {
const x = 90 + i * 270 - (view.cameraX * 4 % 270);
const g = ctx.createRadialGradient(x, 26, 8, x, 26, 190);
g.addColorStop(0, i % 2 ? "rgba(84,230,190,.34)" : "rgba(120,170,255,.30)");
g.addColorStop(1, "rgba(0,0,0,0)");
ctx.fillStyle = g;
ctx.fillRect(x - 190, 0, 380, 150);
}
const scale = scaleOf(view);
const iceTop = view.height / 2 - 18 - SHEET_HALF_WIDTH * scale;
const iceBottom = view.height / 2 - 18 + SHEET_HALF_WIDTH * scale;
drawCrowd(ctx, view, Math.max(40, iceTop - 92), 3);
drawCrowd(ctx, view, Math.min(view.height - 58, iceBottom + 34), 2);
drawBoards(ctx, view, iceTop - 27);
drawBoards(ctx, view, iceBottom + 3);
// Championship banners.
ctx.font = "800 13px Avenir Next, sans-serif";
ctx.textAlign = "center";
const banners = ["AURORA CUP", "EST. 1962", "GRANITE & AURORA", "SHEET 4"];
for (let i = 0; i < banners.length; i++) {
const x = 150 + i * 310 - (view.cameraX * 7 % 310);
ctx.fillStyle = i % 2 ? "#7a1f35" : "#14456e";
ctx.fillRect(x - 78, 6, 156, 30);
ctx.strokeStyle = "#e8c877";
ctx.strokeRect(x - 78, 6, 156, 30);
ctx.fillStyle = "#f7e7bd";
ctx.fillText(banners[i], x, 26);
}
}
function drawCrowd(ctx, view, topY, rows) {
const palette = ["#e8b4a0", "#c98d64", "#8a5a3b", "#f0cdb4", "#6b4226"];
const clothes = ["#c12745", "#1d6fb8", "#e8a91c", "#2e8b6e", "#7a4fa3", "#e8eef4", "#28425e"];
for (let row = 0; row < rows; row++) {
for (let i = 0; i < 86; i++) {
const n = row * 131 + i * 17 + Math.floor(topY);
const x = 12 + i * 14.4 + seeded(n) * 5 - (view.cameraX * 5 % 14);
const y = topY + row * 17 + seeded(n + 9) * 4;
ctx.fillStyle = clothes[Math.floor(seeded(n + 3) * clothes.length)];
ctx.beginPath();
ctx.ellipse(x, y + 6, 6.4, 4.6, 0, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = palette[Math.floor(seeded(n + 5) * palette.length)];
ctx.beginPath();
ctx.arc(x, y, 4.1, 0, Math.PI * 2);
ctx.fill();
}
}
}
function drawBoards(ctx, view, y) {
const ads = [
"AURORA GRANITE CLUB", "PEBBLE & CO. ICE", "NORTHLIGHT INSURANCE",
"SWEEP EASY BROOMS", "BUTTON'S DINER", "FROSTLINE RAIL"
];
ctx.fillStyle = "#eef4fa";
ctx.fillRect(0, y, view.width, 24);
ctx.fillStyle = "#c12745";
ctx.fillRect(0, y, view.width, 3);
ctx.fillRect(0, y + 21, view.width, 3);
ctx.font = "900 14px Avenir Next, sans-serif";
ctx.textAlign = "center";
for (let i = 0; i < 7; i++) {
const x = 110 + i * 205 - (view.cameraX * SCALE % 205);
ctx.fillStyle = i % 2 ? "#14456e" : "#8f1c33";
ctx.fillText(ads[(i + Math.floor(view.cameraX)) % ads.length], x, y + 17);
}
}
function sheetRect(view) {
const left = worldToScreen(view, -4.5, -SHEET_HALF_WIDTH);
const right = worldToScreen(view, BACK_LINE_X + 2.4, SHEET_HALF_WIDTH);
return { x: left.x, y: left.y, w: right.x - left.x, h: right.y - left.y };
}
function drawIce(ctx, view) {
const r = sheetRect(view);
const grad = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
grad.addColorStop(0, "#f2f8fd");
grad.addColorStop(0.5, "#dceefb");
grad.addColorStop(1, "#cfe6f7");
ctx.fillStyle = grad;
ctx.fillRect(0, r.y, view.width, r.h);
// Pebbled ice speckle, fixed to world coordinates so it scrolls naturally.
ctx.fillStyle = "rgba(120,170,215,.35)";
const startX = Math.floor((view.cameraX - 15) * 2) / 2;
for (let wx = startX; wx < view.cameraX + 15; wx += 0.5) {
for (let wy = -SHEET_HALF_WIDTH; wy < SHEET_HALF_WIDTH; wy += 0.5) {
const n = Math.floor(wx * 40) * 91 + Math.floor(wy * 40) * 37;
if (seeded(n) < 0.42) continue;
const p = worldToScreen(view, wx + seeded(n + 1) * 0.4, wy + seeded(n + 2) * 0.4);
ctx.fillRect(p.x, p.y, 2, 2);
}
}
// Skate and slider scratches.
ctx.strokeStyle = "rgba(255,255,255,.5)";
ctx.lineWidth = 1;
for (let i = 0; i < 26; i++) {
const wx = view.cameraX - 13 + seeded(i * 7 + Math.floor(view.cameraX)) * 26;
const wy = -2 + seeded(i * 13) * 4;
const a = worldToScreen(view, wx, wy);
const b = worldToScreen(view, wx + 1.6 + seeded(i) * 2.4, wy + (seeded(i + 4) - 0.5) * 0.35);
ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
}
// Side lines.
ctx.strokeStyle = "#33506e";
ctx.lineWidth = 3;
ctx.beginPath();
ctx.moveTo(0, r.y); ctx.lineTo(view.width, r.y);
ctx.moveTo(0, r.y + r.h); ctx.lineTo(view.width, r.y + r.h);
ctx.stroke();
}
function ring(ctx, view, radius, color) {
const c = worldToScreen(view, TEE_X, 0);
ctx.fillStyle = color;
ctx.beginPath();
ctx.arc(c.x, c.y, radius * scaleOf(view), 0, Math.PI * 2);
ctx.fill();
}
function drawHouse(ctx, view) {
ring(ctx, view, HOUSE_RADIUS, "#1d6fb8");
ring(ctx, view, 1.22, "#f4f8fc");
ring(ctx, view, 0.61, "#c12745");
ring(ctx, view, 0.15, "#f4f8fc");
const c = worldToScreen(view, TEE_X, 0);
ctx.fillStyle = "#10233b";
ctx.beginPath();
ctx.arc(c.x, c.y, 3, 0, Math.PI * 2);
ctx.fill();
}
function vLine(ctx, view, x, color, width, dash) {
const a = worldToScreen(view, x, -SHEET_HALF_WIDTH);
const b = worldToScreen(view, x, SHEET_HALF_WIDTH);
ctx.strokeStyle = color;
ctx.lineWidth = width;
ctx.setLineDash(dash || []);
ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
ctx.setLineDash([]);
}
function drawLines(ctx, view) {
const a = worldToScreen(view, -4, 0);
const b = worldToScreen(view, BACK_LINE_X + 2, 0);
ctx.strokeStyle = "rgba(51,80,110,.55)";
ctx.lineWidth = 2;
ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
vLine(ctx, view, HOG_LINE_X, "#c12745", 7);
vLine(ctx, view, TEE_X, "rgba(16,35,59,.65)", 2);
vLine(ctx, view, BACK_LINE_X, "#10233b", 3);
vLine(ctx, view, 6.4, "#c12745", 7);
// The hack: two footholds at the delivery end.
for (const dy of [-0.16, 0.16]) {
const p = worldToScreen(view, 0, dy);
ctx.fillStyle = "#5a4632";
ctx.fillRect(p.x - 16, p.y - 5, 30, 10);
ctx.fillStyle = "#2e2118";
ctx.fillRect(p.x - 16, p.y - 5, 6, 10);
}
ctx.font = "800 11px Avenir Next, sans-serif";
ctx.fillStyle = "rgba(16,35,59,.75)";
ctx.textAlign = "center";
const hog = worldToScreen(view, HOG_LINE_X, -SHEET_HALF_WIDTH + 0.32);
ctx.fillText("HOG LINE", hog.x, hog.y);
const tee = worldToScreen(view, TEE_X, SHEET_HALF_WIDTH + 0.42);
ctx.fillText("TEE LINE", tee.x, tee.y);
}
function drawAim(ctx, view, game) {
if (!game.aim || game.phase !== "aim") return;
const start = worldToScreen(view, 0, 0);
const aim = game.aim;
if (aim.preview && aim.preview.length > 1) {
ctx.fillStyle = "rgba(16,35,59,.55)";
for (let i = 2; i < aim.preview.length; i += 2) {
const p = worldToScreen(view, aim.preview[i].x, aim.preview[i].y);
ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fill();
}
const rest = aim.preview[aim.preview.length - 1];
const rp = worldToScreen(view, rest.x, rest.y);
ctx.strokeStyle = "#c12745";
ctx.lineWidth = 2.5;
ctx.beginPath(); ctx.arc(rp.x, rp.y, STONE_RADIUS * scaleOf(view) + 5, 0, Math.PI * 2); ctx.stroke();
}
// Direction arrow from the hack.
const tip = worldToScreen(view, Math.cos(aim.angle) * 4.6, Math.sin(aim.angle) * 4.6);
ctx.strokeStyle = TEAMS[game.turnTeam].handle;
ctx.lineWidth = 5;
ctx.lineCap = "round";
ctx.beginPath(); ctx.moveTo(start.x, start.y); ctx.lineTo(tip.x, tip.y); ctx.stroke();
ctx.fillStyle = TEAMS[game.turnTeam].handle;
ctx.save();
ctx.translate(tip.x, tip.y);
ctx.rotate(aim.angle);
ctx.beginPath();
ctx.moveTo(16, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.closePath();
ctx.fill();
ctx.restore();
// Skip's broom target marker.
const target = worldToScreen(view, aim.targetX, aim.targetY);
ctx.strokeStyle = "#10233b";
ctx.lineWidth = 3;
ctx.beginPath();
ctx.moveTo(target.x - 11, target.y); ctx.lineTo(target.x + 11, target.y);
ctx.moveTo(target.x, target.y - 11); ctx.lineTo(target.x, target.y + 11);
ctx.stroke();
ctx.beginPath(); ctx.arc(target.x, target.y, 15, 0, Math.PI * 2); ctx.stroke();
}
function drawBrushTrail(ctx, view, game) {
// The polished streak the brushes leave on the ice — the brush trail.
for (const t of game.brushTrail) {
const p = worldToScreen(view, t.x, t.y);
const alpha = Math.max(0, t.life) * 0.75;
ctx.fillStyle = "rgba(168,216,248," + alpha + ")";
ctx.beginPath();
ctx.ellipse(p.x, p.y, 26, 9, t.angle || 0, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = "rgba(140,190,230," + alpha * 0.8 + ")";
ctx.lineWidth = 1.5;
for (let i = -2; i <= 2; i++) {
ctx.beginPath();
ctx.moveTo(p.x - 22, p.y + i * 3.4);
ctx.lineTo(p.x + 22, p.y + i * 3.4);
ctx.stroke();
}
}
}
function drawStoneTrails(ctx, view, game) {
for (const trail of game.stoneTrails) {
if (trail.points.length < 2) continue;
ctx.strokeStyle = "rgba(90,140,185,.35)";
ctx.lineWidth = 3;
ctx.beginPath();
trail.points.forEach((pt, i) => {
const p = worldToScreen(view, pt.x, pt.y);
if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
});
ctx.stroke();
}
}
function drawStone(ctx, view, s, game) {
const p = worldToScreen(view, s.x, s.y);
const r = Math.max(7.5, STONE_RADIUS * scaleOf(view) * 1.65);
const team = TEAMS[s.team];
// Shadow.
ctx.fillStyle = "rgba(20,50,80,.28)";
ctx.beginPath();
ctx.ellipse(p.x + 4, p.y + 6, r * 1.02, r * 0.82, 0, 0, Math.PI * 2);
ctx.fill();
// Granite body.
const grad = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.15, p.x, p.y, r);
grad.addColorStop(0, "#f2f5f8");
grad.addColorStop(0.55, team.stone);
grad.addColorStop(1, "#8d99a5");
ctx.fillStyle = grad;
ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
ctx.strokeStyle = "#5d6b78";
ctx.lineWidth = 1.6;
ctx.stroke();
// Running band and speckle.
ctx.strokeStyle = "rgba(70,85,100,.55)";
ctx.lineWidth = 2;
ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.78, 0, Math.PI * 2); ctx.stroke();
ctx.fillStyle = "rgba(80,95,110,.5)";
for (let i = 0; i < 9; i++) {
const a = seeded(s.id.charCodeAt(0) * 31 + i * 7) * Math.PI * 2;
const d = r * (0.25 + seeded(i * 3 + s.id.length) * 0.55);
ctx.fillRect(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 2, 2);
}
// Handle: coloured grip on a gooseneck, rotating with the stone.
ctx.save();
ctx.translate(p.x, p.y);
ctx.rotate(s.angle);
ctx.fillStyle = team.handleDark;
ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2); ctx.fill();
ctx.strokeStyle = team.handle;
ctx.lineWidth = r * 0.34;
ctx.lineCap = "round";
ctx.beginPath();
ctx.moveTo(-r * 0.55, 0);
ctx.quadraticCurveTo(0, -r * 0.34, r * 0.58, 0);
ctx.stroke();
ctx.fillStyle = "#ffffff";
ctx.beginPath(); ctx.arc(r * 0.58, 0, 2.6, 0, Math.PI * 2); ctx.fill();
ctx.restore();
// Shot-stone halo.
const ranked = houseRanking(game.stones);
if (ranked.length && ranked[0].id === s.id && game.phase !== "menu") {
ctx.strokeStyle = "rgba(232,169,28,.95)";
ctx.lineWidth = 3;
ctx.setLineDash([6, 5]);
ctx.beginPath(); ctx.arc(p.x, p.y, r + 7, 0, Math.PI * 2); ctx.stroke();
ctx.setLineDash([]);
}
}
function drawFigure(ctx, p, colors, broomAngle, brushPhase, sweeping) {
// Top-down curler: shoulders, head, legs in a slider pose, broom to the ice.
ctx.fillStyle = "rgba(20,50,80,.25)";
ctx.beginPath();
ctx.ellipse(p.x + 3, p.y + 7, 17, 10, 0, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = colors.pants;
ctx.lineWidth = 7;
ctx.lineCap = "round";
ctx.beginPath();
ctx.moveTo(p.x - 4, p.y + 4); ctx.lineTo(p.x - 20, p.y + 13);
ctx.moveTo(p.x + 4, p.y + 4); ctx.lineTo(p.x + 15, p.y + 15);
ctx.stroke();
ctx.fillStyle = colors.jacket;
ctx.beginPath();
ctx.ellipse(p.x, p.y, 15, 11.5, 0, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = colors.trim;
ctx.lineWidth = 3;
ctx.beginPath();
ctx.ellipse(p.x, p.y, 15, 11.5, 0, Math.PI * 0.15, Math.PI * 0.85);
ctx.stroke();
ctx.fillStyle = colors.skin;
ctx.beginPath(); ctx.arc(p.x, p.y - 2, 7.2, 0, Math.PI * 2); ctx.fill();
ctx.fillStyle = colors.hat;
ctx.beginPath(); ctx.arc(p.x, p.y - 3.4, 7.4, Math.PI, Math.PI * 2); ctx.fill();
ctx.fillRect(p.x - 7.4, p.y - 4.4, 14.8, 2.6);
// Broom shaft and brush head, scrubbing when sweeping.
const wiggle = sweeping ? Math.sin(brushPhase * 26) * 13 : 0;
const bx = p.x + Math.cos(broomAngle) * 34;
const by = p.y + Math.sin(broomAngle) * 34 + wiggle;
ctx.strokeStyle = "#7a5a38";
ctx.lineWidth = 3.4;
ctx.beginPath(); ctx.moveTo(p.x + 8, p.y + 2); ctx.lineTo(bx, by); ctx.stroke();
ctx.save();
ctx.translate(bx, by);
ctx.rotate(broomAngle + Math.PI / 2);
ctx.fillStyle = sweeping ? "#e8a91c" : "#b8c9d8";
ctx.fillRect(-15, -4.5, 30, 9);
ctx.strokeStyle = "#5d6b78";
ctx.lineWidth = 1.4;
ctx.strokeRect(-15, -4.5, 30, 9);
ctx.restore();
return { brushX: bx, brushY: by };
}
function drawSweepers(ctx, view, game) {
const delivered = game.delivered;
if (!delivered || delivered.removed || game.phase !== "sliding") return;
const team = TEAMS[delivered.team];
const colors = {
jacket: team.handle, trim: "#ffffff", pants: "#22384f",
skin: "#e8b4a0", hat: team.handleDark
};
const speed = Math.hypot(delivered.vx, delivered.vy);
if (speed < 0.25) return;
for (const side of [-1, 1]) {
const wx = delivered.x + 0.42;
const wy = delivered.y + side * 0.88;
const p = worldToScreen(view, wx, wy);
const brush = drawFigure(ctx, p, colors, side > 0 ? -0.5 : 0.5, game.time + side, game.sweepPower > 0.05);
if (game.sweepPower > 0.05) {
game.brushHeads.push({ x: brush.brushX, y: brush.brushY });
}
}
}
function drawSkip(ctx, view, game) {
const team = TEAMS[game.turnTeam];
const p = worldToScreen(view, TEE_X + 1.9, -2.5);
drawFigure(ctx, p, {
jacket: team.handleDark, trim: "#e8c877", pants: "#182c42",
skin: "#c98d64", hat: "#10233b"
}, 2.5, 0, false);
ctx.font = "800 11px Avenir Next, sans-serif";
ctx.fillStyle = "#10233b";
ctx.textAlign = "center";
ctx.fillText("SKIP", p.x, p.y + 34);
}
function drawParticles(ctx, view, game) {
for (const pt of game.particles) {
const p = worldToScreen(view, pt.x, pt.y);
ctx.fillStyle = "rgba(255,255,255," + Math.max(0, pt.life) * 0.85 + ")";
ctx.beginPath();
ctx.arc(p.x, p.y, pt.size, 0, Math.PI * 2);
ctx.fill();
}
}
function drawMinimap(ctx, view, game) {
const w = 620, h = 34;
const x0 = (view.width - w) / 2, y0 = view.height - h - 8;
ctx.fillStyle = "rgba(8,26,45,.82)";
ctx.beginPath();
ctx.roundRect(x0, y0, w, h, 9);
ctx.fill();
const mapX = (wx) => x0 + 14 + ((wx + 3) / (BACK_LINE_X + 5)) * (w - 28);
const mapY = (wy) => y0 + h / 2 + wy * 4.6;
ctx.fillStyle = "#dceefb";
ctx.fillRect(mapX(-3), mapY(-SHEET_HALF_WIDTH), mapX(BACK_LINE_X + 2) - mapX(-3), SHEET_HALF_WIDTH * 2 * 4.6);
ctx.strokeStyle = "#1d6fb8";
ctx.lineWidth = 2;
ctx.beginPath(); ctx.arc(mapX(TEE_X), mapY(0), 8.4, 0, Math.PI * 2); ctx.stroke();
ctx.strokeStyle = "#c12745";
ctx.beginPath(); ctx.arc(mapX(TEE_X), mapY(0), 3.4, 0, Math.PI * 2); ctx.stroke();
ctx.fillStyle = "#c12745";
ctx.fillRect(mapX(HOG_LINE_X), mapY(-SHEET_HALF_WIDTH), 2, SHEET_HALF_WIDTH * 2 * 4.6);
for (const s of game.stones) {
if (s.removed) continue;
ctx.fillStyle = TEAMS[s.team].handle;
ctx.beginPath(); ctx.arc(mapX(s.x), mapY(s.y), 3.6, 0, Math.PI * 2); ctx.fill();
ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.stroke();
}
// Camera window.
ctx.strokeStyle = "rgba(232,169,28,.95)";
ctx.lineWidth = 2;
ctx.strokeRect(mapX(view.cameraX - 13.2), y0 + 3, mapX(view.cameraX + 13.2) - mapX(view.cameraX - 13.2), h - 6);
ctx.font = "700 10px Avenir Next, sans-serif";
ctx.fillStyle = "#cfe3f5";
ctx.textAlign = "left";
ctx.fillText("SHEET", x0 + 10, y0 + h - 5);
}
