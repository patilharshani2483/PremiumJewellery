import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { inr, type Card } from "../lib/api";
import { addToBag, useSite, useStore } from "../lib/store";
import { CardSkeletons, Icon, Price, ProductCard, Stars, WishButton } from "../ui/kit";
import { Crest } from "../ui/Logo";
import type { Design, Metal, Stone } from "../three/jewels";
import type { Cut as CutName } from "../three/gems";
import { calm, Cut, Film, gsap, list, photo, Rosette, tilt, useNear, useScene, Words } from "./parts";

const HeroStage = lazy(() => import("../three/Scenes").then((m) => ({ default: m.HeroStage })));
const Viewer = lazy(() => import("../three/Scenes").then((m) => ({ default: m.Viewer })));

/* 1 ─ Hero */
const PIECES: { slug: string; name: string; note: string; price: number; design: Design }[] = [
  { slug: "aria-solitaire-ring", name: "Aria Solitaire", note: "0.70 ct in 18K gold", price: 68500, design: { form: "solitaire", metal: "yellow", stone: "diamond", cut: "round" } },
  { slug: "cats-eye-signet-ring", name: "Cat's Eye Signet", note: "Ruby and diamonds", price: 61500, design: { form: "cat-ring", metal: "yellow", stone: "ruby", cut: "marquise", accent: "diamond" } },
  { slug: "noor-jhumka", name: "Noor Jhumka", note: "Rubies and pearls in 22K", price: 126500, design: { form: "jhumka", metal: "yellow", stone: "ruby", cut: "round", accent: "diamond" } },
];
export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const [i, setI] = useState(0);
  const [live, setLive] = useState(false);
  const { data } = useQuery({ queryKey: ["hero-prices"], queryFn: list("limit=48"), staleTime: 60000 });
  const priceOf = (slug: string, fallback: number) => data?.items.find((p) => p.slug === slug)?.price ?? fallback;
  const piece = PIECES[i];
  useScene(ref, (q) => {
    const first = document.querySelector(".loader");
    gsap.timeline({ delay: first ? 1.9 : 0.15 })
      .from(q(".hero h1 .wi, h1 .wi"), { yPercent: 115, rotate: 4, duration: 1.25, stagger: 0.09, ease: "power4.out" })
      .from(q(".hero-sub, .hero-cta"), { y: 24, autoAlpha: 0, duration: 0.9, stagger: 0.12, ease: "power3.out" }, "-=0.75")
      .from(q(".hero-glass"), { x: 40, autoAlpha: 0, duration: 1, ease: "power3.out" }, "-=0.7")
      .from(q(".hero-photo"), { autoAlpha: 0, scale: 1.12, duration: 2.2, ease: "power2.out" }, 0);
    gsap.to(q(".hero-copy"), { yPercent: -26, autoAlpha: 0, ease: "none", scrollTrigger: { trigger: ref.current, start: "top top", end: "70% top", scrub: true } });
    gsap.to(q(".hero-photo img"), { yPercent: 12, ease: "none", scrollTrigger: { trigger: ref.current, start: "top top", end: "bottom top", scrub: true } });
  });
  return (
    <>
    <section className="hero" ref={ref}>
      <div className="hero-silk" aria-hidden />
      <div className="hero-rays" aria-hidden />
      <Rosette className="hero-rosette" />
      <div className="hero-photo" aria-hidden><img src={photo("chain-black")} srcSet={`${photo("chain-black", true)} 800w, ${photo("chain-black")} 1800w`} sizes="(max-width: 900px) 100vw, 50vw" alt="" fetchPriority="high" /></div>
      <div className="hero-glow" aria-hidden />
      {!live && <img className="hero-wait" src={`/products/${piece.slug}/cut.webp`} alt="" />}
      <div className={`hero-canvas ${live ? "live" : ""}`}>
        <Suspense fallback={null}><HeroStage design={piece.design} onReady={() => setLive(true)} fallback={<img className="hero-fallback" src={`/products/${piece.slug}/1.webp`} alt={piece.name} />} /></Suspense>
      </div>
      <div className="hero-orbits" aria-hidden><svg viewBox="0 0 600 600"><ellipse cx="300" cy="300" rx="290" ry="92" /><ellipse cx="300" cy="300" rx="262" ry="70" /></svg></div>
      <div className="hero-glints" aria-hidden>{[0, 1, 2, 3, 4, 5].map((k) => <i key={k} />)}</div>
      <div className="wrap hero-in">
        <div className="hero-copy">
          <h1 aria-label="Elegance That Speaks Without Words"><span aria-hidden><Words>Elegance That Speaks</Words><em><Words>Without Words</Words></em></span></h1>
          <p className="hero-sub">Discover the beauty of jewellery crafted to celebrate your individuality.</p>
          <div className="row hero-cta">
            <Link className="btn gold" to="/collections">EXPLORE COLLECTION</Link>
            <Link className="btn glass" to="/shop">SHOP NOW</Link>
          </div>
        </div>
        <div className="hero-glass">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={piece.slug} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}>
              <p className="hero-piece">{piece.name}</p>
              <p>{piece.note}</p>
              <p className="num">{inr(priceOf(piece.slug, piece.price))}</p>
              <Link className="link" to={`/product/${piece.slug}`}>See this piece</Link>
            </motion.div>
          </AnimatePresence>
          <div className="hero-picks" role="group" aria-label="Choose the piece on the pedestal">
            {PIECES.map((p, k) => <button type="button" key={p.slug} aria-label={p.name} aria-pressed={k === i} onClick={() => setI(k)}><img src={`/products/${p.slug}/${k === 1 ? 1 : 2}-s.webp`} alt="" width={72} height={72} /></button>)}
          </div>
        </div>
      </div>
      <p className="hero-hint" aria-hidden><Icon name="left" />Drag to turn<Icon name="right" /></p>
    </section>
    <div className="ribbon"><div className="ribbon-run">{[0, 1].map((k) => <p key={k} aria-hidden={k === 1 || undefined}>{["Solitaires", "Jhumkas", "Pearl strands", "Emerald cuts", "Temple gold", "Tennis bracelets", "Kadas", "Signets"].map((w) => <span key={w}>{w}<i /></span>)}</p>)}</div></div>
    </>
  );
}

