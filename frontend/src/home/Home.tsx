import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { face, focusOf, small } from "../config";
import { WHY } from "../content";
import { api, type Listing } from "../lib/api";
import type { Design } from "../three/jewels";
import { useSite } from "../lib/store";
import { Decks } from "../ui/Decks";
import { CardSkeletons, Icon, Meta, ProductCard, Stars } from "../ui/kit";
import { EASE, Lines, Picture, Rise } from "../ui/reveal";
import { Chain, LIGHT } from "./Chain";
import { Closeup } from "./Closeup";
import { Finder } from "./Finder";
import { Lamp } from "./Lamp";
import { Party } from "./Party";
import "../styles/home.css";

/** Four design models for the turning plinth. They show what can be drawn before a piece is made; they are not for sale. */
const MODELS: { name: string; thumb: string; design: Design }[] = ([
  ["Ring", "duet-toi-et-moi-ring", ["toi-et-moi", "yellow", "emerald", "oval", "diamond"]],
  ["Pearl strand", "monsoon-pearl-strand", ["pearl-strand", "yellow", "pearl", "round", "diamond"]],
  ["Kada", "mehfil-ruby-kada", ["kada", "yellow", "ruby", "marquise", "diamond"]],
  ["Drop earrings", "scarlet-drop-earrings", ["drop", "yellow", "ruby", "pear", "diamond"]],
] as const).map(([name, thumb, [form, metal, stone, cut, accent]]) => ({ name, thumb, design: { form, metal, stone, cut, accent } as Design }));
/** Shown beside the bride: a temple necklace, a tika and a nath */
const BRIDAL = ["30440", "30446", "30197"];
const isOne = (slug: string, codes: string[]) => codes.some((c) => slug.endsWith(`-${c}`));
const list = (q: string) => () => api<Listing>(`/products?${q}`);

const Gold = ({ children }: { children: string }) => <em className="gold">{children}</em>;

function Categories() {
  const { data } = useSite();
  return (
    <section className="cats" aria-label="Shop by category">
      <div className="wrap sect-head"><Lines lines={[<>Find your <Gold>piece</Gold></>]} /><Link className="link" to="/shop">All jewellery</Link></div>
      <ul className="cats-row">
        {(data?.categories ?? []).map((c, i) => {
          const src = face(c.slug, c.image);
          return (
            <motion.li key={c.slug} initial={{ opacity: 0.2, y: 60 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.9, delay: i * 0.07, ease: EASE }}>
              <Link to={`/shop/${c.slug}`}>
                <img src={small(src)} srcSet={src !== small(src) ? `${small(src)} 800w, ${src} 1800w` : undefined} sizes="(max-width: 800px) 50vw, 34vw" alt="" style={{ objectPosition: focusOf(src) }} loading="lazy" decoding="async" />
                <span className="cats-words"><b>{c.name}</b><i>{c.tagline}</i><small>{c.count} pieces</small></span>
              </Link>
            </motion.li>
          );
        })}
      </ul>
    </section>
  );
}

const SPREAD = ["polki-jewellery", "diamond-jewellery", "gemstone-jewellery", "gold-jewellery"];
function Collections() {
  const { data } = useSite();
  const all = data?.collections ?? [];
  return <Decks more shown={[...SPREAD.flatMap((x) => all.find((c) => c.slug === x) ?? []), ...all.filter((c) => !SPREAD.includes(c.slug))].slice(0, 4)} />;
}

function Bridal() {
  const { data } = useQuery({ queryKey: ["home-wedding"], queryFn: list("occasion=bridal&type=temple-jewellery,tika,nath,sarpech&limit=30") });
  const all = data?.items ?? [];
  const three = [...BRIDAL.flatMap((x) => all.find((p) => isOne(p.slug, [x])) ?? []), ...all.filter((p) => !isOne(p.slug, BRIDAL))].slice(0, 3);
  return (
    <section className="bridal">
      <Picture className="bridal-photo" name="bride" alt="A bride in a gold saree wearing temple jewellery" sizes="(max-width: 900px) 100vw, 46vw" />
      <div className="bridal-side">
        <Lines lines={["For the", <Gold>wedding day</Gold>]} />
        <Rise><p>Tika, sarpech, nath, temple and Rajasthani jewellery for the big day.</p></Rise>
        <div className="bridal-three">{data ? three.map((p, i) => <Rise key={p.id} delay={i * 0.1}><ProductCard p={p} /></Rise>) : <CardSkeletons n={3} />}</div>
        <Rise><Link className="btn" to="/shop?occasion=bridal">All wedding jewellery</Link></Rise>
      </div>
    </section>
  );
}

/** New pieces whose photographs already stand for a category or collection above */
const SHOWN = ["31062", "31065"];
function Fresh() {
  const { data } = useQuery({ queryKey: ["home-new"], queryFn: list("new=1&limit=40&sort=newest") });
  return (
    <section className="fresh">
      <div className="wrap sect-head"><Lines lines={[<>New <Gold>arrivals</Gold></>]} /><Link className="link" to="/shop/new-arrivals">All new pieces</Link></div>
      {data ? <Chain items={data.items.filter((p) => !isOne(p.slug, SHOWN) && LIGHT.has((p.sku ?? "").replace("RJ-", ""))).slice(0, 12)} /> : <div className="chain-wait" />}
    </section>
  );
}

