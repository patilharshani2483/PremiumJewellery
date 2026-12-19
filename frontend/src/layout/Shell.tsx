import { AnimatePresence, motion } from "framer-motion";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { BRAND } from "../config";
import { api, inr } from "../lib/api";
import { setQty, useQuote, useSite, useStore } from "../lib/store";
import { Drawer, Err, Icon, Qty, QuickView, useForm } from "../ui/kit";
import { Crest, GoldDefs, Logo } from "../ui/Logo";
import { JewelBox } from "../ui/JewelBox";
import { Sparkle } from "../ui/Sparkle";
import { Rosette } from "../ui/Rosette";
import { Header } from "./Header";

/** First visit in a session: the logo is revealed from its centre. */
function Loader() {
  const [show, setShow] = useState(() => !sessionStorage.getItem("pc-seen") && !matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    if (!show) return;
    sessionStorage.setItem("pc-seen", "1");
    const t = setTimeout(() => setShow(false), 2300);
    return () => clearTimeout(t);
  }, [show]);
  return (
    <AnimatePresence>
      {show && (
        <motion.div className="loader" role="status" aria-label="Loading Rajani Jewels" onClick={() => setShow(false)} exit={{ clipPath: "ellipse(0% 70% at 50% 50%)" }} initial={{ clipPath: "ellipse(120% 120% at 50% 50%)" }} transition={{ duration: 0.85, ease: [0.7, 0, 0.2, 1] }}>
          <Logo />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function NewsletterForm({ source, children }: { source: string; children?: ReactNode }) {
  const [ok, setOk] = useState("");
  const f = useForm((d) => api<{ message: string }>("/newsletter", { body: { email: d.email, source } }), (r, form) => { setOk(r.message); form.reset(); });
  return (
    <form className="news-form" {...f.formProps}>
      <div className="news-row">
        <input className="input" type="email" name="email" placeholder="Your email address" aria-label="Email address" autoComplete="email" required />
        <button className="btn gold" disabled={f.busy}>{f.busy ? "Sending" : "Subscribe"}</button>
      </div>
      {children}
      <Err>{f.message}</Err>
      {ok && <p role="status" className="ok">{ok}</p>}
    </form>
  );
}

const PAY: [string, ReactNode][] = [
  ["UPI", <text key="t" x="24" y="20" textAnchor="middle" fontSize="13" fontWeight="600" fontStyle="italic" fill="currentColor">UPI</text>],
  ["Visa", <text key="t" x="24" y="20.500" textAnchor="middle" fontSize="13.500" fontWeight="700" fontStyle="italic" fill="currentColor">VISA</text>],
  ["Mastercard", <g key="t" fill="none" stroke="currentColor" strokeWidth="1.400"><circle cx="20" cy="15.500" r="7" /><circle cx="28" cy="15.500" r="7" /></g>],
  ["RuPay", <text key="t" x="24" y="20" textAnchor="middle" fontSize="11.500" fontWeight="600" fill="currentColor">RuPay</text>],
  ["Net banking", <path key="t" d="M14 13h20L24 8ZM16 15v6M21.300 15v6M26.600 15v6M32 15v6M14 23h20" fill="none" stroke="currentColor" strokeWidth="1.400" strokeLinejoin="round" />],
  ["Cash on delivery", <g key="t" fill="none" stroke="currentColor" strokeWidth="1.400"><rect x="12" y="9" width="24" height="13" /><circle cx="24" cy="15.500" r="3.200" /></g>],
];

const SOCIAL: Record<string, ReactNode> = {
  Instagram: <><rect x="4" y="4" width="16" height="16" rx="4.500" /><circle cx="12" cy="12" r="3.700" /><path d="M16.600 7.400h.01" strokeWidth="2.200" /></>,
  Facebook: <path d="M14.500 20.500v-7h2.800l.5-3.200h-3.300V8.400c0-1.200.5-1.900 1.900-1.900h1.500V3.700c-.7-.1-1.500-.2-2.300-.2-2.600 0-4.200 1.500-4.200 4.300v2.500H8.500v3.200h2.900v7" />,
  Pinterest: <><circle cx="12" cy="12" r="8.500" /><path d="M9.800 19.500l2.200-9.300M9.200 12.600c-1.400-3 .3-5 2.900-5 2.500 0 4 1.600 3.600 4-.4 2.200-2 3.500-3.500 3.200-1-.2-1.400-.9-1.300-1.600" /></>,
  YouTube: <><rect x="3" y="6" width="18" height="12.500" rx="3.500" /><path d="M10.300 9.600v5.200l4.500-2.600Z" /></>,
};

function Footer() {
  const { data } = useSite();
  const cols: [string, [string, string][]][] = [
    ["Shop", (data?.categories ?? []).map((c) => [c.name, `/shop/${c.slug}`] as [string, string]).concat([["Collections", "/collections"], ["Gifting", "/shop/gifting"]])],
    ["Customer care", [["Contact us", "/contact"], ["Track an order", "/track"], ["Delivery", "/help#delivery"], ["Returns", "/help#returns"], ["Size guide", "/help#sizes"], ["Jewellery care", "/help#care"]]],
    ["Rajani Jewels", [["Our story", "/about"], ["The collections", "/collections"], ["Style gallery", "/#gallery"], ["Privacy policy", "/privacy"], ["Terms and conditions", "/terms"]]],
  ];
  return (
    <footer className="footer">
      <svg className="footer-chain" viewBox="0 0 1600 120" preserveAspectRatio="none" aria-hidden><path d="M0 8Q800 190 1600 8" /></svg>
      <div className="footer-drops" aria-hidden>{[14, 26, 38, 50, 62, 74, 86].map((x, i) => <i key={x} style={{ left: `${x}%`, top: `calc(var(--chain) * ${[0.43, 0.65, 0.78, 0.825, 0.78, 0.65, 0.43][i]})`, animationDelay: `${i * -0.7}s` }} className={i === 3 ? "main" : i % 2 ? "pearl" : ""} />)}</div>
      <Rosette className="footer-art" />
      <div className="wrap footer-brand">
        <JewelBox to="/shop/bestsellers" label="See our bestsellers" pieces={["noor-jhumka", "rani-emerald-necklace", "mehfil-ruby-kada"]} />
        <Link to="/" aria-label="Rajani Jewels home" className="footer-logo"><Logo /></Link>
        <p>Fine jewellery for every celebration. Designed around light, made to be worn often and kept for a long time.</p>
        <ul className="social">{Object.entries(BRAND.social).map(([n, href]) => <li key={n}><a href={href} target="_blank" rel="noreferrer" aria-label={`Rajani Jewels on ${n}`}><svg viewBox="0 0 24 24" aria-hidden>{SOCIAL[n]}</svg></a></li>)}</ul>
        <JewelBox className="right" to="/shop/new-arrivals" label="See our new arrivals" pieces={["aria-solitaire-ring", "scarlet-drop-earrings", "midnight-heart-pendant"]} />
      </div>
      <div className="wrap"><div className="gold-rule" aria-hidden><i /></div></div>
      <div className="wrap footer-news">
        <div><h2>Letters from the atelier</h2><p>New pieces and private previews, about twice a month.</p></div>
        <NewsletterForm source="footer" />
      </div>
      <div className="wrap footer-cols">
        {cols.map(([title, links]) => (
          <details key={title} open className="foot-col" ref={(el) => { if (el && !el.dataset.init) { el.dataset.init = "1"; if (matchMedia("(max-width: 700px)").matches) el.open = false; } }}>
            <summary onClick={(e) => { if (!matchMedia("(max-width: 700px)").matches) e.preventDefault(); }}>{title}<Icon name="plus" /></summary>
            <ul className={links.length > 6 ? "wide" : ""}>{links.map(([l, to]) => <li key={l}><Link to={to}>{l}</Link></li>)}</ul>
          </details>
        ))}
        <address className="foot-contact">
          <h3>Speak to us</h3>
          {BRAND.phone && <a href={`tel:${BRAND.phone.replace(/\s/g, "")}`}>{BRAND.phone}</a>}
          {BRAND.email && <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>}
          <p><Link className="link" to="/contact">Write to our team</Link></p>
          <p>{BRAND.hours}</p>
          {BRAND.address && <p>{BRAND.address}</p>}
        </address>
      </div>
      <div className="wrap footer-end">
        <p>© {new Date().getFullYear()} {BRAND.legalName}. All rights reserved.</p>
        <ul className="pay" aria-label="Payment methods">{PAY.map(([n, art]) => <li key={n}><svg viewBox="0 0 48 31" role="img" aria-label={n}><rect x=".5" y=".5" width="47" height="30" rx="3" fill="none" stroke="currentColor" opacity=".45" />{art}</svg></li>)}</ul>
      </div>
    </footer>
  );
}

export function BagLines() {
  const { data } = useQuote();
  const set = useStore((s) => s.set);
  const lines = useStore((s) => s.lines);
  const shown = data?.items.filter((i) => lines.some((l) => l.product === i.product.id && l.size === i.size)) ?? [];
  return (
    <div>
      {shown.map(({ product: p, size, available }) => {
        const qty = lines.find((l) => l.product === p.id && l.size === size)?.qty ?? 1;
        return (
          <div className="bag-line" key={p.id + size}>
            <Link to={`/product/${p.slug}`} onClick={() => set({ bagOpen: false })} tabIndex={-1}><img src={p.images[0]?.small} alt="" width={160} height={200} /></Link>
            <div className="stack" style={{ gap: ".35rem" }}>
              <h3><Link to={`/product/${p.slug}`} onClick={() => set({ bagOpen: false })}>{p.name}</Link></h3>
              <p className="muted small">{p.purity}{size && `, size ${size}`}</p>
              {!available && <p className="err">{p.stock ? `Only ${p.stock} available` : "Sold out. Remove it to continue."}</p>}
              <div className="row between">
                <Qty value={qty} label={p.name} max={p.stock} onChange={(n) => setQty(p.id, size, n)} />
                <span className="num">{inr(p.price * qty)}</span>
              </div>
              <button type="button" className="link small" style={{ justifySelf: "start" }} onClick={() => setQty(p.id, size, 0)}>Remove<span className="sr"> {p.name}</span></button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function BagDrawer() {
  const { bagOpen, lines, set } = useStore();
  const { data } = useQuote();
  const nav = useNavigate();
  const close = () => set({ bagOpen: false });
  const go = (to: string) => { close(); nav(to); };
  const left = data ? data.freeShippingOver - (data.subtotal - data.discount) : 0;
  return (
    <Drawer open={bagOpen} onClose={close} title="Your bag" foot={lines.length > 0 && data ? (
      <>
        <p className="small">{left > 0 ? `Add ${inr(left)} more for free delivery.` : "Your order is delivered free."}</p>
        <div className="sums"><div className="total"><span>Subtotal</span><span>{inr(data.subtotal)}</span></div></div>
        <button type="button" className="btn wide" onClick={() => go("/checkout")}>CHECK OUT</button>
        <button type="button" className="btn line wide" onClick={() => go("/bag")}>VIEW BAG</button>
      </>
    ) : undefined}>
      {lines.length ? <BagLines /> : (
        <div className="empty"><Crest /><h2>Nothing here yet</h2><p>Pieces you choose will wait for you in this bag.</p><button type="button" className="btn" onClick={() => go("/shop")}>Start browsing</button></div>
      )}
    </Drawer>
  );
}

export function Toasts() {
  const toast = useStore((s) => s.toast);
  return (
    <div aria-live="polite">
      <AnimatePresence>{toast && <motion.div key={toast.id} className={`toast ${toast.tone}`} initial={{ opacity: 0, y: 20, x: "-50%" }} animate={{ opacity: 1, y: 0, x: "-50%" }} exit={{ opacity: 0, y: 10, x: "-50%" }}>{toast.text}</motion.div>}</AnimatePresence>
    </div>
  );
}

export function PageWait() {
  return <div className="page-wait" role="status" aria-label="Loading"><Crest className="pulse" /></div>;
}

export function Shell() {
  const { pathname, hash } = useLocation();
  useQuote();
  useEffect(() => {
    if (!hash) return void window.scrollTo({ top: 0, behavior: "instant" });
    let tries = 0;
    const t = setInterval(() => {
      const el = document.getElementById(hash.slice(1));
      if (el) el.scrollIntoView();
      if (el || ++tries > 20) clearInterval(t);
    }, 100);
    return () => clearInterval(t);
  }, [pathname, hash]);
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <GoldDefs />
      <Sparkle />
      <Loader />
      <Header />
      <main id="main" tabIndex={-1} className={pathname === "/" ? "" : "below-header"}>
        <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45 }}>
          <Suspense fallback={<PageWait />}><Outlet /></Suspense>
        </motion.div>
      </main>
      <Footer />
      <BagDrawer />
      <QuickView />
      <Toasts />
    </>
  );
}
