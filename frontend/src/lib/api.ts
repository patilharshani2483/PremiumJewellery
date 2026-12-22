import type { Design } from "../three/jewels";

export class ApiError extends Error {
  constructor(public status: number, message: string, public fields: Record<string, string> = {}) {
    super(message);
  }
}
export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; form?: FormData; signal?: AbortSignal } = {}): Promise<T> {
  const r = await fetch(`/api${path}`, {
    method: opts.method ?? (opts.body || opts.form ? "POST" : "GET"),
    headers: opts.body ? { "Content-Type": "application/json" } : undefined,
    body: opts.form ?? (opts.body ? JSON.stringify(opts.body) : undefined),
    credentials: "same-origin",
    signal: opts.signal,
  }).catch((e) => {
    if (e?.name === "AbortError") throw e;
    throw new ApiError(0, "We cannot reach Rajani Jewels right now. Check your connection and try again.");
  });
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new ApiError(r.status, data?.message ?? "Something went wrong. Please try again.", data?.fields);
  return data as T;
}

export interface Img { src: string; small?: string; alt?: string }
export interface Card {
  id: string; sku?: string; type: string; typeName: string; video: string; slug: string; name: string; category: string; collection: string; material: string; purity: string; stone: string; price: number; mrp: number; blurb: string;
  images: Img[]; sizes: string[]; stock: number; isNew: boolean; best: boolean; rating: number; reviewCount: number; has3d: boolean;
}
export interface Review { id: string; author: string; city: string; rating: number; title: string; body: string; verified: boolean; sample: boolean; at: string }
export interface Detail extends Card { sku: string; specs: { label: string; value: string }[]; description: string; stoneDetail: string; weight: number; dimensions: string; occasions: string[]; design: Design | null; collectionName: string }
export interface DetailResponse { product: Detail; related: Card[]; reviews: Review[]; ratings: number[] }
export interface Facet { value: string; count: number; label?: string }
export interface Listing { items: Card[]; total: number; page: number; pages: number; facets: Record<"category" | "type" | "collection" | "material" | "stone" | "occasion" | "tone", Facet[]> & { price: { min: number; max: number } } }
export interface Quote {
  items: { product: Card; size: string; qty: number; lineTotal: number; available: boolean }[];
  subtotal: number; savings: number; coupon: { ok: boolean; code: string; discount: number; message: string } | null; discount: number; shipping: number; total: number; freeShippingOver: number;
  methods: { razorpay: boolean; cod: boolean; codLimit: number };
}
export interface Site {
  categories: { slug: string; name: string; tagline: string; image: string; count: number }[];
  collections: { slug: string; name: string; tagline: string; description: string; image: string; tone: string }[];
  payments: { razorpay: boolean }; freeShippingOver: number;
}
export interface UserT { id: string; name: string; email: string; phone: string; role: "customer" | "admin" }
export interface AddressT { _id: string; label: string; name: string; phone: string; line1: string; line2: string; city: string; state: string; pincode: string; isDefault: boolean }
export interface OrderT {
  _id: string; number: string; email: string; createdAt: string; expectedBy?: string; status: string; paymentStatus: string; method: "cod" | "razorpay"; carrier: string; trackingNumber: string; giftNote: string;
  items: { product: string; slug: string; name: string; image: string; size: string; price: number; qty: number }[];
  address: Omit<AddressT, "_id" | "label" | "isDefault">; subtotal: number; discount: number; coupon: string; shipping: number; total: number; history: { status: string; note: string; at: string }[];
}

export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
export const day = (d: string | Date, withYear = true) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "long", ...(withYear && { year: "numeric" }) });
export const titled = (s: string) => s.replace(/[-_]/g, " ").replace(/^\w/, (c) => c.toUpperCase());
