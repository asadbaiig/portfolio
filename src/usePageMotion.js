import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

export default function usePageMotion(enabled, expanded) {
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const animations = new Set();
    let observer;
    let scrollMotion;
    const stop = () => {
      observer?.disconnect();
      animations.forEach(animation => animation.cancel());
      animations.clear();
      scrollMotion?.revert();
      scrollMotion = undefined;
    };
    const start = () => {
      stop();
      if (!enabled || preference.matches) return;
      scrollMotion = gsap.matchMedia();
      scrollMotion.add('(min-width: 1000px) and (min-height: 720px)', () => {
        const stack = document.querySelector('.project-stack');
        stack.classList.add('is-stacking');
        const cards = gsap.utils.toArray('.project-stack-item');
        cards.forEach((item, index) => {
          if (!cards[index + 1]) return;
          const covered = {
            trigger: cards[index + 1], start: 'top 85%', end: 'top 150px', scrub: 0.6,
            invalidateOnRefresh: true,
          };
          gsap.to(item.querySelector('.project-card'), {
            scale: 0.94, y: -12, ease: 'none', scrollTrigger: covered,
          });
          // Dim with an overlay's opacity (compositor-only) rather than restyling the whole card.
          gsap.to(item.querySelector('.card-dim'), { opacity: 0.55, ease: 'none', scrollTrigger: { ...covered } });
          // The covered card's chapter label recedes with it.
          gsap.to(item.querySelector('.project-chapter'), { opacity: 0.35, ease: 'none', scrollTrigger: { ...covered } });
        });
        const heroScroll = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
        gsap.to('.hero-content', { y: -65, ease: 'none', scrollTrigger: heroScroll });
        gsap.to('.visual-grid', { y: 85, ease: 'none', scrollTrigger: heroScroll });
        gsap.to('.hero-name', { yPercent: 22, ease: 'none', scrollTrigger: heroScroll });
        return () => stack.classList.remove('is-stacking');
      });
      scrollMotion.add('(prefers-reduced-motion: no-preference)', () => {
        // Headings rise line by line from behind a mask. autoSplit re-splits on
        // resize and font load; the matchMedia context reverts the split DOM.
        gsap.utils.toArray('.section-heading h2').forEach(heading => {
          SplitText.create(heading, {
            type: 'lines', mask: 'lines', linesClass: 'split-line', autoSplit: true,
            onSplit: self => gsap.from(self.lines, {
              yPercent: 115, rotate: 2, duration: 1.15, ease: 'expo.out', stagger: 0.1,
              scrollTrigger: { trigger: heading, start: 'top 88%', once: true },
            }),
          });
        });
        // Manifesto words light up one after another as the paragraph scrolls past.
        SplitText.create('.manifesto-text', {
          type: 'words', wordsClass: 'manifesto-word',
          onSplit: self => gsap.fromTo(self.words, { opacity: 0.13 }, {
            opacity: 1, ease: 'none', stagger: 0.1,
            scrollTrigger: { trigger: '.manifesto-text', start: 'top 80%', end: 'bottom 50%', scrub: true },
          }),
        });
        // Footer title letters rise as the curtain uncovers them.
        SplitText.create('.finale-title', {
          type: 'lines,chars', mask: 'lines', charsClass: 'finale-char', autoSplit: true,
          onSplit: self => gsap.from(self.chars, {
            yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.045,
            scrollTrigger: { trigger: '.finale-reveal', start: 'top 55%', once: true },
          }),
        });
        // The nav slips away while reading down the page and returns on the way back up.
        const nav = document.querySelector('.nav-shell');
        ScrollTrigger.create({
          start: 0, end: 'max',
          onUpdate: self => nav.classList.toggle('is-hidden', self.direction === 1 && self.scroll() > 240),
        });
        gsap.fromTo('.about-reveal .reveal-word', { color: '#9290a5' }, {
          color: '#b7a0ff', stagger: 0.22, duration: 0.5, ease: 'none',
          scrollTrigger: { trigger: '.about-reveal', start: 'top 85%', end: 'bottom 45%', scrub: true },
        });
        const rows = gsap.utils.toArray('.experience-timeline .experience-row');
        // Measure the stationary rows so the line reaches each node as it crosses the viewport.
        gsap.fromTo('.timeline-progress', { scaleY: 0 }, {
          scaleY: 1, ease: 'none',
          scrollTrigger: {
            trigger: '.experience-timeline', start: 'top+=35 65%',
            end: 'bottom 65%', scrub: true, invalidateOnRefresh: true,
          },
        });
        rows.forEach(row => {
          gsap.fromTo(row.querySelector('.timeline-node'), {
            backgroundColor: '#181923', borderColor: '#696575', boxShadow: '0 0 0 0px #b7a0ff00',
          }, {
            backgroundColor: '#b7a0ff', borderColor: '#dacaff', boxShadow: '0 0 0 6px #b7a0ff15',
            ease: 'none', scrollTrigger: { trigger: row, start: 'top+=35 72%', end: 'top+=35 65%', scrub: true },
          });
        });
        return () => nav.classList.remove('is-hidden');
      });
      const play = (element, delay = 0, distance = 22) => {
        const animation = element.animate([
          { opacity: 0, transform: `translateY(${distance}px)` },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: 700, delay, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
        animations.add(animation);
        animation.onfinish = () => animations.delete(animation);
      };
      if (!document.documentElement.dataset.heroEntered) {
        document.querySelectorAll('.hero-content > *').forEach((element, index) => play(element, index * 85));
        play(document.querySelector('.hero-visual'), 140, 12);
        document.documentElement.dataset.heroEntered = 'true';
      }
      observer = new IntersectionObserver(entries => {
        const entering = entries.filter(entry => entry.isIntersecting);
        entering.forEach((entry, index) => {
          const element = entry.target;
          observer.unobserve(element);
          if (element.dataset.entered) return;
          element.dataset.entered = 'true';
          play(element, Math.min(index * 65, 195));
        });
      }, { threshold: .12 });
      document.querySelectorAll(
        '.section-heading .eyebrow, .section-heading > p, .projects-grid .project-card, .skills-constellation, .cert-card, .cert-grid > a, .stat-row, .experience-row, .manifesto-label, .stack-strip'
      ).forEach(element => {
        if (!element.dataset.entered) observer.observe(element);
      });
    };
    start(); preference.addEventListener('change', start);
    return () => { stop(); preference.removeEventListener('change', start); };
  }, [enabled, expanded]);
}
