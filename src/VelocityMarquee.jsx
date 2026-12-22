import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const ITEMS = [
  ['Full-stack', 'solid'], ['AI / ML', 'serif'], ['Data Engineering', 'outline'],
  ['Computer Vision', 'solid'], ['Web3', 'serif'], ['Product Engineering', 'outline'],
];

// A giant band of words that drifts sideways. Scrolling pushes it faster in the
// scroll direction and leans it with the speed, then it eases back to a drift.
export default function VelocityMarquee({ animated }) {
  const rootRef = useRef(null);
  const trackRef = useRef(null);

  useEffect(() => {
    if (!animated || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const root = rootRef.current;
    const track = trackRef.current;
    // No scope argument: every target here is an element or object, never a selector.
    const ctx = gsap.context(() => {
      const loop = gsap.to(track, { xPercent: -50, duration: 32, ease: 'none', repeat: -1, paused: true });
      loop.totalTime(loop.duration() * 100); // headroom so playing backwards never reaches the start
      const speed = { value: 1 };
      const toSpeed = gsap.quickTo(speed, 'value', { duration: 0.35, ease: 'power2.out', onUpdate: () => loop.timeScale(speed.value) });
      const toSkew = gsap.quickTo(track, 'skewX', { duration: 0.45, ease: 'power3.out' });
      let direction = 1;
      const settle = gsap.delayedCall(0.18, () => { toSpeed(direction); toSkew(0); }).pause();
      ScrollTrigger.create({
        trigger: root, start: 'top bottom', end: 'bottom top',
        onToggle: self => (self.isActive ? loop.play() : loop.pause()),
        onUpdate: self => {
          const velocity = self.getVelocity();
          direction = self.direction;
          toSpeed(direction * (1 + Math.min(Math.abs(velocity) / 220, 6)));
          toSkew(gsap.utils.clamp(-9, 9, velocity / -260));
          settle.restart(true);
        },
      });
    });
    return () => ctx.revert();
  }, [animated]);

  return (
    <div className="marquee" ref={rootRef} aria-hidden="true">
      <div className="marquee-track" ref={trackRef}>
        {[0, 1].map(copy => (
          <div className="marquee-group" key={copy}>
            {ITEMS.map(([label, style]) => (
              <span key={label} className={`marquee-item is-${style}`}>{label}<i>✦</i></span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
