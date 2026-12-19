import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useId, useRef, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { api, ApiError, inr, type Card, type DetailResponse, type OrderT } from "../lib/api";
import { addToBag, oops, toggleWish, useStore } from "../lib/store";
import { Crest } from "./Logo";

const PATHS: Record<string, string> = {
  search: "M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13ZM15.500 15.500 20 20",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.500 20c.8-3.700 3.800-5.500 7.500-5.500s6.700 1.800 7.500 5.500",
  heart: "M12 20C5 15.300 3.500 11.700 3.500 9A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2c0 2.700-1.500 6.300-8.500 11Z",
  bag: "M5.500 8.500h13l1 11.500h-15l1-11.500ZM8.500 8.500V7a3.500 3.500 0 0 1 7 0v1.500",
  menu: "M3.500 7h17M3.500 12h17M3.500 17h11",
  close: "M6 6l12 12M18 6 6 18",
  left: "M14.500 5.500 8 12l6.500 6.500",
  right: "M9.500 5.500 16 12l-6.500 6.500",
  down: "M5.500 9.500 12 16l6.500-6.500",
  plus: "M12 5v14M5 12h14",
  play: "M8 5.500v13l11-6.500-11-6.500Z",
  cube: "M12 3.500 19.500 8v8L12 20.500 4.500 16V8L12 3.500ZM4.500 8l7.500 4.500L19.500 8M12 12.500v8",
  zoom: "M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13ZM15.500 15.500 20 20M10.500 8v5M8 10.500h5",
  truck: "M3 6.500h11v10H3zM14 10h3.500l3 3.200v3.300H14M7 19a1.800 1.800 0 1 0 0-3.600A1.800 1.800 0 0 0 7 19ZM17 19a1.800 1.800 0 1 0 0-3.600 1.800 1.800 0 0 0 0 3.600Z",
  bell: "M6.500 16.500V11a5.500 5.500 0 0 1 11 0v5.500l1.500 1.500H5l1.500-1.500ZM10.500 20.500h3",
  filter: "M4 7h10M18 7h2M4 17h2M10 17h10M16 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM8 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z",
};
export const Icon = ({ name }: { name: string }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden><path d={PATHS[name]} /></svg>
);

const MARQUISE = "M8 0Q13 8 8 16Q3 8 8 0Z";
/** Ratings are counted in cat's-eyes rather than stars. */
export function Stars({ value, count }: { value: number; count?: number }) {
  const id = useId();
  return (
    <span className="stars">
      <svg viewBox="0 0 80 16" role="img" aria-label={`Rated ${value} out of 5`}>
        <defs><clipPath id={id}><rect width={value * 16} height="16" /></clipPath></defs>
        {[0, 1].map((k) => (
          <g key={k} fill={k ? "#a87b3c" : "none"} stroke="#a87b3c" clipPath={k ? `url(#${id})` : undefined}>
            {[0, 1, 2, 3, 4].map((i) => <path key={i} transform={`translate(${i * 16} 0) scale(1 .94) translate(0 .5)`} d={MARQUISE} />)}
          </g>
        ))}
      </svg>
      {count !== undefined && <span className="muted num">{value.toFixed(1)} ({count})</span>}
    </span>
  );
}

export function Price({ price, mrp, size }: { price: number; mrp?: number; size?: string }) {
  const off = mrp && mrp > price ? Math.round((1 - price / mrp) * 100) : 0;
  return (
    <span className="price" style={size ? { fontSize: size } : undefined}>
      <span>{inr(price)}</span>
      {off > 0 && <><s><span className="sr">Originally </span>{inr(mrp!)}</s><em>{off}% off</em></>}
    </span>
  );
}

export function WishButton({ id, name, className = "" }: { id: string; name: string; className?: string }) {
  const on = useStore((s) => s.wished.includes(id));
  return (
    <button type="button" className={`icon-btn card-wish ${on ? "on" : ""} ${className}`} aria-pressed={on} aria-label={`${on ? "Remove" : "Save"} ${name} ${on ? "from" : "to"} wishlist`} onClick={() => void toggleWish(id)}>
      <Icon name="heart" />
    </button>
  );
}

