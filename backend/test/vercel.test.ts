/** The hosted entry point: what a visitor gets when settings are missing, and how a brand-new database fills itself. */
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { after, before, test } from "node:test";
import { promisify } from "node:util";
import { MongoMemoryServer } from "mongodb-memory-server";

const run = promisify(execFile);
const base = { NODE_ENV: "production", SITE_URL: "https://shop.example", JWT_SECRET: "x".repeat(40), MONGODB_URI: "", ADMIN_EMAIL: "", ADMIN_PASSWORD: "", SMTP_URL: "", RAZORPAY_KEY_ID: "" };
/** Starts the hosted handler in its own process, makes the requests, and returns [status, body] for each. */
async function ask(env: Record<string, string>, calls: [string, object?][]) {
  const code = `
    const http = await import("node:http");
    const { default: h } = await import("./src/vercel.ts");
    const s = http.createServer(h); await new Promise((r) => s.listen(0, r));
    const out = [];
    for (const [url, body] of ${JSON.stringify(calls)}) {
      const r = await fetch("http://127.0.0.1:" + s.address().port + url, body ? { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://shop.example" }, body: JSON.stringify(body) } : {});
      out.push([r.status, await r.json().catch(() => null)]);
    }
    console.log("RESULT" + JSON.stringify(out)); process.exit(0);`;
  const { stdout } = await run(process.execPath, ["--import", "tsx", "--input-type=module", "-e", code], { env: { ...process.env, ...base, ...env }, cwd: new URL("..", import.meta.url) });
  return JSON.parse(stdout.split("RESULT")[1]) as [number, any][];
}

let db: MongoMemoryServer;
before(async () => { db = await MongoMemoryServer.create(); });
after(() => db.stop());

test("says which settings are missing, without breaking the shop's own message", async () => {
  const [[code, health], [, site]] = await ask({ JWT_SECRET: "" }, [["/api/health"], ["/api/site"]]);
  assert.equal(code, 503);
  assert.match(health.reason, /MONGODB_URI, JWT_SECRET/);
  assert.equal(site.reason, undefined);
  assert.ok(site.message);
});

test("says when the connection string is not one", async () => {
  const [[code, health]] = await ask({ MONGODB_URI: "cluster0.example" }, [["/api/health"]]);
  assert.equal(code, 503);
  assert.match(health.reason, /not a valid MongoDB connection string/);
});

test("a new database fills itself once, and a pasted value with quotes still works", async () => {
  const env = { MONGODB_URI: ` "${db.getUri("fresh")}" `, ADMIN_EMAIL: "owner@shop.example", ADMIN_PASSWORD: "a-long-password" };
  const [[ok], [, list], [login]] = await ask(env, [["/api/health"], ["/api/products?limit=48"], ["/api/auth/login", { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }]]);
  assert.equal(ok, 200);
  assert.ok(list.items.length > 20);
  assert.equal(login, 200);
  // what the owner removes stays removed
  const { default: mongoose } = await import("mongoose");
  const c = await mongoose.createConnection(db.getUri("fresh")).asPromise();
  await c.collection("products").deleteOne({ slug: list.items[0].slug });
  const left = await c.collection("products").countDocuments();
  await ask(env, [["/api/health"]]);
  assert.equal(await c.collection("products").countDocuments(), left);
  await c.close();
});
