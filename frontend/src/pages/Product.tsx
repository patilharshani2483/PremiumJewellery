import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { isWhole } from "../config";
import { policy } from "../content";
import { askFor } from "../lib/enquire";
import { api, ApiError, day, titled, type Card, type Detail, type DetailResponse } from "../lib/api";
import { addToBag, useSite, useStore } from "../lib/store";
import { Err, Failed, Field, Icon, Meta, Modal, PageWaitBox, Price, ProductCard, Qty, SizePicker, Stars, useForm, WishButton } from "../ui/kit";
import { NotFound } from "./NotFound";

const Viewer = lazy(() => import("../three/Scenes").then((m) => ({ default: m.Viewer })));
type View = number | "film" | "3d";

function Gallery({ p }: { p: Detail }) {
  const [view, setView] = useState<View>(0);
  const [big, setBig] = useState(false);
  const [zoom, setZoom] = useState(false);
  const main = useRef<HTMLDivElement>(null);
  useEffect(() => { setView(0); setZoom(false); }, [p.id]);
  const img = typeof view === "number" ? p.images[view] : null;
  const move = (e: React.PointerEvent) => {
    const r = main.current!.getBoundingClientRect();
    main.current!.style.setProperty("--zx", `${((e.clientX - r.left) / r.width) * 100}%`);
    main.current!.style.setProperty("--zy", `${((e.clientY - r.top) / r.height) * 100}%`);
  };
  const step = (d: number) => setView((v) => ((typeof v === "number" ? v : 0) + d + p.images.length) % p.images.length);
  return (
    <div className="pg">
      <div className="pg-thumbs" role="group" aria-label="Views">
        {p.images.map((m, i) => <button type="button" key={m.src} aria-pressed={view === i} aria-label={`Photo ${i + 1}`} onClick={() => setView(i)}><img src={m.small || m.src} alt="" width={84} height={105} /></button>)}
        {p.design && <button type="button" className="pg-alt" aria-pressed={view === "3d"} onClick={() => setView("3d")}><Icon name="cube" />3D</button>}
        {p.video && <button type="button" className="pg-alt" aria-pressed={view === "film"} onClick={() => setView("film")}><Icon name="play" />Film</button>}
      </div>
      <div ref={main} className={`pg-main ${zoom && img ? "zoomed" : ""}`} onPointerMove={(e) => e.pointerType === "mouse" && move(e)} onPointerEnter={(e) => e.pointerType === "mouse" && setZoom(true)} onPointerLeave={() => setZoom(false)}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={String(view)} className="pg-view" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
            {img && <button type="button" className={`pg-img ${isWhole(img.src) ? "whole" : ""}`} style={isWhole(img.src) ? { backgroundImage: `linear-gradient(rgb(11 10 9 / 0.6), rgb(11 10 9 / 0.6)), url(${img.small})` } : undefined} onClick={() => setBig(true)} aria-label="Open larger photo"><img src={img.src} alt={img.alt || p.name} width={1000} height={1250} fetchPriority="high" /></button>}
            {view === "film" && <video className={p.video.startsWith("/films/") ? "whole" : ""} src={p.video} poster={p.images[1]?.src} autoPlay muted loop playsInline controls aria-label={`${p.name} turning through a full circle`} />}
            {view === "3d" && p.design && <div className="pg-3d"><Suspense fallback={<PageWaitBox />}><Viewer design={p.design} zoom label={p.name} fallback={<img src={p.images[0].src} alt={p.name} />} /></Suspense><p>Drag to turn. Scroll or pinch to zoom.</p></div>}
          </motion.div>
        </AnimatePresence>
        <WishButton id={p.id} name={p.name} />
      </div>
      <Modal open={big} onClose={() => setBig(false)} label={`${p.name} photos`} width="52rem">
        {img && <div className="pg-big"><img src={img.src} alt={img.alt || p.name} />{p.images.length > 1 && <div className="row between"><button type="button" className="btn line slim" onClick={() => step(-1)}>Previous</button><span className="num">{(view as number) + 1} of {p.images.length}</span><button type="button" className="btn line slim" onClick={() => step(1)}>Next</button></div>}</div>}
      </Modal>
    </div>
  );
}

