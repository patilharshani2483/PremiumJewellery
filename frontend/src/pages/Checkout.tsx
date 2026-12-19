import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { STATES } from "../config";
import { api, ApiError, day, inr, type AddressT, type OrderT } from "../lib/api";
import { say, useQuote, useStore } from "../lib/store";
import { Empty, Err, Field, Meta, Modal, PageWaitBox, useForm } from "../ui/kit";
import { CouponBox, Sums } from "./Bag";

export function AddressForm({ initial, onDone }: { initial?: AddressT; onDone: (a: AddressT) => void }) {
  const user = useStore((s) => s.user);
  const f = useForm(
    (d) => api<{ address: AddressT }>(initial ? `/addresses/${initial._id}` : "/addresses", { method: initial ? "PUT" : "POST", body: { ...d, isDefault: d.isDefault === "on" } }),
    (r) => onDone(r.address),
  );
  const e = f.errors;
  return (
    <form className="stack" {...f.formProps}>
      <div className="grid2"><Field label="Full name" name="name" autoComplete="name" defaultValue={initial?.name ?? user?.name} error={e.name} /><Field label="Mobile number" name="phone" type="tel" autoComplete="tel" defaultValue={initial?.phone ?? user?.phone} error={e.phone} /></div>
      <Field label="House, building and street" name="line1" autoComplete="address-line1" defaultValue={initial?.line1} error={e.line1} />
      <Field label="Area or landmark (optional)" name="line2" autoComplete="address-line2" defaultValue={initial?.line2} />
      <div className="grid2"><Field label="Pincode" name="pincode" inputMode="numeric" maxLength={6} autoComplete="postal-code" defaultValue={initial?.pincode} error={e.pincode} /><Field label="City" name="city" autoComplete="address-level2" defaultValue={initial?.city} error={e.city} /></div>
      <div className="grid2"><Field label="State" as="select" name="state" autoComplete="address-level1" defaultValue={initial?.state ?? ""} error={e.state}><option value="" disabled>Choose</option>{STATES.map((s) => <option key={s}>{s}</option>)}</Field><Field label="Save as" as="select" name="label" defaultValue={initial?.label ?? "Home"}>{["Home", "Work", "Other"].map((l) => <option key={l}>{l}</option>)}</Field></div>
      <label className="check"><input type="checkbox" name="isDefault" defaultChecked={initial?.isDefault} />Use this as my usual address</label>
      <Err>{f.message}</Err>
      <button className="btn" disabled={f.busy}>{f.busy ? "SAVING" : "SAVE ADDRESS"}</button>
    </form>
  );
}

interface CheckoutParams { key: string; orderId: string; amount: number; currency: string }
let script: Promise<void> | null = null;
const loadRazorpay = () => (script ??= new Promise<void>((ok, no) => {
  const s = document.createElement("script");
  s.src = "https://checkout.razorpay.com/v1/checkout.js";
  s.onload = () => ok();
  s.onerror = () => { script = null; s.remove(); no(new ApiError(0, "The payment window could not load. Check your connection and try again.")); };
  document.head.append(s);
}));
/** Opens Razorpay, then asks our server to verify the signature. Resolves false if the customer closes the window. */
export async function payOnline(order: OrderT, c: CheckoutParams): Promise<boolean> {
  await loadRazorpay();
  return new Promise((resolve, reject) => {
    const R = (window as any).Razorpay;
    new R({
      key: c.key, order_id: c.orderId, amount: c.amount, currency: c.currency, name: "Rajani Jewels", description: `Order ${order.number}`, image: new URL("/icon-192.png", location.origin).href,
      prefill: { name: order.address.name, email: order.email, contact: order.address.phone }, theme: { color: "#5b1022" },
      handler: (r: object) => api("/payments/razorpay/verify", { body: r }).then(() => resolve(true), reject),
      modal: { ondismiss: () => resolve(false) },
    }).open();
  });
}

