import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import { Lines, Rise } from "../ui/reveal";

/** What to look at, and where it lies in the photograph (as parts of its width and height). */
const LOOK = [
  { x: 0.655, y: 0.44, name: "The earrings", text: "Handmade craftsmanship, with strict quality checks at every stage." },
  { x: 0.72, y: 0.6, name: "The choker", text: "BIS hallmarked gold, certified diamonds, and natural gemstones with complete transparency." },
  { x: 0.735, y: 0.69, name: "The drops", text: "Made in Surat, the heart of India's diamond and jewellery industry." },
];
const PHOTO = "/site/slide-1.webp", RATIO = 1672 / 941, ZOOM = 2.2;
const SPRING = { stiffness: 120, damping: 22, mass: 0.6 };

/** A photograph under a jeweller's loupe. The glass follows the pointer or a finger, and travels to each named detail. */
export function Closeup() {
  const frame = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [size, setSize] = useState({ w: 0, h: 0, r: 0 });
  const x = useSpring(0, SPRING), y = useSpring(0, SPRING);
  // The photograph covers the frame, so its own size follows from whichever side is short.
  const w = Math.max(size.w, size.h * RATIO), h = w / RATIO, left = (size.w - w) / 2, top = (size.h - h) / 2;
  const inX = useTransform(() => size.r - (x.get() - left) * ZOOM), inY = useTransform(() => size.r - (y.get() - top) * ZOOM);
  const glassX = useTransform(() => x.get() - size.r), glassY = useTransform(() => y.get() - size.r);
  const { scrollYProgress } = useScroll({ target: frame, offset: ["start end", "start start"] });
  const dim = useTransform(scrollYProgress, [0, 0.7], [0.15, 1]);

  useEffect(() => {
    const el = frame.current!, glass = el.querySelector<HTMLElement>(".loupe")!;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight, r: glass.clientWidth / 2 }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (at < 0 || !size.w) return;
    const keep = (v: number, most: number) => Math.min(most - size.r * 0.8, Math.max(size.r * 0.8, v)); // a narrow screen cuts off part of the photograph
    x.set(keep(left + LOOK[at].x * w, size.w)); y.set(keep(top + LOOK[at].y * h, size.h));
  }, [at, size, left, top, w, h, x, y]);

  const follow = (e: PointerEvent) => {
    const b = frame.current!.getBoundingClientRect();
    setAt(-1); x.set(e.clientX - b.left); y.set(e.clientY - b.top);
  };
  return (
    <section className="closeup" aria-label="Details under the loupe">
      <div className="closeup-frame" ref={frame} onPointerMove={follow} onPointerDown={follow}>
        <motion.img className="closeup-photo" src={PHOTO} alt="A bride in a wine velvet saree wearing a diamond choker and drop earrings" loading="lazy" decoding="async" draggable={false} style={{ opacity: dim }} />
        <motion.div className="loupe" aria-hidden style={{ x: glassX, y: glassY }}><motion.img src={PHOTO} alt="" loading="lazy" decoding="async" style={{ width: w * ZOOM, height: h * ZOOM, x: inX, y: inY }} /></motion.div>
      </div>
      <div className="wrap closeup-in">
        <div className="closeup-words">
          <Lines lines={["Look", <em className="gold">closer</em>]} />
          <ul>
            {LOOK.map((l, i) => (
              <li key={l.name} className={i === at ? "on" : ""}>
                <button type="button" aria-expanded={i === at} onClick={() => setAt(i)}>{l.name}</button>
                <div className="closeup-text"><p>{l.text}</p></div>
              </li>
            ))}
          </ul>
          <Rise><Link className="btn line" to="/about">Our story</Link></Rise>
        </div>
      </div>
    </section>
  );
}
