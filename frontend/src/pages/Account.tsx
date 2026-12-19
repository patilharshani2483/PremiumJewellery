import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Link, Navigate, NavLink, Route, Routes, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api, day, inr, type AddressT, type OrderT, type UserT } from "../lib/api";
import { oops, say, signOut, useStore } from "../lib/store";
import { Empty, Err, Failed, Field, Meta, Modal, PageWaitBox, Status, Tracker, useForm } from "../ui/kit";
import { Crest } from "../ui/Logo";
import { AddressForm, payOnline } from "./Checkout";
import { NotFound } from "./NotFound";

export default function Account() {
  const { user, ready } = useStore();
  const nav = useNavigate();
  if (!ready) return <PageWaitBox />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  return (
    <div className="wrap page-end">
      <Meta title="Your account" noindex />
      <header className="page-head"><h1>Hello, {user.name.split(" ")[0]}</h1></header>
      <div className="acc">
        <nav className="acc-nav" aria-label="Account">
          <NavLink end to="/account">Profile</NavLink><NavLink to="/account/orders">Orders</NavLink><NavLink to="/account/addresses">Addresses</NavLink><NavLink to="/account/updates">Updates</NavLink><NavLink to="/wishlist">Wishlist</NavLink>
          {user.role === "admin" && <NavLink to="/admin">Admin</NavLink>}
          <button type="button" onClick={() => void signOut().then(() => nav("/"), oops)}>Sign out</button>
        </nav>
        <div>
          <Routes>
            <Route index element={<Profile user={user} />} /><Route path="orders" element={<Orders />} /><Route path="orders/:number" element={<Order />} /><Route path="addresses" element={<Addresses />} /><Route path="updates" element={<Updates />} /><Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

function Profile({ user }: { user: UserT }) {
  const set = useStore((s) => s.set);
  const me = useForm((d) => api<{ user: UserT }>("/auth/me", { method: "PATCH", body: d }), (r) => { set({ user: r.user }); say("Your details are saved"); });
  const pw = useForm((d) => api("/auth/password", { body: d }), (_r, form) => { form.reset(); say("Your password has been changed"); });
  return (
    <div className="two">
      <form className="panel stack" {...me.formProps}><h2>Your details</h2><Field label="Full name" name="name" defaultValue={user.name} autoComplete="name" error={me.errors.name} /><Field label="Email" value={user.email} readOnly /><Field label="Mobile number" name="phone" type="tel" defaultValue={user.phone} autoComplete="tel" error={me.errors.phone} /><Err>{me.message}</Err><button className="btn" disabled={me.busy}>SAVE DETAILS</button></form>
      <form className="panel stack" {...pw.formProps}><h2>Change password</h2><Field label="Current password" name="current" type="password" autoComplete="current-password" error={pw.errors.current} /><Field label="New password" name="password" type="password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number." error={pw.errors.password} /><Err>{pw.message}</Err><button className="btn" disabled={pw.busy}>CHANGE PASSWORD</button></form>
    </div>
  );
}

function Orders() {
  const { data, error, refetch } = useQuery({ queryKey: ["orders"], queryFn: () => api<{ orders: OrderT[] }>("/orders") });
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return <PageWaitBox />;
  if (!data.orders.length) return <Empty title="No orders yet" text="When you order something, you can follow it from here." to="/shop" cta="Browse jewellery" />;
  return (
    <ul className="orders">
      {data.orders.map((o) => (
        <li key={o._id}><Link to={`/account/orders/${o.number}`}><span className="orders-imgs">{o.items.slice(0, 3).map((i) => <img key={i.slug + i.size} src={i.image} alt="" />)}</span><span><b>{o.items[0].name}{o.items.length > 1 && ` and ${o.items.length - 1} more`}</b><br /><span className="muted small">{o.number}, {day(o.createdAt)}</span></span><Status value={o.status} /><span className="num">{inr(o.total)}</span></Link></li>
      ))}
    </ul>
  );
}

function Order() {
  const { number } = useParams();
  const [q] = useSearchParams();
  const qc = useQueryClient();
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = useStore((s) => s.set);
  const { data, error, refetch } = useQuery({ queryKey: ["order", number], queryFn: () => api<{ order: OrderT }>(`/orders/${number}`), refetchInterval: (x) => (x.state.data?.order.status === "pending_payment" ? 8000 : false) });
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return <PageWaitBox />;
  const o = data.order;
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); try { await fn(); } catch (e) { oops(e); } finally { setBusy(false); setSure(false); void qc.invalidateQueries(); } };
  const pay = () => run(async () => {
    const r = await api<{ order: OrderT; checkout: Parameters<typeof payOnline>[1] }>(`/orders/${o.number}/pay`, { method: "POST" });
    if (await payOnline(r.order, r.checkout)) { set({ lines: [], coupon: "" }); say("Payment received. Thank you."); }
  });
  return (
    <div className="stack" style={{ gap: "2rem" }}>
      {q.get("placed") && o.status !== "cancelled" && (
        <motion.div className="placed" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7 }}><Crest className="draw" /><div><h2>Thank you. It is yours.</h2><p>We have sent a confirmation to {o.email}.</p></div></motion.div>
      )}
      <div className="row between"><div><h2 className="h2" style={{ margin: 0 }}>Order <span className="ono">{o.number}</span></h2><p className="muted">Placed {day(o.createdAt)}{o.expectedBy && !["cancelled", "returned", "delivered"].includes(o.status) && `. Expected by ${day(o.expectedBy, false)}`}</p></div>{o.method === "cod" && o.paymentStatus === "pending" ? <span className="pill">Pay on delivery</span> : <Status value={o.paymentStatus} />}</div>
      {o.status === "pending_payment" && <div className="panel row between"><p>We are holding these pieces for 30 minutes while you pay.</p><button type="button" className="btn gold" disabled={busy} onClick={() => void pay()}>PAY {inr(o.total)}</button></div>}
      <Tracker order={o} />
      <div className="two">
        <div className="panel"><h2>Pieces</h2><ul className="mini">{o.items.map((i) => <li key={i.slug + i.size}><img src={i.image} alt="" /><span><Link className="link" to={`/product/${i.slug}`}>{i.name}</Link><br /><span className="small muted">{i.size && `Size ${i.size}, `}quantity {i.qty}</span></span><span className="num">{inr(i.price * i.qty)}</span></li>)}</ul></div>
        <div className="panel stack">
          <h2>Delivery and payment</h2>
          <p>{o.address.name}<br />{o.address.line1}{o.address.line2 && `, ${o.address.line2}`}<br />{o.address.city}, {o.address.state} {o.address.pincode}<br />{o.address.phone}</p>
          {o.giftNote && <p className="muted">Your note: “{o.giftNote}”</p>}
          <div className="sums"><div><span>Subtotal</span><span>{inr(o.subtotal)}</span></div>{o.discount > 0 && <div className="good"><span>Code {o.coupon}</span><span>−{inr(o.discount)}</span></div>}<div><span>Delivery</span><span>{o.shipping ? inr(o.shipping) : "Free"}</span></div><div className="total"><span>{o.method === "cod" ? "Cash on delivery" : "Total"}</span><span>{inr(o.total)}</span></div></div>
        </div>
      </div>
      <div className="row">{["pending_payment", "confirmed", "quality_check"].includes(o.status) && <button type="button" className="btn line slim" onClick={() => setSure(true)}>Cancel order</button>}<Link className="link" to={`/contact?subject=${encodeURIComponent(`Order ${o.number}`)}`}>Ask about this order</Link></div>
      <Modal open={sure} onClose={() => setSure(false)} label="Cancel this order?" width="30rem"><div className="modal-pad stack"><h2>Cancel this order?</h2><p>{o.paymentStatus === "paid" ? "Your payment will be refunded to where it came from." : "You have not been charged."}</p><div className="row"><button type="button" className="btn" disabled={busy} onClick={() => void run(() => api(`/orders/${o.number}/cancel`, { method: "POST" }))}>YES, CANCEL IT</button><button type="button" className="btn line" onClick={() => setSure(false)}>Keep it</button></div></div></Modal>
    </div>
  );
}

