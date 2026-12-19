/** Building blocks shared by the homepage sections. */
import { useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { api, type Listing } from "../lib/api";
export { Rosette } from "../ui/Rosette";

gsap.registerPlugin(ScrollTrigger);
gsap.config({ nullTargetWarn: false }); // sections whose products are still loading have nothing to animate yet
export { gsap, ScrollTrigger };
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Scroll choreography for one section. Skipped entirely when the visitor prefers reduced motion. */
export function useScene(ref: RefObject<HTMLElement | null>, build: (q: (s: string) => Element[]) => void | (() => void), deps: unknown[] = []) {
  useEffect(() => {
    const mm = gsap.matchMedia(ref);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(ref);
      // floating jewellery drifts at its own depth while the section passes
      for (const el of q(".cut[data-d]") as HTMLElement[]) {
        const d = Number(el.dataset.d);
        gsap.fromTo(el, { y: d }, { y: -d, rotate: d / 14, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: 0.6 } });
      }
      return build(q);
    });
    return () => mm.revert();
  }, deps);
}
export const list = (q: string) => () => api<Listing>(`/products?${q}`);
export const photo = (n: string, s = false) => `/photos/${n}${s ? "-s" : ""}.webp`;
export const Photo = ({ n, alt, className, sizes = "50vw" }: { n: string; alt: string; className?: string; sizes?: string }) => (
  <img className={className} src={photo(n, true)} srcSet={`${photo(n, true)} 800w, ${photo(n)} 1800w`} sizes={sizes} alt={alt} loading="lazy" decoding="async" />
);
export const Words = ({ children }: { children: string }) => (
  <>{children.split(" ").map((w, i) => <span key={i}><span className="w"><span className="wi">{w}</span></span>{" "}</span>)}</>
);

/** A floating piece of jewellery on a transparent ground. Purely decorative. */
export const Cut = ({ slug, className = "", depth = 60 }: { slug: string; className?: string; depth?: number }) => (
  <span className={`cut ${className}`} data-d={depth} aria-hidden><img src={`/products/${slug}/cut.webp`} alt="" loading="lazy" decoding="async" /></span>
);

/** Tilts toward the pointer; children may sit at their own translateZ. */
export function tilt(strength = 12) {
  return {
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType !== "mouse" || calm()) return;
      const el = e.currentTarget;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      el.style.setProperty("--ry", `${(x - 0.5) * strength}deg`);
      el.style.setProperty("--rx", `${(0.5 - y) * strength}deg`);
      el.style.setProperty("--mx", `${x * 100}%`);
      el.style.setProperty("--my", `${y * 100}%`);
    },
    onPointerLeave: (e: PointerEvent<HTMLElement>) => ["--rx", "--ry"].forEach((k) => e.currentTarget.style.removeProperty(k)),
  };
}

/** Is the element near the screen? Used to start and stop anything that costs battery. */
export function useNear<T extends HTMLElement>(margin = "0px") {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: margin });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, [margin]);
  return [ref, near] as const;
}

/**
 * A background film. The poster is always underneath, so a slow, blocked or failed video still leaves a finished picture.
 * Loads only when close, plays only while visible, and can be paused by the visitor.
 */
export function Film({ name, solo = false }: { name: string; solo?: boolean }) {
  const [box, near] = useNear<HTMLDivElement>("300px");
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState("");
  const [paused, setPaused] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [small] = useState(() => !solo && matchMedia("(max-width: 800px)").matches);
  const file = `/film/${name}${small ? "-m" : ""}`;
  useEffect(() => {
    const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (near && !src && !calm() && !saver) setSrc(`${file}.mp4`);
    const v = video.current;
    if (!v || !src) return;
    if (near && !paused) void v.play().catch(() => {});
    else v.pause();
  }, [near, src, paused, file]);
  return (
    <div className="film" ref={box}>
      <img src={`${file}.webp`} alt="" loading="lazy" decoding="async" />
      {src && <video ref={video} src={src} muted loop playsInline preload="auto" disablePictureInPicture tabIndex={-1} aria-hidden className={playing ? "on" : ""} onPlaying={() => setPlaying(true)} onError={() => { setPlaying(false); setSrc(""); setPaused(true); }} />}
      {playing && <button type="button" className="film-toggle" aria-label={paused ? "Play film" : "Pause film"} onClick={() => setPaused(!paused)}><svg viewBox="0 0 24 24" aria-hidden>{paused ? <path d="M8 5v14l11-7Z" /> : <path d="M7 5h3.500v14H7ZM13.500 5H17v14h-3.500Z" />}</svg></button>}
    </div>
  );
}

/** Gold dust with the odd four-point sparkle, on a plain 2D canvas. */
export function GoldDust({ n = 46 }: { n?: number }) {
  const [box, near] = useNear<HTMLDivElement>("60px");
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!near || calm()) return;
    const c = canvas.current!;
    const x = c.getContext("2d")!;
    const dpr = Math.min(1.5, devicePixelRatio);
    let w = 0, h = 0, raf = 0, last = performance.now();
    const fit = () => { w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(c);
    const bits = Array.from({ length: innerWidth < 800 ? Math.round(n / 2) : n }, () => ({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random() * 1.7, v: 0.006 + Math.random() * 0.014, p: Math.random() * 7, star: Math.random() < 0.2 }));
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      x.clearRect(0, 0, w, h);
      for (const b of bits) {
        b.y -= b.v * dt;
        b.p += dt * (0.7 + b.s * 0.5);
        if (b.y < -0.03) { b.y = 1.03; b.x = Math.random(); }
        const a = Math.pow(0.5 + 0.5 * Math.sin(b.p), 3);
        const px = b.x * w + Math.sin(b.p * 0.4) * 14, py = b.y * h;
        x.globalAlpha = 0.15 + a * 0.85;
        x.fillStyle = "#f4d596";
        x.beginPath();
        if (b.star) {
          const r = b.s * 5.5 * a + 1;
          x.moveTo(px, py - r); x.quadraticCurveTo(px, py, px + r, py); x.quadraticCurveTo(px, py, px, py + r); x.quadraticCurveTo(px, py, px - r, py); x.quadraticCurveTo(px, py, px, py - r);
        } else x.arc(px, py, b.s, 0, 7);
        x.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [near, n]);
  return <div className="dust" ref={box} aria-hidden><canvas ref={canvas} /></div>;
}
