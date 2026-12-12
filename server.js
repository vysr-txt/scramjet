
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { server as wisp } from "@mercuryworkshop/wisp-js/server";

const PORT = Number(process.env.PORT || 10000);
const DIST = join(process.cwd(), "packages/demo/dist");

const MIME_TYPES = {
    ".html": "text/html",
    ".js": "application/javascript",
    ".css": "text/css",
    ".json": "application/json",
    ".wasm": "application/wasm",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf"
};

const app = createServer(async (req, res) => {
    try {
        const pathname = decodeURIComponent(
            new URL(req.url, "http://localhost").pathname
        );

        const relativePath = normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, "").replace(/^[/\\]+/, "");
        let filePath = join(DIST, relativePath || "index.html");

        try {
            const data = await readFile(filePath);

            res.writeHead(200, {
                "Content-Type": MIME_TYPES[extname(filePath)] || "application/octet-stream"
            });

            res.end(data);
        } catch {
            const data = await readFile(join(DIST, "index.html"));

            res.writeHead(200, {
                "Content-Type": "text/html"
            });

            res.end(data);
        }
    } catch {
        res.writeHead(500);
        res.end("Internal Server Error");
    }
});

app.on("upgrade", (req, socket, head) => {
    wisp.routeRequest(req, socket, head);
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Scramjet listening on port ${PORT}`);
});