function Pincode() {
  const [ok, setOk] = useState<{ good: boolean; text: string } | null>(null);
  const f = useForm(async (d) => {
    const pin = String(d.pin).trim();
    if (!/^[1-9]\d{5}$/.test(pin)) throw new ApiError(422, "Enter a valid 6-digit pincode.", { pin: "Enter a valid 6-digit pincode." });
    return api<{ serviceable: boolean; region?: string; by?: string }>(`/delivery/${pin}`);
  }, (r) => setOk(r.serviceable ? { good: true, text: `Delivers to ${r.region} by ${day(r.by!, false)}` } : { good: false, text: "We do not deliver to this pincode yet." }));
  return (
    <form className="pin" {...f.formProps} onInput={() => setOk(null)}>
      <Icon name="truck" />
      <input className="input" name="pin" inputMode="numeric" maxLength={6} placeholder="Delivery pincode" aria-label="Delivery pincode" autoComplete="postal-code" aria-invalid={f.errors.pin ? true : undefined} />
      <button className="btn line slim" disabled={f.busy}>Check</button>
      <div className="pin-out" aria-live="polite">{f.message && <p className="err">{f.message}</p>}{ok && <p style={{ color: ok.good ? "var(--color-gold-light)" : "var(--color-error)" }}>{ok.text}</p>}</div>
    </form>
  );
}

function Reviews({ d }: { d: DetailResponse }) {
  const user = useStore((s) => s.user);
  const { pathname } = useLocation();
  const [stars, setStars] = useState(0);
  const [thanks, setThanks] = useState("");
  const [writing, setWriting] = useState(false);
  const total = d.ratings.reduce((a, b) => a + b, 0);
  const f = useForm((v) => api<{ message: string }>(`/products/${d.product.slug}/reviews`, { body: { rating: stars, title: v.title, body: v.body } }), (r) => { setThanks(r.message); setWriting(false); });
  return (
    <section className="wrap reviews" id="reviews">
      <div className="stack">
        <h2>What people say</h2>
        {total > 0 ? <><Stars value={d.product.rating} count={total} /><ul className="bars">{d.ratings.map((n, i) => <li key={i}><span className="num">{5 - i}</span><i style={{ "--v": total ? n / total : 0 } as React.CSSProperties} /><span className="num muted">{n}</span></li>)}</ul></> : <p className="muted">No reviews yet. If you own this piece, yours would be the first.</p>}
        {thanks ? <p role="status">{thanks}</p> : user ? !writing && <button type="button" className="btn line" style={{ justifySelf: "start" }} onClick={() => setWriting(true)}>Write a review</button> : <Link className="link" style={{ justifySelf: "start" }} to={`/login?next=${encodeURIComponent(pathname)}`}>Sign in to write a review</Link>}
        {writing && (
          <form className="stack" {...f.formProps}>
            <fieldset className="rate"><legend>Your rating</legend>{[1, 2, 3, 4, 5].map((n) => <label key={n} className={n <= stars ? "on" : ""}><input className="sr" type="radio" name="stars" onChange={() => setStars(n)} checked={stars === n} aria-label={`${n} out of 5`} /><svg viewBox="0 0 16 16"><path d="M8 0Q13 8 8 16Q3 8 8 0Z" /></svg></label>)}</fieldset>
            {f.errors.rating && <p className="err">{f.errors.rating}</p>}
            <Field label="Headline (optional)" name="title" maxLength={80} />
            <Field label="Your review" as="textarea" name="body" error={f.errors.body} />
            {!Object.keys(f.errors).length && <Err>{f.message}</Err>}
            <button className="btn" disabled={f.busy}>Send review</button>
          </form>
        )}
      </div>
      <ul className="review-list">
        {d.reviews.map((r) => <li key={r.id}><Stars value={r.rating} />{r.title && <h3>{r.title}</h3>}<p>{r.body}</p><p className="small muted">{r.author}{r.city && `, ${r.city}`}. {day(r.at)} {r.verified && <span className="pill good">Verified purchase</span>}{r.sample && <span className="pill">Sample review</span>}</p></li>)}
      </ul>
    </section>
  );
}

