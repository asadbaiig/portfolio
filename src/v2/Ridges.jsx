// Mountain layers for the end of the page, echoing the hero photo: far snow, mid slopes, near pines.
const W = 1600, H = 420;
const noise = (x, seed) => Math.sin(x * 1.7 + seed) * 0.5 + Math.sin(x * 4.1 + seed * 2.3) * 0.27 + Math.sin(x * 9.7 + seed * 1.1) * 0.13 + Math.sin(x * 23 + seed * 3.7) * 0.06;
const heightAt = (x, { base, rise, seed, rough }) => base - rise * noise(x / W * rough, seed);

const ridge = layer => {
  let d = `M0 ${H}`;
  for (let x = 0; x <= W; x += 8) d += `L${x} ${heightAt(x, layer).toFixed(1)}`;
  return `${d}L${W} ${H}Z`;
};
const pines = layer => {
  let d = `M0 ${H}`;
  for (let x = -10, i = 0; x < W + 20; i++) {
    const wide = 13 + (i * 37 % 11), tall = wide * (2.1 + (i * 53 % 9) / 8), foot = heightAt(x + wide / 2, layer);
    d += `L${x} ${foot.toFixed(1)}`;
    // Three tiers of branches up one side and down the other.
    for (let k = 1; k <= 3; k++) d += `L${(x + wide * k / 7).toFixed(1)} ${(foot - tall * k / 3.6).toFixed(1)}L${(x + wide * (k / 7 - 0.05)).toFixed(1)} ${(foot - tall * k / 3.6).toFixed(1)}`;
    d += `L${x + wide / 2} ${(foot - tall).toFixed(1)}`;
    for (let k = 3; k >= 1; k--) d += `L${(x + wide * (1.05 - k / 7)).toFixed(1)} ${(foot - tall * k / 3.6).toFixed(1)}L${(x + wide * (1 - k / 7)).toFixed(1)} ${(foot - tall * k / 3.6).toFixed(1)}`;
    x += wide * 0.78;
  }
  return `${d}L${W + 40} ${H}Z`;
};

const layers = [
  { name: 'far', d: ridge({ base: 150, rise: 120, seed: 2.2, rough: 5 }) },
  { name: 'mid', d: ridge({ base: 225, rise: 80, seed: 5.1, rough: 6 }) },
  { name: 'low', d: pines({ base: 305, rise: 60, seed: 1.3, rough: 4 }) },
  { name: 'near', d: pines({ base: 385, rise: 34, seed: 4.4, rough: 5 }) },
];

export default function Ridges() {
  return (
    <div className="ridges" aria-hidden="true">
      {layers.map(({ name, d }) => (
        <svg key={name} className={`ridge ridge-${name}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice"><path d={d} /></svg>
      ))}
    </div>
  );
}
