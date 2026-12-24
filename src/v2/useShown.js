import { useEffect, useState } from 'react';

// True once the element has come on screen, or straight away for visitors who prefer less motion.
export default function useShown(ref) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(true); return; }
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setShown(true); observer.disconnect(); } }, { threshold: 0.35 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return shown;
}
