import { useLayoutEffect, useRef } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Curtain footer: the footer is pinned under the page and uncovered as the last
// section scrolls away. Falls back to a normal footer when it is taller than the screen.
export default function FooterReveal({ id, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const wrap = ref.current;
    const footer = wrap.firstElementChild;
    let last = '';
    let frame = 0;
    const measure = () => {
      frame = 0;
      const height = footer.offsetHeight;
      const revealing = height <= window.innerHeight;
      const state = `${height}:${revealing}`;
      if (state === last) return;
      last = state;
      wrap.style.setProperty('--finale-h', `${height}px`);
      wrap.classList.toggle('is-revealing', revealing);
      ScrollTrigger.refresh();
    };
    // Measured on the next frame rather than inside the observer callback, so changing
    // the layout here never trips a "ResizeObserver loop" error.
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const observer = new ResizeObserver(schedule);
    observer.observe(footer);
    window.addEventListener('resize', schedule);
    measure();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener('resize', schedule); };
  }, []);
  return <div className="finale-reveal" id={id} ref={ref}>{children}</div>;
}
