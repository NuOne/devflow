/**
 * Circular progress ring used in the Dashboard hero card.
 * SVG-only — no chart dep. Stroke-dashoffset trick.
 */
export function StatRing({
  value,
  total,
  size = 96,
  stroke = 9,
  trackClass = "stroke-white/15",
  fillClass = "stroke-white",
}: {
  value: number;
  total: number;
  size?: number;
  stroke?: number;
  trackClass?: string;
  fillClass?: string;
}) {
  const pct = total > 0 ? Math.min(1, value / total) : 0;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - pct);
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className={trackClass}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className={fillClass}
          style={{ transition: "stroke-dashoffset 600ms ease-out" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-white">
        <div className="text-center leading-none">
          <div className="text-lg font-semibold">{Math.round(pct * 100)}%</div>
        </div>
      </div>
    </div>
  );
}
