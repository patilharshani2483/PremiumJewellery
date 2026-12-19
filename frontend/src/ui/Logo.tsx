import { useId } from "react";

/** The jewelled R on its own, for small marks and empty states. */
export const Crest = ({ className = "" }: { className?: string }) => <img src="/logo-mark.webp" width={150} height={105} alt="" className={`crest ${className}`} draggable={false} />;

/** The full logo: emblem and name. */
export const Logo = ({ className = "" }: { className?: string }) => <img src="/logo.webp" width={326} height={105} alt="Rajani Jewels" className={`logo ${className}`} draggable={false} />;

export function GoldDefs() {
  const id = useId();
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden data-id={id}>
      <defs>
        <linearGradient id="pc-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f3dfb4" /><stop offset=".45" stopColor="#d8a14d" /><stop offset=".6" stopColor="#fadb9e" /><stop offset="1" stopColor="#b77b2d" />
        </linearGradient>
      </defs>
    </svg>
  );
}