function Recent({ skip }: { skip: string }) {
  const recent = useStore((s) => s.recent).filter((id) => id !== skip).slice(0, 4);
  const { data } = useQuery({ queryKey: ["recent", recent], queryFn: () => api<{ items: Card[] }>("/wishlist/cards", { body: { ids: recent } }), enabled: recent.length > 1 });
  if (recent.length < 2 || !data?.items.length) return null;
  return <section className="wrap page-end"><h2 className="h2">You looked at</h2><div className="grid-products four">{recent.flatMap((id) => data.items.find((p) => p.id === id) ?? []).map((p) => <ProductCard key={p.id} p={p} />)}</div></section>;
}

export default function Product() {
  const { slug } = useParams();
  const nav = useNavigate();
  const { data: site } = useSite();
  const { data, error, refetch } = useQuery({ queryKey: ["product", slug], queryFn: () => api<DetailResponse>(`/products/${slug}`) });
  const [size, setSize] = useState("");
  const [qty, setQty] = useState(1);
  const [need, setNeed] = useState(false);
  const buyRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  const p = data?.product;

  useEffect(() => {
    setSize(""); setQty(1); setNeed(false);
    if (!p) return;
    const s = useStore.getState();
    s.set({ recent: [p.id, ...s.recent.filter((x) => x !== p.id)].slice(0, 8) });
  }, [p?.id]);
  useEffect(() => {
    if (!buyRef.current) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(buyRef.current);
    return () => io.disconnect();
  }, [p?.id]);

  if (error instanceof ApiError && error.status === 404) return <NotFound />;
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data || !p) return <div className="wrap pd"><div className="skeleton" style={{ aspectRatio: "4/4.6" }} /><div className="stack"><div className="skeleton" style={{ height: "4rem" }} /><div className="skeleton" style={{ height: "14rem" }} /></div></div>;

  const buy = (now: boolean) => {
    if (p.sizes.length && !size) {
      setNeed(true);
      document.querySelector(".sizes")?.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    addToBag(p.id, size, qty, !now);
    if (now) nav("/checkout");
  };
  const category = site?.categories.find((c) => c.slug === p.category)?.name ?? titled(p.category);
  const specs: [string, string][] = p.specs.length || p.typeName ? [["Type", p.typeName], ...p.specs.map((x): [string, string] => [x.label, x.value]), ["Approx. weight", p.weight ? `${p.weight} g` : ""], ["Measurements", p.dimensions], ["Product code", p.sku]] : [["Metal", p.purity], ["Stone", p.stoneDetail || p.stone], ["Approx. weight", p.weight ? `${p.weight} g` : ""], ["Measurements", p.dimensions], ["Collection", p.collectionName], ["Good for", p.occasions.map(titled).join(", ")], ["SKU", p.sku]];
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.sku, description: `${p.blurb} ${p.description}`, image: p.images.map((i) => new URL(i.src, location.origin).href), brand: { "@type": "Brand", name: "Rajani Jewels" }, material: p.purity,
    ...(p.price > 0 && { offers: { "@type": "Offer", priceCurrency: "INR", price: p.price, availability: `https://schema.org/${p.stock ? "InStock" : "OutOfStock"}`, url: location.origin + location.pathname } }),
  };
  return (
    <>
      <Meta title={p.name} description={p.price ? `${p.blurb} ${p.purity}. ${p.stoneDetail}.` : p.description} image={p.images[0]?.src} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <nav className="wrap crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><Link to={`/shop/${p.category}`}>{category}</Link><span aria-current="page">{p.name}</span></nav>
      <div className="wrap pd">
        <Gallery p={p} />
        <div className="pd-info stack">
          {p.collectionName && <Link className="pd-col" to={`/collections/${p.collection}`}>{p.collectionName}</Link>}
          <h1>{p.name}</h1>
          {p.blurb !== p.name && <p className="pd-blurb">{p.blurb}</p>}
          <div><Price price={p.price} mrp={p.mrp} size="1.65rem" />{p.price > 0 ? <p className="small muted">Includes GST</p> : <p className="small muted">Our team will share the price, weight and delivery details.</p>}</div>
          {p.reviewCount > 0 && <a href="#reviews" style={{ justifySelf: "start" }}><Stars value={p.rating} count={p.reviewCount} /></a>}
          <SizePicker sizes={p.sizes} value={size} onChange={(s) => { setSize(s); setNeed(false); }} category={p.category} />
          {p.sizes.length > 0 && <Link className="link small" to="/help#sizes" style={{ justifySelf: "start" }}>How to find your size</Link>}
          {need && <Err>Choose a size first.</Err>}
          {p.price > 0 && <div className="row"><Qty value={qty} onChange={setQty} max={p.stock || 1} label={p.name} /><span className="small">{p.stock === 0 ? "Sold out for now" : p.stock <= 5 ? `Only ${p.stock} left` : "In stock"}</span></div>}
          <div className="pd-buy" ref={buyRef}>{!p.price ? <><Link className="btn line" to={`/contact?subject=${encodeURIComponent(`Enquiry: ${p.name} (${p.sku})`)}`}>Send a message</Link><a className="btn" href={askFor(p, size)} target="_blank" rel="noreferrer">Enquire on WhatsApp</a></> : <><button type="button" className="btn line" disabled={!p.stock} onClick={() => buy(false)}>Add to bag</button><button type="button" className="btn" disabled={!p.stock} onClick={() => buy(true)}>Buy now</button></>}</div>
          <Pincode />
          <p className="pd-story">{p.description}</p>
          <div className="pd-more">
            <details open><summary>Specifications<Icon name="plus" /></summary><dl>{specs.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></details>
            <details><summary>Delivery and returns<Icon name="plus" /></summary><p>Free delivery on all products across India, usually in 5–10 working days. {policy("refund-returns").sections[0].list!.slice(0, 2).join(". ")}. <Link className="link" to="/help#returns">How returns work</Link></p></details>
            <details><summary>Looking after it<Icon name="plus" /></summary><p>{p.stone === "Pearl" ? "Put pearls on last, after perfume. Wipe with a soft cloth and store them flat, away from harder stones." : "Keep it in its pouch, away from perfume and chlorine. Clean with warm water, a drop of mild soap and a soft brush."} <Link className="link" to="/help#care">Care guide</Link></p></details>
          </div>
        </div>
      </div>
      <Reviews d={data} />
      {data.related.length > 0 && <section className="wrap page-end"><h2 className="h2">Sits well with</h2><div className="grid-products four">{data.related.slice(0, 4).map((r) => <ProductCard key={r.id} p={r} />)}</div></section>}
      <Recent skip={p.id} />
      <div className={`sticky-buy ${stuck && (p.stock || !p.price) ? "in" : ""}`} inert={!stuck}><img src={p.images[0]?.small} alt="" /><span><b>{p.name}</b><Price price={p.price} /></span>{!p.price ? <a className="btn slim" href={askFor(p, size)} target="_blank" rel="noreferrer">Enquire</a> : <button type="button" className="btn slim" onClick={() => buy(false)}>Add to bag</button>}</div>
    </>
  );
}
