
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { server as wisp } from "@mercuryworkshop/wisp-js/server";

const PORT = Number(process.env.PORT || 10000);
const DIST = resolve("packages/demo/dist");

const MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript",
    ".mjs": "application/javascript",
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

try {
    await stat(resolve(DIST, "index.html"));
} catch {
    console.error("Frontend build missing:", DIST);
    process.exit(1);
}

const app = createServer(async (req, res) => {
    try {
        const pathname = decodeURIComponent(
            new URL(req.url, "http://localhost").pathname
        );

        const relative = pathname.replace(/^\/+/, "") || "index.html";
        const file = resolve(DIST, relative);

        if (file !== DIST && !file.startsWith(DIST + sep)) {
            res.writeHead(403);
            return res.end("Forbidden");
        }

        let target = file;

        try {
            const info = await stat(target);

            if (info.isDirectory()) {
                target = resolve(target, "index.html");
            }
        } catch {
            // SPA fallback below
        }

        let data;

        try {
            data = await readFile(target);
        } catch {
            if (extname(pathname)) {
                res.writeHead(404);
                return res.end("Not Found");
            }

            target = resolve(DIST, "index.html");
            data = await readFile(target);
        }

        res.writeHead(200, {
            "Content-Type":
                MIME_TYPES[extname(target)] || "application/octet-stream",
            "Cache-Control": "no-cache"
        });

        res.end(req.method === "HEAD" ? undefined : data);
    } catch (error) {
        console.error("Request error:", error);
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
