import { AnimatePresence, motion } from "framer-motion";
import { Suspense, useEffect } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { inr } from "../lib/api";
import { setQty, useQuote, useStore } from "../lib/store";
import { Drawer, Qty, QuickView } from "../ui/kit";
import { startTilt } from "../ui/tilt";
import { startLit } from "../ui/Lit";
import { Crest } from "../ui/Logo";
import { TabBar, Thread } from "./Extras";
import { Footer } from "./Footer";
import { Header } from "./Header";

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
        <button type="button" className="btn wide" onClick={() => go("/checkout")}>Check out</button>
        <button type="button" className="btn line wide" onClick={() => go("/bag")}>View bag</button>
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
  useEffect(startTilt, []);
  useEffect(startLit, []);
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
      <Header />
      <main id="main" tabIndex={-1} className={pathname === "/" ? "" : "below-header"}>
        <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
          <Suspense fallback={<PageWait />}><Outlet /></Suspense>
        </motion.div>
      </main>
      <Footer />
      <Thread />
      <TabBar />
      <BagDrawer />
      <QuickView />
      <Toasts />
    </>
  );
}
