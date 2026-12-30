// Tiny static server for playing the game locally: node serve.ts
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, dirname, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "game");
const types: Record<string, string> = {
".html": "text/html; charset=utf-8",
".css": "text/css; charset=utf-8",
".js": "text/javascript; charset=utf-8",
".json": "application/json",
".png": "image/png",
".jpg": "image/jpeg",
".svg": "image/svg+xml"
};
const port = Number(process.env.PORT || 8080);
createServer(async (req, res) => {
const url = new URL(req.url || "/", "http://localhost");
let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
if (path === "/" || path === ".") path = "index.html";
try {
const body = await readFile(join(root, path));
res.writeHead(200, { "content-type": types[extname(path)] || "application/octet-stream", "cache-control": "no-store" });
res.end(body);
} catch {
res.writeHead(404, { "content-type": "text/plain" });
res.end("Not found");
}
}).listen(port, () => {
console.log("Granite & Aurora on http://localhost:" + port);
});
