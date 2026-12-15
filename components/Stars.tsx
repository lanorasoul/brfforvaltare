import { starText } from "@/lib/rating";

/** Fem stjärnor där fyllnaden visar betyget, och siffran bredvid. Skärmläsare får "3,8 av 5 stjärnor". */
export function Stars({ value, size = 16, showValue = true }: { value: number; size?: number; showValue?: boolean }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  const row = (
    <svg width={size * 5 + 8} height={size} viewBox="0 0 108 20" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} transform={`translate(${i * 22} 0)`} d="M10 1.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L10 15l-5.4 2.9 1.1-6.1L1.2 7.6l6.1-.8z" />
      ))}
    </svg>
  );
  return (
    <span className="stars" role="img" aria-label={`${starText(value)} av 5 stjärnor`}>
      <span className="stars-row">
        <span className="stars-empty">{row}</span>
        <span className="stars-full" style={{ width: `${pct}%` }}>
          {row}
        </span>
      </span>
      {showValue && <span className="stars-value">{starText(value)}</span>}
    </span>
  );
}

/** Betyget med stjärnor och en kort rad om var det kommer ifrån, som länkar till källan. */
export function Rating({ rating, size = 16 }: { rating: import("@/lib/rating").Stars | null; size?: number }) {
  if (!rating) return <span className="stars-none">Inget betyg ännu</span>;
  return (
    <span className="rating">
      <Stars value={rating.value} size={size} />
      <a className="rating-src" href={rating.url} target="_blank" rel="noopener noreferrer" title={rating.detail}>
        {rating.label}
      </a>
    </span>
  );
}
