// Simulates Vercel's raw (req, res) function invocation against the real apiHandler.
process.env.VERCEL = "1";
import http from "node:http";

const { apiHandler } = await import("../server/index.mjs");

const handlers = new Map();

function handlerFor(path) {
  if (!handlers.has(path)) handlers.set(path, apiHandler(path));
  return handlers.get(path);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = req.url || "/";
    const path = url.split("?")[0];
    if (!path.startsWith("/api/")) {
      res.statusCode = 404;
      res.end("no route");
      return;
    }
    const handler = handlerFor(path);
    // Simulate Vercel possibly passing a function-relative URL for one case.
    if (path === "/api/health" && process.env.SIM_STRIP === "1") {
      req.url = "/?probe=1";
    }
    await handler(req, res);
  } catch (error) {
    console.error("handler error:", error);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.end(String(error && error.message));
    }
  }
});

server.listen(3999, () => console.log("vercel-sim listening on 3999"));
