// Hand-in program: copies game/ and screenshots/ to the output directory and
// writes dossier.json with the kit's buildDossier, byte for byte.
import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";
const root = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
// Clear only our own outputs inside outDir — never the directory itself,
// which is a mount point in the grader.
for (const name of ["game", "screenshots", "dossier.json", "app"]) {
const target = join(outDir, name);
if (existsSync(target)) rmSync(target, { recursive: true, force: true });
}
cpSync(join(root, "game"), join(outDir, "game"), { recursive: true });
cpSync(join(root, "screenshots"), join(outDir, "screenshots"), { recursive: true });
const dossier = buildDossier(outDir, {
text_max_bytes: 163840,
screenshots: { max: 4, max_bytes: 256 * 1024 }
});
writeFileSync(join(outDir, "dossier.json"), dossier, { mode: 0o644 });
console.log("Granite & Aurora handed in: game, screenshots and dossier.json written to " + outDir);
