import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { lazy, Suspense, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { BRAND } from "../config";
import { api, inr, type Card } from "../lib/api";
import { NewsletterForm } from "../layout/Shell";
import { Icon, Modal, Stars } from "../ui/kit";
import { Crest } from "../ui/Logo";
import { Cut, Film, GoldDust, gsap, list, Photo, photo, Rosette, tilt, useNear, useScene, Words } from "./parts";

const GemStage = lazy(() => import("../three/Scenes").then((m) => ({ default: m.GemStage })));

/* Film ─ The Utsav campaign */
export function Campaign() {
  const ref = useRef<HTMLElement>(null);
  useScene(ref, (q) => {
    gsap.fromTo(q(".film"), { scale: 1.18 }, { scale: 1, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom bottom", scrub: 0.4 } });
    gsap.from(q(".camp-frame i"), { scale: 0, duration: 1.3, stagger: 0.1, ease: "power3.inOut", scrollTrigger: { trigger: ref.current, start: "top 45%" } });
    gsap.from(q(".camp-copy .wi"), { yPercent: 115, duration: 1.2, stagger: 0.1, ease: "power4.out", scrollTrigger: { trigger: ref.current, start: "top 42%" } });
    gsap.from(q(".camp-copy > p, .camp-copy > a"), { y: 26, autoAlpha: 0, duration: 0.9, stagger: 0.12, delay: 0.3, ease: "power3.out", scrollTrigger: { trigger: ref.current, start: "top 42%" } });
  });
  return (
    <section className="camp" ref={ref} aria-label="Film: the Utsav collection">
      <Film name="campaign" />
      <div className="camp-shade" aria-hidden />
      <div className="camp-frame" aria-hidden><i /><i /><i /><i /></div>
      <div className="camp-copy">
        <h2><Words>Utsav</Words></h2>
        <p>For the nights when the whole house is lit. Rubies, temple gold and the sound of bangles.</p>
        <Link className="btn gold" to="/collections/utsav">SHOP UTSAV</Link>
      </div>
    </section>
  );
}

/* 6 ─ Occasion: a wall of pictures */
const OCCASIONS = [
  ["Wedding", "wedding", "bride", "For the day, and the photographs", ""], ["Engagement", "engagement", "ring-box", "A question, or an answer", "soleil-halo-ring"], ["Anniversary", "anniversary", "chain-black", "Another year of the same good decision", "midnight-heart-pendant"],
  ["Festive", "festive", "temple-gold", "Gold that likes lamplight", "mehfil-ruby-kada"], ["Evening", "evening", "dark-portrait", "Colour for after dark", "panna-jhumka"], ["Every day", "everyday", "book-rings", "No occasion at all", "first-light-studs"],
] as const;
export function Occasion() {
  const ref = useRef<HTMLElement>(null);
  useScene(ref, (q) => {
    gsap.from(q(".occ h2, h2"), { scale: 0.7, autoAlpha: 0, duration: 1.2, ease: "power3.out", scrollTrigger: { trigger: ref.current, start: "top 78%" } });
    q(".occ-tile").forEach((el, k) => {
      // each picture opens like a curtain, then its jewel springs out
      const tl = gsap.timeline({ delay: (k % 3) * 0.12, scrollTrigger: { trigger: el, start: "top 90%" } });
      tl.fromTo(el, { clipPath: k % 2 ? "inset(0% 0% 100% 0%)" : "inset(100% 0% 0% 0%)", y: 60 }, { clipPath: "inset(0% 0% 0% 0%)", y: 0, duration: 1.2, ease: "power4.inOut", clearProps: "clipPath" })
        .from(el.querySelectorAll(".occ-piece"), { scale: 0, rotate: -50, autoAlpha: 0, duration: 1.1, ease: "back.out(1.7)" }, "-=0.35")
        .from(el.querySelectorAll("b, em, .occ-go"), { y: 30, autoAlpha: 0, duration: 0.7, stagger: 0.1, ease: "power3.out", clearProps: "all" }, "<");
    });
    q(".occ-tile a > img").forEach((el) => gsap.fromTo(el, { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: el.closest("li"), start: "top bottom", end: "bottom top", scrub: true } }));
  });
  return (
    <section className="occ" ref={ref}>
      <GoldDust n={50} />
      <div className="wrap occ-in">
        <div className="occ-head"><h2>Shop by occasion</h2><p>Tell us the day. We have already thought about the jewellery.</p></div>
        <ul className="occ-wall">
          {OCCASIONS.map(([n, v, img, line, piece]) => (
            <li key={v} className="occ-tile"><Link to={`/shop?occasion=${v}`} {...tilt(7)}><Photo n={img} alt="" sizes="(max-width: 800px) 100vw, 45vw" /><svg className="occ-edge" aria-hidden><rect x="0" y="0" width="100%" height="100%" pathLength={1} /></svg>{piece && <i className="occ-piece" aria-hidden><img src={`/products/${piece}/cut.webp`} alt="" loading="lazy" decoding="async" /></i>}<span><b>{n}</b><em>{line}</em><small className="occ-go">Shop now<Icon name="right" /></small></span></Link></li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* 8 ─ Budget: pieces on lit plinths over green satin */
const STOPS = [5000, 15000, 50000, 100000, 400000];
const LABELS = ["Under ₹5,000", "₹5,000 to ₹15,000", "₹15,000 to ₹50,000", "₹50,000 to ₹1 lakh", "Over ₹1 lakh"];
export function Budget() {
  const ref = useRef<HTMLElement>(null);
  const [i, setI] = useState(1);
  const range = `${i ? `min=${STOPS[i - 1]}&` : ""}${i < 4 ? `max=${STOPS[i]}` : ""}`.replace(/&$/, "");
  const { data } = useQuery({ queryKey: ["home-budget", range], queryFn: list(`${range}&limit=4`), placeholderData: (p) => p });
  useScene(ref, (q) => {
    gsap.from(q(".bud-scale"), { scaleX: 0, transformOrigin: "0 50%", duration: 1.3, ease: "power4.inOut", scrollTrigger: { trigger: ref.current, start: "top 75%" } });
    gsap.from(q(".bud-head > *"), { autoAlpha: 0, filter: "blur(12px)", duration: 1.1, stagger: 0.12, scrollTrigger: { trigger: ref.current, start: "top 80%" } });
  });
  return (
    <section className="bud" ref={ref}>
      <GoldDust n={36} />
      <div className="wrap">
        <div className="bud-head"><h2>Shop by budget</h2><output htmlFor="budget">{LABELS[i]}</output></div>
        <div className="bud-scale">
          <input id="budget" type="range" min={0} max={4} step={1} value={i} onChange={(e) => setI(Number(e.target.value))} aria-label="Budget" aria-valuetext={LABELS[i]} style={{ "--v": i / 4 } as React.CSSProperties} />
          <div className="bud-ticks">{LABELS.map((l, k) => <button type="button" key={l} className={k === i ? "on" : ""} aria-pressed={k === i} onClick={() => setI(k)}>{l}</button>)}</div>
        </div>
        <div className="bud-items">
          <AnimatePresence mode="popLayout">
            {(data?.items ?? []).map((p, k) => (
              <motion.div key={p.id} layout initial={{ opacity: 0, scale: 0.85, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.45, delay: k * 0.05, ease: [0.22, 0.8, 0.24, 1] }}><Plinth p={p} /></motion.div>
            ))}
          </AnimatePresence>
        </div>
        <p className="bud-all"><Link className="btn gold" to={`/shop?${range}`}>See all {data?.total ?? ""} in this range</Link></p>
      </div>
    </section>
  );
}
function Plinth({ p }: { p: Card }) {
  const [cut, setCut] = useState(p.has3d);
  return (
    <Link className="plinth" to={`/product/${p.slug}`} {...tilt(14)}>
      <span className={`plinth-img ${cut ? "" : "flat"}`}><img src={cut ? `/products/${p.slug}/cut.webp` : p.images[0]?.small || p.images[0]?.src} alt="" loading="lazy" onError={() => setCut(false)} /></span>
      <b>{p.name}</b><span className="num">{inr(p.price)}</span>
    </Link>
  );
}

/* 9 ─ Story */
const STORY = "Some stones hold a single line of light. Turn them and it slides across the surface like the pupil of a cat. Jewellers call it chatoyance. We named a house after it, because the best jewellery does the same: it waits, it watches, and then it looks straight back at you.";
export function Story() {
  const ref = useRef<HTMLElement>(null);
  useScene(ref, (q) => {
    gsap.fromTo(q(".story-text span"), { opacity: 0.25 }, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: q(".story-text")[0], start: "top 85%", end: "bottom 60%", scrub: 0.4 } });
    gsap.fromTo(q(".story-eye .crest"), { scale: 0.7 }, { scale: 1.15, ease: "none", scrollTrigger: { trigger: ref.current, start: "top 70%", end: "bottom 60%", scrub: 0.4 } });
    gsap.fromTo(q(".story-bg img"), { scale: 1.25, yPercent: -6 }, { scale: 1.05, yPercent: 4, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true } });
    gsap.fromTo(q(".story-a"), { yPercent: 14 }, { yPercent: -14, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true } });
    gsap.fromTo(q(".story-b"), { yPercent: -10 }, { yPercent: 16, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true } });
    gsap.from(q(".story-a img, .story-b img"), { clipPath: "inset(50% 0 50% 0)", duration: 1.3, stagger: 0.15, ease: "power4.inOut", scrollTrigger: { trigger: ref.current, start: "top 65%" } });
  });
  return (
    <section className="story" ref={ref}>
      <div className="story-bg" aria-hidden><Photo n="layered-chains" alt="" sizes="100vw" /></div>
      <GoldDust n={40} />
      <div className="wrap story-in">
        <div className="story-a framed"><Photo n="neck-diamond" alt="A fine necklace worn with an open white shirt" sizes="30vw" /></div>
        <div className="story-mid">
          <div className="story-eye" aria-hidden><Crest /></div>
          <h2>A house named for a line of light</h2>
          <p className="story-text">{STORY.split(" ").map((w, i) => <span key={i}>{w} </span>)}</p>
          <Link className="btn gold" to="/about">READ OUR STORY</Link>
        </div>
        <div className="story-b framed"><Photo n="hands" alt="Hands wearing a fine gold bracelet and ring" sizes="24vw" /></div>
      </div>
    </section>
  );
}

/* 10 ─ Why: glass panels around a real 3D brilliant */
const line = { fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const WHY: [string, string, ReactNode][] = [
  ["See it from every side", "Every piece in our launch catalogue has a true 3D model. Spin it, zoom in, check how high the stone sits.", <g key="i" {...line}><ellipse cx="20" cy="22" rx="16" ry="6" /><path d="M31 29l3-3.500-4.500-.8M20 8l7 6-7 11-7-11Z" /></g>],
  ["Nothing left out", "Metal purity, stone type, weight and measurements are on every page, including which stones are lab-grown or simulated.", <g key="i" {...line}><circle cx="18" cy="17" r="11" /><path d="M26 25l9 9M18 11l5 4-5 8-5-8ZM13 15h10" /></g>],
  ["Delivered insured", "Parcels are insured until they are in your hands, and free over ₹2,000. Check your pincode before you order.", <g key="i" {...line}><path d="M20 4l13 5v10c0 8-5.500 13.500-13 17-7.500-3.500-13-9-13-17V9Z" /><path d="M14 19.500l4.500 4.500 8-9" /></g>],
  ["Time to be sure", `Wear it at home in different light. You have ${BRAND.returnDays} days to change your mind.`, <g key="i" {...line}><path d="M8 20a12.500 12.500 0 1 1 4 9M8 20l-3.500-4M8 20l4.500-3" /><path d="M20 13v8l5 3" /></g>],
];
export function Why() {
  const ref = useRef<HTMLElement>(null);
  const [box, near] = useNear<HTMLDivElement>("400px");
  const [seen, setSeen] = useState(false);
  if (near && !seen) setSeen(true);
  useScene(ref, (q) => {
    gsap.from(q(".why h2 .wi, h2 .wi"), { yPercent: 110, duration: 1, stagger: 0.08, ease: "power4.out", scrollTrigger: { trigger: ref.current, start: "top 75%" } });
    gsap.from(q(".why-card"), { autoAlpha: 0, x: (k) => (k % 2 ? 90 : -90), rotateY: (k) => (k % 2 ? -30 : 30), transformPerspective: 900, duration: 1.1, stagger: 0.1, ease: "power3.out", scrollTrigger: { trigger: ref.current, start: "top 62%" } });
    gsap.from(q(".why-gem"), { scale: 0.5, autoAlpha: 0, duration: 1.5, ease: "power3.out", scrollTrigger: { trigger: ref.current, start: "top 62%" } });
    gsap.to(q(".why-gem .rosette"), { rotate: 90, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: 0.6 } });
  });
  return (
    <section className="why" ref={ref}>
      <div className="wrap">
        <h2><Words>Why choose Rajani Jewels</Words></h2>
        <div className="why-in">
          <div className="why-gem" ref={box}><Rosette />{seen && <Suspense fallback={null}><GemStage fallback={<img src="/products/first-light-studs/cut.webp" alt="" />} /></Suspense>}</div>
          {WHY.map(([t, b, art], k) => <div className={`why-card w${k}`} key={t} {...tilt(10)}><svg viewBox="0 0 40 40" aria-hidden>{art}</svg><h3>{t}</h3><p>{b}</p></div>)}
        </div>
      </div>
    </section>
  );
}

/* 11 ─ Testimonials: cards turning in space */
interface Featured { id: string; author: string; city: string; rating: number; title: string; body: string; sample: boolean; product: { name: string; slug: string; image: string } }
export function Voices() {
  const { data } = useQuery({ queryKey: ["voices"], queryFn: () => api<{ reviews: Featured[] }>("/reviews/featured") });
  const [i, setI] = useState(0);
  const r = data?.reviews ?? [];
  const n = r.length;
  if (!n) return null;
  const gap = (k: number) => { let d = k - i; if (d > n / 2) d -= n; if (d < -n / 2) d += n; return d; };
  return (
    <section className="voices" aria-roledescription="carousel" aria-label="Customer testimonials">
      <GoldDust n={44} />
      <div className="wrap voices-top"><h2>From people who wear it</h2><div className="row"><button type="button" className="icon-btn ring" aria-label="Previous review" onClick={() => setI((x) => (x + n - 1) % n)}><Icon name="left" /></button><span className="num">{i + 1} of {n}</span><button type="button" className="icon-btn ring" aria-label="Next review" onClick={() => setI((x) => (x + 1) % n)}><Icon name="right" /></button></div></div>
      <motion.div className="voices-stage" onPanEnd={(_e, info) => { if (Math.abs(info.offset.x) > 60) setI((x) => (x + (info.offset.x < 0 ? 1 : n - 1)) % n); }}>
        {r.map((v, k) => {
          const d = gap(k);
          return (
            <figure key={v.id} className={d === 0 ? "on" : ""} aria-hidden={d !== 0 || undefined} inert={d !== 0} style={{ "--d": d, "--a": Math.abs(d), zIndex: 9 - Math.abs(d), opacity: Math.abs(d) > 1 ? 0 : 1 } as React.CSSProperties}>
              <Link className="voice-img" to={`/product/${v.product.slug}`}><img src={v.product.image} alt={v.product.name} loading="lazy" /></Link>
              <div>
                <svg className="voice-mark" viewBox="0 0 60 44" aria-hidden><path d="M0 44V26C0 11 8 3 23 0l2 6C17 9 13 13 13 20h12v24ZM33 44V26C33 11 41 3 56 0l2 6c-8 3-12 7-12 14h12v24Z" /></svg>
                <blockquote>{v.body}</blockquote>
                <figcaption><b>{v.author}{v.city && `, ${v.city}`}</b><Stars value={v.rating} /><Link className="link" to={`/product/${v.product.slug}`}>{v.product.name}</Link>{v.sample && <span className="pill">Sample review</span>}</figcaption>
              </div>
            </figure>
          );
        })}
      </motion.div>
    </section>
  );
}

/* 12 ─ Style gallery: one filled wall, with a moving portrait in it */
const LOOKS: { img: string; title: string; to: string; alt: string }[] = [
  { img: "red-lip", title: "Two chains, one collarbone", to: "/shop/necklaces", alt: "Layered gold necklaces against a white robe" },
  { img: "pendant-linen", title: "One pearl and a linen shirt", to: "/shop?q=pearl", alt: "Pearl pendant worn with white linen" },
  { img: "bangles-yellow", title: "Stack until it sounds right", to: "/shop/bangles", alt: "Stacked gold bangles with a yellow knit" },
  { img: "pink-ring", title: "Blush, set in rose", to: "/shop?stone=Morganite", alt: "Pink cushion-cut stone in a rose gold halo ring" },
  { img: "shadow-hoops", title: "Twisted hoops at four o'clock", to: "/shop/earrings?q=hoops", alt: "Twisted gold hoop earrings in hard sunlight" },
  { img: "aa-ear", title: "Hair up, hoops in", to: "/shop/earrings", alt: "Small hoop earring worn with a fine chain" },
  { img: "sapphire-drops", title: "Blue against green", to: "/shop?stone=Sapphire", alt: "Blue stone drop earrings on a monstera leaf" },
];
export function Gallery() {
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<(typeof LOOKS)[0] | null>(null);
  useScene(ref, (q) => {
    gsap.from(q(".gal-head .wi"), { yPercent: 110, duration: 1.1, stagger: 0.08, ease: "power4.out", scrollTrigger: { trigger: ref.current, start: "top 78%" } });
    q(".gal-item").forEach((el, k) => {
      gsap.from(el, { clipPath: k % 2 ? "inset(0% 0% 100% 0%)" : "inset(0% 100% 0% 0%)", duration: 1.15, ease: "power4.inOut", scrollTrigger: { trigger: el, start: "top 92%" } });
      const im = el.querySelector("img");
      if (im) gsap.fromTo(im, { scale: 1.22 }, { scale: 1.02, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 0.5 } });
    });
  });
  return (
    <section className="gal" id="gallery" ref={ref}>
      <div className="wrap">
        <div className="gal-head"><h2><Words>The style gallery</Words></h2><p>Ways to wear it, from people who did not overthink it. Open a picture to shop the look.</p></div>
        <div className="gal-wall">
          {LOOKS.map((l, k) => <button type="button" key={l.img} className={`gal-item g${k}`} onClick={() => setOpen(l)} aria-label={`Open look: ${l.title}`}><Photo n={l.img} alt={l.alt} sizes="(max-width: 800px) 60vw, 40vw" /><span>{l.title}</span></button>)}
          <div className="gal-item gv"><Film name="portrait" solo /><Link to="/collections/utsav"><span>Dressed for Utsav</span></Link></div>
        </div>
      </div>
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} label={open?.title ?? "Look"} width="56rem">
        {open && <div className="look"><img src={photo(open.img)} alt={open.alt} /><div className="stack"><h2>{open.title}</h2><p className="muted">{open.alt}.</p><Link className="btn" to={open.to} onClick={() => setOpen(null)}>SHOP THE LOOK</Link></div></div>}
      </Modal>
    </section>
  );
}

