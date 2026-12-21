import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import { useStore } from "../lib/store";
import { Icon } from "../ui/kit";

/** On wide screens a fine chain is let down the edge of the page as it is read. The stone at its end goes back to the top. */
export function Thread() {
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.4 });
  const y = useTransform(smooth, [0, 1], ["0vh", "78vh"]);
  const opacity = useTransform(scrollYProgress, [0.02, 0.06], [0, 1]);
  const visibility = useTransform(scrollYProgress, (v) => (v > 0.03 ? "visible" : "hidden"));
  return (
    <motion.div className="thread" style={{ opacity, visibility }}>
      <motion.i style={{ height: y }} aria-hidden />
      <motion.button type="button" style={{ y }} aria-label="Back to top" onClick={() => scrollTo({ top: 0, behavior: "smooth" })}>
        <svg viewBox="0 0 24 30" aria-hidden><path d="M12 1 22 11 12 29 2 11Z" /><path d="M2 11h20M12 1 8 11l4 18 4-18Z" /></svg>
      </motion.button>
    </motion.div>
  );
}

const TABS = [["Home", "/", "home"], ["Shop", "/shop", "grid"], ["Find", "/#find", "spark"], ["Saved", "/wishlist", "heart"], ["You", "/account", "user"]] as const;
/** Phones and small tablets: the five places people go, under the thumb. It steps aside where the page has its own button at the bottom. */
export function TabBar() {
  const { pathname, hash } = useLocation();
  const saved = useStore((s) => s.wished.length);
  if (/^\/(product|checkout)/.test(pathname)) return null;
  const finding = pathname === "/" && hash === "#find";
  return (
    <nav className="tabbar" aria-label="Quick links">
      {TABS.map(([label, to, icon]) => {
        const on = label === "Find" ? finding : label === "Home" ? pathname === "/" && !finding : pathname.startsWith(to);
        const again = () => { if (label === "Find") document.getElementById("find")?.scrollIntoView({ behavior: "smooth" }); else if (on) scrollTo({ top: 0, behavior: "smooth" }); };
        return (
          <Link key={label} to={to} className={on ? "on" : ""} aria-current={on ? "page" : undefined} onClick={again}>
            {on && <motion.i layoutId="tab" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
            <Icon name={icon} />{label}{label === "Saved" && saved > 0 && <b className="badge num">{saved}</b>}
          </Link>
        );
      })}
    </nav>
  );
}
