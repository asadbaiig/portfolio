import { useEffect, useRef } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Reading-progress bar. Slides a full-width bar with a transform, fed by
// ScrollTrigger's per-frame scroll reading, so scrolling never forces a layout.
export default function ScrollProgress() {
  const barRef = useRef(null);

  useEffect(() => {
    const bar = barRef.current;
    const trigger = ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: ({ progress }) => {
        bar.style.transform = `translateX(${(progress - 1) * 100}%)`;
        bar.style.opacity = progress > 0.002 ? '1' : '0';
      },
    });
    return () => trigger.kill();
  }, []);

  return (
    <div className="scroll-progress" aria-hidden="true">
      <div ref={barRef} className="scroll-progress-bar" style={{ transform: 'translateX(-100%)', opacity: 0 }} />
    </div>
  );
}
