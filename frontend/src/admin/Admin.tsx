import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Toasts } from "../layout/Shell";
import { api, day, inr, titled, type Img, type OrderT } from "../lib/api";
import { oops, say, signOut, useStore } from "../lib/store";
import { Err, Failed, Field, Icon, Meta, Modal, PageWaitBox, Stars, Status, STATUS, useForm } from "../ui/kit";
import { Crest, GoldDefs } from "../ui/Logo";
import { Bars, SalesLine } from "./Chart";
import "../styles/admin.css";

const MENU = [["", "Overview"], ["orders", "Orders"], ["products", "Products"], ["categories", "Categories"], ["collections", "Collections"], ["customers", "Customers"], ["coupons", "Coupons"], ["reviews", "Reviews"], ["inbox", "Messages"]] as const;

export default function Admin() {
  const { user, ready } = useStore();
  const { pathname } = useLocation();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);
  if (!ready) return <PageWaitBox />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />;
  if (user.role !== "admin") return <div className="wrap page-head"><Meta title="Admin" noindex /><h1>This area is for the team</h1><p><Link className="link" to="/">Go to the shop</Link></p></div>;
  return (
    <div className="adm">
      <Meta title="Admin" noindex />
      <GoldDefs />
      <aside className={open ? "open" : ""}>
        <div className="adm-brand"><Link to="/admin"><Crest />Rajani Jewels</Link><button type="button" className="icon-btn" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}><Icon name={open ? "close" : "menu"} /></button></div>
        <nav aria-label="Admin">{MENU.map(([to, l]) => <NavLink key={to} end={!to} to={`/admin/${to}`}>{l}</NavLink>)}<Link to="/">View the shop</Link><button type="button" onClick={() => void signOut().then(() => nav("/"), oops)}>Sign out</button></nav>
      </aside>
      <main id="main">
        <Routes>
          <Route index element={<Overview />} />
          <Route path="orders" element={<Orders />} /><Route path="orders/:id" element={<Order />} />
          <Route path="products" element={<Products />} /><Route path="products/:id" element={<ProductEdit />} />
          <Route path="categories" element={<Taxonomy key="categories" kind="categories" />} /><Route path="collections" element={<Taxonomy key="collections" kind="collections" />} />
          <Route path="customers" element={<Customers />} /><Route path="coupons" element={<Coupons />} /><Route path="reviews" element={<Reviews />} /><Route path="inbox" element={<Inbox />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
      <Toasts />
    </div>
  );
}

