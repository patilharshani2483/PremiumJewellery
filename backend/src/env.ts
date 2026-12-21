import "dotenv/config";
import { fileURLToPath } from "node:url";
import path from "node:path";

const e = process.env;
// Values pasted into a hosting dashboard often carry stray spaces, line breaks or quotes.
for (const k of ["MONGODB_URI", "JWT_SECRET", "SITE_URL", "ADMIN_EMAIL"]) if (e[k]) e[k] = e[k]!.trim().replace(/^(["'])(.*)\1$/s, "$2").trim();
// Vercel knows its own address, so SITE_URL is only needed there for a custom domain.
if (!e.SITE_URL && e.VERCEL_PROJECT_PRODUCTION_URL) e.SITE_URL = `https://${e.VERCEL_PROJECT_PRODUCTION_URL}`;
export const isProd = e.NODE_ENV === "production";
export const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const LOCAL_DB = "mongodb://127.0.0.1:27027/perfcat";

if (isProd) {
  const missing = ["MONGODB_URI", "JWT_SECRET", "SITE_URL"].filter((k) => !e[k]);
  if (missing.length) throw new Error(`Missing required environment variables: ${missing.join(", ")}. See backend/.env.example`);
  if (e.JWT_SECRET!.length < 32) throw new Error("JWT_SECRET must be at least 32 characters");
}

export const env = {
  port: Number(e.PORT ?? 5000),
  mongo: e.MONGODB_URI || LOCAL_DB,
  jwt: e.JWT_SECRET || "development-only-secret-do-not-use-in-production",
  site: (e.SITE_URL || "http://localhost:5173").replace(/\/$/, ""),
  trustProxy: Number(e.TRUST_PROXY ?? (isProd ? 1 : 0)),
  razorpay: {
    id: e.RAZORPAY_KEY_ID || "",
    secret: e.RAZORPAY_KEY_SECRET || "",
    webhook: e.RAZORPAY_WEBHOOK_SECRET || "",
    base: e.RAZORPAY_API_BASE || "https://api.razorpay.com/v1",
  },
  smtp: e.SMTP_URL || "",
  mailFrom: e.MAIL_FROM || "Rajani Jewels <no-reply@perfcat.example>",
  adminEmail: (e.ADMIN_EMAIL || "").toLowerCase(),
  adminPassword: e.ADMIN_PASSWORD || "",
  codLimit: Number(e.COD_LIMIT ?? 0),
  freeShippingOver: Number(e.FREE_SHIPPING_OVER ?? 2000),
  shippingFee: Number(e.SHIPPING_FEE ?? 99),
};
export const razorpayReady = () => Boolean(env.razorpay.id && env.razorpay.secret);
