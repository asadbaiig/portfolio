import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { about, facts, media } from './content.js';

const ALT = 'Asad drawn in points of light, looking up';

export default function About() {
  const canvasRef = useRef(null);
  const portrait = useRef(null);
  const [moving, setMoving] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [plain, setPlain] = useState(false); // no WebGL: show the photo itself, at a size it can carry
  const movingRef = useRef(moving);

  useEffect(() => {
    let gone = false;
    const near = new IntersectionObserver(entries => {
      if (!entries.at(-1).isIntersecting) return;
      near.disconnect();
      const image = new Image();
      image.src = media('asad-light.webp');
      import('./portrait.js')
        .then(({ default: createPortrait }) => createPortrait(canvasRef.current, image, !movingRef.current))
        .then(made => { if (gone) made.destroy(); else { portrait.current = made; made.move(movingRef.current); } })
        .catch(() => { if (!gone) setPlain(true); });
    }, { rootMargin: '1200px' });
    near.observe(canvasRef.current);
    return () => { gone = true; near.disconnect(); portrait.current?.destroy(); portrait.current = null; };
  }, []);

  const toggle = () => {
    movingRef.current = !moving;
    setMoving(!moving);
    portrait.current?.move(!moving);
  };
  return (
    <section className="about-section later" id="about">
      <div className="about-stage">
        {plain
          ? <img className="about-plain" src={media('asad-light.webp')} width="900" height="1600" alt="Asad looking up into sunlight" />
          : <canvas ref={canvasRef} role="img" aria-label={ALT} />}
        {!plain && (
          <button type="button" className="icon-button" onClick={toggle} aria-label={moving ? 'Stop the portrait moving' : 'Let the portrait move'}>
            <Icon name={moving ? 'pause' : 'play'} />
          </button>
        )}
      </div>
      <div className="wrap about-text">
        <h2>About me</h2>
        {about.map(line => <p className="about-line" key={line}>{line}</p>)}
        <ul className="about-facts">{facts.map(f => <li key={f}>{f}</li>)}</ul>
      </div>
    </section>
  );
}
