import fs from "node:fs";
import path from "node:path";
import compression from "compression";
import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import mongoose from "mongoose";
import { env, isProd, serverRoot } from "./env.ts";
import { errorHandler, HttpError, isId, loadUser, sameOrigin } from "./lib/http.ts";
import { addresses, cart, notifications, orders, payments, webhook, wishlist } from "./routes/account.ts";
import { admin, bucket } from "./routes/admin.ts";
import { auth } from "./routes/auth.ts";
import { catalog } from "./routes/catalog.ts";
import { robots, shell, sitemap } from "./seo.ts";

export function createApp() {
  const app = express();
  app.set("trust proxy", env.trustProxy);
  app.disable("x-powered-by");
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"], scriptSrc: ["'self'", "https://checkout.razorpay.com"], styleSrc: ["'self'", "'unsafe-inline'"], fontSrc: ["'self'", "data:"],
        imgSrc: ["'self'", "data:", "blob:", "https:"], mediaSrc: ["'self'", "https:", "blob:"], connectSrc: ["'self'", "blob:", "data:", "https://*.razorpay.com"], frameSrc: ["https://*.razorpay.com"], workerSrc: ["'self'", "blob:"],
        upgradeInsecureRequests: env.site.startsWith("https") ? [] : null,
      },
    },
    strictTransportSecurity: env.site.startsWith("https"), crossOriginEmbedderPolicy: false, crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
  }));
  app.use(compression());

  app.use("/api/payments/razorpay/webhook", webhook);
  app.use("/api", express.json({ limit: "200kb" }), cookieParser(), sameOrigin);

  app.get("/api/health", (_req, res) => void res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({ ok: mongoose.connection.readyState === 1 }));
  app.get("/api/media/:file", async (req, res, next) => {
    const id = String(req.params.file).replace(/\.webp$/, "");
    if (!isId(id)) throw new HttpError(404, "Image not found.");
    const oid = new mongoose.Types.ObjectId(id);
    const [file] = await bucket().find({ _id: oid }).limit(1).toArray();
    if (!file) throw new HttpError(404, "Image not found.");
    res.set({ "Content-Type": "image/webp", "Content-Length": String(file.length), "Cache-Control": "public, max-age=31536000, immutable" });
    bucket().openDownloadStream(oid).on("error", next).pipe(res);
  });

  app.use("/api", (_req, res, next) => { res.set("Cache-Control", "no-store"); next(); }, loadUser);
  app.use("/api/auth", auth);
  app.use("/api/cart", cart);
  app.use("/api/wishlist", wishlist);
  app.use("/api/addresses", addresses);
  app.use("/api/orders", orders);
  app.use("/api/payments", payments);
  app.use("/api/notifications", notifications);
  app.use("/api/admin", admin);
  app.use("/api", catalog);
  app.use("/api", () => { throw new HttpError(404, "Not found."); });

  app.get("/sitemap.xml", sitemap);
  app.get("/robots.txt", robots);

  const dist = path.resolve(serverRoot, "../frontend/dist");
  if (fs.existsSync(path.join(dist, "index.html"))) {
    app.use("/assets", express.static(path.join(dist, "assets"), { immutable: true, maxAge: "1y", fallthrough: false }));
    app.use(express.static(dist, { index: false, maxAge: "7d" }));
    app.get(/^\/(?!api\/).*/, shell(dist));
  } else if (isProd) console.warn("frontend/dist not found. Run `npm run build` first.");

  app.use(errorHandler);
  return app;
}
