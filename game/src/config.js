// Granite & Aurora — shared constants for the sheet, teams and opponents.
// World units are metres. The hack sits at x = 0, the tee (button) at x = TEE_X.
export const TEE_X = 38.4;
export const SHEET_HALF_WIDTH = 2.375;
export const HOUSE_RADIUS = 1.83;
export const STONE_RADIUS = 0.146;
export const HOG_LINE_X = TEE_X - 6.4;
export const BACK_LINE_X = TEE_X + 1.83;
export const HACK_X = 0;
export const STONES_PER_END = 8;
export const FREE_GUARD_STONES = 4;
export const FRICTION = 0.62;
export const CURL_ACCEL = 0.052;
export const RESTITUTION = 0.94;
export const MIN_SPEED = 5.6;
export const MAX_SPEED = 11.4;
export const TEAMS = [
{
id: "aurora",
name: "Aurora",
skip: "You",
handle: "#c12745",
handleDark: "#8f1c33",
stone: "#d7dde3",
accent: "#c12745"
},
{
id: "granite",
name: "Granite",
skip: "Skip Granite",
handle: "#e8a91c",
handleDark: "#a8740d",
stone: "#cfd6dd",
accent: "#e8a91c"
}
];
export const OPPONENTS = [
{
id: "club",
name: "Mabel Frost",
title: "Club night regular",
blurb: "Friendly draws, honest guards, and the odd heavy takeout. A gentle first match.",
errorAngle: 0.011,
errorSpeed: 0.34,
aggression: 0.35,
ends: 4
},
{
id: "pro",
name: "Ingrid Vale",
title: "Provincial champion",
blurb: "Patient guards, freezes on shot stone, and punishes loose draws. A real test.",
errorAngle: 0.0055,
errorSpeed: 0.17,
aggression: 0.6,
ends: 6
},
{
id: "champion",
name: "Soren Kold",
title: "Aurora Cup holder",
blurb: "Reads the ice like print. Blank ends, force the one, strike with hammer.",
errorAngle: 0.0028,
errorSpeed: 0.09,
aggression: 0.8,
ends: 8
}
];
export const WEIGHT_NAMES = [
{ max: 6.55, name: "Guard weight" },
{ max: 7.05, name: "Draw weight" },
{ max: 7.7, name: "Hack weight" },
{ max: 8.6, name: "Controlled takeout" },
{ max: 9.8, name: "Takeout weight" },
{ max: 99, name: "Peel weight" }
];
export function weightName(speed) {
for (const w of WEIGHT_NAMES) if (speed <= w.max) return w.name;
return "Peel weight";
}
export const DRILLS = [
{
id: "button",
name: "Draw to the Button",
brief: "Three stones. Land each as close to the button as you can; inside the 4-foot scores big.",
setup: [],
target: "button"
},
{
id: "guard",
name: "Corner Guard",
brief: "Park a guard on the centre line in front of the house, then draw behind it.",
setup: [],
target: "guard"
},
{
id: "takeout",
name: "Hit and Roll",
brief: "Remove the shot stone and roll your shooter into the house.",
setup: [{ team: 1, x: TEE_X - 0.25, y: 0.3 }],
target: "takeout"
},
{
id: "freeze",
name: "Freeze to Shot",
brief: "Stop touching the stone on the button without moving it.",
setup: [{ team: 1, x: TEE_X, y: 0 }],
target: "freeze"
},
{
id: "double",
name: "The Double",
brief: "Two Granite stones sit in the house. One stone, both gone.",
setup: [
{ team: 1, x: TEE_X - 0.55, y: -0.42 },
{ team: 1, x: TEE_X + 0.35, y: 0.5 }
],
target: "double"
},
{
id: "raise",
name: "Raise the Guard",
brief: "Your guard sits short of the house. Tap it in for shot stone.",
setup: [
{ team: 0, x: TEE_X - 2.6, y: 0.12 },
{ team: 1, x: TEE_X + 0.45, y: -0.35 }
],
target: "raise"
}
];
export const COMMENTARY = {
drawGood: [
"Beautiful weight — that one is sitting pretty.",
"Right on the broom, and it curls home.",
"That is a draw the skip will frame."
],
takeout: [
"Crunch! Shot stone is gone.",
"Clean hit, and the shooter stays for shot.",
"That is how you clear a house."
],
guard: [
"A guard goes up in front of the house.",
"Corner guard placed — now the draw has a door.",
"Protection first. Patient curling."
],
miss: [
"Heavy all the way — through the house.",
"That one never had the weight.",
"Wide and light; the ice wins that exchange."
],
sweep: [
"The sweepers are on it — hard!",
"Brushes down, dragging it to the house.",
"Sweeping bends the line and buys the extra feet."
]
};
export function pickLine(lines, seed) {
return lines[Math.abs(Math.floor(seed)) % lines.length];
}