export function ProductCard({ p, eager }: { p: Card; eager?: boolean }) {
  const media = useRef<HTMLDivElement>(null);
  const set = useStore((s) => s.set);
  const tilt = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !media.current) return;
    const r = media.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    const s = media.current.style;
    s.setProperty("--ry", `${(x - 0.5) * 9}deg`);
    s.setProperty("--rx", `${(0.5 - y) * 7}deg`);
    s.setProperty("--sc", "1.05");
    s.setProperty("--mx", `${x * 100}%`);
    s.setProperty("--my", `${y * 100}%`);
  };
  const rest = () => ["--rx", "--ry", "--sc"].forEach((k) => media.current?.style.removeProperty(k));
  return (
    <article className="card" onPointerMove={tilt} onPointerLeave={rest}>
      <div className="card-media" ref={media}>
        <div className="card-tilt">
          <img src={p.images[0]?.small || p.images[0]?.src} alt={p.images[0]?.alt || p.name} width={520} height={650} loading={eager ? "eager" : "lazy"} decoding="async" />
          {p.images[1] && <img className="alt" src={p.images[1].small || p.images[1].src} alt="" width={520} height={650} loading="lazy" decoding="async" />}
        </div>
        {p.stock === 0 ? <span className="card-tag">Sold out</span> : p.stock <= 3 ? <span className="card-tag">Only {p.stock} left</span> : p.isNew ? <span className="card-tag">New</span> : null}
        <WishButton id={p.id} name={p.name} />
        <div className="card-actions">
          <button type="button" className="qv" onClick={() => set({ quick: p.slug })}>Quick view<span className="sr"> of {p.name}</span></button>
          <button type="button" disabled={!p.stock} onClick={() => (p.sizes.length ? set({ quick: p.slug }) : addToBag(p.id, ""))}>
            {!p.stock ? "Sold out" : p.sizes.length ? "Choose size" : "Add to bag"}<span className="sr">: {p.name}</span>
          </button>
        </div>
      </div>
      <div className="card-body">
        <h3 className="card-name"><Link to={`/product/${p.slug}`}>{p.name}</Link></h3>
        <p className="card-meta">{p.purity}</p>
        <Price price={p.price} mrp={p.mrp} />
        {p.reviewCount > 0 && <Stars value={p.rating} count={p.reviewCount} />}
      </div>
    </article>
  );
}

export const CardSkeletons = ({ n = 4 }: { n?: number }) => (
  <>{Array.from({ length: n }, (_, i) => <div key={i} className="card" aria-hidden><div className="card-media skeleton" /><div className="card-body"><div className="skeleton" style={{ height: "1.2rem", width: "70%" }} /><div className="skeleton" style={{ height: "1rem", width: "40%" }} /></div></div>)}</>
);

