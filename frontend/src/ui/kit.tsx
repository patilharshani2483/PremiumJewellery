import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ChevronDown, Heart, LockKeyhole, Menu, Minus, Pause, Play, Plus, Rotate3d, RotateCcw, Search, ShoppingBag, SlidersHorizontal, Truck, Undo2, User, X, Gem, House, LayoutGrid } from "lucide-react";
import { useEffect, useId, useRef, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { api, ApiError, inr, type Card, type DetailResponse, type OrderT } from "../lib/api";
import { addToBag, oops, toggleWish, useStore } from "../lib/store";
import { isWhole, lightFilm } from "../config";
import { askFor } from "../lib/enquire";
import { Crest } from "./Logo";
import { useMedia } from "./media";
import { Turning } from "./Turning";

const ICONS = {
  search: Search, home: House, grid: LayoutGrid, spark: Gem, user: User, heart: Heart, bag: ShoppingBag, menu: Menu, close: X, left: ArrowLeft, right: ArrowRight, down: ChevronDown, plus: Plus, minus: Minus,
  play: Play, pause: Pause, cube: Rotate3d, replay: RotateCcw, lock: LockKeyhole, truck: Truck, return: Undo2, filter: SlidersHorizontal,
};
/** One icon family (Lucide), one size, one line weight. */
export const Icon = ({ name }: { name: keyof typeof ICONS }) => { const I = ICONS[name]; return <I className="icon" strokeWidth={1.25} aria-hidden />; };

const MARQUISE = "M8 0Q13 8 8 16Q3 8 8 0Z";
/** Ratings are counted in cat's-eyes rather than stars. */
export function Stars({ value, count }: { value: number; count?: number }) {
  const id = useId();
  return (
    <span className="stars">
      <svg viewBox="0 0 80 16" role="img" aria-label={`Rated ${value} out of 5`}>
        <defs><clipPath id={id}><rect width={value * 16} height="16" /></clipPath></defs>
        {[0, 1].map((k) => (
          <g key={k} fill={k ? "currentColor" : "none"} stroke="currentColor" clipPath={k ? `url(#${id})` : undefined}>
            {[0, 1, 2, 3, 4].map((i) => <path key={i} transform={`translate(${i * 16} 0) scale(1 .94) translate(0 .5)`} d={MARQUISE} />)}
          </g>
        ))}
      </svg>
      {count !== undefined && <span className="muted num">{value.toFixed(1)} ({count})</span>}
    </span>
  );
}

export function Price({ price, mrp, size }: { price: number; mrp?: number; size?: string }) {
  if (!price) return <span className="price" style={size ? { fontSize: `calc(${size} * 0.82)` } : undefined}><span className="ask">Price on request</span></span>;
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

/**
 * `lead` marks the piece a catalogue spread gives its double page to. `turning` keeps the piece turning while it is on screen;
 * any other card turns while a mouse rests on it. `label` is the style it is known by.
 */
export function ProductCard({ p, eager, lead, turning, label }: { p: Card; eager?: boolean; lead?: boolean; turning?: boolean; label?: string }) {
  const set = useStore((s) => s.set);
  const mouse = useMedia("(hover: hover) and (pointer: fine)");
  const [over, setOver] = useState(false);
  const [a, b] = p.images;
  const photo = (i: typeof a) => isWhole(i.src) && i.small ? { src: i.small } : ({ src: i.small || i.src, srcSet: i.small ? `${i.small} 520w, ${i.src} 1000w` : undefined, sizes: lead ? "(max-width: 999px) 50vw, 48vw" : "(max-width: 700px) 50vw, 25vw" });
  return (
    <article className={`card ${turning ? "turns" : ""}`} onPointerEnter={() => mouse && setOver(true)} onPointerLeave={() => setOver(false)}>
      <div className="card-media" data-tilt>
        {a && <img {...photo(a)} alt={a.alt || p.name} width={520} height={650} loading={eager ? "eager" : "lazy"} decoding="async" />}
        {b && <img {...photo(b)} className="alt" alt="" width={520} height={650} loading="lazy" decoding="async" />}
        {p.video && (turning || over) && <Turning src={lightFilm(p.video)} />}
        {!p.price ? p.isNew && <span className="card-tag">New</span> : p.stock === 0 ? <span className="card-tag">Sold out</span> : p.stock <= 3 ? <span className="card-tag">Only {p.stock} left</span> : p.isNew ? <span className="card-tag">New</span> : null}
        <WishButton id={p.id} name={p.name} />
        <div className="card-actions">
          <button type="button" className="qv" onClick={() => set({ quick: p.slug })}>Quick view<span className="sr"> of {p.name}</span></button>
          {!p.price ? <a href={askFor(p)} target="_blank" rel="noreferrer">Enquire<span className="sr"> about {p.name} on WhatsApp</span></a> : <button type="button" disabled={!p.stock} onClick={() => (p.sizes.length ? set({ quick: p.slug }) : addToBag(p.id, ""))}>
            {!p.stock ? "Sold out" : p.sizes.length ? "Choose size" : "Add to bag"}<span className="sr">: {p.name}</span>
          </button>}
        </div>
      </div>
      <div className="card-body">
        {label && label !== p.name && <p className="card-style">{label}</p>}
        <h3 className="card-name"><Link to={`/product/${p.slug}`}>{p.name}</Link></h3>
        <Price price={p.price} mrp={p.mrp} />
        <p className="card-meta">{p.purity}{!p.price && p.sku && `, ${p.sku}`}</p>
        {turning && p.reviewCount > 0 && <Stars value={p.rating} count={p.reviewCount} />}
        {lead && p.blurb !== p.name && <p className="card-blurb">{p.blurb}</p>}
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
      <button type="button" aria-label="One fewer" disabled={value <= min} onClick={() => onChange(value - 1)}><Icon name="minus" /></button>
      <span aria-live="polite">{value}</span>
      <button type="button" aria-label="One more" disabled={value >= Math.min(10, max)} onClick={() => onChange(value + 1)}><Icon name="plus" /></button>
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
      <legend>{sizes[0].startsWith("2.") ? "Bangle size (inches)" : ["rings", "rings-nose", "mens"].includes(category) ? "Ring size (Indian)" : "Length"}{value && <b> {value}</b>}</legend>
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
        <div className="quick-img">{p ? <img src={isWhole(p.images[0]?.src) ? p.images[0].small : p.images[0]?.src} alt={p.images[0]?.alt || p.name} width={1000} height={1250} /> : <div className="skeleton" />}</div>
        <div className="quick-body stack">
          {p ? (
            <>
              <h2>{p.name}</h2>
              <Price price={p.price} mrp={p.mrp} size="1.25rem" />
              {p.blurb !== p.name && <p>{p.blurb}</p>}
              <p className="muted">{[p.purity, p.stoneDetail, !p.price && p.sku].filter(Boolean).join(". ")}.</p>
              <SizePicker sizes={p.sizes} value={size} onChange={(s) => { setSize(s); setNudge(false); }} category={p.category} />
              {nudge && <Err>Choose a size first.</Err>}
              {!p.price ? <a className="btn wide" href={askFor(p, size)} target="_blank" rel="noreferrer">Enquire on WhatsApp</a> : <button type="button" className="btn wide" disabled={!p.stock} onClick={() => (p.sizes.length && !size ? setNudge(true) : addToBag(p.id, size))}>{p.stock ? "Add to bag" : "Sold out"}</button>}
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
