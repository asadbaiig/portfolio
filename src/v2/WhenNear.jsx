import { useEffect, useRef, useState } from 'react';

// Waits to build a heavy effect until its parent is about to scroll into view.
export default function WhenNear({ margin = '120% 0px', children }) {
  const marker = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (near) return;
    const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) setNear(true); }, { rootMargin: margin });
    observer.observe(marker.current.parentElement);
    return () => observer.disconnect();
  }, [near, margin]);
  return near ? children : <span ref={marker} hidden />;
}
