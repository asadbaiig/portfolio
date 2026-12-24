import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Icon from './Icon.jsx';
import createStage from './lutStage.js';
import { cubeFile } from './lut.js';
import { channels, lookNames, ownName, pairsOf, setOwnLook, toHex, useLook, wearLook } from './look.js';
import { media } from './content.js';

const AIM = 0.6; // which part of the photo stays when the frame crops it, as in v2.css

// The photo at exactly the size it is shown, so it is as sharp as the screen allows.
async function fittedPhoto(url, width, height) {
  const photo = await createImageBitmap(await (await fetch(url)).blob());
  const scale = Math.max(width / photo.width, height / photo.height);
  const w = Math.round(photo.width * scale), h = Math.round(photo.height * scale);
  // Resized first and cropped after, so that it covers the plain photo to the pixel.
  const whole = await createImageBitmap(photo, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' });
  const fitted = await createImageBitmap(whole, Math.round((w - width) * AIM), Math.round((h - height) * AIM), width, height);
  photo.close();
  whole.close();
  return fitted;
}

export default function LutDemo() {
  const worn = useLook()?.name; // the look the whole page wears, if any
  const [grade, setGrade] = useState(lookNames()[0]);
  const [pairs, setPairs] = useState(() => pairsOf(grade)); // "this colour becomes that one"
  const [ready, setReady] = useState(''); // once the photo is drawn: 'cube' if it can also be shown in 3D, otherwise 'plain'
  const [inCube, setInCube] = useState(false);
  const frame = useRef(null), photo = useRef(null), canvas = useRef(null), line = useRef(null), range = useRef(null);
  const stage = useRef(null), sweep = useRef(null), later = useRef(0);
  const current = useRef(pairs), picking = useRef(false);
  const split = useRef(50); // where the divider is, in percent

  const choose = name => { setGrade(name); setPairs(pairsOf(name)); };
  useEffect(() => { if (worn) choose(worn); }, [worn]);

  // Both of these work without a React render, so scrolling and dragging stay smooth.
  const divide = percent => {
    split.current = range.current.value = percent;
    range.current.setAttribute('aria-valuetext', `${percent}% before, ${100 - percent}% after`);
    line.current.style.left = `${percent}%`;
    stage.current?.split(percent / 100);
  };
  const turn = value => {
    const angle = Math.round((value - 50) * 3.6);
    range.current.value = value;
    range.current.setAttribute('aria-valuetext', `Turned ${angle} degrees`);
    stage.current.turn(angle * Math.PI / 180);
  };

  // Scrolling sweeps the divider to the middle, until the visitor takes hold of it.
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const update = self => divide(Math.round(96 - 46 * self.progress));
    sweep.current = ScrollTrigger.create({ trigger: frame.current, start: 'top 85%', end: 'center 45%', onUpdate: update, onRefresh: update });
    return () => sweep.current.kill();
  }, []);

  // The photo loads when it is close, and is then handed to the graphics card. Until that is done, and if it fails, the plain photo shows.
  useEffect(() => {
    const picture = photo.current, surface = canvas.current;
    let size, asked = 0, timer, making;
    const fit = async () => {
      if (!size || !picture.complete || !picture.naturalWidth) return;
      const mine = ++asked;
      const [made, bitmap] = await Promise.all([making ??= createStage(surface), fittedPhoto(picture.currentSrc, ...size)]);
      if (mine !== asked) return;
      if (!stage.current) {
        stage.current = made;
        made.size(...size);
        made.look(current.current, 0);
        made.split(split.current / 100);
        setReady(made.cube ? 'cube' : 'plain');
      }
      made.photo(bitmap);
    };
    const run = () => fit().catch(() => {});
    const resized = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect, exact = entry.devicePixelContentBoxSize?.[0];
      size = [width, height].map(v => Math.round(v * Math.min(devicePixelRatio, 2)));
      if (exact && Math.abs(exact.inlineSize - size[0]) < 2) size = [exact.inlineSize, exact.blockSize]; // to the pixel, where the browser can say
      stage.current?.size(...size);
      clearTimeout(timer);
      timer = setTimeout(run, stage.current ? 200 : 0);
    });
    resized.observe(surface);
    picture.addEventListener('load', run);
    // If the graphics card resets, show the plain photo, then start again once it is back.
    const lost = event => { event.preventDefault(); stage.current = making = null; divide(split.current); setInCube(false); setReady(''); };
    surface.addEventListener('webglcontextlost', lost);
    surface.addEventListener('webglcontextrestored', run);
    return () => {
      asked++;
      clearTimeout(timer);
      resized.disconnect();
      picture.removeEventListener('load', run);
      surface.removeEventListener('webglcontextlost', lost);
      surface.removeEventListener('webglcontextrestored', run);
    };
  }, []);

  // A new look glides in. A colour being picked shows at once.
  useEffect(() => {
    if (current.current === pairs) return;
    current.current = pairs;
    stage.current?.look(pairs, picking.current ? 0 : 0.7);
    picking.current = false;
  }, [pairs]);

  const wear = (name, button) => { clearTimeout(later.current); wearLook(name, button); };
  const pick = (index, colour, input) => {
    const next = pairs.map(([from, to], i) => [from, i === index ? channels(colour) : to]);
    picking.current = true;
    setOwnLook(next);
    setPairs(next);
    setGrade(ownName);
    // The page follows once the visitor has settled on a colour.
    clearTimeout(later.current);
    if (worn) later.current = setTimeout(() => wearLook(ownName, input), 500);
  };
  const swapView = () => {
    sweep.current?.kill();
    if (inCube) divide(split.current); else turn(50);
    stage.current.cube(!inCube);
    setInCube(!inCube);
  };
  const save = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([cubeFile(grade, pairs)], { type: 'text/plain' }));
    link.download = `${grade.toLowerCase().replaceAll(' ', '-')}.cube`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  };

  return (
    <div className="lut-demo">
      <div className="compare" ref={frame} data-cube={inCube || undefined}>
        <img
          ref={photo} src={media('lut-lake-small.webp')} srcSet={`${media('lut-lake-small.webp')} 1100w, ${media('lut-lake.webp')} 1920w`}
          sizes="(min-width: 1376px) 816px, (min-width: 1001px) calc(66.7vw - 100px), calc(100vw - 40px)" width="1920" height="1080" loading="lazy"
          alt="Red-roofed lodges on the shore of a lake in Skardu, with green trees around them and bare grey mountains behind"
        />
        <canvas ref={canvas} aria-hidden="true" style={{ visibility: ready ? 'visible' : 'hidden' }} />
        <span className="compare-line" ref={line} style={{ left: '50%' }} aria-hidden="true" />
        <span className="compare-tag" aria-hidden="true">Before</span>
        <span className="compare-tag compare-tag-end" aria-hidden="true">After</span>
        <p className="cube-note" aria-hidden={!inCube}>Every dot is a pixel<span> of the photo, placed by its red, green and blue. The rings are the colours below: each one pulls or holds the dots around it</span>. <b>Drag to turn.</b></p>
        <input
          ref={range} type="range" min="0" max="100" defaultValue="50" onPointerDown={() => sweep.current?.kill()}
          onChange={event => { sweep.current?.kill(); (inCube ? turn : divide)(+event.target.value); }}
          aria-label={inCube ? 'Turn the cube' : 'Compare before and after'} aria-valuetext="50% before, 50% after"
        />
        {ready === 'cube' && <button type="button" className="cube-button" onClick={swapView}>{inCube ? 'See the photo' : 'See it in 3D'}</button>}
      </div>
      <div className="grade-picker" role="group" aria-label="Colour grade">
        {lookNames().map(name => (
          <button key={name} type="button" aria-pressed={grade === name} onClick={event => { choose(name); if (worn) wear(name, event.currentTarget); }}>{name}</button>
        ))}
        <button type="button" className="grade-page" onClick={event => wear(worn ? '' : grade, event.currentTarget)}>
          {worn ? 'Original colours' : 'Colour this page'}
        </button>
      </div>
      <div className="lut-pairs" role="group" aria-label="The colours this look is built from">
        {pairs.map(([from, to], i) => {
          const stays = from.every((v, c) => v === to[c]);
          return (
            <label key={i} style={{ '--from': toHex(from) }} data-stays={stays || undefined} title={stays ? 'Stays the same. Press to change it.' : 'Press to change what this colour becomes.'}>
              <input type="color" value={toHex(to)} aria-label={`What ${toHex(from)} becomes`} onChange={event => pick(i, event.target.value, event.target)} />
            </label>
          );
        })}
        <button type="button" className="lut-save" onClick={save}>Save as .cube<Icon name="down" /></button>
      </div>
    </div>
  );
}
