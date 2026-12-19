import crypto from "node:crypto";
import { env, razorpayReady } from "../env.ts";
import { HttpError } from "./http.ts";

async function call(method: string, path: string, body?: object) {
  if (!razorpayReady()) throw new HttpError(503, "Online payment is not available right now.");
  const r = await fetch(env.razorpay.base + path, {
    method,
    headers: { Authorization: `Basic ${Buffer.from(`${env.razorpay.id}:${env.razorpay.secret}`).toString("base64")}`, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  const data = await r?.json().catch(() => null);
  if (!r?.ok) {
    console.error("[razorpay]", method, path, r?.status, data?.error?.description);
    throw new HttpError(502, "The payment service did not respond as expected. You have not been charged.");
  }
  return data;
}
export const createOrder = (rupees: number, receipt: string) => call("POST", "/orders", { amount: rupees * 100, currency: "INR", receipt });
export const fetchPayment = (id: string) => call("GET", `/payments/${encodeURIComponent(id)}`);
export const capturePayment = (id: string, paise: number) => call("POST", `/payments/${encodeURIComponent(id)}/capture`, { amount: paise, currency: "INR" });
export const refundPayment = (id: string, rupees: number) => call("POST", `/payments/${encodeURIComponent(id)}/refund`, { amount: rupees * 100 });

const matches = (data: string | Buffer, signature: string, secret: string) => {
  const want = crypto.createHmac("sha256", secret).update(data).digest();
  const got = Buffer.from(String(signature), "hex");
  return got.length === want.length && crypto.timingSafeEqual(want, got);
};
export const verifyCheckout = (orderId: string, paymentId: string, signature: string) => matches(`${orderId}|${paymentId}`, signature, env.razorpay.secret);
export const verifyWebhook = (raw: Buffer, signature: string) => Boolean(env.razorpay.webhook) && matches(raw, signature, env.razorpay.webhook);
