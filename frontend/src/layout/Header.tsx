import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ANNOUNCEMENTS, NAV, type NavItem } from "../config";
import { api, inr, type Listing } from "../lib/api";
import { signOut, oops, useStore } from "../lib/store";
import { Drawer, Icon } from "../ui/kit";
import { Logo } from "../ui/Logo";

function Announce() {
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (hold) return;
    const t = setInterval(() => setI((v) => (v + 1) % ANNOUNCEMENTS.length), 5000);
    return () => clearInterval(t);
  }, [hold]);
  const step = (d: number) => setI((v) => (v + d + ANNOUNCEMENTS.length) % ANNOUNCEMENTS.length);
  return (
    <div className="announce" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
      <button type="button" aria-label="Previous message" onClick={() => step(-1)}><Icon name="left" /></button>
      <div className="announce-text">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={i} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.35 }}><Link to={ANNOUNCEMENTS[i].to}>{ANNOUNCEMENTS[i].text}</Link></motion.span>
        </AnimatePresence>
      </div>
      <button type="button" aria-label="Next message" onClick={() => step(1)}><Icon name="right" /></button>
    </div>
  );
}

export function SearchPanel({ onDone }: { onDone?: () => void }) {
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const nav = useNavigate();
  useEffect(() => { const t = setTimeout(() => setTerm(q.trim()), 220); return () => clearTimeout(t); }, [q]);
  const { data, isFetching } = useQuery({ queryKey: ["suggest", term], queryFn: ({ signal }) => api<Listing>(`/products?limit=5&q=${encodeURIComponent(term)}`, { signal }), enabled: term.length > 1, placeholderData: (p) => p });
  const go = (e: FormEvent) => { e.preventDefault(); if (!q.trim()) return; nav(`/shop?q=${encodeURIComponent(q.trim())}`); onDone?.(); };
  return (
    <div className="search-panel">
      <form role="search" onSubmit={go}>
        <Icon name="search" />
        <input data-autofocus type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search rings, pearls, emerald..." aria-label="Search jewellery" maxLength={60} />
        <button type="submit" className="btn slim">Search</button>
      </form>
      {term.length < 2 ? (
        <div className="search-hints"><p className="muted">Try</p>{["Solitaire", "Jhumka", "Pearl", "Emerald", "Tennis"].map((h) => <button type="button" key={h} className="chip" onClick={() => setQ(h)}>{h}</button>)}</div>
      ) : data && data.items.length ? (
        <ul className="search-results">
          {data.items.map((p) => (
            <li key={p.id}><Link to={`/product/${p.slug}`} onClick={onDone}><img src={p.images[0]?.small} alt="" width={64} height={80} /><span><b>{p.name}</b><span className="muted small">{p.purity}</span></span><span className="num">{inr(p.price)}</span></Link></li>
          ))}
          <li><Link className="link" to={`/shop?q=${encodeURIComponent(term)}`} onClick={onDone}>See all {data.total} results</Link></li>
        </ul>
      ) : !isFetching && data ? <p className="muted search-none">Nothing matches “{term}”. Try a stone, a metal or a style.</p> : null}
    </div>
  );
}

function Mega({ item, close }: { item: NavItem; close: () => void }) {
  return (
    <motion.div className="mega" initial={{ opacity: 0, clipPath: "inset(0 0 100% 0)" }} animate={{ opacity: 1, clipPath: "inset(0 0 0% 0)" }} exit={{ opacity: 0, clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 0.42, ease: [0.22, 0.8, 0.24, 1] }}>
      <div className="wrap mega-in">
        <motion.div className="mega-title" key={`${item.label}-t`} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.08 }}>
          <Link to={item.to} onClick={close}>{item.label}</Link>
          <Link className="link" to={item.to} onClick={close}>See everything</Link>
        </motion.div>
        <div className="mega-groups">
          {item.groups.map((g, gi) => (
            <motion.div key={item.label + g.title} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.1 + gi * 0.06 }}>
              <h3>{g.title}</h3>
              <ul>{g.links.map(([l, to]) => <li key={to}><Link to={to} onClick={close}>{l}</Link></li>)}</ul>
            </motion.div>
          ))}
        </div>
        <motion.div key={`${item.label}-i`} initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, delay: 0.08 }}>
          <Link className="mega-photo" to={item.to} onClick={close} tabIndex={-1}><img src={item.image} alt="" /><span>{item.caption}</span></Link>
        </motion.div>
      </div>
    </motion.div>
  );
}

function MobileMenu({ open, close }: { open: boolean; close: () => void }) {
  const [at, setAt] = useState<NavItem | null>(null);
  const user = useStore((s) => s.user);
  useEffect(() => { if (!open) setTimeout(() => setAt(null), 400); }, [open]);
  return (
    <Drawer open={open} onClose={close} title={at ? at.label : "Menu"} side="left" foot={
      <div className="row between">
        <Link className="link" to={user ? "/account" : "/login"} onClick={close}>{user ? "Your account" : "Sign in or register"}</Link>
        <Link className="link" to="/track" onClick={close}>Track an order</Link>
      </div>
    }>
      <AnimatePresence mode="wait" initial={false}>
        {at ? (
          <motion.div key="sub" className="stack" initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }} transition={{ duration: 0.22 }}>
            <button type="button" className="row" onClick={() => setAt(null)}><Icon name="left" /> All categories</button>
            <Link className="mm-photo" to={at.to} onClick={close}><img src={at.image} alt="" /><span>See all {at.label.toLowerCase()}</span></Link>
            {at.groups.map((g) => <div key={g.title} className="mm-group"><h3>{g.title}</h3><ul>{g.links.map(([l, to]) => <li key={to}><Link to={to} onClick={close}>{l}</Link></li>)}</ul></div>)}
          </motion.div>
        ) : (
          <motion.ul key="root" className="mm-root" initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -40, opacity: 0 }} transition={{ duration: 0.22 }}>
            {NAV.map((n) => <li key={n.label}><button type="button" onClick={() => setAt(n)}><img src={n.image} alt="" width={48} height={48} loading="lazy" /><span>{n.label}</span><Icon name="right" /></button></li>)}
          </motion.ul>
        )}
      </AnimatePresence>
    </Drawer>
  );
}

