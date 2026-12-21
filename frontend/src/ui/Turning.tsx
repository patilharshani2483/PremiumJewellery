import { useEffect, useRef, useState } from "react";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || Boolean((navigator as { connection?: { saveData?: boolean } }).connection?.saveData);

/** Turning films wait until the page itself has arrived, so the photographs and the opening film come first. */
const settled = new Promise<void>((done) => { const soon = () => setTimeout(done, 1200); if (document.readyState === "complete") soon(); else addEventListener("load", soon, { once: true }); });

/**
 * A piece turning through a full circle, filmed from its own 3D model. It loads when it comes near, plays only while it can be seen,
 * and stays hidden until its first frame is ready, so the still picture underneath is never replaced by a blank.
 */
export function Turning({ src, play = true, restart = 0, className = "" }: { src: string; play?: boolean; restart?: number; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  const [on, setOn] = useState(false);
  const [gone, setGone] = useState(calm);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let here = true;
    const a = new IntersectionObserver(([e]) => { if (e.isIntersecting) { a.disconnect(); void settled.then(() => here && setNear(true)); } }, { rootMargin: "120px" });
    const b = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.2 });
    a.observe(el);
    b.observe(el);
    return () => { here = false; a.disconnect(); b.disconnect(); };
  }, []);
  useEffect(() => {
    const v = ref.current;
    if (!v || !near) return;
    if (play && seen) void v.play().catch(() => {}); else v.pause();
  }, [play, seen, near]);
  useEffect(() => { if (restart && ref.current) ref.current.currentTime = 0; }, [restart]);
  if (gone) return null;
  return <video ref={ref} className={`turning ${on ? "on" : ""} ${className}`} src={near ? src : undefined} muted loop playsInline preload="auto" disablePictureInPicture tabIndex={-1} aria-hidden onPlaying={() => setOn(true)} onError={() => near && setGone(true)} />;
}
