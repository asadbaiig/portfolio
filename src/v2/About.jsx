import DitherVeil from './DitherVeil.jsx';
import WhenNear from './WhenNear.jsx';
import { about, facts, media } from './content.js';
import { useLook } from './look.js';

export default function About() {
  const look = useLook();
  return (
    <section className="about-section later" id="about">
      <div className="about-stage" role="img" aria-label="Portrait of Asad looking up into sunlight, drawn in dither dots. Move the pointer over it to reveal the photo.">
        <WhenNear><DitherVeil
          className="about-veil"
          src={look?.photos['asad-light.webp'] ?? media('asad-light.webp')}
          fit="contain"
          pattern="floyd"
          pixelSize={2}
          inkColor={look?.colours.night ?? '#0d1410'}
          paperColor={look?.colours.paper ?? '#f4f1ea'}
          revealRadius={180}
          softness={0.6}
          linger={1.2}
        /></WhenNear>
      </div>
      <div className="wrap about-text">
        <h2>About me</h2>
        {about.map(line => <p className="about-line" key={line}>{line}</p>)}
        <ul className="about-facts">{facts.map(f => <li key={f}>{f}</li>)}</ul>
      </div>
    </section>
  );
}