/* Overlay behaviour shared by drawers and modals: focus moves in, is kept in, and returns. */
let locks = 0;
function useOverlay(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const fn = useRef(close);
  fn.current = close;
  useEffect(() => {
    if (!open) return;
    const back = document.activeElement as HTMLElement | null;
    locks++;
    document.documentElement.style.overflow = "hidden";
    const focusables = () => [...(ref.current?.querySelectorAll<HTMLElement>("a[href],button:not(:disabled),input,select,textarea,[tabindex='0']") ?? [])].filter((e) => e.offsetParent !== null);
    const t = setTimeout(() => (ref.current?.querySelector<HTMLElement>("[data-autofocus]") ?? focusables()[0])?.focus({ preventScroll: true }), 60);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") fn.current();
      if (e.key !== "Tab") return;
      const f = focusables();
      if (!f.length) return;
      const edge = e.shiftKey ? f[0] : f[f.length - 1];
      if (document.activeElement === edge || !ref.current?.contains(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? f[f.length - 1] : f[0]).focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", key);
      if (--locks === 0) document.documentElement.style.overflow = "";
      back?.focus?.({ preventScroll: true });
    };
  }, [open]);
  return ref;
}
export function Drawer({ open, onClose, title, children, foot, side = "right" }: { open: boolean; onClose: () => void; title: string; children: ReactNode; foot?: ReactNode; side?: "right" | "left" }) {
  const ref = useOverlay(open, onClose);
  const x = side === "right" ? "100%" : "-100%";
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div ref={ref} className="drawer" style={side === "left" ? { inset: "0 auto 0 0" } : undefined} role="dialog" aria-modal aria-label={title} initial={{ x }} animate={{ x: 0 }} exit={{ x }} transition={{ duration: 0.5, ease: [0.22, 0.8, 0.24, 1] }}>
            <div className="drawer-head"><h2>{title}</h2><button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><Icon name="close" /></button></div>
            <div className="drawer-body">{children}</div>
            {foot && <div className="drawer-foot">{foot}</div>}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
export function Modal({ open, onClose, label, width, children }: { open: boolean; onClose: () => void; label: string; width?: string; children: ReactNode }) {
  const ref = useOverlay(open, onClose);
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div ref={ref} className="modal" style={{ "--w": width } as React.CSSProperties} role="dialog" aria-modal aria-label={label} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} transition={{ duration: 0.4, ease: [0.22, 0.8, 0.24, 1] }}>
            <button type="button" className="icon-btn modal-x" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/* Forms: one hook handles submitting, field errors and double clicks. */
export function useForm<R>(send: (data: Record<string, any>, form: HTMLFormElement) => Promise<R>, done?: (r: R, form: HTMLFormElement) => void) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    setBusy(true);
    setErrors({});
    setMessage("");
    try {
      const r = await send(Object.fromEntries(new FormData(form)), form);
      done?.(r, form);
    } catch (err) {
      const fields = err instanceof ApiError ? err.fields : {};
      setErrors(fields);
      setMessage(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      (form.elements.namedItem(Object.keys(fields)[0] ?? "") as HTMLElement | null)?.focus?.();
    } finally {
      setBusy(false);
    }
  };
  return { errors, message, busy, setMessage, formProps: { onSubmit, noValidate: true } };
}
export function Field({ label, error, hint, as = "input", children, ...rest }: { label: string; error?: string; hint?: string; as?: "input" | "select" | "textarea"; children?: ReactNode } & Omit<ComponentProps<"input">, "children">) {
  const id = useId();
  const Tag = as as "input";
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Tag id={id} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-d` : undefined} {...rest}>{children as any}</Tag>
      {(error || hint) && <span id={`${id}-d`} className={error ? "err" : "small muted"}>{error || hint}</span>}
    </div>
  );
}
export const Err = ({ children }: { children?: ReactNode }) => (children ? <p className="err" role="alert">{children}</p> : null);

export function Qty({ value, onChange, max = 10, min = 1, label }: { value: number; onChange: (n: number) => void; max?: number; min?: number; label: string }) {
  return (
    <span className="qty" role="group" aria-label={`Quantity of ${label}`}>
      <button type="button" aria-label="One fewer" disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
      <span aria-live="polite">{value}</span>
      <button type="button" aria-label="One more" disabled={value >= Math.min(10, max)} onClick={() => onChange(value + 1)}>+</button>
    </span>
  );
}

export function Empty({ title, text, to, cta, as: H = "h2" }: { title: string; text: string; to?: string; cta?: string; as?: "h1" | "h2" }) {
  return (
    <div className="empty">
      <Crest />
      <H>{title}</H>
      <p>{text}</p>
      {to && <Link className="btn" to={to}>{cta}</Link>}
    </div>
  );
}
export function Failed({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="empty" role="alert">
      <Crest />
      <h2>This did not load</h2>
      <p>{error instanceof Error ? error.message : "Please try again."}</p>
      <button type="button" className="btn" onClick={retry}>Try again</button>
    </div>
  );
}

/** Page metadata. React lifts these tags into the document head. */
export function Meta({ title, description, image, noindex }: { title: string; description?: string; image?: string; noindex?: boolean }) {
  useEffect(() => {
    document.title = title.includes("Rajani Jewels") ? title : `${title} | Rajani Jewels`;
    const put = (sel: string, v?: string) => v && document.querySelector(sel)?.setAttribute("content", v);
    put('meta[name="description"]', description);
    put('meta[property="og:title"]', title);
    put('meta[property="og:description"]', description);
    put('meta[property="og:image"]', image && new URL(image, location.origin).href);
  }, [title, description, image]);
  return noindex ? <meta name="robots" content="noindex" /> : null;
}

export function SizePicker({ sizes, value, onChange, category }: { sizes: string[]; value: string; onChange: (s: string) => void; category: string }) {
  if (!sizes.length) return null;
  return (
    <fieldset className="sizes">
      <legend>{category === "bangles" ? "Bangle size (inches)" : category === "rings" ? "Ring size (Indian)" : "Length"}{value && <b> {value}</b>}</legend>
      <div className="row">
        {sizes.map((s) => (
          <label key={s} className={s === value ? "on" : ""}><input type="radio" className="sr" name={`size-${category}`} value={s} checked={s === value} onChange={() => onChange(s)} />{s}</label>
        ))}
      </div>
    </fieldset>
  );
}

export function QuickView() {
  const { quick, set } = useStore();
  const [size, setSize] = useState("");
  const [nudge, setNudge] = useState(false);
  const { data, error } = useQuery({ queryKey: ["product", quick], queryFn: () => api<DetailResponse>(`/products/${quick}`), enabled: Boolean(quick) });
  const close = () => set({ quick: null });
  useEffect(() => { setSize(""); setNudge(false); }, [quick]);
  useEffect(() => { if (error) { oops(error); close(); } }, [error]);
  const p = data?.product;
  return (
    <Modal open={Boolean(quick)} onClose={close} label="Quick view" width="58rem">
      <div className="quick">
        <div className="quick-img">{p ? <img src={p.images[0]?.src} alt={p.images[0]?.alt || p.name} width={1000} height={1250} /> : <div className="skeleton" />}</div>
        <div className="quick-body stack">
          {p ? (
            <>
              <h2>{p.name}</h2>
              <Price price={p.price} mrp={p.mrp} size="1.25rem" />
              <p>{p.blurb}</p>
              <p className="muted">{p.purity}. {p.stoneDetail}.</p>
              <SizePicker sizes={p.sizes} value={size} onChange={(s) => { setSize(s); setNudge(false); }} category={p.category} />
              {nudge && <Err>Choose a size first.</Err>}
              <button type="button" className="btn wide" disabled={!p.stock} onClick={() => (p.sizes.length && !size ? setNudge(true) : addToBag(p.id, size))}>{p.stock ? "ADD TO BAG" : "SOLD OUT"}</button>
              <Link className="link" to={`/product/${p.slug}`} onClick={close} style={{ justifySelf: "start" }}>See all details</Link>
            </>
          ) : <div className="skeleton" style={{ height: "16rem" }} />}
        </div>
      </div>
    </Modal>
  );
}

export const STATUS: Record<string, [string, "" | "good" | "warn" | "bad"]> = {
  pending_payment: ["Awaiting payment", "warn"], confirmed: ["Confirmed", "good"], quality_check: ["Being inspected", "good"], shipped: ["On its way", "good"], out_for_delivery: ["Out for delivery", "good"],
  delivered: ["Delivered", "good"], cancelled: ["Cancelled", "bad"], returned: ["Returned", "warn"], pending: ["Pending", "warn"], paid: ["Paid", "good"], failed: ["Not paid", "bad"], refund_due: ["Refund due", "warn"], refunded: ["Refunded", ""],
  approved: ["Approved", "good"], rejected: ["Rejected", "bad"],
};
export const Status = ({ value }: { value: string }) => <span className={`pill ${STATUS[value]?.[1] ?? ""}`}>{STATUS[value]?.[0] ?? value}</span>;

const STEPS = ["confirmed", "quality_check", "shipped", "out_for_delivery", "delivered"];
export function Tracker({ order }: { order: Pick<OrderT, "status" | "history" | "carrier" | "trackingNumber"> }) {
  if (!STEPS.includes(order.status)) return <p><Status value={order.status} /> <span className="muted">{order.history.at(-1)?.note}</span></p>;
  const at = STEPS.indexOf(order.status);
  return (
    <div className="stack">
      <ol className="tracker" style={{ "--p": at / (STEPS.length - 1) } as React.CSSProperties}>
        {STEPS.map((s, i) => {
          const h = order.history.find((x) => x.status === s);
          return (
            <li key={s} className={i <= at ? "done" : ""} aria-current={i === at ? "step" : undefined}>
              <i /><b>{STATUS[s][0]}</b>{h && <span className="small muted">{new Date(h.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>}
            </li>
          );
        })}
      </ol>
      {order.trackingNumber && <p>{order.carrier}, tracking number <b>{order.trackingNumber}</b></p>}
    </div>
  );
}

export const PageWaitBox = () => <div className="page-wait" role="status" aria-label="Loading"><Crest className="pulse" /></div>;
