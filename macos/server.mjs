import { createServer } from "node:http";
import { readFile, realpath, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { pathToFileURL } from "node:url";

export async function startLauncherServer({ root, port = 5173 }) {
  const directory = await realpath(root);
  const mime = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".icns": "image/icns",
    ".wav": "audio/wav",
    ".json": "application/json",
    ".txt": "text/plain; charset=utf-8",
  };
  const server = createServer(async (request, response) => {
    const finish = (status, body = "", extra = {}) => {
      response.writeHead(status, {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        ...extra,
      });
      response.end(request.method === "HEAD" ? undefined : body);
    };
    if (request.headers.host !== `127.0.0.1:${server.address().port}`) {
      finish(403, "Forbidden"); return;
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      finish(405, "Method not allowed", { Allow: "GET, HEAD" }); return;
    }
    if (!request.url || request.url.length > 2048) { finish(414); return; }
    try {
      const path = decodeURIComponent(request.url.split("?", 1)[0]);
      if (!path.startsWith("/") || path.includes("\0") || path.includes("\\")) { finish(400); return; }
      const pieces = path.split("/").filter(Boolean);
      if (pieces.some(piece => piece.startsWith("."))) { finish(404); return; }
      const requested = resolve(directory, pieces.join("/") || "index.html");
      if (!requested.startsWith(directory + sep)) { finish(403); return; }
      const file = await realpath(requested);
      if (!file.startsWith(directory + sep) || !(await stat(file)).isFile()) { finish(404); return; }
      finish(200, await readFile(file), { "Content-Type": mime[extname(file)] ?? "application/octet-stream" });
    } catch { finish(404, "Not found"); }
  });
  server.headersTimeout = 5000;
  server.requestTimeout = 10000;
  server.maxConnections = 32;
  await new Promise((resolveReady, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolveReady);
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    if (process.argv[3] && process.argv[3] !== "--smoke-test") throw new Error("Unsupported diagnostic option");
    const server = await startLauncherServer({ root: process.argv[2], port: process.argv[3] === "--smoke-test" ? 0 : 5173 });
    process.stdout.write(JSON.stringify({ status: "ready", port: server.address().port }) + "\n");
    const stop = () => { server.close(); server.closeAllConnections(); process.exit(0); };
    process.once("SIGTERM", stop);
    process.once("SIGINT", stop);
    // The launcher keeps stdin open: unexpected launcher death also stops this server.
    process.stdin.resume();
    process.stdin.once("end", stop);
  } catch (error) {
    process.stdout.write(JSON.stringify({ status: "error", code: error.code === "EADDRINUSE" ? "PORT_IN_USE" : "START_FAILED" }) + "\n");
    process.exitCode = 1;
  }
}
