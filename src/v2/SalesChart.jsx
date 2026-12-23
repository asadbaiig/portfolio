import { useEffect, useMemo, useRef, useState } from 'react';

// Synthetic, anonymised series in the shape of the project's charts: 2017 to 2025 monthly history
// with a 2020 to 2021 shock, then a 12-month 2026 forecast inside a widening band.
const MARKETS = [
  { name: 'Market A', scale: 200000, trend: -800, season: 30000, noise: 25000, shock: -0.28 },
  { name: 'Market B', scale: 150000, trend: -200, season: 40000, noise: 20000, shock: 0.22 },
  { name: 'Market C', scale: 80000, trend: 100, season: 20000, noise: 12000, shock: -0.18 },
  { name: 'Market D', scale: 50000, trend: 150, season: 15000, noise: 8000, shock: -0.3 },
];
const HISTORY = 108, AHEAD = 12, W = 720, H = 360, PAD = { l: 52, r: 16, t: 20, b: 34 };

function rng(seed) { // small deterministic generator, so the chart is the same on every visit
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

function series(m, i) {
  const rand = rng(2026 + i * 97), phase = rand() * Math.PI * 2;
  const gauss = () => (rand() + rand() + rand() - 1.5) * 0.8;
  const at = t => m.scale + m.trend * t + m.season * Math.sin((2 * Math.PI * t) / 12 + phase);
  const past = Array.from({ length: HISTORY }, (_, t) => Math.max(0, at(t) + gauss() * m.noise + (t >= 38 && t < 58 ? m.shock * m.scale : 0)));
  const ahead = Array.from({ length: AHEAD }, (_, k) => at(HISTORY + k));
  const band = ahead.map((_, k) => m.noise * (0.6 + (0.9 * k) / (AHEAD - 1)));
  return { past, ahead, band };
}

const fmt = v => (v >= 1000 ? `${Math.round(v / 1000)}k` : `${Math.round(v)}`);

export default function SalesChart() {
  const [pick, setPick] = useState(0);
  const [shown, setShown] = useState(false);
  const ref = useRef(null);
  const data = useMemo(() => MARKETS.map(series), []);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(true); return; }
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setShown(true); observer.disconnect(); } }, { threshold: 0.35 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const { past, ahead, band } = data[pick];
  const top = Math.max(...past, ...ahead.map((v, k) => v + band[k])) * 1.08;
  const x = t => PAD.l + (t / (HISTORY + AHEAD - 1)) * (W - PAD.l - PAD.r);
  const y = v => H - PAD.b - (v / top) * (H - PAD.t - PAD.b);
  const line = (vals, from) => vals.map((v, k) => `${k ? 'L' : 'M'}${x(from + k).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const joined = [past[HISTORY - 1], ...ahead];
  const bandPath = `${ahead.map((v, k) => `${k ? 'L' : 'M'}${x(HISTORY + k).toFixed(1)},${y(v + band[k]).toFixed(1)}`).join('')}${ahead.map((v, k) => k).reverse().map(k => `L${x(HISTORY + k).toFixed(1)},${y(Math.max(0, ahead[k] - band[k])).toFixed(1)}`).join('')}Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(f => top * f / 1.08);
  const total = ahead.reduce((a, b) => a + b, 0), last = past.slice(-12).reduce((a, b) => a + b, 0);
  const change = ((total - last) / last) * 100;

  return (
    <div className="sales" ref={ref} data-shown={shown || undefined}>
      <div className="sales-tabs" role="group" aria-label="Market">
        {MARKETS.map((m, i) => <button key={m.name} type="button" aria-pressed={pick === i} onClick={() => setPick(i)}>{m.name}</button>)}
      </div>
      <svg className="sales-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${MARKETS[pick].name}: monthly sales 2017 to 2025 and a 2026 forecast with an uncertainty band`}>
        {ticks.map(v => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="sales-grid" />
            <text x={PAD.l - 8} y={y(v) + 4} className="sales-axis" textAnchor="end">{fmt(v)}</text>
          </g>
        ))}
        {[2017, 2019, 2021, 2023, 2025, 2026].map(yr => <text key={yr} x={x((yr - 2017) * 12)} y={H - 10} className="sales-axis" textAnchor="middle">{yr}</text>)}
        <rect x={x(38)} y={PAD.t} width={x(58) - x(38)} height={H - PAD.t - PAD.b} className="sales-shock" />
        <text x={(x(38) + x(58)) / 2} y={PAD.t + 14} className="sales-axis" textAnchor="middle">2020–21 shock</text>
        <line x1={x(HISTORY)} x2={x(HISTORY)} y1={PAD.t} y2={H - PAD.b} className="sales-split" />
        <path key={`b${pick}`} d={bandPath} className="sales-band" />
        <path key={`p${pick}`} d={line(past, 0)} className="sales-past" pathLength="1" />
        <path key={`f${pick}`} d={line(joined, HISTORY - 1)} className="sales-ahead" />
      </svg>
      <p className="sales-note">
        2026 forecast for {MARKETS[pick].name}: <b>{fmt(total)}</b> units, {change >= 0 ? 'up' : 'down'} <b>{Math.abs(change).toFixed(1)}%</b> on 2025. Illustrative data: the real client figures stay private.
      </p>
    </div>
  );
}
