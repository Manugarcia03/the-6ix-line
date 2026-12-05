/** The 6ix pigeon: main mascot (Manuela's illustration). */
export default function Mascot({ className = "", flip, alt = "" }: { className?: string; flip?: boolean; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/mascot/pigeon-6ix.svg" alt={alt} draggable={false} className={`select-none ${className}`} style={flip ? { transform: "scaleX(-1)" } : undefined} />;
}
