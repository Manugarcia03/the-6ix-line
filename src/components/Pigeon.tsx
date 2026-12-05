/** Placeholder geometric pigeon (swap for the real illustration asset later). */
export default function Pigeon({ className = "", flip }: { className?: string; flip?: boolean }) {
  return (
    <svg viewBox="0 0 80 60" className={className} style={flip ? { transform: "scaleX(-1)" } : undefined} aria-hidden>
      <polygon points="6,34 30,26 44,30 30,40" fill="#779DB7" />
      <polygon points="30,26 56,22 62,36 44,44 30,40" fill="#50495E" />
      <polygon points="36,30 52,28 50,38 40,40" fill="#C58BAE" />
      <polygon points="56,22 64,10 72,12 70,22 62,36" fill="#607735" />
      <polygon points="64,10 72,6 76,12 72,12" fill="#779DB7" />
      <polygon points="76,12 80,14 74,15" fill="#D6AD55" />
      <circle cx="70" cy="11" r="1.4" fill="#141414" />
      <polygon points="0,36 8,32 10,38" fill="#50495E" />
      <rect x="44" y="44" width="2" height="10" fill="#F17D6B" /><rect x="50" y="42" width="2" height="12" fill="#F17D6B" />
    </svg>
  );
}
