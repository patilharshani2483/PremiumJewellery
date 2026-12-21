/** The jewelled R on its own, for small marks and empty states. */
export const Crest = ({ className = "" }: { className?: string }) => <img src="/logo-mark.webp" width={150} height={105} alt="" className={`crest ${className}`} draggable={false} />;

/** The full logo: emblem and name. */
export const Logo = ({ className = "" }: { className?: string }) => <img src="/logo.webp" width={326} height={105} alt="Rajani Jewels" className={`logo ${className}`} draggable={false} />;
