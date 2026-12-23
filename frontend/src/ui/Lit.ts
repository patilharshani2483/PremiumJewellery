/**
 * Touch screens have no hover. There, whatever crosses the middle of the screen gets the class "lit",
 * and the stylesheets give it the same light, lift and sparkle that a pointer gives on hover.
 */
const PIECES = ".party-styles li > a, .card, .bob, .finder-gems button, .cats-row li";

export function startLit() {
  if (typeof matchMedia !== "function" || !matchMedia("(hover: none)").matches) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const io = new IntersectionObserver((list) => {
    for (const e of list) e.target.classList.toggle("lit", e.isIntersecting);
  }, { rootMargin: "-38% 0px -38% 0px" }); // a band across the middle quarter of the screen
  const seen = new WeakSet<Element>();
  const scan = () => document.querySelectorAll(PIECES).forEach((el) => { if (!seen.has(el)) { seen.add(el); io.observe(el); } });
  let queued = 0;
  const mo = new MutationObserver(() => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; scan(); }); });
  scan();
  mo.observe(document.body, { childList: true, subtree: true });
  return () => { io.disconnect(); mo.disconnect(); cancelAnimationFrame(queued); };
}
