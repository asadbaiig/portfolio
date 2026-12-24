import GridDistortion from './GridDistortion.jsx';
import { media } from './content.js';

const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// The plain photo stays underneath, so the hero still shows if WebGL is missing.
export default function HeroPhoto() {
  const src = media('asad-mountains.webp');
  return (
    <div className="hero-photo">
      <img src={src} width="900" height="1600" fetchPriority="high" alt="Asad in a cream cable-knit sweater, looking across a pine valley below snowy mountains" />
      {!still && (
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
