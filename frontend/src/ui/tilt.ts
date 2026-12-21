/** Cards and pictures lean a few degrees toward a mouse, and a soft light follows it. One listener serves the whole site; touch screens and reduced motion are left alone. */
export function startTilt() {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return () => undefined;
  let at: HTMLElement | null = null;
  let frame = 0;
  const rest = (el: HTMLElement | null) => { for (const v of ["--rx", "--ry", "--lit"]) el?.style.removeProperty(v); };
  const move = (e: PointerEvent) => {
    const { clientX, clientY, target } = e;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const host = (target as Element | null)?.closest?.(".card, [data-tilt]");
      const el = host && (host.matches("[data-tilt]") ? (host as HTMLElement) : host.querySelector<HTMLElement>("[data-tilt]"));
      if (at !== el) { rest(at); at = el ?? null; }
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
      const y = Math.min(1, Math.max(0, (clientY - r.top) / r.height));
      const max = r.width > 500 ? 3 : 6;
      el.style.setProperty("--ry", `${((x - 0.5) * 2 * max).toFixed(2)}deg`);
      el.style.setProperty("--rx", `${((0.5 - y) * 2 * max).toFixed(2)}deg`);
      el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
      el.style.setProperty("--lit", "1");
    });
  };
  const leave = () => { cancelAnimationFrame(frame); rest(at); at = null; };
  document.addEventListener("pointermove", move, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave);
  return () => { document.removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", leave); leave(); };
}
