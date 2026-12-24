import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Icon from './Icon.jsx';
import { applyLut, buildLut, grades } from './lut.js';
import { useLook, wearLook } from './look.js';
import { certificates, email, jobs, media, projects, skills } from './content.js';

export function External({ href, children }) {
  return <a className="link" href={href} target="_blank" rel="noreferrer">{children}<Icon name="out" /></a>;
}

export function DemoVideo() {
  const ref = useRef(null);
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const video = ref.current;
    if (paused) { video.pause(); return; }
    let inView = false, covered = false;
    const sync = () => { if (inView && !covered) video.play().catch(() => {}); else video.pause(); };
    const observer = new IntersectionObserver(entries => { inView = entries.at(-1).isIntersecting; sync(); }, { threshold: 0.25 });
    observer.observe(video);
    // The next sheet slides over this one, so stop playing once it hides the video.
    const cover = new IntersectionObserver(entries => { covered = entries.at(-1).isIntersecting; sync(); }, { rootMargin: '0px 0px -70% 0px' });
    const next = video.closest('.sheet')?.nextElementSibling;
    if (next) cover.observe(next);
    return () => { observer.disconnect(); cover.disconnect(); };
  }, [paused]);
  return (
    <div className="demo">
    <div className="shot">
      <video
        ref={ref} src={media('handsfree.mp4')} poster={media('handsfree-poster.webp')} width="1280" height="608"
        loop muted playsInline preload="none"
        aria-label="Screen recording of Handsfree changing tracks and volume from hand gestures"
      />
      <button type="button" className="icon-button on-media" onClick={() => setPaused(!paused)} aria-label={paused ? 'Play demo video' : 'Pause demo video'}>
        <Icon name={paused ? 'play' : 'pause'} />
      </button>
    </div>
    <ul className="gesture-key" aria-label="Gestures">
      <li><b>Point left or right</b>Change track</li>
      <li><b>One or two fingers</b>Volume down or up</li>
      <li><b>Open palm</b>Pause or play</li>
    </ul>
    </div>
  );
}

const CROP = { x: 0, y: 430, w: 722, h: 406 }; // a landscape slice: snow peaks, village and meadow