/* 13 ─ Instagram */
const INSTA = [["flower-studs", "stones", "rose-bracelet", "pearl-box", "layers", "medallion", "tray"], ["book-rings", "halo-dark", "rings-tray", "magazine", "sapphire-drops", "bands", "layered-chains"]];
export function Instagram() {
  return (
    <section className="insta">
      <div className="wrap insta-head"><h2>Seen on Instagram</h2><a className="btn slim" href={BRAND.social.Instagram} target="_blank" rel="noreferrer">Follow Rajani Jewels</a></div>
      {INSTA.map((row, j) => (
        <div className={`insta-row ${j ? "back" : ""}`} key={j}>
          {[0, 1].map((k) => <ul key={k} aria-hidden={k === 1 || undefined}>{row.map((n) => <li key={n}><a href={BRAND.social.Instagram} target="_blank" rel="noreferrer" tabIndex={k ? -1 : undefined} aria-label="Open Rajani Jewels on Instagram"><img src={photo(n, true)} alt="" loading="lazy" /></a></li>)}</ul>)}
        </div>
      ))}
    </section>
  );
}

/* 14 ─ Newsletter */
export function Letter() {
  const ref = useRef<HTMLElement>(null);
  useScene(ref, (q) => {
    gsap.from(q(".letter-flap"), { scaleY: 0, duration: 1, ease: "power2.inOut", scrollTrigger: { trigger: ref.current, start: "top 65%" } });
    gsap.from(q(".letter-card"), { yPercent: 34, duration: 1.3, delay: 0.4, ease: "power3.out", scrollTrigger: { trigger: ref.current, start: "top 65%" } });
  });
  return (
    <section className="letter" ref={ref}>
      <Cut slug="panna-jhumka" className="let-c1" depth={90} /><Cut slug="monsoon-pearl-strand" className="let-c2" depth={-60} /><Cut slug="shagun-bangle-set" className="let-c3" depth={70} /><Cut slug="anemone-cocktail-ring" className="let-c4" depth={-90} />
      <div className="letter-env">
        <div className="letter-flap" aria-hidden />
        <div className="letter-card"><Crest /><h2>Yours, with love</h2><p>Leave your address and we will write when something new leaves the bench. Your first order is 10% lighter with WELCOME10.</p><NewsletterForm source="home" /></div>
        <div className="letter-front" aria-hidden />
      </div>
    </section>
  );
}
