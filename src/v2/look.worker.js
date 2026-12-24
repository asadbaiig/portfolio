// Passes a photo through one of the LUT generator's looks, away from the page so scrolling stays smooth.
import { applyLut, buildLut, grades } from './lut.js';

self.onmessage = async ({ data: { id, url, name } }) => {
  try {
    const photo = await createImageBitmap(await (await fetch(url)).blob());
    const canvas = new OffscreenCanvas(photo.width, photo.height);
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(photo, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    applyLut(pixels.data, pixels.data, buildLut(grades[name]));
    context.putImageData(pixels, 0, 0);
    self.postMessage({ id, blob: await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 }) });
  } catch {
    self.postMessage({ id }); // the page keeps the original photo
  }
};