export function Compare() {
  const [grade, setGrade] = useState(Object.keys(grades)[0]);
  const worn = useLook()?.name; // the look the whole page wears, if any
  useEffect(() => { if (worn) setGrade(worn); }, [worn]);
  const ref = useRef(null);
  const before = useRef(null);
  const after = useRef(null);
  const pixels = useRef(null);
  const [ready, setReady] = useState(false);
  const sweep = useRef(null);
  const line = useRef(null);
  const range = useRef(null);
  // Moves the divider without a React render, so scrolling stays smooth.
  const show = split => {
    before.current.style.clipPath = `inset(0 ${100 - split}% 0 0)`;
    line.current.style.left = `${split}%`;
    range.current.value = split;
    range.current.setAttribute('aria-valuetext', `${split}% before, ${100 - split}% after`);
  };
  // Scrolling sweeps the divider to the middle, until the visitor takes hold of it.
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const update = self => show(Math.round(96 - 46 * self.progress));
    sweep.current = ScrollTrigger.create({ trigger: ref.current, start: 'top 85%', end: 'center 45%', onUpdate: update, onRefresh: update });
    return () => sweep.current.kill();
  }, []);
  // Load the photo once, and draw the untouched version.
  useEffect(() => {
    const image = new Image();
    const near = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      near.disconnect();
      image.src = media('lut-valley.webp');
      image.decode().then(() => {
      const ctx = before.current.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(image, CROP.x, CROP.y, CROP.w, CROP.h, 0, 0, CROP.w, CROP.h);
      pixels.current = ctx.getImageData(0, 0, CROP.w, CROP.h);
      setReady(true);
      }).catch(() => {});
    }, { rootMargin: '1200px 0px' });
    near.observe(ref.current);
    return () => near.disconnect();
  }, []);
  // Build the lookup table for the chosen grade and apply it.
  useEffect(() => {
    if (!ready) return;
    const out = new ImageData(CROP.w, CROP.h);
    applyLut(pixels.current.data, out.data, buildLut(grades[grade]));
    after.current.getContext('2d').putImageData(out, 0, 0);
  }, [grade, ready]);
  return (
    <div className="lut-demo">
      <div className="compare" ref={ref}>
        <canvas ref={after} width={CROP.w} height={CROP.h} role="img" aria-label={`Valley photo with the ${grade} lookup table applied`} />
        <canvas ref={before} width={CROP.w} height={CROP.h} aria-hidden="true" style={{ clipPath: 'inset(0 50% 0 0)' }} />
        <span className="compare-line" ref={line} style={{ left: '50%' }} aria-hidden="true" />
        <span className="compare-tag" aria-hidden="true">Before</span>
        <span className="compare-tag compare-tag-end" aria-hidden="true">After</span>
        <input
          ref={range} type="range" min="0" max="100" defaultValue="50" onPointerDown={() => sweep.current?.kill()}
          onChange={e => { sweep.current?.kill(); show(+e.target.value); }}
          aria-label="Compare before and after" aria-valuetext="50% before, 50% after"
        />
      </div>
      <div className="grade-picker" role="group" aria-label="Colour grade">
        {Object.keys(grades).map(name => (
          <button key={name} type="button" aria-pressed={grade === name} onClick={event => { setGrade(name); if (worn) wearLook(name, event.currentTarget); }}>{name}</button>
        ))}
        <button type="button" className="grade-page" onClick={event => wearLook(worn ? '' : grade, event.currentTarget)}>
          {worn ? 'Original colours' : 'Colour this whole page'}
        </button>
      </div>
    </div>
  );
}
const workFor = id => {
  const job = jobs.find(j => j.id === id);
  return job ? { title: job.company.split(',')[0], text: job.role, url: '#experience' } : projects[id];
};

