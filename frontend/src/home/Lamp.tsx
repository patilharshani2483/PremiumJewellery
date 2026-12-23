import { motion, useReducedMotion, type PanInfo } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../ui/kit";
import { EASE } from "../ui/reveal";

/** Real pieces from the house's own films (public/light), each on true black with its own reflection. */
const PIECES = [
  { id: "21", label: "Diamond bangles", to: "/shop/bangle-bracelet?type=bangle" }, { id: "10", label: "Diamond earrings", to: "/shop/earrings" },
  { id: "09", label: "Gold bracelet", to: "/product/bracelet-29979" }, { id: "23", label: "Diamond necklace", to: "/shop/necklace-set?type=necklace" },
  { id: "07", label: "Red and white bangles", to: "/shop/bangle-bracelet?type=bangle" }, { id: "15", label: "Yellow stone ring", to: "/shop/rings-nose?type=womens-ring" },
];
const DWELL = 8000, DARK = 620;
/** Phones get films cut at 540 px: a third of the weight, and no difference at that size. */
const SMALL = typeof matchMedia === "function" && matchMedia("(max-width: 700px)").matches;
const saver = () => Boolean((navigator as { connection?: { saveData?: boolean } }).connection?.saveData);

/**
 * The opening: a dark room and one lamp. The lamp wanders between the words and the jewellery by itself, and follows a mouse or a finger.
 * Every eight seconds it goes out and comes back on over another piece, which keeps turning in its light.
 */
