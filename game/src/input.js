// Mouse, touch and keyboard input: drag back to set weight, move to aim,
// wiggle (or alternate A / D) to sweep a sliding stone.
export function attachInput(canvas, handlers) {
let dragging = false;
let dragStart = null;
let lastX = 0;
let lastSweepDir = 0;
function pos(event) {
const rect = canvas.getBoundingClientRect();
const scaleX = canvas.width / rect.width;
const scaleY = canvas.height / rect.height;
const clientX = event.touches ? event.touches[0].clientX : event.clientX;
const clientY = event.touches ? event.touches[0].clientY : event.clientY;
return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
}
canvas.addEventListener("pointermove", (event) => {
const p = pos(event);
handlers.onMove(p, dragging);
if (dragging && dragStart) {
handlers.onDrag(p.x - dragStart.x, p.y - dragStart.y);
}
// Sweeping by wiggle: rapid side-to-side mouse movement while sliding.
const dx = p.x - lastX;
if (Math.abs(dx) > 7) {
const dir = Math.sign(dx);
if (lastSweepDir !== 0 && dir !== lastSweepDir) handlers.onSweepStroke();
lastSweepDir = dir;
}
lastX = p.x;
});
canvas.addEventListener("pointerdown", (event) => {
const p = pos(event);
dragging = true;
dragStart = p;
canvas.setPointerCapture(event.pointerId);
handlers.onPress(p);
});
canvas.addEventListener("pointerup", (event) => {
const p = pos(event);
if (dragging && dragStart) handlers.onRelease(p.x - dragStart.x, p.y - dragStart.y);
dragging = false;
dragStart = null;
});
canvas.addEventListener("pointercancel", () => {
dragging = false;
dragStart = null;
});
canvas.addEventListener("wheel", (event) => {
event.preventDefault();
if (handlers.onWheel) handlers.onWheel(event.deltaY);
}, { passive: false });
window.addEventListener("keydown", (event) => {
const key = event.key.toLowerCase();
if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
event.preventDefault();
}
handlers.onKey(key, event);
});
window.addEventListener("keyup", (event) => {
handlers.onKeyUp(event.key.toLowerCase());
});
}
export function dragToShot(dx, dy) {
// Pull back and sideways: horizontal drag sets weight, vertical trims line.
const pull = Math.max(0, -dx);
const power = Math.min(1, pull / 340);
return { power, trim: dy / 900 };
}
