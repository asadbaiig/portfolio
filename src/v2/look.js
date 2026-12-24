// Lets the LUT generator recolour the page itself: the page's colours and both photos of Asad go through
// the same lookup table as the sample photo in its card.
import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { applyLut, buildLut, grades } from './lut.js';
import { media } from './content.js';

// The colours set at the top of v2.css, grouped by what they do.
const behindText = ['snow', 'tint', 'sky', 'cream', 'sage'];
const text = ['ink', 'muted'];
// These sit behind white text, each with the least contrast it needs. The dark ones need more than the
// roof red because they also carry softer text on lighter panels.
const behindWhiteText = { pine: 9.5, plum: 9.5, slate: 9.5, night: 9.5, deep: 9.5, roof: 4.6 };
const names = [...behindText, ...text, ...Object.keys(behindWhiteText), 'line', 'red', 'paper', 'haze'];

export const channels = hex => hex.slice(1).match(/../g).map(v => parseInt(v, 16));
// A look can push a bright colour past 255, so keep every channel in range.
export const toHex = rgb => `#${rgb.map(v => Math.min(255, Math.max(0, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
const darker = hex => toHex(channels(hex).map(v => v * 0.97));
const lighter = hex => toHex(channels(hex).map(v => v + (255 - v) * 0.05));
const brightness = hex => {
  const [r, g, b] = channels(hex).map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [low, high] = [brightness(a), brightness(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

// A visitor can change a look's colour pairs in the LUT card, which makes a look of their own.
export const ownName = 'Your own';
let ownPairs;
export const lookNames = () => [...Object.keys(grades), ...(ownPairs ? [ownName] : [])];
export const pairsOf = name => (name === ownName ? ownPairs : grades[name]);

const palettes = new Map();
// The page's colours under a look. An empty name gives the ones in v2.css.
export function palette(name) {
  if (!palettes.size) {
    const css = getComputedStyle(document.documentElement);
    palettes.set('', Object.fromEntries(names.map(key => [key, css.getPropertyValue(`--${key}`).trim()])));
  }
  if (!palettes.has(name)) {
    const lut = buildLut(pairsOf(name));
    const colours = Object.fromEntries(Object.entries(palettes.get('')).map(([key, hex]) => {
      const out = [];
      applyLut(channels(hex), out, lut);
      return [key, toHex(out.slice(0, 3))];
    }));
    // A look can bring text and its background too close together. Lighten what dark text sits on if it has gone dark,
    // then darken one of the two until the text is easy to read.
    for (const key of behindText) while (brightness(colours[key]) < 0.3) colours[key] = lighter(colours[key]);
    for (const key in behindWhiteText) while (contrast('#ffffff', colours[key]) < behindWhiteText[key]) colours[key] = darker(colours[key]);
    for (const key of text) while (behindText.some(on => contrast(colours[key], colours[on]) < 4.6)) colours[key] = darker(colours[key]);
    palettes.set(name, colours);
  }
  return palettes.get(name);
}

// The photos that change too, and where each one is shown.
const photos = { 'asad-mountains.webp': '.hero-photo', 'asad-light.webp': '.about-stage' };
const graded = new Map();
export function setOwnLook(pairs) {
  ownPairs = pairs;
  palettes.delete(ownName);
  Object.keys(photos).forEach(file => graded.delete(`${ownName} ${file}`));
}
let worker, asked = 0;
function gradedPhoto(name, file) {
  const key = `${name} ${file}`;
  if (!graded.has(key)) {
    graded.set(key, new Promise(done => {
      const id = ++asked;
      worker ??= new Worker(new URL('./look.worker.js', import.meta.url), { type: 'module' });
      const onMessage = ({ data }) => {
        if (data.id !== id) return;
        worker.removeEventListener('message', onMessage);
        done(data.blob && URL.createObjectURL(data.blob));
      };
      worker.addEventListener('message', onMessage);
      worker.postMessage({ id, pairs: pairsOf(name), url: new URL(media(file), location.href).href });
    }).catch(() => {})); // without workers, the page keeps its original photos
  }
  return graded.get(key);
}
const gradedPhotos = async (name, files) => Object.fromEntries(await Promise.all(files.map(async file => [file, await gradedPhoto(name, file)])));
const onScreen = selector => {
  const box = document.querySelector(selector)?.getBoundingClientRect();
  return box && box.bottom > 0 && box.top < innerHeight;
};

let look = null; // null means the original colours
let turn = 0;
const listeners = new Set();
const subscribe = run => { listeners.add(run); return () => listeners.delete(run); };
const show = next => { look = next; listeners.forEach(run => run()); };
export const useLook = () => useSyncExternalStore(subscribe, () => look);

// Puts a look on the page, or takes it off with an empty name, spreading out from the button that was pressed.
export async function wearLook(name, button) {
  const mine = ++turn;
  const root = document.documentElement;
  const colours = palette(name);
  // Wait for a photo only if it can be seen, and never for long.
  const seen = name ? Object.keys(photos).filter(file => onScreen(photos[file])) : [];
  const ready = seen.length ? await Promise.race([gradedPhotos(name, seen), new Promise(done => setTimeout(done, 700, {}))]) : {};
  if (mine !== turn) return; // another look was picked in the meantime

  const change = () => {
    names.forEach(key => (name ? root.style.setProperty(`--${key}`, colours[key]) : root.style.removeProperty(`--${key}`)));
    root.toggleAttribute('data-look', !!name);
    flushSync(() => show(name ? { name, colours, photos: ready } : null));
  };
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const box = button.getBoundingClientRect();
    const x = box.left + box.width / 2, y = box.top + box.height / 2;
    root.style.setProperty('--spread-from', `${x}px ${y}px`);
    root.style.setProperty('--spread-to', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
    const spread = document.startViewTransition(change);
    spread.ready.catch(() => {}); // a hidden tab changes colour without the animation
    // While it spreads, the browser gives every press to the page itself. End it early and pass the press on.
    const passOn = ({ target, clientX, clientY }) => {
      if (target !== root) return;
      spread.skipTransition();
      document.elementFromPoint(clientX, clientY)?.closest('a, button')?.click();
    };
    root.addEventListener('click', passOn);
    await spread.finished.finally(() => root.removeEventListener('click', passOn));
  } else change();

  if (!name || mine !== turn) return;
  const rest = await gradedPhotos(name, Object.keys(photos));
  if (mine !== turn) return;
  show({ name, colours, photos: rest });
  // Get the other looks ready in the background, so swapping to one is immediate.
  for (const other of lookNames()) await gradedPhotos(other, Object.keys(photos));
}
