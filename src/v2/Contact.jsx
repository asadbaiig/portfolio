import { useCallback, useEffect, useRef, useState } from 'react';
import ContactSignature from '../ContactSignature.jsx';
import Icon from './Icon.jsx';
import Ridges from './Ridges.jsx';
import { CopyEmail, External } from './parts.jsx';
import { email, github, linkedin, resumeUrl } from './content.js';
import createValley, { RISE, SET, darkText, sunAt } from './valley.js';

const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit', hour12: false });
const hourNow = () => { const [h, m] = parts.format(new Date()).split(':').map(Number); return (h % 24) + m / 60; };
const label = hour => { const minutes = Math.round(hour * 60) % 1440; return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`; };
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export default function Contact() {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const sunRef = useRef(null);
  const dragged = useRef(false);
  const scene = useRef({ hour: hourNow(), wake() {} });
  const [chosen, setChosen] = useState(null); // an hour picked by the visitor, or null to follow Islamabad
  const [now, setNow] = useState(hourNow);
  const [dark, setDark] = useState(() => darkText(hourNow()));
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(hourNow()), 10000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current, root = rootRef.current, s = scene.current;
    let valley, gone = false, frame = 0, last = 0, clock = 0, seen = false, lift = 1, detail = 1, slow = 0, drawn = 0;
    if (!still()) s.hour = 4.4; // the first visit opens before sunrise and runs forward to the present
    const draw = time => {
      frame = 0;
      const gapNow = time - last;
      const steady = Math.abs((s.goal ?? hourNow()) - s.hour) < 0.01 && Math.abs(lift - drawn) < 0.002;
      if (steady && gapNow < 30 && !still()) { frame = requestAnimationFrame(draw); return; } // clouds alone need only 30 frames a second
      const dt = Math.min(0.06, Math.max(0, gapNow / 1000)); last = time;
      // Several slow frames in a row: draw fewer pixels.
      slow = gapNow > 45 && gapNow < 400 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 8 && detail > 0.5) { detail *= 0.75; slow = 0; valley.resize(detail); }
      drawn = lift;
      if (!still()) clock += dt;
      const goal = s.goal ?? hourNow(), gap = goal - s.hour;
      if (still() || Math.abs(gap) < 0.01) s.hour = goal;
      else s.hour += Math.sign(gap) * Math.min(Math.abs(gap), Math.max(0.15, Math.abs(gap) * (s.held ? 14 : 1.5)) * dt);
      const box = root.getBoundingClientRect();
      const want = still() ? 0 : clamp((box.bottom - innerHeight) / innerHeight, 0, 1);
      lift += (want - lift) * Math.min(1, dt * 7);
      valley.draw(s.hour, clock, lift);
      setDark(darkText(s.hour)); // React ignores it when nothing changed
      const sun = sunAt(s.hour), up = s.hour > RISE && s.hour < SET;
      sunRef.current.style.transform = `translate(${sun.x * canvas.clientWidth}px,${(1 - sun.y) * canvas.clientHeight}px)`;
      sunRef.current.hidden = !up;
      if (seen && (!still() || s.hour !== goal)) frame = requestAnimationFrame(draw);
    };
    s.wake = () => { if (valley && !frame && seen) { last = performance.now(); frame = requestAnimationFrame(draw); } };
    const size = new ResizeObserver(() => { valley.resize(detail); valley.draw(s.hour, clock, lift); s.wake(); });
    const view = new IntersectionObserver(entries => {
      seen = entries.at(-1).isIntersecting;
      if (seen) s.wake(); else { cancelAnimationFrame(frame); frame = 0; }
    });
    const near = new IntersectionObserver(entries => {
      if (!entries.at(-1).isIntersecting) return;
      near.disconnect();
      createValley(canvas).then(made => {
        if (gone) return;
        valley = made;
        canvas.dataset.ready = '';
        size.observe(canvas); view.observe(root);
      }).catch(() => { if (!gone) setFlat(true); });
    }, { rootMargin: '1500px' });
    near.observe(root);
    return () => { gone = true; near.disconnect(); cancelAnimationFrame(frame); size.disconnect(); view.disconnect(); s.wake = () => {}; };
  }, []);

  const choose = useCallback(hour => { scene.current.goal = hour ?? undefined; setChosen(hour); scene.current.wake(); }, []);

  const grab = event => {
    const canvas = canvasRef.current;
    dragged.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
    scene.current.held = true;
    const from = event.clientX;
    const move = e => {
      if (Math.abs(e.clientX - from) > 4) dragged.current = true;
      if (!dragged.current) return;
      const r = canvas.getBoundingClientRect();
      choose(clamp(RISE + ((e.clientX - r.left) / r.width - 0.08) / 0.84 * (SET - RISE), RISE + 0.1, SET - 0.1));
    };
    const target = event.currentTarget;
    const drop = () => { scene.current.held = false; target.removeEventListener('pointermove', move); target.removeEventListener('pointerup', drop); target.removeEventListener('pointercancel', drop); };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', drop);
    target.addEventListener('pointercancel', drop);
  };

  // In the afternoon the sun sits behind the email address. Dragging there moves the sun; a click still opens the email.
  const grabThrough = event => {
    dragged.current = false;
    const sun = sunRef.current.getBoundingClientRect();
    if (event.pointerType !== 'mouse' || event.button || sunRef.current.hidden) return;
    if (Math.hypot(event.clientX - sun.x - sun.width / 2, event.clientY - sun.y - sun.height / 2) < sun.width / 2) grab(event);
  };

  const hour = chosen ?? now;
  return (
    <footer className="contact later" id="contact" ref={rootRef} data-sky={flat || dark ? 'light' : 'dark'}>
      {flat ? <Ridges /> : <canvas ref={canvasRef} className="valley" aria-hidden="true" />}
      <div ref={sunRef} className="sun" hidden onPointerDown={grab} aria-hidden="true" />
      <div className="wrap contact-top">
        <h2>I’m open to collaborations. Send me an email.</h2>
        <a className="contact-email" href={`mailto:${email}`} draggable="false" onPointerDown={grabThrough} onClick={event => { if (dragged.current) event.preventDefault(); }}>{email}</a>
        <div className="actions">
          <CopyEmail />
          <a className="button button-ghost" href={resumeUrl} target="_blank" rel="noreferrer">Read my résumé<Icon name="out" /></a>
        </div>
      </div>
      <div className="contact-ground">
        <div className="wrap">
          <div className="contact-close">
            {!flat && (
              <div className="sky-control">
                <label htmlFor="sky">{chosen === null ? <>It’s <b>{label(now)}</b> in Islamabad. {now > RISE && now < SET ? 'Drag the sun' : 'Move the slider'} to change the sky.</> : <>The sky at <b>{label(hour)}</b></>}</label>
                <div>
                  <input id="sky" type="range" min="0" max="23.95" step="0.05" value={hour} aria-valuetext={label(hour)} onChange={e => choose(+e.target.value)} />
                  <button type="button" className="button button-ghost" disabled={chosen === null} onClick={() => choose(null)}>Back to now</button>
                </div>
              </div>
            )}
            <ContactSignature animated trigger=".contact" threshold={0.7} />
          </div>
          <div className="contact-foot">
            <External href={linkedin}>LinkedIn</External>
            <External href={github}>GitHub</External>
            <a className="link" href="tel:+923365447781">+92 336 544 7781</a>
            <span>© {new Date().getFullYear()} Asad Baig</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