export default function Checkout() {
  const { user, ready, lines, set } = useStore();
  const nav = useNavigate();
  const qc = useQueryClient();
  const { data: q, isFetching } = useQuote();
  const { data: book } = useQuery({ queryKey: ["addresses", user?.id], queryFn: () => api<{ addresses: AddressT[] }>("/addresses"), enabled: Boolean(user) });
  const [chosen, setChosen] = useState("");
  const [adding, setAdding] = useState(false);
  const [method, setMethod] = useState<"razorpay" | "cod" | "">("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const list = book?.addresses ?? [];
  const address = list.find((a) => a._id === chosen) ?? list.find((a) => a.isDefault) ?? list[0];
  const { data: eta } = useQuery({ queryKey: ["eta", address?.pincode], queryFn: () => api<{ serviceable: boolean; by?: string }>(`/delivery/${address!.pincode}`), enabled: Boolean(address) });
  useEffect(() => { if (q) setMethod((m) => (m && q.methods[m] ? m : q.methods.razorpay ? "razorpay" : q.methods.cod ? "cod" : "")); }, [q?.methods.razorpay, q?.methods.cod]);

  if (!ready) return <PageWaitBox />;
  if (!user) return <Navigate to="/login?next=/checkout" replace />;
  if (!lines.length && !busy) return <div className="wrap"><Meta title="Checkout" noindex /><Empty title="Your bag is empty" text="Add something you love, then come back here." to="/shop" cta="Browse jewellery" /></div>;

  const place = async () => {
    if (!address) return setProblem("Add a delivery address first.");
    if (!method) return setProblem("Choose how you would like to pay.");
    setBusy(true);
    setProblem("");
    try {
      const r = await api<{ order: OrderT; checkout?: CheckoutParams }>("/orders", { body: { addressId: address._id, method, coupon: q?.coupon?.ok ? q.coupon.code : "", giftNote: note } });
      const paid = !r.checkout || (await payOnline(r.order, r.checkout).catch((e) => { say(e.message, "bad"); return false; }));
      if (paid) set({ lines: [], coupon: "" });
      void qc.invalidateQueries();
      nav(`/account/orders/${r.order.number}${paid ? "?placed=1" : ""}`, { replace: true });
    } catch (e) {
      setProblem(e instanceof ApiError ? e.message : "Something went wrong. You have not been charged.");
      void qc.invalidateQueries({ queryKey: ["quote"] });
      setBusy(false);
    }
  };
  const blocked = q?.items.some((i) => !i.available);
  return (
    <div className="wrap page-end">
      <Meta title="Checkout" noindex />
      <header className="page-head"><h1>Checkout</h1></header>
      <div className="split">
        <div className="steps">
          <section>
            <h2>Where should it go?</h2>
            {!book ? <div className="skeleton" style={{ height: "8rem" }} /> : list.length ? (
              <>
                <div className="pick">{list.map((a) => (
                  <label key={a._id} className={a._id === address?._id ? "on" : ""}><input type="radio" name="address" checked={a._id === address?._id} onChange={() => setChosen(a._id)} /><span><b>{a.name}</b> <span className="pill">{a.label}</span><br />{a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}, {a.state} {a.pincode}<br />{a.phone}</span></label>
                ))}</div>
                <button type="button" className="link" onClick={() => setAdding(true)}>Add another address</button>
              </>
            ) : <AddressForm onDone={(a) => { setChosen(a._id); void qc.invalidateQueries({ queryKey: ["addresses"] }); }} />}
            {address && eta && (eta.serviceable ? <p className="eta">Arrives by {day(eta.by!, false)}</p> : <Err>We do not deliver to {address.pincode} yet. Choose another address.</Err>)}
          </section>
          <section>
            <h2>Is it a gift?</h2>
            <Field label="Handwritten note (optional)" as="textarea" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} hint={`${300 - note.length} characters left. Prices are never included in the box.`} />
          </section>
          <section>
            <h2>How would you like to pay?</h2>
            <div className="pick">
              {q?.methods.razorpay && <label className={method === "razorpay" ? "on" : ""}><input type="radio" name="method" checked={method === "razorpay"} onChange={() => setMethod("razorpay")} /><span><b>Pay online</b><br />UPI, cards, net banking and wallets, through Razorpay</span></label>}
              {q?.methods.cod && <label className={method === "cod" ? "on" : ""}><input type="radio" name="method" checked={method === "cod"} onChange={() => setMethod("cod")} /><span><b>Cash on delivery</b><br />Pay when it reaches you</span></label>}
            </div>
            {q && !q.methods.cod && <p className="small muted">Cash on delivery is available up to {inr(q.methods.codLimit)}.</p>}
          </section>
        </div>
        <aside className="panel stack">
          <h2>Your order</h2>
          <ul className="mini">{q?.items.map((i) => <li key={i.product.id + i.size}><img src={i.product.images[0]?.small} alt="" /><span>{i.product.name}<br /><span className="small muted">{i.size && `Size ${i.size}, `}quantity {i.qty}</span></span><span className="num">{inr(i.lineTotal)}</span></li>)}</ul>
          <CouponBox q={q} />
          {q && <Sums q={q} />}
          {blocked && <Err>A piece in your bag is no longer available in that quantity. <Link className="link" to="/bag">Review your bag</Link></Err>}
          <Err>{problem}</Err>
          <button type="button" className="btn gold wide" disabled={busy || isFetching || !q || blocked || (eta && !eta.serviceable)} onClick={() => void place()}>{busy ? "ONE MOMENT" : method === "razorpay" ? `PAY ${q ? inr(q.total) : ""}` : "PLACE ORDER"}</button>
          <p className="small muted">By ordering you accept our <Link className="link" to="/terms">terms</Link>.</p>
        </aside>
      </div>
      <Modal open={adding} onClose={() => setAdding(false)} label="Add an address" width="40rem"><div className="modal-pad"><h2>New address</h2><AddressForm onDone={(a) => { setChosen(a._id); setAdding(false); void qc.invalidateQueries({ queryKey: ["addresses"] }); }} /></div></Modal>
    </div>
  );
}