const loadStage = () => import("../three/Showcase");
const Showcase = lazy(loadStage);
/** Phones and computers with little memory get the rendered film of the same piece instead of live 3D. */
const weak = () => {
  const n = navigator as { deviceMemory?: number; connection?: { saveData?: boolean } };
  return (n.deviceMemory ?? 8) < 4 || (navigator.hardwareConcurrency || 8) < 4 || Boolean(n.connection?.saveData);
};
function Stage() {
  const ref = useRef<HTMLElement>(null);
  const [at, setAt] = useState(0);
  const [near, setNear] = useState(false);
  const [flat] = useState(weak);
  const m = MODELS[at];
  const first = MODELS[0].design;
  // While the visitor looks at the opening film, the stage gets its light and geometry ready in small steps.
  useEffect(() => {
    if (flat || innerWidth < 700) return; // on a phone the 3D code waits until the visitor scrolls near it
    const t = setTimeout(() => void loadStage().then((m) => m.warm(first)).catch(() => {}), 1200);
    return () => clearTimeout(t);
  }, [flat, first]);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "900px" });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  const film = <div className="stage-flat"><img src={`/products/${m.thumb}/1.webp`} alt={m.name} />{flat && <video key={m.thumb} src={`/products/${m.thumb}/film.mp4`} autoPlay muted loop playsInline aria-hidden />}</div>;
  return (
    <section className="showcase" ref={ref}>
      {near && (flat ? film : <Suspense fallback={null}><Showcase design={m.design} label={m.name} fallback={film} /></Suspense>)}
      <div className="wrap showcase-in">
        <div className="showcase-words">
          <Lines lines={["Your idea,", <Gold>handcrafted</Gold>]} />
          <Rise><p className="muted">Have a design in mind? We transform your vision into wearable art, crafted around your story, style, and occasion.</p></Rise>
          <Rise><p className="muted">Every piece can be customised in metal, size and stones. Drag the design model to see it from every side.</p></Rise>
          <Rise><Link className="btn" to="/contact?subject=Custom%20design">Start a custom design</Link></Rise>
        </div>
        <div className="showcase-pick" role="group" aria-label="Choose a design model to turn">
          {MODELS.map((x, i) => <button key={x.thumb} type="button" aria-pressed={i === at} aria-label={x.name} onClick={() => setAt(i)}><img src={`/products/${x.thumb}/1-s.webp`} alt="" loading="lazy" decoding="async" /></button>)}
        </div>
      </div>
    </section>
  );
}
function Promises() {
  return (
    <section className="vows" aria-label="Our promises">
      <ul className="wrap promises">
        <li><Rise><Icon name="truck" /><h3>Free delivery</h3><p>On all products across India, usually in 5–10 working days.</p></Rise></li>
        <li><Rise delay={0.1}><Icon name="spark" /><h3>BIS hallmarked</h3><p>Gold with certified diamonds and natural gemstones.</p></Rise></li>
        <li><Rise delay={0.2}><Icon name="lock" /><h3>Secure payments</h3><p>Online bank transfer, UPI, and other secure payment methods.</p></Rise></li>
      </ul>
    </section>
  );
}

interface Featured { id: string; author: string; city: string; rating: number; body: string; sample: boolean; product: { name: string; slug: string } }
function Voices() {
  const { data } = useQuery({ queryKey: ["voices"], queryFn: () => api<{ reviews: Featured[] }>("/reviews/featured") });
  const [i, setI] = useState(0);
  // Until customers have written reviews, the house speaks for itself.
  const all = data?.reviews.length ? data.reviews : WHY.map((w) => ({ id: w.title, body: w.text, title: w.title }));
  const v = all[i];
  if (!data || !v) return null;
  const step = (d: number) => setI((x) => (x + d + all.length) % all.length);
  return (
    <section className="voices" aria-label="Why Rajani Jewels">
      <img className="voices-photo" src="/photos/flower-studs.webp" srcSet="/photos/flower-studs-s.webp 800w, /photos/flower-studs.webp 1800w" sizes="(max-width: 800px) 100vw, 50vw" alt="" loading="lazy" decoding="async" />
      <div className="wrap voice">
        <AnimatePresence mode="wait" initial={false}>
          <motion.figure key={v.id} aria-live="polite" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.45, ease: EASE }}>
            <blockquote>{"rating" in v ? `“${v.body}”` : v.body}</blockquote>
            <figcaption>{"rating" in v ? <><Stars value={v.rating} /><b>{v.author}{v.city && `, ${v.city}`}</b><Link className="link" to={`/product/${v.product.slug}`}>{v.product.name}</Link>{v.sample && <span className="pill">Sample review</span>}</> : <b>{v.title}</b>}</figcaption>
          </motion.figure>
        </AnimatePresence>
        {all.length > 1 && <div className="row"><button type="button" className="icon-btn ring" aria-label="Previous" onClick={() => step(-1)}><Icon name="left" /></button><button type="button" className="icon-btn ring" aria-label="Next" onClick={() => step(1)}><Icon name="right" /></button></div>}
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Meta title="Rajani Jewels | Handcrafted Gold, Polki, Diamond & Gemstone Jewellery" description="Handcrafted gold, polki, diamond and gemstone jewellery. Made in Surat, crafted for the world. Custom designs, heirloom quality." image="/og.jpg" />
      <Lamp /><Party /><Categories /><Finder ready shown={[]} /><Collections /><Closeup /><Fresh /><Stage /><Bridal /><Promises /><Voices />
    </>
  );
}