export function Lamp() {
  const calm = useReducedMotion() || saver();
  const room = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), head = useRef<HTMLHeadingElement>(null);
  const hand = useRef<{ x: number; y: number; at: number } | null>(null);
  const [at, setAt] = useState(0);
  const [lit, setLit] = useState(false);
  const [paused, setPaused] = useState(false);
  const [seen, setSeen] = useState(true);
  const [ready, setReady] = useState(false); // the next film is fetched only once the first one runs
  const live = seen && !paused && !calm;
  const swap = useRef(0);

  useEffect(() => {
    const on = setTimeout(() => setLit(true), 350);
    const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.12 });
    o.observe(room.current!);
    return () => { clearTimeout(on); clearTimeout(swap.current); o.disconnect(); };
  }, []);

  const pick = (i: number) => {
    const to = (i + PIECES.length) % PIECES.length;
    if (to === at) return;
    clearTimeout(swap.current);
    if (calm) return setAt(to);
    setLit(false);
    swap.current = window.setTimeout(() => { setAt(to); setLit(true); }, DARK);
  };
  useEffect(() => {
    if (!live || !lit) return;
    const t = setTimeout(() => { if (!document.hidden) pick(at + 1); }, DWELL);
    return () => clearTimeout(t);
  }, [live, lit, at]); // eslint-disable-line react-hooks/exhaustive-deps

  /* The lamp. Positions are measured from the room's own corner and handed to CSS. */
  useEffect(() => {
    const r = room.current!;
    let w = 0, h = 0, s = { x: 0, y: 0, d: 0 }, t = { x: 0, y: 0 }, x = 0, y = 0, frame = 0, began = performance.now();
    const place = () => {
      const from = Math.min(w * 0.62, s.x), dx = x - from, dy = y + 90;
      const put = (k: string, v: number, u = "px") => r.style.setProperty(k, v.toFixed(1) + u);
      put("--from", from); put("--long", Math.hypot(dx, dy) + s.d * 0.42); put("--lean", (Math.atan2(-dx, dy) * 180) / Math.PI, "deg");
      put("--lx", x); put("--px", x - s.x + s.d / 2); put("--py", y - s.y + s.d / 2); put("--tx", x - t.x); put("--ty", y - t.y);
    };
    const measure = () => {
      const a = r.getBoundingClientRect(), b = stage.current!.getBoundingClientRect(), c = head.current!.getBoundingClientRect();
      w = a.width; h = a.height;
      s = { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, d: b.width };
      t = { x: c.left - a.left, y: c.top - a.top };
      if (!x) { x = s.x; y = s.y; }
      if (!live) { x = s.x; y = s.y; }
      place();
    };
    const ro = new ResizeObserver(measure);
    ro.observe(r); ro.observe(head.current!);
    measure();
    const step = (now: number) => {
      const k = (now - began) / 1000, p = hand.current && now - hand.current.at < 2600 ? hand.current : null;
      const away = Math.max(0, Math.sin(k * 0.55 - 0.5)) ** 2; // most of the time over the piece, now and then across the words
      const side = w > 800 ? (t.x + w * 0.2 - s.x) * 0.8 : Math.sin(k * 0.8) * s.d * 0.16, down = w > 800 ? 0 : (t.y + 50 - s.y) * 0.75;
      const gx = p ? p.x : s.x + away * side + Math.sin(k * 0.9) * s.d * 0.09, gy = p ? p.y : s.y + away * down + Math.cos(k * 0.7) * s.d * 0.05;
      x += (gx - x) * (p ? 0.09 : 0.035); y += (Math.min(gy, h) - y) * (p ? 0.09 : 0.035);
      place();
      frame = requestAnimationFrame(step);
    };
    if (live) frame = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(frame); ro.disconnect(); };
  }, [live]);

  const next = (at + 1) % PIECES.length;
  const p = PIECES[at];
  return (
    <motion.section ref={room} className="lamp" data-lit={lit} data-live={live} aria-label="Rajani Jewels, pieces in the light"
      onPointerMove={(e) => { const b = room.current!.getBoundingClientRect(); hand.current = { x: e.clientX - b.left, y: e.clientY - b.top, at: performance.now() }; }}
      onPanEnd={(_: unknown, m: PanInfo) => { if (Math.abs(m.offset.x) > 60 && Math.abs(m.offset.x) > Math.abs(m.offset.y) * 1.4) pick(at + (m.offset.x < 0 ? 1 : -1)); }}>
      <i className="lamp-beam" aria-hidden />
      <div className="lamp-stage" ref={stage}>
        <i className="lamp-pool" aria-hidden />
        {(ready && !calm ? [at, next] : [at]).map((i) => <Film key={PIECES[i].id} id={PIECES[i].id} label={PIECES[i].label} on={i === at} play={i === at && seen && !paused} still={Boolean(calm)} started={() => setReady(true)} />)}
      </div>
      <div className="wrap lamp-copy">
        <h1 ref={head}>Every love<br />has a story</h1>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.7, ease: EASE }}>
          <p>Discover the beauty of timeless jewellery.</p>
          <div className="row"><Link className="btn" to="/collections">Explore collection</Link><Link className="link" to="/shop/rings-nose">Shop rings</Link></div>
        </motion.div>
      </div>
      <div className="wrap lamp-foot">
        <p className="lamp-now"><Link to={p.to}>{p.label}<Icon name="right" /></Link></p>
        <ul>{PIECES.map((c, i) => <li key={c.id} className={i === at ? "on" : ""}><button type="button" aria-label={`Light up: ${c.label}`} aria-pressed={i === at} onClick={() => pick(i)}><i><b key={`${at}-${lit}-${live}`} /></i><span>{c.label}</span></button></li>)}</ul>
        {!calm && <button type="button" className="icon-btn lamp-hold" aria-label={paused ? "Start moving" : "Stop moving"} aria-pressed={paused} onClick={() => setPaused((v) => !v)}><Icon name={paused ? "play" : "pause"} /></button>}
      </div>
    </motion.section>
  );
}

function Film({ id, label, on, play, still, started }: { id: string; label: string; on: boolean; play: boolean; still: boolean; started: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (play) void v.play().catch(() => {}); else v.pause();
  }, [play]);
  return (
    <span className={`lamp-film ${on ? "on" : ""}`}>
      <img src={`/light/${id}.webp`} alt={on ? label : ""} fetchPriority={on ? "high" : "low"} draggable={false} />
      {!still && <video ref={ref} className={moving ? "on" : ""} src={`/light/${id}${SMALL ? "-m" : ""}.mp4`} muted loop playsInline preload="auto" disablePictureInPicture tabIndex={-1} aria-hidden onPlaying={() => { setMoving(true); started(); }} />}
    </span>
  );
}
