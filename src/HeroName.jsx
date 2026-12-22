import { useEffect, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

const THIN = 250; // resting weight on Manrope's variable axis
const BOLD = 800; // weight directly under the cursor

// The name, set edge to edge. Letters swell toward the cursor along the font's
// weight axis and rise out of a mask once the intro has finished.
export default function HeroName({ text = 'Asad Baig', ready }) {
  const rootRef = useRef(null);
  const revealedRef = useRef(false);
  const sweepRef = useRef(() => {});

  // Fit the line to the viewport width, measured at the resting weight. The size is
  // set on the hero itself so the rest of the hero can make room for the name.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const host = root.parentElement;
    const line = root.querySelector('.hero-name-line');
    const fit = () => {
      const available = document.documentElement.clientWidth;
      root.dataset.measuring = '';
      host.style.setProperty('--name-width', `${available}px`);
      host.style.setProperty('--name-size', '100px');
      const width = line.scrollWidth;
      if (width) host.style.setProperty('--name-size', `${(available * 0.96 / width) * 100}px`);
      delete root.dataset.measuring;
    };
    fit();
    document.fonts?.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  // Hide the letters before first paint so they can rise when the page is ready.
  useLayoutEffect(() => {
    if (revealedRef.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.set(rootRef.current.querySelectorAll('.hero-name-letter'), { yPercent: 118 });
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const hero = root.closest('section') || root;
    const letters = [...root.querySelectorAll('.hero-name-letter')];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const weights = letters.map(() => THIN);
    const written = letters.map(() => THIN);
    let pointer = null;
    let sweeping = null;
    let frame = 0;
    // Geometry is read only inside pointer events, where layout is already clean,
    // so the animation frame below only ever writes.
    let geometry = { centres: [], middle: 0, size: 1 };
    const measure = () => {
      const rect = root.getBoundingClientRect();
      geometry = {
        centres: letters.map(letter => rect.left + letter.offsetLeft + letter.offsetWidth / 2),
        middle: rect.top + rect.height / 2,
        size: parseFloat(root.parentElement.style.getPropertyValue('--name-size')) || rect.height,
      };
    };

    const tick = () => {
      frame = 0;
      const target = sweeping || pointer;
      const { centres, middle, size } = geometry;
      let moving = false;
      weights.forEach((weight, i) => {
        let goal = THIN;
        if (target && !reduce.matches) {
          const dx = (target.x - centres[i]) / (size * 0.85);
          const dy = (target.y - middle) / (size * 1.25);
          goal = THIN + (BOLD - THIN) * Math.max(0, 1 - Math.hypot(dx, dy)) ** 1.5;
        }
        const value = weight + (goal - weight) * 0.18;
        weights[i] = Math.abs(goal - value) > 0.6 ? value : goal;
        if (weights[i] !== goal) moving = true;
        const rounded = Math.round(weights[i]);
        if (rounded !== written[i]) { written[i] = rounded; letters[i].style.fontWeight = rounded; }
      });
      if (moving || sweeping) schedule();
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(tick); };
    const move = event => {
      if (event.pointerType === 'touch') return;
      measure();
      pointer = { x: event.clientX, y: event.clientY };
      schedule();
    };
    const leave = () => { pointer = null; schedule(); };
    // Scrolling ends the hover: the letters settle back instead of re-laying out the
    // giant name on every scroll frame. The next pointer move picks the wave up again.
    const scroll = () => { if (pointer) { pointer = null; schedule(); } };

    // One pass of the wave across the name, played after the reveal as a hint.
    sweepRef.current = () => {
      if (reduce.matches || pointer) return;
      measure();
      const rect = root.getBoundingClientRect();
      const state = { x: rect.left - rect.height, y: geometry.middle };
      sweeping = state;
      gsap.to(state, {
        x: rect.right + rect.height, duration: 2.2, ease: 'power2.inOut', onUpdate: schedule,
        onComplete: () => { sweeping = null; schedule(); },
      });
    };

    hero.addEventListener('pointermove', move, { passive: true });
    hero.addEventListener('pointerleave', leave);
    window.addEventListener('scroll', scroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      hero.removeEventListener('pointermove', move);
      hero.removeEventListener('pointerleave', leave);
      window.removeEventListener('scroll', scroll);
      sweepRef.current = () => {};
    };
  }, []);

  useEffect(() => {
    if (!ready || revealedRef.current) return;
    revealedRef.current = true;
    const letters = rootRef.current.querySelectorAll('.hero-name-letter');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { gsap.set(letters, { yPercent: 0 }); return; }
    // Left to finish even if React re-runs effects, so the letters can never stay hidden.
    gsap.to(letters, {
      yPercent: 0, duration: 1.5, ease: 'expo.out', stagger: 0.06, delay: 0.1,
      onComplete: () => sweepRef.current(),
    });
  }, [ready]);

  return (
    <h1 className="hero-name" ref={rootRef}>
      <span className="sr-only">{text}</span>
      <span className="hero-name-line" aria-hidden="true">
        {[...text].map((ch, i) => ch === ' '
          ? <span key={i} className="hero-name-space" />
          : <span key={i} className="hero-name-letter">{ch}</span>)}
      </span>
    </h1>
  );
}
