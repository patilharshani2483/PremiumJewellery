/** When a piece is added to the bag it is seen going there: its cut-out picture travels from where it was clicked to the bag in the header. */
let clicked: Element | null = null;
if (typeof document !== "undefined") document.addEventListener("click", (e) => { clicked = e.target as Element; }, true);

/** Resolves when the piece has landed, or at once if there is nothing to show. */
export function flyToBag(): Promise<void> {
  const host = clicked?.closest(".card, .orbit, .modal, .sticky-buy, .pd");
  const bag = document.querySelector<HTMLElement>("[data-bag]");
  const place = host?.classList.contains("orbit") ? [...host.querySelectorAll<HTMLElement>(".orbit-piece")].sort((a, b) => +b.style.zIndex - +a.style.zIndex)[0] : host;
  const img = [...(place?.querySelectorAll("img") ?? [])].find((i) => /\/products\//.test(i.src) && i.getBoundingClientRect().width > 0);
  const slug = img?.src.match(/\/products\/([^/]+)\//)?.[1];
  if (!img || !slug || !bag || matchMedia("(prefers-reduced-motion: reduce)").matches) return Promise.resolve();
  const a = img.getBoundingClientRect();
  const b = bag.getBoundingClientRect();
  const size = Math.min(a.width, a.height, 260);
  const left = a.left + (a.width - size) / 2;
  const top = Math.max(0, a.top + (a.height - size) / 2);
  const ghost = new Image();
  ghost.alt = "";
  ghost.className = "flying";
  ghost.onerror = () => ghost.remove();
  ghost.src = `/products/${slug}/cut.webp`;
  Object.assign(ghost.style, { width: `${size}px`, height: `${size}px`, left: `${left}px`, top: `${top}px` });
  document.body.append(ghost);
  const dx = b.left + b.width / 2 - left - size / 2;
  const dy = Math.max(30, b.top + b.height / 2) - top - size / 2;
  ghost.animate([
    { transform: "none", opacity: 1 },
    { transform: `translate(${dx * 0.45}px, ${dy * 0.5 - 70}px) scale(0.62) rotate(10deg)`, opacity: 1, offset: 0.5 },
    { transform: `translate(${dx}px, ${dy}px) scale(0.08) rotate(24deg)`, opacity: 0.5 },
  ], { duration: 780, easing: "cubic-bezier(0.5, 0, 0.3, 1)", fill: "forwards" });
  return new Promise((done) => setTimeout(() => {
    ghost.remove();
    bag.animate([{ transform: "scale(1)" }, { transform: "scale(1.32)" }, { transform: "scale(1)" }], { duration: 380, easing: "ease-out" });
    done();
  }, 780));
}