function Addresses() {
  const qc = useQueryClient();
  const user = useStore((s) => s.user);
  const { data, error, refetch } = useQuery({ queryKey: ["addresses", user?.id], queryFn: () => api<{ addresses: AddressT[] }>("/addresses") });
  const [edit, setEdit] = useState<AddressT | "new" | null>(null);
  const reload = () => qc.invalidateQueries({ queryKey: ["addresses"] });
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return <PageWaitBox />;
  return (
    <div className="stack">
      <div className="two">
        {data.addresses.map((a) => (
          <div className="panel stack" key={a._id} style={{ gap: ".7rem" }}><p><span className="pill">{a.label}</span> {a.isDefault && <span className="pill good">Usual address</span>}</p><p><b>{a.name}</b><br />{a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}, {a.state} {a.pincode}<br />{a.phone}</p>
            <div className="row"><button type="button" className="link" onClick={() => setEdit(a)}>Edit</button><button type="button" className="link" onClick={() => void api(`/addresses/${a._id}`, { method: "DELETE" }).then(() => { say("Address removed"); void reload(); }, oops)}>Remove</button></div></div>
        ))}
      </div>
      {!data.addresses.length && <p className="muted">You have not saved an address yet.</p>}
      <button type="button" className="btn" style={{ justifySelf: "start" }} onClick={() => setEdit("new")}>ADD AN ADDRESS</button>
      <Modal open={Boolean(edit)} onClose={() => setEdit(null)} label="Address" width="40rem"><div className="modal-pad"><h2>{edit === "new" ? "New address" : "Edit address"}</h2>{edit && <AddressForm initial={edit === "new" ? undefined : edit} onDone={() => { setEdit(null); say("Address saved"); void reload(); }} />}</div></Modal>
    </div>
  );
}

interface Note { _id: string; title: string; body: string; link: string; read: boolean; createdAt: string }
function Updates() {
  const { data, error, refetch } = useQuery({ queryKey: ["notes"], queryFn: () => api<{ items: Note[] }>("/notifications") });
  useEffect(() => { if (data?.items.some((n) => !n.read)) void api("/notifications/read", { method: "POST" }).catch(() => {}); }, [data]);
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return <PageWaitBox />;
  if (!data.items.length) return <Empty title="Nothing new" text="Order confirmations and delivery updates will appear here." />;
  return <ul className="notes">{data.items.map((n) => <li key={n._id} className={n.read ? "" : "new"}><Link to={n.link || "/account"}><b>{n.title}</b><p>{n.body}</p><span className="small muted">{day(n.createdAt)}</span></Link></li>)}</ul>;
}
