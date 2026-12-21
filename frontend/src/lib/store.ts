import { flyToBag } from "../ui/fly";
import { useQuery } from "@tanstack/react-query";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api, ApiError, type Quote, type Site, type UserT } from "./api";

export interface Line { product: string; size: string; qty: number }
interface Toast { id: number; text: string; tone: "ok" | "bad" }
interface State {
  ready: boolean; user: UserT | null; lines: Line[]; wished: string[]; coupon: string; recent: string[];
  toast: Toast | null; bagOpen: boolean; quick: string | null; searchOpen: boolean;
  set: (p: Partial<State>) => void;
}
export const useStore = create<State>()(
  persist(
    (set) => ({ ready: false, user: null, lines: [], wished: [], coupon: "", recent: [], toast: null, bagOpen: false, quick: null, searchOpen: false, set }),
    { name: "perfcat", partialize: (s) => ({ lines: s.lines, wished: s.wished, coupon: s.coupon, recent: s.recent }) },
  ),
);
const { getState: get } = useStore;

let n = 0;
export function say(text: string, tone: Toast["tone"] = "ok") {
  const id = ++n;
  get().set({ toast: { id, text, tone } });
  setTimeout(() => get().toast?.id === id && get().set({ toast: null }), 4200);
}
export const oops = (e: unknown) => say(e instanceof ApiError ? e.message : "Something went wrong. Please try again.", "bad");

/** Restores the session. A signed-in customer's saved bag and wishlist win over what this device remembers. */
export async function boot() {
  try {
    const { user } = await api<{ user: UserT | null }>("/auth/me");
    if (user) {
      const [cart, wish] = await Promise.all([api<{ items: Line[] }>("/cart"), api<{ ids: string[] }>("/wishlist")]);
      get().set({ user, lines: cart.items, wished: wish.ids });
    }
  } catch { /* offline: browse as a guest */ }
  get().set({ ready: true });
}
/** After sign-in, what was in the guest bag joins what was saved. */
export async function signedIn(user: UserT) {
  const s = get();
  const [cart, wish] = await Promise.all([api<{ items: Line[] }>("/cart"), api<{ ids: string[] }>("/wishlist/merge", { body: { ids: s.wished } })]);
  const lines = cart.items.map((l) => ({ ...l }));
  for (const g of s.lines) {
    const same = lines.find((l) => l.product === g.product && l.size === g.size);
    if (same) same.qty = Math.max(same.qty, g.qty);
    else lines.push(g);
  }
  s.set({ user, lines, wished: wish.ids });
}
export async function signOut() {
  await api("/auth/logout", { method: "POST" });
  get().set({ user: null, lines: [], wished: [], coupon: "" });
}

export function addToBag(product: string, size: string, qty = 1, open = true) {
  const s = get();
  const lines = s.lines.map((l) => ({ ...l }));
  const same = lines.find((l) => l.product === product && l.size === size);
  if (same) same.qty = Math.min(10, same.qty + qty);
  else lines.push({ product, size, qty });
  const landed = flyToBag(); // measured before the quick view closes
  s.set({ lines, quick: null });
  if (open) void landed.then(() => get().set({ bagOpen: true }));
}
export function setQty(product: string, size: string, qty: number) {
  const s = get();
  s.set({ lines: s.lines.flatMap((l) => (l.product === product && l.size === size ? (qty > 0 ? [{ ...l, qty: Math.min(10, qty) }] : []) : [l])) });
}
export async function toggleWish(id: string) {
  const s = get();
  const on = s.wished.includes(id);
  const before = s.wished;
  s.set({ wished: on ? before.filter((x) => x !== id) : [id, ...before] });
  say(on ? "Removed from your wishlist" : "Saved to your wishlist");
  if (!s.user) return;
  try {
    await api(`/wishlist/${id}`, { method: on ? "DELETE" : "PUT" });
  } catch (e) {
    get().set({ wished: before });
    oops(e);
  }
}

/** Live totals. For signed-in customers the same call saves the bag, so it follows them between devices. */
export function useQuote() {
  const { lines, coupon, user, ready } = useStore();
  return useQuery({
    queryKey: ["quote", user?.id ?? "guest", lines, coupon],
    queryFn: async () => {
      const q = await api<Quote>(user ? "/cart" : "/cart/quote", { method: user ? "PUT" : "POST", body: { items: lines, coupon } });
      if (q.items.length < lines.length) get().set({ lines: q.items.map((i) => ({ product: i.product.id, size: i.size, qty: i.qty })) });
      return q;
    },
    enabled: ready, placeholderData: (p) => p, staleTime: 15000,
  });
}
export const useSite = () => useQuery({ queryKey: ["site"], queryFn: () => api<Site>("/site"), staleTime: 5 * 60000 });