// The year on the left rolls to whichever job is at reading height.
export function Experience() {
  const ref = useRef(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) setActive(+entry.target.dataset.index); });
    }, { rootMargin: '-45% 0px -54% 0px' });
    ref.current.querySelectorAll('.job').forEach(job => observer.observe(job));
    return () => observer.disconnect();
  }, []);
  const years = jobs.map(job => job.dates.match(/\d{4}/)[0]);
  return (
    <section className="section experience later" id="experience" ref={ref}>
      <div className="wrap experience-row">
        <div className="experience-side">
          <h2>Experience</h2>
          <p className="year" aria-hidden="true">
            {years[0].slice(0, 3)}
            <span className="year-reel"><span style={{ transform: `translateY(${active / -years.length * 100}%)` }}>{years.map(y => <b key={y}>{y[3]}</b>)}</span></span>
          </p>
        </div>
        <ol>
          {jobs.map((job, i) => (
            <li className="job" key={job.id} data-index={i} data-active={active === i || undefined}>
              <p className="job-dates">{job.dates}</p>
              <h3>{job.role}</h3>
              <p className="job-company">{job.company}</p>
              <ul>{job.points.map(point => <li key={point}>{point}</li>)}</ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const allSkills = skills.flatMap(({ items }, group) => Object.keys(items).map(name => ({ name, group })));

export function Skills() {
  const [selected, setSelected] = useState('Python');
  const [piled, setPiled] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const boxRef = useRef(null);
  const pile = useRef(null);
  const used = skills.find(g => selected in g.items).items[selected];

  // The skills fall in when the box comes on screen. The physics code loads just before that.
  useEffect(() => {
    if (!piled) return;
    let gone = false, seen = false;
    const box = boxRef.current;
    const near = new IntersectionObserver(entries => {
      const entry = entries.at(-1);
      if (!entry.isIntersecting) return;
      near.disconnect();
      Promise.all([import('./skillPile.js'), document.fonts.ready]).then(([{ default: createPile }]) => {
        if (gone) return;
        pile.current = createPile(box, [...box.querySelectorAll('.chip')]);
        box.dataset.ready = '';
        pile.current.run(seen);
      }).catch(() => { if (!gone) setPiled(false); });
    }, { rootMargin: '900px' });
    const view = new IntersectionObserver(entries => {
      const entry = entries.at(-1); seen = entry.isIntersecting; pile.current?.run(seen); }, { threshold: 0.3 });
    near.observe(box);
    view.observe(box);
    return () => { gone = true; near.disconnect(); view.disconnect(); pile.current?.destroy(); pile.current = null; delete box.dataset.ready; };
  }, [piled]);

  const choose = name => {
    setSelected(name);
    pile.current?.hop(allSkills.findIndex(s => s.name === name));
  };
  const chip = ({ name, group }) => (
    <button key={name} type="button" className="chip" data-group={group} aria-pressed={selected === name} onClick={() => choose(name)}>{name}</button>
  );
  return (
    <div className="skills">
      <div className="skill-side">
        {piled
          ? <div className="skill-pile" ref={boxRef}>{allSkills.map(chip)}</div>
          : skills.map(({ group, items, also }, g) => (
            <div className="skill-group" key={group}>
              <h3>{group}</h3>
              <div className="skill-list">{Object.keys(items).map(name => chip({ name, group: g }))}{also && <p>Also {also}</p>}</div>
            </div>
          ))}
        <div className="skill-foot">
          {piled && <ul className="skill-key">{skills.map(({ group }, g) => <li key={group} data-group={g}>{group}</li>)}</ul>}
          <button type="button" className="button button-ghost" onClick={() => setPiled(!piled)}>{piled ? 'Sort into a list' : 'Drop them in a pile'}</button>
        </div>
        {piled && <p className="skill-also">I’ve also used {skills.flatMap(g => g.also ? g.also.split(', ') : []).join(', ')}.</p>}
      </div>
      <div className="skill-work" aria-live="polite">
        <h3>Where I used {selected}</h3>
        <ul>
          {used.map(id => {
            const { title, text, url } = workFor(id);
            const external = url.startsWith('http');
            return (
              <li key={id}>
                <a href={url} {...(external && { target: '_blank', rel: 'noreferrer' })}>
                  <span><b>{title}</b>{text}</span><Icon name={external ? 'out' : 'down'} />
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

export function Certificates() {
  // Latest first: the certificate pointed at moves to the top of the stack.
  const [order, setOrder] = useState(() => certificates.map((_, i) => i));
  const lift = i => setOrder(list => (list[0] === i ? list : [i, ...list.filter(j => j !== i)]));
  return (
    <div className="certs">
      <ul>
        {certificates.map((c, i) => (
          <li key={c.url}>
            <a href={c.url} target="_blank" rel="noreferrer" onPointerEnter={() => lift(i)} onFocus={() => lift(i)}>
              <b>{c.title}</b><span>{c.issuer}</span><Icon name="out" />
            </a>
          </li>
        ))}
      </ul>
      <div className="cert-preview" aria-hidden="true">
        {certificates.map((c, i) => <img key={c.url} src={media(c.image)} alt="" loading="lazy" style={{ '--depth': order.indexOf(i), '--lean': `${[0, 5, -6, 9, -3][i]}deg`, zIndex: certificates.length - order.indexOf(i) }} />)}
      </div>
    </div>
  );
}

const copyLabels = { idle: 'Copy address', done: 'Copied', failed: 'Copy blocked' };

export function CopyEmail() {
  const [state, setState] = useState('idle');
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setState('done');
    } catch {
      setState('failed');
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 1800);
  };
  return (
    <button type="button" className="button button-ghost copy-email" onClick={copy}>
      <Icon name={state === 'done' ? 'check' : 'copy'} /><span aria-live="polite">{copyLabels[state]}</span>
    </button>
  );
}