/* ── Shared pieces ── */
const useAdmin = <T,>(path: string) => useQuery({ queryKey: ["admin", path], queryFn: () => api<T>(`/admin${path}`), placeholderData: keepPreviousData, staleTime: 0 });
const useReload = () => { const qc = useQueryClient(); return () => { void qc.invalidateQueries({ queryKey: ["admin"] }); for (const k of ["site", "shop", "product"]) void qc.invalidateQueries({ queryKey: [k] }); }; };
function useAct() {
  const reload = useReload();
  return async (path: string, method: string, body: unknown, done: string) => { try { await api(`/admin${path}`, { method, body }); say(done); reload(); return true; } catch (e) { oops(e); reload(); return false; } };
}
const Head = ({ title, children }: { title: string; children?: ReactNode }) => <header className="adm-head"><h1>{title}</h1><div className="row">{children}</div></header>;
function useList() {
  const [q, setQ] = useSearchParams();
  return { q, get: (k: string) => q.get(k) ?? "", put: (k: string, v: string) => setQ((p) => { const n = new URLSearchParams(p); v ? n.set(k, v) : n.delete(k); if (k !== "page") n.delete("page"); return n; }, { replace: k !== "page" }) };
}
function Search({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const [t, setT] = useState(value);
  useEffect(() => { if (t === value) return; const id = setTimeout(() => onChange(t.trim()), 300); return () => clearTimeout(id); }, [t]);
  return <input className="input" type="search" value={t} onChange={(e) => setT(e.target.value)} placeholder={label} aria-label={label} />;
}
const Pager = ({ page, pages, go }: { page: number; pages: number; go: (n: number) => void }) => pages < 2 ? null : <nav className="row adm-pager" aria-label="Pages"><button type="button" className="btn line slim" disabled={page <= 1} onClick={() => go(page - 1)}>Previous</button><span className="num">Page {page} of {pages}</span><button type="button" className="btn line slim" disabled={page >= pages} onClick={() => go(page + 1)}>Next</button></nav>;
function Table({ cols, children, empty }: { cols: string[]; children: ReactNode[]; empty: string }) {
  return children.length ? <div className="scroll"><table className="adm-table"><thead><tr>{cols.map((c, i) => <th key={i} scope="col">{c || <span className="sr">Actions</span>}</th>)}</tr></thead><tbody>{children}</tbody></table></div> : <p className="adm-empty">{empty}</p>;
}
function Confirm({ ask, onClose }: { ask: { title: string; text: string; go: () => Promise<unknown> } | null; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  return <Modal open={Boolean(ask)} onClose={onClose} label={ask?.title ?? "Confirm"} width="28rem">{ask && <div className="modal-pad stack"><h2>{ask.title}</h2><p>{ask.text}</p><div className="row"><button type="button" className="btn" disabled={busy} onClick={() => { setBusy(true); void ask.go().finally(() => { setBusy(false); onClose(); }); }}>YES, DELETE</button><button type="button" className="btn line" onClick={onClose}>Keep it</button></div></div>}</Modal>;
}
type Ask = { title: string; text: string; go: () => Promise<unknown> } | null;

async function uploadImages(files: FileList | File[]) {
  const out: Img[] = [];
  for (const f of Array.from(files).slice(0, 6)) {
    const form = new FormData();
    form.append("images", await lighten(f), f.name);
    out.push(...(await api<{ images: Img[] }>("/admin/upload", { form })).images);
  }
  return out;
}
/** Phone photos can be larger than the host accepts (4.5 MB a request), so big ones are scaled down before they are sent. */
async function lighten(f: File): Promise<Blob> {
  if (f.size < 3_000_000) return f;
  const bmp = await createImageBitmap(f).catch(() => null);
  if (!bmp) return f;
  const k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((done) => c.toBlob((b) => done(b ?? f), "image/webp", 0.9));
}
function Images({ value, onChange, single }: { value: Img[]; onChange: (v: Img[]) => void; single?: boolean }) {
  const [busy, setBusy] = useState(false);
  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try { const up = await uploadImages(single ? [files[0]] : files); onChange(single ? up : [...value, ...up].slice(0, 10)); } catch (e) { oops(e); } finally { setBusy(false); }
  };
  const swap = (i: number, j: number) => { const n = [...value]; [n[i], n[j]] = [n[j], n[i]]; onChange(n); };
  return (
    <div className="imgs">
      {value.map((m, i) => (
        <figure key={m.src}><img src={m.small || m.src} alt={m.alt || ""} />
          <figcaption>{!single && i > 0 && <button type="button" className="icon-btn" aria-label={`Move image ${i + 1} earlier`} onClick={() => swap(i, i - 1)}><Icon name="left" /></button>}{!single && i < value.length - 1 && <button type="button" className="icon-btn" aria-label={`Move image ${i + 1} later`} onClick={() => swap(i, i + 1)}><Icon name="right" /></button>}<button type="button" className="icon-btn" aria-label={`Remove image ${i + 1}`} onClick={() => onChange(value.filter((_, k) => k !== i))}><Icon name="close" /></button></figcaption>
        </figure>
      ))}
      <label className="imgs-add" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void add(e.dataTransfer.files); }}><input className="sr" type="file" accept="image/jpeg,image/png,image/webp" multiple={!single} disabled={busy} onChange={(e) => { void add(e.target.files); e.target.value = ""; }} /><span>{busy ? "Uploading" : single && value.length ? "Replace image" : "Add images"}</span></label>
    </div>
  );
}
const toNum = (v: unknown) => Number(String(v ?? "").replace(/[,\s₹]/g, "")) || 0;

/* ── Overview ── */
interface Stats { days: number; revenue: number; orders: number; prevRevenue: number; prevOrders: number; customers: number; newCustomers: number; pendingReviews: number; refunds: number; openMessages: number; razorpay: boolean; series: { date: string; revenue: number; orders: number }[]; byCategory: { category: string; revenue: number }[]; top: { id: string; name: string; image: string; units: number; revenue: number }[]; byStatus: Record<string, number>; lowStock: { _id: string; name: string; stock: number; images: Img[] }[] }
const Delta = ({ now, was, days }: { now: number; was: number; days: number }) => was ? <span style={{ color: now >= was ? "var(--good)" : "var(--bad)" }}>{now >= was ? "Up" : "Down"} {Math.abs(Math.round(((now - was) / was) * 100))}% on the previous {days} days</span> : <span className="muted">No sales in the previous {days} days</span>;
function Overview() {
  const { get, put } = useList();
  const days = get("days") || "30";
  const { data: s, error, refetch, isPlaceholderData } = useAdmin<Stats>(`/analytics?days=${days}`);
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!s) return <PageWaitBox />;
  const todo: [number, string, string][] = [[s.byStatus.confirmed ?? 0, "orders to inspect and pack", "/admin/orders?status=confirmed"], [s.refunds, "refunds to issue", "/admin/orders?status=refund_due"], [s.pendingReviews, "reviews to read", "/admin/reviews?status=pending"], [s.openMessages, "messages to answer", "/admin/inbox"]];
  return (
    <>
      <Head title="Overview"><div className="seg" role="group" aria-label="Period">{["7", "30", "90"].map((d) => <button type="button" key={d} aria-pressed={days === d} onClick={() => put("days", d === "30" ? "" : d)}>{d} days</button>)}</div></Head>
      {!s.razorpay && <p className="note">Online payment is switched off until Razorpay keys are added to the server settings. Customers see cash on delivery only.</p>}
      <div style={{ opacity: isPlaceholderData ? 0.5 : 1 }} className="stack">
        <dl className="stats">
          <div><dt>Sales</dt><dd>{inr(s.revenue)}</dd><Delta now={s.revenue} was={s.prevRevenue} days={s.days} /></div>
          <div><dt>Orders</dt><dd>{s.orders}</dd><Delta now={s.orders} was={s.prevOrders} days={s.days} /></div>
          <div><dt>Average order</dt><dd>{inr(s.orders ? s.revenue / s.orders : 0)}</dd></div>
          <div><dt>Customers</dt><dd>{s.customers}</dd><span className="muted">{s.newCustomers} new in {s.days} days</span></div>
        </dl>
        <ul className="todo">{todo.map(([n, l, to]) => <li key={l}><Link to={to} className={n ? "" : "none"}><b>{n}</b> {l}</Link></li>)}</ul>
        <section className="box"><h2>Sales by day</h2><SalesLine data={s.series} /></section>
        <div className="two">
          <section className="box"><h2>Sales by category</h2>{s.byCategory.length ? <Bars rows={s.byCategory.map((c) => ({ label: titled(c.category), value: c.revenue }))} /> : <p className="muted">No sales in this period.</p>}</section>
          <section className="box"><h2>Best sellers</h2>{s.top.length ? <ul className="mini">{s.top.map((t) => <li key={t.id}><img src={t.image} alt="" /><Link className="link" to={`/admin/products/${t.id}`}>{t.name}</Link><span className="num">{t.units} sold, {inr(t.revenue)}</span></li>)}</ul> : <p className="muted">No sales in this period.</p>}</section>
          <section className="box"><h2>Running low</h2>{s.lowStock.length ? <ul className="mini">{s.lowStock.map((p) => <li key={p._id}><img src={p.images[0]?.small || p.images[0]?.src} alt="" /><Link className="link" to={`/admin/products/${p._id}`}>{p.name}</Link><span className={`pill ${p.stock ? "warn" : "bad"}`}>{p.stock ? `${p.stock} left` : "Sold out"}</span></li>)}</ul> : <p className="muted">Everything has more than five in stock.</p>}</section>
        </div>
      </div>
    </>
  );
}

