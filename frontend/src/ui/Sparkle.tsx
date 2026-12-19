import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function spark(x: number, y: number, dx: number, dy: number, size: number) {
  const i = document.createElement("i");
  i.className = "spark";
  i.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;--dx:${dx}px;--dy:${dy}px`;
  i.onanimationend = () => i.remove();
  document.body.append(i);
}

/** Site-wide light: a gold trail behind the mouse, a burst when something is pressed, and a band of light between pages. Decorative only. */
export function Sparkle() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (still()) return;
    let last = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.timeStamp - last < 70) return;
      last = e.timeStamp;
      spark(e.clientX + (Math.random() - 0.5) * 18, e.clientY + (Math.random() - 0.5) * 18, (Math.random() - 0.5) * 30, 24 + Math.random() * 26, 6 + Math.random() * 9);
    };
    const press = (e: MouseEvent) => {
      const t = (e.target as Element).closest?.(".btn, .card-wish, .card-actions button, .occ-tile a, .jbox, .arch");
      if (!t || !(e.clientX || e.clientY)) return;
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2, r = 40 + Math.random() * 45;
        spark(e.clientX, e.clientY, Math.cos(a) * r, Math.sin(a) * r, 8 + Math.random() * 10);
      }
    };
    addEventListener("pointermove", move, { passive: true });
    addEventListener("click", press);
    return () => { removeEventListener("pointermove", move); removeEventListener("click", press); };
  }, []);
  return <i key={pathname} className="page-light" aria-hidden />;
}
