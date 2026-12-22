import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { colour, estimate } from './interpolate.js';
import { HEIGHT, WIDTH, cities, neighbours, pakistan, provinces } from './map-data.js';

const COLS = 160, ROWS = Math.round(COLS * HEIGHT / WIDTH);
const FEWEST = 3; // the map needs a few cities left to estimate from
const DEMO = ['Multan', 'Islamabad', 'Dalbandin', 'Karachi', 'Lahore'].map(name => cities.findIndex(c => c.name === name));
const ADD_EVERY = 800, REST = 2200, READ = 4800; // ms
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const ALT = 'Map of Pakistan where colour shows the estimated temperature';

function paintFlat(canvas, on, power) {
  const grid = document.createElement('canvas');
  grid.width = COLS; grid.height = ROWS;
  const cells = grid.getContext('2d');
  const image = cells.createImageData(COLS, ROWS);
  for (let r = 0, i = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++, i += 4) {
    image.data.set([...colour(estimate((c + 0.5) / COLS, (r + 0.5) / ROWS, power, on)), 255], i);
  }
  cells.putImageData(image, 0, 0);

  const ctx = canvas.getContext('2d');
  const home = new Path2D(pakistan), land = new Path2D(neighbours);
  ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.width / WIDTH, 0, 0);
  ctx.fillStyle = '#0d241c';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#1b4235'; ctx.strokeStyle = '#2e5b4b'; ctx.lineWidth = 1.2;
  ctx.fill(land); ctx.stroke(land);
  ctx.save();
  ctx.clip(home);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(grid, 0, 0, WIDTH, HEIGHT);
  ctx.strokeStyle = '#10241d66'; ctx.lineWidth = 1.4;
  ctx.stroke(new Path2D(provinces));
  ctx.restore();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2;
  ctx.stroke(home);
}

export default function PakistanMap() {
  const mapRef = useRef(null);
  const probeRef = useRef(null);
  const turn = useRef(0);
  const [powerLabel, setPowerLabel] = useState(2);
  const [playing, setPlaying] = useState(() => !reduced());
  const [inView, setInView] = useState(false);
  const [shown, setShown] = useState(() => (reduced() ? cities.length : 0)); // cities added so far
  const [out, setOut] = useState([]); // removed cities, latest last

  // A smooth flat heatmap: clearer than columns, and cheap to draw.
  const mode = 'flat';
  useEffect(() => {
    const on = cities.map((_, i) => i < shown && !out.includes(i));
    paintFlat(mapRef.current.querySelector('.flat-map'), on, powerLabel);
  }, [shown, out, powerLabel]);

  useEffect(() => {
    const observer = new IntersectionObserver(entries => setInView(entries.at(-1).isIntersecting), { threshold: 0.4 });
    observer.observe(mapRef.current);
    return () => observer.disconnect();
  }, []);

  // Hovering reads the estimate under the pointer.
  const onMove = event => {
    const probe = probeRef.current, r = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - r.left) / r.width, y = (event.clientY - r.top) / r.height;
    if (event.target.closest('.city') || x < 0 || x > 1 || y < 0 || y > 1) { probe.textContent = ''; return; }
    const on = cities.map((_, i) => i < shown && !out.includes(i));
    if (!on.some(Boolean)) return;
    probe.textContent = `${estimate(x, y, powerLabel, on).toFixed(1)}°`;
    probe.style.translate = `${x * r.width}px ${y * r.height}px`;
  };
  // While the map is on screen it plays by itself: add every city, then take one out at a time to test the estimate.
  useEffect(() => {
    if (!playing || !inView) return;
    let timer;
    if (shown < cities.length) timer = setTimeout(() => setShown(shown + 1), shown ? ADD_EVERY : 250);
    else if (out.length) timer = setTimeout(() => setOut([]), READ);
    else timer = setTimeout(() => setOut([DEMO[turn.current++ % DEMO.length]]), REST);
    return () => clearTimeout(timer);
  }, [playing, inView, shown, out]);

  // Touching the map hands it over to the visitor.
  const takeOver = () => { setPlaying(false); setShown(cities.length); };

  const full = cities.length - out.length <= FEWEST;
  const toggle = i => {
    takeOver();
    setOut(list => (list.includes(i) ? list.filter(j => j !== i) : playing ? [i] : full ? list : [...list, i]));
  };
  const guess = i => estimate(cities[i].x, cities[i].y, powerLabel, cities.map((_, j) => (out.includes(j) ? 0 : 1)));

  const last = out.at(-1);
  let message = 'Pick a city to take it off the map, then see how close the estimate gets without it.';
  if (shown && shown < cities.length) {
    const { name, t } = cities[shown - 1];
    message = `Added ${name} at ${t.toFixed(1)}°. The map works out the area around it again.`;
  } else if (last !== undefined) {
    const value = guess(last), { name, t } = cities[last];
    message = `Without ${name}, the map guesses ${value.toFixed(1)}° there. The recorded temperature is ${t.toFixed(1)}°, so it misses by ${Math.abs(value - t).toFixed(1)}°.`;
    if (full) message += ' Put a city back to remove another.';
  }

  return (
    <div className="field">
      <div className="field-map" ref={mapRef} onPointerMove={onMove} onPointerLeave={() => { probeRef.current.textContent = ''; }}>
        <canvas className="flat-map" width={WIDTH * 2} height={HEIGHT * 2} role="img" aria-label={ALT} />
        <span className="probe" ref={probeRef} aria-hidden="true" />
        {cities.map((c, i) => {
          const removed = out.includes(i);
          return (
            <button
              key={c.name} type="button" className="city" data-side={c.side} data-waiting={i >= shown || undefined} aria-pressed={!removed}
              aria-label={`${c.name}, ${c.t} degrees`}
              style={mode === 'flat' ? { left: `${c.x * 100}%`, top: `${c.y * 100}%` } : undefined} onClick={() => toggle(i)}
            >
              <i /><span><b>{c.name}</b> {removed ? `${guess(i).toFixed(0)}°?` : `${c.t.toFixed(0)}°`}</span>
            </button>
          );
        })}
      </div>
      <div className="field-legend" aria-hidden="true"><span>32°</span><i /><span>44°</span></div>
      <p className="field-message" aria-live={playing ? 'off' : 'polite'}>{message}</p>
      <div className="field-controls">
        <label htmlFor="idw-power">Nearby pull <b>{powerLabel.toFixed(1)}</b></label>
        <input id="idw-power" type="range" min="1" max="6" step="0.1" value={powerLabel} onChange={e => { takeOver(); setPowerLabel(+e.target.value); }} />
        <button type="button" className="button button-ghost" onClick={() => setPlaying(!playing)}>
          <Icon name={playing ? 'pause' : 'play'} />{playing ? 'Pause' : 'Play'}
        </button>
        <button type="button" className="button button-ghost" onClick={() => { takeOver(); setPowerLabel(2); setOut([]); }}>
          <Icon name="reset" />Reset
        </button>
      </div>
    </div>
  );
}