export function Header() {
  const { pathname } = useLocation();
  const { user, lines, wished, searchOpen, set } = useStore();
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menu, setMenu] = useState<NavItem | null>(null);
  const [mobile, setMobile] = useState(false);
  const [acct, setAcct] = useState(false);
  const timer = useRef(0);
  const nav = useNavigate();
  const home = pathname === "/";
  const count = lines.reduce((s, l) => s + l.qty, 0);

  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      setSolid(y > 40);
      if (Math.abs(y - last) > 6) { setHidden(y > last && y > 500); last = y; }
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => { setMenu(null); setAcct(false); setMobile(false); set({ searchOpen: false }); }, [pathname]);

  const hover = (n: NavItem | null, wait: number) => { clearTimeout(timer.current); timer.current = window.setTimeout(() => setMenu(n), wait); };
  const close = () => { clearTimeout(timer.current); setMenu(null); };
  const leave = async () => { try { await signOut(); nav("/"); } catch (e) { oops(e); } };

  return (
    <>
      <header className={`header ${home && !solid && !menu ? "over" : "solid"} ${hidden && !menu && !acct ? "tucked" : ""}`} onKeyDown={(e) => { if (e.key === "Escape") { close(); setAcct(false); } }}>
        <i className="scroll-line" aria-hidden />
        <Announce />
        <div className="wrap bar">
          <div className="bar-left">
            <button type="button" className="icon-btn burger" aria-label="Open menu" onClick={() => setMobile(true)}><Icon name="menu" /></button>
            <button type="button" className="search-pill" aria-label="Search jewellery" onClick={() => set({ searchOpen: true })}><Icon name="search" /><span>Search jewellery</span></button>
          </div>
          <Link to="/" className="brand" aria-label="Rajani Jewels home"><Logo /></Link>
          <div className="bar-right">
            <div className="acct" onMouseLeave={() => setAcct(false)}>
              <button type="button" className="icon-btn" aria-label={user ? `Account menu for ${user.name}` : "Account"} aria-expanded={acct} onClick={() => setAcct((v) => !v)}><Icon name="user" /></button>
              <AnimatePresence>
                {acct && (
                  <motion.div className="acct-menu" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
                    {user ? (
                      <>
                        <p className="muted small">Signed in as {user.name}</p>
                        <Link to="/account">Profile</Link><Link to="/account/orders">Orders</Link><Link to="/account/addresses">Addresses</Link>
                        {user.role === "admin" && <Link to="/admin">Admin dashboard</Link>}
                        <button type="button" onClick={() => void leave()}>Sign out</button>
                      </>
                    ) : <><Link className="btn slim" to="/login">Sign in</Link><Link to="/register">Create an account</Link><Link to="/track">Track an order</Link></>}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <Link to="/wishlist" className="icon-btn badge-host" aria-label={`Wishlist, ${wished.length} saved`}><Icon name="heart" />{wished.length > 0 && <b className="badge num">{wished.length}</b>}</Link>
            <button type="button" className="icon-btn badge-host" aria-label={`Shopping bag, ${count} items`} onClick={() => set({ bagOpen: true })}>
              <Icon name="bag" />{count > 0 && <motion.b key={count} className="badge num" initial={{ scale: 1.7 }} animate={{ scale: 1 }}>{count}</motion.b>}
            </button>
          </div>
        </div>
        <nav className="nav" aria-label="Main" onMouseLeave={() => hover(null, 160)}>
          <ul className="wrap">
            {NAV.map((n) => (
              <li key={n.label} onMouseEnter={() => hover(n, menu ? 40 : 110)} className={menu?.label === n.label ? "on" : ""}>
                <NavLink to={n.to} onClick={close}>{n.label}</NavLink>
                <button type="button" aria-label={`${n.label} menu`} aria-expanded={menu?.label === n.label} onClick={() => setMenu(menu?.label === n.label ? null : n)}><Icon name="down" /></button>
                {menu?.label === n.label && <motion.i layoutId="nav-line" className="nav-line" />}
              </li>
            ))}
          </ul>
          <AnimatePresence>{menu && <Mega key="mega" item={menu} close={close} />}</AnimatePresence>
        </nav>
      </header>
      <AnimatePresence>{menu && <motion.div className="scrim nav-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />}</AnimatePresence>
      <MobileMenu open={mobile} close={() => setMobile(false)} />
      <Drawer open={searchOpen} onClose={() => set({ searchOpen: false })} title="Search" side="left"><SearchPanel onDone={() => set({ searchOpen: false })} /></Drawer>
    </>
  );
}
