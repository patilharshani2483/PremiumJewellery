/** Fine gold line-work: a brilliant cut seen from above. */
export const Rosette = ({ className = "" }: { className?: string }) => {
  const p = (r: number, a: number) => `${(200 + r * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(200 + r * Math.sin((a * Math.PI) / 180)).toFixed(1)}`;
  const d = Array.from({ length: 8 }, (_, i) => { const a = i * 45; return `M${p(98, a)}L${p(98, a + 45)}M${p(98, a)}L${p(150, a + 22.5)}L${p(98, a + 45)}M${p(150, a + 22.5)}L${p(196, a)}M${p(150, a + 22.5)}L${p(196, a + 45)}M${p(150, a + 22.5)}L${p(196, a + 22.5)}M${p(98, a)}L${p(196, a)}`; }).join("");
  return <svg className={`rosette ${className}`} viewBox="0 0 400 400" aria-hidden fill="none" stroke="currentColor"><circle cx="200" cy="200" r="196" /><path d={d} /></svg>;
};
