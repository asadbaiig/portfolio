import { useEffect, useState } from 'react';
import GridDistortion from './GridDistortion.jsx';
import { media } from './content.js';
import { whenSettled } from './gl.js';
import { useLook } from './look.js';

const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// The plain photo stays underneath, so the hero still shows if WebGL is missing.
export default function HeroPhoto() {
  const src = useLook()?.photos['asad-mountains.webp'] ?? media('asad-mountains.webp');
  const [ready, setReady] = useState(false);
  // Show the photo first, then add the effect once the page has settled.
  useEffect(() => (still ? undefined : whenSettled(() => setReady(true))), []);
  return (
    <div className="hero-photo">
      <img src={src} width="900" height="1600" fetchPriority="high" alt="Asad in a cream cable-knit sweater, looking across a pine valley below snowy mountains" />
      {ready && (
        <GridDistortion
          className="hero-distortion"
          imageSrc={src}
          grid={15}
          radius={0.18}
          strength={0.15}
          relaxation={0.96}
          mode="drag"
          softness={0}
          chroma={0}
          idle={0.3}
          clickRipple
          intro
          alignTop
        />
      )}
    </div>
  );
}