/* ── Orders ── */
interface Page<T> { items: T[]; total: number; page: number; pages: number }
const ORDER_FILTERS = ["pending_payment", "confirmed", "quality_check", "shipped", "out_for_delivery", "delivered", "cancelled", "returned", "refund_due"];
function Orders() {
  const { q, get, put } = useList();
  const { data, error, refetch } = useAdmin<Page<OrderT>>(`/orders?${q}`);
  return (
    <>
      <Head title="Orders"><Search value={get("q")} onChange={(v) => put("q", v)} label="Order, email or name" /><select className="input" aria-label="Status" value={get("status")} onChange={(e) => put("status", e.target.value)}><option value="">All orders</option>{ORDER_FILTERS.map((s) => <option key={s} value={s}>{STATUS[s][0]}</option>)}</select></Head>
      {error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <PageWaitBox /> : <><Table cols={["Order", "Customer", "Placed", "Status", "Payment", "Total"]} empty="No orders match.">{data.items.map((o) => <tr key={o._id}><td><Link className="link" to={`/admin/orders/${o._id}`}>{o.number}</Link></td><td>{o.address.name}<br /><span className="small muted">{o.email}</span></td><td>{day(o.createdAt)}</td><td><Status value={o.status} /></td><td><Status value={o.paymentStatus} /></td><td className="num">{inr(o.total)}</td></tr>)}</Table><Pager {...data} go={(n) => put("page", String(n))} /></>}
    </>
  );
}
const MOVE: Record<string, string> = { quality_check: "Start inspection", shipped: "Mark as shipped", out_for_delivery: "Mark out for delivery", delivered: "Mark as delivered", cancelled: "Cancel order", returned: "Record a return" };
function Order() {
  const { id } = useParams();
  const { data, error, refetch } = useAdmin<{ order: OrderT; payments: { _id: string; provider: string; amount: number; status: string; providerPaymentId?: string; refundId?: string }[]; next: string[] }>(`/orders/${id}`);
  const reload = useReload();
  const act = useAct();
  const [to, setTo] = useState("");
  const [refunding, setRefunding] = useState(false);
  const f = useForm((d) => api(`/admin/orders/${id}`, { method: "PATCH", body: { ...d, status: to } }), () => { say("Order updated. The customer has been told."); setTo(""); reload(); });
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return <PageWaitBox />;
  const o = data.order;
  return (
    <>
      <p><Link className="link" to="/admin/orders">All orders</Link></p>
      <Head title={o.number}><Status value={o.status} /><Status value={o.paymentStatus} /></Head>
      <div className="two">
        <section className="box"><h2>Pieces</h2><ul className="mini">{o.items.map((i) => <li key={i.slug + i.size}><img src={i.image} alt="" /><span>{i.name}<br /><span className="small muted">{i.size && `Size ${i.size}, `}quantity {i.qty}</span></span><span className="num">{inr(i.price * i.qty)}</span></li>)}</ul><div className="sums"><div><span>Subtotal</span><span>{inr(o.subtotal)}</span></div>{o.discount > 0 && <div><span>Code {o.coupon}</span><span>−{inr(o.discount)}</span></div>}<div><span>Delivery</span><span>{o.shipping ? inr(o.shipping) : "Free"}</span></div><div className="total"><span>Total</span><span>{inr(o.total)}</span></div></div></section>
        <section className="box stack">
          <h2>What happens next</h2>
          {data.next.length ? <div className="row">{data.next.map((s) => <button type="button" key={s} className={`btn slim ${s === "cancelled" ? "line" : ""}`} aria-pressed={to === s} onClick={() => setTo(to === s ? "" : s)}>{MOVE[s]}</button>)}</div> : <p className="muted">This order is finished.</p>}
          {to && <form className="stack" {...f.formProps}>{to === "shipped" && <div className="grid2"><Field label="Courier" name="carrier" /><Field label="Tracking number" name="trackingNumber" error={f.errors.trackingNumber} /></div>}<Field label="Note for the customer (optional)" name="note" maxLength={200} /><Err>{f.message}</Err><button className="btn" disabled={f.busy}>CONFIRM: {MOVE[to].toUpperCase()}</button></form>}
          {o.paymentStatus === "refund_due" && <div className="note stack"><p>{inr(o.total)} is due back to the customer.{o.method === "razorpay" ? " This sends it through Razorpay." : " This was cash on delivery, so return the money yourself, then record it here."}</p><button type="button" className="btn slim" disabled={refunding} onClick={() => { setRefunding(true); void act(`/orders/${id}/refund`, "POST", undefined, "Refund recorded").finally(() => setRefunding(false)); }}>{o.method === "razorpay" ? "Issue refund" : "Record refund"}</button></div>}
          <h2>Deliver to</h2><p>{o.address.name}, {o.address.phone}<br />{o.address.line1}{o.address.line2 && `, ${o.address.line2}`}<br />{o.address.city}, {o.address.state} {o.address.pincode}<br />{o.email}</p>
          {o.trackingNumber && <p>{o.carrier}: {o.trackingNumber}</p>}
          {o.giftNote && <p>Gift note to write: “{o.giftNote}”</p>}
        </section>
        <section className="box"><h2>Payments</h2><ul className="plain">{data.payments.map((p) => <li key={p._id}>{p.provider === "cod" ? "Cash on delivery" : "Razorpay"}, {inr(p.amount)}, {titled(p.status).toLowerCase()}{p.providerPaymentId && <><br /><span className="small muted">{p.providerPaymentId}{p.refundId && `, refund ${p.refundId}`}</span></>}</li>)}</ul></section>
        <section className="box"><h2>History</h2><ul className="plain">{o.history.map((h, i) => <li key={i}>{STATUS[h.status]?.[0] ?? h.status}{h.note && `: ${h.note}`}<br /><span className="small muted">{new Date(h.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span></li>)}</ul></section>
      </div>
    </>
  );
}

/* ── Products ── */
interface AP { _id: string; slug: string; name: string; sku: string; category: string; collectionSlug: string; material: string; purity: string; stone: string; stoneDetail: string; weight: number; dimensions: string; price: number; mrp: number; blurb: string; description: string; sizes: string[]; occasions: string[]; images: Img[]; video: string; stock: number; isNewArrival: boolean; isBestseller: boolean; active: boolean; design?: unknown }
interface Tax { _id: string; slug: string; name: string; tagline: string; description?: string; image: string; tone?: string; order: number; active: boolean; products: number }

function Cell({ p, field }: { p: AP; field: "stock" | "price" }) {
  const act = useAct();
  const [v, setV] = useState(String(p[field]));
  useEffect(() => setV(String(p[field])), [p[field]]);
  const save = () => { const n = toNum(v); if (!/\d/.test(v)) return setV(String(p[field])); if (n !== p[field]) void act(`/products/${p._id}`, "PATCH", { [field]: n }, `${p.name}: ${field} saved`).then((ok) => { if (!ok) setV(String(p[field])); }); };
  return <input className="input cell num" inputMode="numeric" value={v} aria-label={`${titled(field)} of ${p.name}`} onChange={(e) => setV(e.target.value)} onBlur={save} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />;
}
function Products() {
  const { q, get, put } = useList();
  const { data, error, refetch } = useAdmin<Page<AP>>(`/products?${q}`);
  const { data: cats } = useAdmin<{ items: Tax[] }>("/categories");
  const act = useAct();
  const [ask, setAsk] = useState<Ask>(null);
  return (
    <>
      <Head title="Products"><Search value={get("q")} onChange={(v) => put("q", v)} label="Name or SKU" /><select className="input" aria-label="Category" value={get("category")} onChange={(e) => put("category", e.target.value)}><option value="">All categories</option>{cats?.items.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select><label className="check"><input type="checkbox" checked={get("stock") === "low"} onChange={(e) => put("stock", e.target.checked ? "low" : "")} />Running low</label><Link className="btn slim" to="/admin/products/new">Add a product</Link></Head>
      {error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <PageWaitBox /> : <>
        <p className="muted">{data.total} products. Change a price or stock number here and it saves when you leave the box.</p>
        <Table cols={["", "Product", "Price (₹)", "Stock", "Shown", ""]} empty="No products match.">{data.items.map((p) => (
          <tr key={p._id}><td><img className="thumb" src={p.images[0]?.small || p.images[0]?.src} alt="" /></td><td><Link className="link" to={`/admin/products/${p._id}`}>{p.name}</Link><br /><span className="small muted">{p.sku}</span></td><td><Cell p={p} field="price" /></td><td><Cell p={p} field="stock" /></td>
            <td><input type="checkbox" className="tick" checked={p.active} aria-label={`Show ${p.name} in the shop`} onChange={(e) => void act(`/products/${p._id}`, "PATCH", { active: e.target.checked }, e.target.checked ? "Now in the shop" : "Hidden from the shop")} /></td>
            <td><button type="button" className="link" onClick={() => setAsk({ title: `Delete ${p.name}?`, text: "Its reviews go with it. Past orders keep their record. To take it off sale for a while, hide it instead.", go: () => act(`/products/${p._id}`, "DELETE", undefined, "Product deleted") })}>Delete</button></td></tr>
        ))}</Table><Pager {...data} go={(n) => put("page", String(n))} /></>}
      <Confirm ask={ask} onClose={() => setAsk(null)} />
    </>
  );
}
function ProductEdit() {
  const { id } = useParams();
  const fresh = id === "new";
  const { data, error, refetch } = useQuery({ queryKey: ["admin-product", id], queryFn: () => api<{ product: AP }>(`/admin/products/${id}`), enabled: !fresh, staleTime: 0, gcTime: 0, refetchOnWindowFocus: false });
  const { data: cats } = useAdmin<{ items: Tax[] }>("/categories");
  const { data: cols } = useAdmin<{ items: Tax[] }>("/collections");
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!cats || !cols || (!fresh && !data)) return <PageWaitBox />;
  return <ProductForm key={id} p={data?.product} cats={cats.items} cols={cols.items} />;
}
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
function ProductForm({ p, cats, cols }: { p?: AP; cats: Tax[]; cols: Tax[] }) {
  const nav = useNavigate();
  const reload = useReload();
  const [images, setImages] = useState<Img[]>(p?.images ?? []);
  const [slug, setSlug] = useState(p?.slug ?? "");
  const list = (v: string) => v.split(",").map((s) => s.trim()).filter(Boolean);
  const f = useForm((d) => api(`/admin/products${p ? `/${p._id}` : ""}`, { method: p ? "PUT" : "POST", body: { ...d, slug, images: images.map((m) => ({ src: m.src, small: m.small ?? "", alt: m.alt || String(d.name) })), price: toNum(d.price), mrp: toNum(d.mrp), stock: toNum(d.stock), weight: toNum(d.weight), sizes: list(d.sizes), occasions: list(d.occasions), isNewArrival: d.isNewArrival === "on", isBestseller: d.isBestseller === "on", active: d.active === "on" } }), () => { say("Product saved"); reload(); nav("/admin/products"); });
  const e = f.errors;
  return (
    <form {...f.formProps}>
      <p><Link className="link" to="/admin/products">All products</Link></p>
      <Head title={p?.name ?? "New product"}>{p?.active && <Link className="link" to={`/product/${p.slug}`}>See it in the shop</Link>}<button className="btn slim" disabled={f.busy}>{f.busy ? "Saving" : "Save product"}</button></Head>
      <Err>{f.message}</Err>
      <div className="two">
        <section className="box stack"><h2>About the piece</h2>
          <Field label="Name" name="name" defaultValue={p?.name} error={e.name} onChange={(ev) => { if (!p) setSlug(slugify(ev.target.value)); }} />
          <div className="grid2"><Field label="URL name" value={slug} onChange={(ev) => setSlug(ev.target.value)} error={e.slug} /><Field label="SKU" name="sku" defaultValue={p?.sku} error={e.sku} /></div>
          <Field label="One-line summary" name="blurb" defaultValue={p?.blurb} maxLength={200} /><Field label="Description" as="textarea" name="description" {...{ defaultValue: p?.description }} />
          <div className="grid2"><Field label="Category" as="select" name="category" defaultValue={p?.category ?? cats[0]?.slug} error={e.category}>{cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Field><Field label="Collection" as="select" name="collectionSlug" defaultValue={p?.collectionSlug ?? ""}><option value="">None</option>{cols.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Field></div>
        </section>
        <section className="box stack"><h2>Images</h2><Images value={images} onChange={setImages} />{e.images && <p className="err">{e.images}</p>}<p className="small muted">The first two appear on listing pages. JPG, PNG or WebP, up to 8 MB each.{Boolean(p?.design) && " This piece also has an interactive 3D model."}</p><Field label="Film address (optional)" name="video" defaultValue={p?.video} error={e.video} /></section>
        <section className="box stack"><h2>Price and stock</h2>
          <div className="grid2"><Field label="Selling price (₹)" name="price" inputMode="numeric" defaultValue={p?.price} error={e.price} /><Field label="Original price (₹)" name="mrp" inputMode="numeric" defaultValue={p?.mrp || ""} error={e.mrp} hint="Shown struck through. Leave empty if there is no offer." /></div>
          <Field label="In stock" name="stock" inputMode="numeric" defaultValue={p?.stock ?? 0} error={e.stock} />
          {([["active", "Show in the shop", p?.active ?? true], ["isNewArrival", "New arrival", p?.isNewArrival], ["isBestseller", "Bestseller", p?.isBestseller]] as const).map(([n, l, on]) => <label className="check" key={n}><input type="checkbox" name={n} defaultChecked={on} />{l}</label>)}
        </section>
        <section className="box stack"><h2>Specifications</h2>
          <div className="grid2"><Field label="Metal" as="select" name="material" defaultValue={p?.material ?? "gold"}>{["gold", "silver", "platinum"].map((m) => <option key={m} value={m}>{titled(m)}</option>)}</Field><Field label="Purity" name="purity" defaultValue={p?.purity} placeholder="18K yellow gold" error={e.purity} /></div>
          <div className="grid2"><Field label="Stone" name="stone" defaultValue={p?.stone ?? "None"} /><Field label="Weight (g)" name="weight" inputMode="decimal" defaultValue={p?.weight || ""} /></div>
          <Field label="Stone details" name="stoneDetail" defaultValue={p?.stoneDetail} /><Field label="Measurements" name="dimensions" defaultValue={p?.dimensions} />
          <Field label="Sizes, separated by commas" name="sizes" defaultValue={p?.sizes.join(", ")} /><Field label="Occasions, separated by commas" name="occasions" defaultValue={p?.occasions.join(", ")} placeholder="wedding, everyday" />
        </section>
      </div>
      <button className="btn" disabled={f.busy} style={{ marginTop: "1.5rem" }}>{f.busy ? "SAVING" : "SAVE PRODUCT"}</button>
    </form>
  );
}

/* ── Categories and collections ── */
function Taxonomy({ kind }: { kind: "categories" | "collections" }) {
  const one = kind === "categories" ? "category" : "collection";
  const { data, error, refetch } = useAdmin<{ items: Tax[] }>(`/${kind}`);
  const [edit, setEdit] = useState<Tax | "new" | null>(null);
  const [ask, setAsk] = useState<Ask>(null);
  const act = useAct();
  return (
    <>
      <Head title={titled(kind)}><button type="button" className="btn slim" onClick={() => setEdit("new")}>Add a {one}</button></Head>
      {error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <PageWaitBox /> : <Table cols={["", "Name", "Products", "Order", "Shown", ""]} empty="Nothing here yet.">{data.items.map((c) => <tr key={c._id}><td>{c.image && <img className="thumb" src={c.image} alt="" />}</td><td><button type="button" className="link" onClick={() => setEdit(c)}>{c.name}</button><br /><span className="small muted">{c.tagline}</span></td><td className="num">{c.products}</td><td className="num">{c.order}</td><td>{c.active ? "Yes" : "No"}</td><td><button type="button" className="link" onClick={() => setAsk({ title: `Delete ${c.name}?`, text: c.products ? `${c.products} products still use it, so it cannot be deleted until they are moved.` : "This cannot be undone.", go: () => act(`/${kind}/${c._id}`, "DELETE", undefined, `${titled(one)} deleted`) })}>Delete</button></td></tr>)}</Table>}
      <Modal open={Boolean(edit)} onClose={() => setEdit(null)} label={`Edit ${one}`} width="40rem">{edit && <TaxForm kind={kind} item={edit === "new" ? undefined : edit} next={(data?.items.length ?? 0) + 1} done={() => setEdit(null)} />}</Modal>
      <Confirm ask={ask} onClose={() => setAsk(null)} />
    </>
  );
}
function TaxForm({ kind, item, next, done }: { kind: string; item?: Tax; next: number; done: () => void }) {
  const reload = useReload();
  const [image, setImage] = useState<Img[]>(item?.image ? [{ src: item.image }] : []);
  const [slug, setSlug] = useState(item?.slug ?? "");
  const f = useForm((d) => api(`/admin/${kind}${item ? `/${item._id}` : ""}`, { method: item ? "PUT" : "POST", body: { ...d, slug, image: image[0]?.src ?? "", order: toNum(d.order), active: d.active === "on" } }), () => { say("Saved"); reload(); done(); });
  return (
    <form className="modal-pad stack" {...f.formProps}><h2>{item?.name ?? "Add new"}</h2>
      <div className="grid2"><Field label="Name" name="name" defaultValue={item?.name} error={f.errors.name} onChange={(e) => { if (!item) setSlug(slugify(e.target.value)); }} /><Field label="URL name" value={slug} onChange={(e) => setSlug(e.target.value)} error={f.errors.slug} /></div>
      <Field label="Tagline" name="tagline" defaultValue={item?.tagline} maxLength={160} />
      {kind === "collections" && <><Field label="Description" as="textarea" name="description" defaultValue={item?.description} maxLength={600} /><Field label="Background colour" name="tone" type="color" defaultValue={item?.tone ?? "#4a0d1c"} /></>}
      <Images single value={image} onChange={setImage} />
      <Field label="Position in lists" name="order" inputMode="numeric" defaultValue={item?.order ?? next} /><label className="check"><input type="checkbox" name="active" defaultChecked={item?.active ?? true} />Show in the shop</label>
      <Err>{f.message}</Err><button className="btn" disabled={f.busy}>SAVE</button>
    </form>
  );
}

/* ── Customers ── */
interface Cust { _id: string; name: string; email: string; phone: string; role: string; blocked: boolean; createdAt: string; orders: number; spent: number }
function Customers() {
  const { q, get, put } = useList();
  const me = useStore((s) => s.user);
  const { data, error, refetch } = useAdmin<Page<Cust>>(`/customers?${q}`);
  const act = useAct();
  return (
    <>
      <Head title="Customers"><Search value={get("q")} onChange={(v) => put("q", v)} label="Name, email or phone" /></Head>
      {error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <PageWaitBox /> : <><Table cols={["Customer", "Joined", "Orders", "Spent", "Access", ""]} empty="Nobody matches.">{data.items.map((c) => <tr key={c._id}><td>{c.name}{c.blocked && <> <span className="pill bad">Blocked</span></>}<br /><span className="small muted">{c.email}{c.phone && `, ${c.phone}`}</span></td><td>{day(c.createdAt)}</td><td className="num">{c.orders}</td><td className="num">{inr(c.spent)}</td>
        <td>{c._id === me?.id ? "You" : <select className="input cell" style={{ width: "8rem" }} value={c.role} aria-label={`Role of ${c.name}`} onChange={(e) => void act(`/customers/${c._id}`, "PATCH", { role: e.target.value }, "Access updated")}><option value="customer">Customer</option><option value="admin">Admin</option></select>}</td>
        <td>{c._id !== me?.id && <button type="button" className="link" onClick={() => void act(`/customers/${c._id}`, "PATCH", { blocked: !c.blocked }, c.blocked ? "Customer unblocked" : "Customer blocked and signed out")}>{c.blocked ? "Unblock" : "Block"}</button>}</td></tr>)}</Table><Pager {...data} go={(n) => put("page", String(n))} /></>}
    </>
  );
}

/* ── Coupons ── */
interface Coup { _id: string; code: string; description: string; type: "percent" | "flat"; value: number; minOrder: number; maxDiscount: number; usageLimit: number; perUser: number; used?: number; expiresAt: string | null; active: boolean }
function Coupons() {
  const { data, error, refetch } = useAdmin<{ items: Coup[] }>("/coupons");
  const [edit, setEdit] = useState<Coup | "new" | null>(null);
  const [ask, setAsk] = useState<Ask>(null);
  const act = useAct();
  return (
    <>
      <Head title="Coupons"><button type="button" className="btn slim" onClick={() => setEdit("new")}>Add a coupon</button></Head>
      {error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <PageWaitBox /> : <Table cols={["Code", "Discount", "Minimum order", "Used", "Expires", "Active", ""]} empty="No coupons yet.">{data.items.map((c) => <tr key={c._id}><td><button type="button" className="link" onClick={() => setEdit(c)}>{c.code}</button><br /><span className="small muted">{c.description}</span></td><td>{c.type === "percent" ? `${c.value}%${c.maxDiscount ? `, up to ${inr(c.maxDiscount)}` : ""}` : inr(c.value)}</td><td className="num">{c.minOrder ? inr(c.minOrder) : "None"}</td><td className="num">{c.used ?? 0}{c.usageLimit ? ` of ${c.usageLimit}` : ""}</td><td>{c.expiresAt ? day(c.expiresAt) : "Never"}</td><td>{c.active ? "Yes" : "No"}</td><td><button type="button" className="link" onClick={() => setAsk({ title: `Delete ${c.code}?`, text: "Customers will no longer be able to use it.", go: () => act(`/coupons/${c._id}`, "DELETE", undefined, "Coupon deleted") })}>Delete</button></td></tr>)}</Table>}
      <Modal open={Boolean(edit)} onClose={() => setEdit(null)} label="Coupon" width="40rem">{edit && <CouponForm c={edit === "new" ? undefined : edit} done={() => setEdit(null)} />}</Modal>
      <Confirm ask={ask} onClose={() => setAsk(null)} />
    </>
  );
}
function CouponForm({ c, done }: { c?: Coup; done: () => void }) {
  const reload = useReload();
  const f = useForm((d) => api(`/admin/coupons${c ? `/${c._id}` : ""}`, { method: c ? "PUT" : "POST", body: { ...d, value: toNum(d.value), minOrder: toNum(d.minOrder), maxDiscount: toNum(d.maxDiscount), usageLimit: toNum(d.usageLimit), perUser: toNum(d.perUser), expiresAt: d.expiresAt ? `${d.expiresAt}T23:59:59+05:30` : null, active: d.active === "on" } }), () => { say("Coupon saved"); reload(); done(); });
  const e = f.errors;
  return (
    <form className="modal-pad stack" {...f.formProps}><h2>{c?.code ?? "New coupon"}</h2>
      <div className="grid2"><Field label="Code" name="code" defaultValue={c?.code} error={e.code} /><Field label="Type" as="select" name="type" defaultValue={c?.type ?? "percent"}><option value="percent">Percentage</option><option value="flat">Fixed amount (₹)</option></Field></div>
      <Field label="Description" name="description" defaultValue={c?.description} maxLength={120} />
      <div className="grid2"><Field label="Value" name="value" inputMode="numeric" defaultValue={c?.value} error={e.value} /><Field label="Largest discount (₹)" name="maxDiscount" inputMode="numeric" defaultValue={c?.maxDiscount || ""} hint="For percentages. Empty means no limit." /></div>
      <div className="grid2"><Field label="Minimum order (₹)" name="minOrder" inputMode="numeric" defaultValue={c?.minOrder || ""} /><Field label="Last day" name="expiresAt" type="date" defaultValue={c?.expiresAt ? new Date(new Date(c.expiresAt).getTime() + 5.5 * 36e5).toISOString().slice(0, 10) : ""} /></div>
      <div className="grid2"><Field label="Total uses" name="usageLimit" inputMode="numeric" defaultValue={c?.usageLimit || ""} hint="Empty means no limit." /><Field label="Uses per customer" name="perUser" inputMode="numeric" defaultValue={c ? c.perUser || "" : 1} hint="Empty means no limit." /></div>
      <label className="check"><input type="checkbox" name="active" defaultChecked={c?.active ?? true} />Active</label>
      <Err>{f.message}</Err><button className="btn" disabled={f.busy}>SAVE COUPON</button>
    </form>
  );
}

/* ── Reviews ── */
interface Rev { _id: string; author: string; rating: number; title: string; body: string; status: string; featured: boolean; sample?: boolean; verified: boolean; createdAt: string; product: { name: string; slug: string } | null }
function Reviews() {
  const { q, get, put } = useList();
  const { data, error, refetch } = useAdmin<Page<Rev>>(`/reviews?${q}`);
  const act = useAct();
  const [ask, setAsk] = useState<Ask>(null);
  return (
    <>
      <Head title="Reviews"><div className="seg" role="group" aria-label="Status">{[["", "All"], ["pending", "Pending"], ["approved", "Approved"], ["rejected", "Rejected"]].map(([v, l]) => <button type="button" key={v} aria-pressed={get("status") === v} onClick={() => put("status", v)}>{l}</button>)}</div></Head>
      {error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <PageWaitBox /> : data.items.length ? <><ul className="stack">{data.items.map((r) => (
        <li key={r._id} className="box stack" style={{ gap: ".6rem" }}><div className="row between"><div className="row"><Stars value={r.rating} /><Status value={r.status} />{r.sample && <span className="pill">Sample</span>}{r.verified && <span className="pill good">Verified purchase</span>}</div><span className="small muted">{r.author}, {day(r.createdAt)}{r.product && <>, on <Link className="link" to={`/product/${r.product.slug}`}>{r.product.name}</Link></>}</span></div>{r.title && <b>{r.title}</b>}<p>{r.body}</p>
          <div className="row">{r.status !== "approved" && <button type="button" className="btn slim" onClick={() => void act(`/reviews/${r._id}`, "PATCH", { status: "approved" }, "Review approved")}>Approve</button>}{r.status !== "rejected" && <button type="button" className="btn line slim" onClick={() => void act(`/reviews/${r._id}`, "PATCH", { status: "rejected", featured: false }, "Review rejected")}>Reject</button>}{r.status === "approved" && <label className="check"><input type="checkbox" checked={r.featured} onChange={(e) => void act(`/reviews/${r._id}`, "PATCH", { featured: e.target.checked }, e.target.checked ? "Shown on the homepage" : "Taken off the homepage")} />Show on the homepage</label>}<button type="button" className="link" onClick={() => setAsk({ title: "Delete this review?", text: "This cannot be undone.", go: () => act(`/reviews/${r._id}`, "DELETE", undefined, "Review deleted") })}>Delete</button></div></li>
      ))}</ul><Pager {...data} go={(n) => put("page", String(n))} /></> : <p className="adm-empty">No reviews here.</p>}
      <Confirm ask={ask} onClose={() => setAsk(null)} />
    </>
  );
}

/* ── Messages and newsletter ── */
interface Msg { _id: string; name: string; email: string; subject: string; body: string; handled: boolean; createdAt: string }
function Inbox() {
  const { data, error, refetch } = useAdmin<{ messages: Msg[]; subscribers: { _id: string; email: string; createdAt: string }[]; count: number }>("/inbox");
  const act = useAct();
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return <PageWaitBox />;
  return (
    <>
      <Head title="Messages" />
      {data.messages.length ? <ul className="stack">{data.messages.map((m) => <li key={m._id} className="box stack" style={{ gap: ".5rem", opacity: m.handled ? 0.65 : 1 }}><div className="row between"><b>{m.subject}</b><span className="small muted">{m.name}, {m.email}, {day(m.createdAt)}</span></div><p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{m.body}</p><div className="row"><a className="btn slim" href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}>Reply by email</a><button type="button" className="btn line slim" onClick={() => void act(`/inbox/${m._id}`, "PATCH", { handled: !m.handled }, m.handled ? "Reopened" : "Marked as answered")}>{m.handled ? "Reopen" : "Mark as answered"}</button></div></li>)}</ul> : <p className="adm-empty">No messages.</p>}
      <section className="box" style={{ marginTop: "1.5rem" }}><h2>Newsletter</h2><p className="muted">{data.count} {data.count === 1 ? "subscriber" : "subscribers"}</p><ul className="plain">{data.subscribers.map((s) => <li key={s._id}>{s.email}<br /><span className="small muted">{day(s.createdAt)}</span></li>)}</ul></section>
    </>
  );
}
