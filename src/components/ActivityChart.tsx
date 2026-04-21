/**
 * Hand-rolled SVG line chart for the dashboard's "Activity" card.
 * Pass 7 daily values (Sun → Sat). Renders a smoothed area + line and a dot
 * over the highest day. No chart-library dependency.
 */
export function ActivityChart({ data }: { data: number[] }) {
  const w = 560;
  const h = 160;
  const pad = { l: 8, r: 8, t: 18, b: 24 };
  const innerW = w - pad.l - pad.r;
  const innerH = h - pad.t - pad.b;

  const max = Math.max(1, ...data);
  const xs = data.map((_, i) => pad.l + (innerW * i) / (data.length - 1));
  const ys = data.map((v) => pad.t + innerH - (v / max) * innerH);

  // Catmull-Rom-ish smoothed path. Good enough for a soft line.
  const path = ys
    .map((y, i) => {
      if (i === 0) return `M ${xs[i]},${y}`;
      const px = xs[i - 1];
      const py = ys[i - 1];
      const cx = (px + xs[i]) / 2;
      return `C ${cx},${py} ${cx},${y} ${xs[i]},${y}`;
    })
    .join(" ");

  // Closed area under the line for the gradient fill.
  const area = `${path} L ${xs[xs.length - 1]},${pad.t + innerH} L ${xs[0]},${pad.t + innerH} Z`;

  // Highlight the highest day with a dot.
  const peak = data.reduce((iMax, v, i, arr) => (v > arr[iMax] ? i : iMax), 0);

  const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
      <defs>
        <linearGradient id="actFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="hsl(155 55% 32%)" stopOpacity="0.18" />
          <stop offset="100%" stopColor="hsl(155 55% 32%)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#actFill)" />
      <path d={path} fill="none" stroke="hsl(155 55% 26%)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      {/* peak dot */}
      <circle cx={xs[peak]} cy={ys[peak]} r={6} fill="white" stroke="hsl(155 55% 26%)" strokeWidth={2.5} />
      {/* x-axis labels */}
      {labels.map((l, i) => (
        <text
          key={l}
          x={xs[i]}
          y={h - 6}
          textAnchor="middle"
          className="fill-current text-[10px]"
          style={{ color: "hsl(var(--fg-subtle))" }}
        >
          {l}
        </text>
      ))}
    </svg>
  );
}
