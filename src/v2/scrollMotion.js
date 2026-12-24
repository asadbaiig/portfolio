import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

const below = element => element.getBoundingClientRect().top > innerHeight;
const all = selector => gsap.utils.toArray(selector);
const scrub = (target, from, to, trigger, start, end) => gsap.fromTo(target, from, {
  ...to, ease: 'none', scrollTrigger: { trigger, start, end, scrub: 0.4 },
});

// Each entry runs in its own short task, so no single one holds the page up.
const steps = () => [
  () => {
    scrub('.hero-photo > *', { yPercent: 0 }, { yPercent: 9 }, '.hero', 'top top', 'bottom top');
    // The greeting slides towards the photo, so more of it turns white.
    scrub('.hello', { x: 0 }, { x: () => innerWidth * 0.16 }, '.hero', 'top top', 'bottom top');
  },
  () => {
    scrub('.shot-tilt img', { rotateX: 38, rotateZ: -5, yPercent: 16 }, { rotateX: 0, rotateZ: 0, yPercent: 0 }, '.sheet-sky', 'top 90%', 'top 15%');
    // Each sheet settles back as the next one slides over it.
    gsap.matchMedia().add('(min-width: 1001px) and (min-height: 680px)', () => {
      const sheets = all('.sheet');
      sheets.slice(0, -1).forEach((sheet, i) => {
        scrub(sheet.firstElementChild, { scale: 1, opacity: 1 }, { scale: 0.9, opacity: 0.25 }, sheets[i + 1], 'top bottom', 'top top+=72');
      });
      // Covered sheets stay pinned underneath, and each one costs a full-screen layer. Stop drawing what cannot be seen:
      // a sheet's content once the next sheet is in place, and its background once the one after that is.
      const hide = (target, cover) => cover && ScrollTrigger.create({ trigger: cover, start: 'top top+=72', end: 'max', toggleClass: { targets: target, className: 'covered' } });
      sheets.forEach((sheet, i) => { hide(sheet.firstElementChild, sheets[i + 1]); hide(sheet, sheets[i + 2]); });
    });
  },
  // Headings rise line by line, once. Ones already on screen stay put.
  ...all('.projects-title, .section h2, .contact h2').map(heading => () => {
    if (!below(heading)) return;
    SplitText.create(heading, {
      type: 'lines', mask: 'lines', linesClass: 'split-line', autoSplit: true,
      onSplit: self => gsap.from(self.lines, {
        yPercent: 130, duration: 0.8, ease: 'expo.out', stagger: 0.07,
        scrollTrigger: { trigger: heading, start: 'top 88%', once: true },
      }),
    });
  }),
  // About: each line lights up as it is read.
  ...all('.about-line').map(line => () => {
    SplitText.create(line, {
      type: 'words', aria: 'none', autoSplit: true,
      onSplit: self => gsap.fromTo(self.words, { opacity: 0.16 }, {
        opacity: 1, ease: 'none', stagger: 0.1,
        scrollTrigger: { trigger: line, start: 'top 82%', end: 'center 52%', scrub: 0.4 },
      }),
    });
  }),
  () => {
    if (!below(document.querySelector('.contact-email'))) return;
    gsap.fromTo('.contact-email', { clipPath: 'inset(0% 100% -20% 0%)' }, {
      clipPath: 'inset(0% 0% -20% 0%)', duration: 1, ease: 'expo.out', clearProps: 'clipPath',
      scrollTrigger: { trigger: '.contact-email', start: 'top 92%', once: true },
    });
  },
];

const idle = () => new Promise(done => {
  if (window.requestIdleCallback) requestIdleCallback(done, { timeout: 250 });
  else setTimeout(done, 30);
});

// Tabbing to something in a sheet can leave it hidden behind the sheets that slide over it. Bring that sheet back to the top.
const onFocus = ({ target }) => {
  const sheet = target.closest('.sheet');
  if (!sheet || !target.matches(':focus-visible') || getComputedStyle(sheet).position !== 'sticky') return;
  const start = document.querySelector('.projects-title').getBoundingClientRect().bottom + scrollY;
  scrollTo({ top: start + all('.sheet').indexOf(sheet) * sheet.offsetHeight - 72 });
};

export default function useScrollMotion() {
  useEffect(() => {
    let gone = false, timer, height = 0, moved = false;
    const made = [];
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const undo = () => { while (made.length) made.pop().revert(); };
    const onCalm = () => { if (calm.matches) undo(); };
    const onMove = () => { moved = true; };
    const moves = ['wheel', 'touchmove', 'keydown'];
    // A change in page height moves every trigger, so measure again.
    const observer = new ResizeObserver(() => {
      if (Math.abs(document.body.offsetHeight - height) < 2) return;
      height = document.body.offsetHeight;
      clearTimeout(timer);
      timer = setTimeout(() => ScrollTrigger.refresh(), 200);
    });

    (async () => {
      // v2.css puts off the layout of everything below the opening. Do it now, a section at a time.
      for (const section of document.querySelectorAll('.later')) {
        await idle();
        if (gone) return;
        section.classList.remove('later');
        section.getBoundingClientRect();
      }
      // The sections now have their real heights, so a link such as #contact needs aiming again.
      if (location.hash.length > 1 && !moved) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
      await document.fonts.ready;
      if (gone) return;
      if (!calm.matches) {
        for (const step of steps()) {
          await idle();
          if (gone || calm.matches) return;
          made.push(gsap.context(step));
        }
      }
      height = document.body.offsetHeight;
      observer.observe(document.body);
      await idle();
      if (!gone) ScrollTrigger.refresh();
    })();

    calm.addEventListener('change', onCalm);
    addEventListener('focusin', onFocus);
    moves.forEach(name => addEventListener(name, onMove, { once: true, passive: true }));
    return () => {
      gone = true;
      clearTimeout(timer);
      observer.disconnect();
      calm.removeEventListener('change', onCalm);
      removeEventListener('focusin', onFocus);
      moves.forEach(name => removeEventListener(name, onMove));
      undo();
    };
  }, []);
}