/* 2 ─ Categories: arched frames with a piece leaning out of each */
const CAT_PIECE: Record<string, string> = { earrings: "scarlet-drop-earrings", rings: "cats-eye-signet-ring", necklaces: "rani-emerald-necklace", pendants: "chatoyant-crest-pendant", bracelets: "tideline-pearl-bracelet", bangles: "mehfil-ruby-kada" };
export function Categories() {
  const ref = useRef<HTMLElement>(null);
  const { data } = useSite();
  useScene(ref, (q) => {
    gsap.from(q(".cats-head .wi"), { yPercent: 110, duration: 1, stagger: 0.07, ease: "power4.out", scrollTrigger: { trigger: ref.current, start: "top 78%" } });
    gsap.from(q(".arch-frame"), { clipPath: "inset(100% 0% 0% 0% round 50% 50% 0 0 / 34% 34% 0 0)", duration: 1.25, stagger: 0.09, ease: "power4.inOut", scrollTrigger: { trigger: q(".arches")[0], start: "top 84%" } });
    gsap.from(q(".arch-piece"), { y: 90, scale: 0.6, autoAlpha: 0, duration: 1.1, stagger: 0.09, delay: 0.55, ease: "back.out(1.5)", scrollTrigger: { trigger: q(".arches")[0], start: "top 84%" } });
  }, [Boolean(data)]);
  return (
    <section className="cats" ref={ref}>
      <Rosette className="cats-rosette" />
      <div className="wrap cats-head"><h2><Words>Shop by category</Words></h2><p>Six ways in. Every piece turns in 3D before you choose it.</p></div>
      <div className="wrap arches">
        {(data?.categories ?? []).map((c) => (
          <Link key={c.slug} to={`/shop/${c.slug}`} className="arch" {...tilt(16)}>
            <span className="arch-in">
              <span className="arch-line" />
              <span className="arch-frame"><img src={c.image} alt="" loading="lazy" /></span>
              {CAT_PIECE[c.slug] && <span className="arch-piece"><img src={`/products/${CAT_PIECE[c.slug]}/cut.webp`} alt="" loading="lazy" /></span>}
            </span>
            <b>{c.name}</b><span className="arch-note">{c.count} pieces</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* 3 ─ New arrivals: a rail over gold satin */
export function Arrivals() {
  const ref = useRef<HTMLElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const { data } = useQuery({ queryKey: ["home-new"], queryFn: list("new=1&limit=10&sort=newest") });
  useScene(ref, (q) => {
    gsap.fromTo(q(".arr-ghost"), { xPercent: 4 }, { xPercent: -32, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: 0.6 } });
    if (data) gsap.from(q(".arr-rail .card"), { x: 160, rotateY: -28, autoAlpha: 0, transformPerspective: 900, transformOrigin: "0 50%", duration: 1.1, stagger: 0.09, ease: "power3.out", scrollTrigger: { trigger: rail.current, start: "top 88%" } });
  }, [Boolean(data)]);
  const go = (d: number) => rail.current?.scrollBy({ left: d * rail.current.clientWidth * 0.75, behavior: "smooth" });
  return (
    <section className="arr" ref={ref}>
      <p className="arr-ghost" aria-hidden>New arrivals, new arrivals</p>
      <Cut slug="soleil-halo-ring" className="arr-c1" depth={80} />
      <div className="wrap arr-head">
        <div><h2>New Arrivals</h2><p>Fresh from the bench this season.</p></div>
        <div className="row"><Link className="btn slim" to="/shop/new-arrivals">See all new pieces</Link><button type="button" className="icon-btn ring" aria-label="Scroll back" onClick={() => go(-1)}><Icon name="left" /></button><button type="button" className="icon-btn ring" aria-label="Scroll forward" onClick={() => go(1)}><Icon name="right" /></button></div>
      </div>
      <div className="arr-rail" ref={rail} tabIndex={0} role="region" aria-label="New arrivals">
        {data ? data.items.map((p) => <ProductCard key={p.id} p={p} />) : <CardSkeletons n={6} />}
      </div>
    </section>
  );
}

/* Film ─ The atelier: opens from a framed window to the full screen */
export function Atelier() {
  const ref = useRef<HTMLElement>(null);
  useScene(ref, (q) => {
    gsap.fromTo(q(".atl-window"), { clipPath: "inset(14% 16% 14% 16% round 14rem)" }, { clipPath: "inset(0% 0% 0% 0% round 0rem)", ease: "none", scrollTrigger: { trigger: ref.current, start: "top 85%", end: "top 5%", scrub: 0.4 } });
    gsap.fromTo(q(".atl-window .film"), { scale: 1.25 }, { scale: 1, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "center center", scrub: 0.4 } });
    gsap.from(q(".atl-copy .wi"), { yPercent: 115, rotate: 3, duration: 1.2, stagger: 0.08, ease: "power4.out", scrollTrigger: { trigger: ref.current, start: "top 32%" } });
    gsap.from(q(".atl-copy > p, .atl-copy > a"), { y: 26, autoAlpha: 0, duration: 0.9, stagger: 0.12, delay: 0.35, ease: "power3.out", scrollTrigger: { trigger: ref.current, start: "top 32%" } });
  });
  return (
    <section className="atl" ref={ref} aria-label="Film: cut to hold the light">
      <div className="atl-window"><Film name="atelier" /><div className="atl-shade" /></div>
      <div className="wrap atl-copy">
        <h2><Words>Cut to hold the light</Words></h2>
        <p>Fifty-seven facets, each at its own angle. Move a little and the whole stone answers.</p>
        <Link className="btn gold" to="/shop/diamond-jewellery">SHOP DIAMONDS</Link>
      </div>
    </section>
  );
}

/* 4 ─ Bestsellers: a carousel in depth, with every visible piece turning on film */
function Turning({ p, play }: { p: Card; play: boolean }) {
  const [ref, near] = useNear<HTMLSpanElement>();
  const [ok, setOk] = useState(true);
  const [playing, setPlaying] = useState(false);
  const still = p.images[1]?.small || p.images[0]?.small || p.images[0]?.src;
  return <span className="flow-media" ref={ref}><img src={still} alt="" loading="lazy" draggable={false} />{play && p.has3d && ok && near && !calm() && <video src={`/products/${p.slug}/film.mp4`} autoPlay muted loop playsInline disablePictureInPicture aria-hidden tabIndex={-1} className={playing ? "on" : ""} onPlaying={() => setPlaying(true)} onError={() => setOk(false)} />}</span>;
}
export function Best() {
  const ref = useRef<HTMLElement>(null);
  const { data } = useQuery({ queryKey: ["home-best"], queryFn: list("best=1&limit=9&sort=popular") });
  const set = useStore((s) => s.set);
  const items = data?.items ?? [];
  const n = items.length;
  const [at, setAt] = useState(0);
  const [reach] = useState(() => (matchMedia("(max-width: 800px)").matches ? 1 : 3)); // phones only show the neighbours, so only those films load
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const p = items[at];
  const turn = (d: number) => n && setAt((v) => (v + d + n) % n);
  const gap = (k: number) => { let d = k - at; if (d > n / 2) d -= n; if (d < -n / 2) d += n; return d; };
  useScene(ref, (q) => {
    gsap.from(q(".best-head .wi"), { yPercent: 110, duration: 1.1, stagger: 0.1, ease: "power4.out", scrollTrigger: { trigger: ref.current, start: "top 75%" } });
    if (data) gsap.from(q(".flow"), { scale: 0.7, rotateX: 22, autoAlpha: 0, duration: 1.4, ease: "power3.out", scrollTrigger: { trigger: ref.current, start: "top 62%" } });
  }, [Boolean(data)]);
  return (
    <section className="best" ref={ref}>
      <Cut slug="noor-jhumka" className="best-c1" depth={110} /><Cut slug="monsoon-pearl-drops" className="best-c2" depth={-80} />
      <div className="wrap best-head"><h2><Words>Bestselling</Words> <span>Jewellery</span></h2><Link className="link" to="/shop/bestsellers">See every bestseller</Link></div>
      <div className="flow" role="group" aria-roledescription="carousel" aria-label="Bestsellers"
        onKeyDown={(e) => { if (e.key === "ArrowLeft") turn(-1); if (e.key === "ArrowRight") turn(1); }}
        onPointerDown={(e) => { drag.current = { x: e.clientX, moved: false }; }}
        onPointerMove={(e) => { const d = drag.current; if (d && Math.abs(e.clientX - d.x) > 60) { turn(e.clientX < d.x ? 1 : -1); d.x = e.clientX; d.moved = true; } }}
        onPointerUp={() => setTimeout(() => { drag.current = null; })} onPointerLeave={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
        {items.map((b, k) => {
          const d = gap(k);
          return (
            <button type="button" key={b.id} className={`flow-card ${d === 0 ? "on" : ""}`} aria-label={d === 0 ? `${b.name}, showing` : `Show ${b.name}`} aria-current={d === 0 || undefined} tabIndex={Math.abs(d) > 2 ? -1 : 0}
              style={{ "--d": d, "--a": Math.abs(d), zIndex: 20 - Math.abs(d), opacity: Math.abs(d) > 3 ? 0 : 1, pointerEvents: Math.abs(d) > 3 ? "none" : undefined } as React.CSSProperties}
              onClick={() => { if (!drag.current?.moved) setAt(k); }}>
              <Turning p={b} play={Math.abs(d) <= reach} />
            </button>
          );
        })}
        {!data && <div className="flow-card on skeleton" />}
      </div>
      {p && (
        <div className="wrap flow-info">
          <button type="button" className="icon-btn ring" aria-label="Previous bestseller" onClick={() => turn(-1)}><Icon name="left" /></button>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={p.id} aria-live="polite" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
              <h3><Link to={`/product/${p.slug}`}>{p.name}</Link></h3>
              <p>{p.blurb}</p>
              <div className="row"><Price price={p.price} mrp={p.mrp} size="1.3rem" />{p.reviewCount > 0 && <Stars value={p.rating} count={p.reviewCount} />}</div>
              <div className="row"><button type="button" className="btn slim" disabled={!p.stock} onClick={() => (p.sizes.length ? set({ quick: p.slug }) : addToBag(p.id, ""))}>{!p.stock ? "Sold out" : p.sizes.length ? "Choose size" : "Add to bag"}</button><Link className="btn line slim" to={`/product/${p.slug}`}>See it in 3D</Link><WishButton id={p.id} name={p.name} className="flow-wish" /></div>
            </motion.div>
          </AnimatePresence>
          <button type="button" className="icon-btn ring" aria-label="Next bestseller" onClick={() => turn(1)}><Icon name="right" /></button>
        </div>
      )}
    </section>
  );
}

/* 5 ─ Collections: editorial spreads that stack over each other */
const PIECE_OF: Record<string, string> = { chatoyance: "chatoyant-crest-pendant", "first-light": "aria-solitaire-ring", "velvet-hour": "trinity-emerald-ring", "monsoon-pearl": "monsoon-pearl-drops", utsav: "mehfil-ruby-kada", "jaipur-garden": "jasmine-pendant" };
const dark = (hex: string) => [1, 3, 5].reduce((s, i, k) => s + parseInt(hex.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][k], 0) < 130;
export function Collections() {
  const ref = useRef<HTMLElement>(null);
  const { data } = useSite();
  useScene(ref, (q) => {
    const panels = q(".col-panel") as HTMLElement[];
    panels.forEach((p, k) => {
      const next = panels[k + 1];
      if (next) gsap.to(p.querySelector(".col-in"), { scale: 0.93, autoAlpha: 0.35, ease: "none", scrollTrigger: { trigger: next, start: "top bottom", end: "top top", scrub: true } });
      gsap.fromTo(p.querySelector(".col-photo img"), { yPercent: -7, scale: 1.2 }, { yPercent: 5, scale: 1.04, ease: "none", scrollTrigger: { trigger: p, start: "top bottom", end: "bottom top", scrub: true } });
      gsap.from(p.querySelectorAll(".col-text > *"), { y: 46, autoAlpha: 0, stagger: 0.07, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: p, start: "top 72%" } });
      gsap.fromTo(p.querySelector(".col-piece"), { y: 150, rotate: -14 }, { y: -20, rotate: 6, ease: "none", scrollTrigger: { trigger: p, start: "top bottom", end: "bottom top", scrub: 0.5 } });
    });
  }, [Boolean(data)]);
  return (
    <section className="cols" ref={ref} aria-labelledby="cols-h">
      <div className="cols-head"><Rosette /><Crest /><h2 id="cols-h">Discover our collections</h2><p>Six stories, told in metal and stone.</p></div>
      {(data?.collections ?? []).slice(0, 6).map((c, k) => (
        <article key={c.slug} className={`col-panel ${dark(c.tone) ? "dark" : ""} ${k % 2 ? "flip" : ""}`} style={{ background: c.tone, "--tone": c.tone } as React.CSSProperties}>
          <div className="col-in">
            <div className="col-photo"><img src={c.image} alt="" loading="lazy" /></div>
            <p className="col-ghost" aria-hidden>{c.name}</p>
            {PIECE_OF[c.slug] && <Link className="col-piece" to={`/product/${PIECE_OF[c.slug]}`} aria-label={`A piece from ${c.name}`}><img src={`/products/${PIECE_OF[c.slug]}/cut.webp`} alt="" loading="lazy" /></Link>}
            <div className="col-text">
              <p className="col-tag">{c.tagline}</p><h3>{c.name}</h3><p>{c.description}</p>
              <Link className="btn line" to={`/collections/${c.slug}`}>See the collection</Link>
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}

/* 7 ─ Interactive showcase */
const METALS: [Metal, string, string][] = [["yellow", "Yellow gold", "#e3b15f"], ["rose", "Rose gold", "#e2a78d"], ["white", "White gold", "#d9d9de"]];
const STONES: [Stone, string, string][] = [["diamond", "Diamond", "#f4f7fa"], ["emerald", "Emerald", "#108a58"], ["ruby", "Ruby", "#c5123a"], ["sapphire", "Sapphire", "#2446b8"], ["morganite", "Morganite", "#f3b9a8"]];
const CUTS: [CutName, string][] = [["round", "Round"], ["oval", "Oval"], ["cushion", "Cushion"], ["emerald", "Emerald cut"], ["pear", "Pear"], ["heart", "Heart"]];
const FORMS: [Design["form"], string][] = [["solitaire", "Solitaire"], ["halo", "Halo"], ["trilogy", "Trilogy"], ["halo-pendant", "Pendant"]];
export function Showcase() {
  const ref = useRef<HTMLElement>(null);
  const [d, setD] = useState<Design>({ form: "halo", metal: "yellow", stone: "emerald", cut: "oval", accent: "diamond" });
  const [near, setNear] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "500px" });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  useScene(ref, (q) => {
    gsap.from(q(".show-view"), { scale: 0.82, autoAlpha: 0, duration: 1.4, ease: "power3.out", scrollTrigger: { trigger: ref.current, start: "top 65%" } });
    gsap.from(q(".show-panel > *"), { x: 60, autoAlpha: 0, duration: 0.9, stagger: 0.07, ease: "power3.out", scrollTrigger: { trigger: ref.current, start: "top 60%" } });
  });
  const pick = <K extends keyof Design>(k: K, v: Design[K]) => setD((x) => ({ ...x, [k]: v }));
  const stoneName = STONES.find(([s]) => s === d.stone)![1];
  const still = <img src="/products/soleil-halo-ring/1.webp" alt="" />;
  return (
    <section className="show" ref={ref}>
      <p className="show-word" aria-hidden>Brilliance</p>
      <Rosette className="show-rosette" />
      <Cut slug="first-light-studs" className="show-c1" depth={90} /><Cut slug="duet-toi-et-moi-ring" className="show-c2" depth={-70} />
      <div className="wrap show-in">
        <div className="show-view">{near && <Suspense fallback={<div className="page-wait"><Crest className="pulse" /></div>}><Viewer design={d} label={`${FORMS.find(([f]) => f === d.form)![1]} with ${stoneName.toLowerCase()}`} fallback={still} /></Suspense>}</div>
        <div className="show-panel">
          <h2>Turn it in the light</h2>
          <p>Change the metal, the stone and the cut, then drag to see how it catches the light.</p>
          <Choice label="Setting" value={d.form} options={FORMS.map(([v, l]) => ({ v, l }))} onPick={(v) => pick("form", v as Design["form"])} />
          <Choice label="Metal" value={d.metal} options={METALS.map(([v, l, c]) => ({ v, l, c }))} onPick={(v) => pick("metal", v as Metal)} />
          <Choice label="Stone" value={d.stone} options={STONES.map(([v, l, c]) => ({ v, l, c }))} onPick={(v) => pick("stone", v as Stone)} />
          <Choice label="Cut" value={d.cut!} options={CUTS.map(([v, l]) => ({ v, l }))} onPick={(v) => pick("cut", v as CutName)} />
          <div className="row"><Link className="btn" to={d.form === "halo-pendant" ? "/shop/pendants" : "/shop/rings"}>{d.form === "halo-pendant" ? "SHOP PENDANTS" : "SHOP RINGS"}</Link><Link className="link" to={`/contact?subject=${encodeURIComponent(`Made to order: ${d.form.replace("-", " ")}, ${d.metal} gold, ${stoneName}, ${d.cut} cut`)}`}>Ask us to make this one</Link></div>
        </div>
      </div>
    </section>
  );
}
function Choice({ label, value, options, onPick }: { label: string; value: string; options: { v: string; l: string; c?: string }[]; onPick: (v: string) => void }) {
  return (
    <fieldset className="choice"><legend>{label}</legend>
      <div className="row">{options.map((o) => <label key={o.v} className={`chip ${o.v === value ? "on" : ""}`}><input className="sr" type="radio" name={`show-${label}`} checked={o.v === value} onChange={() => onPick(o.v)} />{o.c && <i style={{ background: o.c }} />}{o.l}</label>)}</div>
    </fieldset>
  );
}

