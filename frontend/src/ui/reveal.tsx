/** The site's motion vocabulary: lines of type rise from behind an edge, pictures open and settle, everything else simply arrives. MotionConfig in main.tsx removes the movement for visitors who ask for less. */
import { motion, useScroll, useTransform } from "framer-motion";
import { Fragment, useRef, type ReactNode } from "react";
import { focusOf } from "../config";

export const EASE = [0.22, 0.8, 0.24, 1] as const;

export const Rise = ({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) => (
  <motion.div className={className} initial={{ opacity: 0.2, y: 44, rotateX: 9, transformPerspective: 1100 }} whileInView={{ opacity: 1, y: 0, rotateX: 0 }} viewport={{ once: true, margin: "0px 60px 2% 60px" }} transition={{ duration: 0.8, delay, ease: EASE }}>{children}</motion.div>
);

/** Heading lines, each lifted into view. `now` plays at once instead of on scroll. */
export function Lines({ lines, as = "h2", now = false, delay = 0 }: { lines: ReactNode[]; as?: "h1" | "h2" | "p"; now?: boolean; delay?: number }) {
  const Tag = motion[as];
  return (
    <Tag className="lines" initial="hide" {...(now ? { animate: "show" } : { whileInView: "show", viewport: { once: true, margin: "0px 0px -10% 0px" } })} transition={{ staggerChildren: 0.12, delayChildren: delay }}>
      {lines.map((l, i) => <Fragment key={i}><span className="line-box"><motion.span variants={{ hide: { y: "112%" }, show: { y: 0, transition: { duration: 1.15, ease: [0.16, 1, 0.3, 1] } } }}>{l} </motion.span></span></Fragment>)}
    </Tag>
  );
}

/** A photograph that opens from below and drifts slightly slower than the page. */
export function Picture({ name, src = `/photos/${name}.webp`, small = `/photos/${name}-s.webp`, alt, sizes = "50vw", className = "", position = focusOf(src), tilt = false }: { name?: string; src?: string; small?: string; alt: string; sizes?: string; className?: string; position?: string; tilt?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-4%", "4%"]);
  return (
    <motion.div className={`picture ${className}`} ref={ref} data-tilt={tilt || undefined} initial="hide" whileInView="show" viewport={{ once: true, margin: "0px 0px 0px 0px" }}>
      <motion.div className="picture-in" variants={{ hide: { clipPath: "inset(100% 0% 0% 0%)" }, show: { clipPath: "inset(0% 0% 0% 0%)", transition: { duration: 1.3, ease: [0.65, 0, 0.15, 1] } } }}>
        <motion.img src={small} srcSet={`${small} 800w, ${src} 1800w`} sizes={sizes} alt={alt} loading="lazy" decoding="async" style={{ y, scale: 1.1, objectPosition: position }} />
      </motion.div>
    </motion.div>
  );
}

/** A gold hairline drawn across the page where a new chapter begins. */
export const Rule = () => <motion.i className="rule" aria-hidden initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1.6, ease: [0.65, 0, 0.15, 1] }} />;
