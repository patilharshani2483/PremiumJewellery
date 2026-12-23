/** Entry point on Vercel. One database connection is kept per warm instance and shared by its requests. */
import fs from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

type Handler = (req: IncomingMessage, res: ServerResponse) => void;
let ready: Promise<{ app: Handler; sweep: () => void }> | undefined;

async function start() {
  const [{ default: mongoose }, { env }, { createApp }, { sweepUnpaid }, { background }, { firstRun }] = await Promise.all([
    import("mongoose"), import("./env.ts"), import("./app.ts"), import("./lib/orders.ts"), import("./lib/background.ts"), import("./seed/seed.ts"),
  ]);
  await mongoose.connect(env.mongo, { serverSelectionTimeoutMS: 8000, maxPoolSize: 5 });
  await firstRun();
  let last = 0;
  // There is no timer between requests here, so unpaid orders are released as visitors arrive.
  const sweep = () => {
    if (Date.now() - last < 5 * 60 * 1000) return;
    last = Date.now();
    background(sweepUnpaid());
  };
  return { app: createApp() as unknown as Handler, sweep };
}

/** What to fix in the Vercel settings, in words. Names of settings only: never their values. */
function reason(err: unknown) {
  const { name = "", message = "" } = err as Error;
  if (/^(Missing required environment|JWT_SECRET must|ADMIN_PASSWORD must)/.test(message)) return message;
  if (/auth/i.test(message)) return "MongoDB refused the username or password in MONGODB_URI.";
  if (/ServerSelection|Timeout/i.test(name)) return "MongoDB did not answer. In Atlas, Network Access must allow 0.0.0.0/0 and the cluster must not be paused.";
  if (/Parse|ENOTFOUND|EBADNAME|querySrv|Invalid scheme/i.test(name + message)) return "MONGODB_URI is not a valid MongoDB connection string.";
  return "The API could not start. See the function logs in Vercel.";
}

/** Which deployment answered and which of the shop's settings reached it: names only, never values. */
function where() {
  const e = process.env;
  return { env: e.VERCEL_ENV, commit: e.VERCEL_GIT_COMMIT_SHA?.slice(0, 7), settings: Object.keys(e).filter((k) => /^(MONGO|JWT|ADMIN|SITE_URL|FREE_SHIPPING)/i.test(k)).sort() };
}

const shellFile = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../frontend/dist/index.html");

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    ready ??= start();
    const { app, sweep } = await ready;
    sweep();
    app(req, res);
  } catch (err) {
    ready = undefined; // try again on the next request
    console.error("[startup]", err);
    // Pages still open without the database; the page itself then shows its own "did not load" message.
    if (!/^\/(api\/|sitemap\.xml|robots\.txt)/.test(req.url ?? "") && fs.existsSync(shellFile)) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      return void res.end(fs.readFileSync(shellFile));
    }
    res.writeHead(503, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    const health = req.url?.startsWith("/api/health");
    res.end(JSON.stringify({ message: "The shop is being set up. Please try again shortly.", ...(health && { ok: false, reason: reason(err), deploy: where() }) }));
  }
}
