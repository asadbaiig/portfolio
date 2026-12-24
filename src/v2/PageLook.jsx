import Icon from './Icon.jsx';
import { grades } from './lut.js';
import { palette, useLook, wearLook } from './look.js';

const swatch = name => {
  const { sky, cream, slate } = palette(name);
  return { '--swatch': `linear-gradient(135deg, ${sky} 34%, ${cream} 34% 60%, ${slate} 60%)` };
};

// Stays on screen while the page wears a look, so the look can be swapped or taken off from anywhere.
export default function PageLook() {
  const look = useLook();
  if (!look) return null;
  return (
    <div className="page-look" role="group" aria-label="Page colours">
      {Object.keys(grades).map(name => (
        <button
          key={name} className="page-look-dot" type="button" style={swatch(name)} title={name} aria-label={name}
          aria-pressed={look.name === name} onClick={event => wearLook(name, event.currentTarget)}
        />
      ))}
      <span>{look.name}</span>
      <button type="button" title="Original colours" aria-label="Original colours" onClick={event => wearLook('', event.currentTarget)}>
        <Icon name="close" />
      </button>
    </div>
  );
}
