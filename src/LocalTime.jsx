import { useEffect, useRef } from 'react';

const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
});

// Live Islamabad time. Writes the text node directly so React never re-renders.
export default function LocalTime({ label = 'Islamabad' }) {
  const timeRef = useRef(null);
  useEffect(() => {
    const tick = () => { if (timeRef.current) timeRef.current.textContent = clock.format(new Date()); };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="local-time">
      {label} <time ref={timeRef} /> <small>GMT+5</small>
    </span>
  );
}
