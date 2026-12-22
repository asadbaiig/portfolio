import { useEffect, useState } from 'react';
import About from './About.jsx';
import Contact from './Contact.jsx';
import HeroPhoto from './HeroPhoto.jsx';
import Icon from './Icon.jsx';
import PakistanMap from './PakistanMap.jsx';
import useScrollMotion from './scrollMotion.js';
import { Certificates, Compare, DemoVideo, Experience, External, Skills } from './parts.jsx';
import { media, moreProjects, projects, resumeUrl } from './content.js';

const links = [['Projects', '#projects'], ['Experience', '#experience'], ['Skills', '#skills'], ['About', '#about']];

function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 24);
    const onKey = event => { if (event.key === 'Escape') setOpen(false); };
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('keydown', onKey);
    return () => { removeEventListener('scroll', onScroll); removeEventListener('keydown', onKey); };
  }, []);
  return (
    <header className="header" data-solid={scrolled || open || undefined}>
      <div className="wrap header-row">
        <a className="brand" href="#home">Asad Baig</a>
        <button type="button" className="menu-button" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
        <nav id="nav" aria-label="Main" data-open={open || undefined} onClick={event => { if (event.target.closest('a')) setOpen(false); }}>
          {links.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
          <a className="button button-small" href="#contact">Contact me</a>
        </nav>
      </div>
    </header>
  );
}

function ProjectText({ project }) {
  return (
    <div className="project-text">
      <h3>{project.title}</h3>
      <p>{project.text}</p>
      <p className="tech">{project.tech}</p>
      <External href={project.url}>{project.linkLabel || 'See the code'}</External>
    </div>
  );
}

export default function App() {
  useScrollMotion();
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <main id="main">
        <section className="hero" id="home">
          <HeroPhoto />
          <div className="wrap hero-text">
            <h1>
              <span className="hello">Hi, I’m Asad.</span>
              <span className="role">I’m an AI engineer in Islamabad.</span>
            </h1>
            <p>At WeatherWalayPK I built the forecasting backend: an async FastAPI service over 2.2 million forecast records, with spatial interpolation and satellite data fusion. I also build RAG systems, and I’m now a management trainee at PakDatacom.</p>
            <div className="actions">
              <a className="button" href="#projects">See my projects<Icon name="down" /></a>
              <a className="button button-ghost" href={resumeUrl} target="_blank" rel="noreferrer">Read my résumé</a>
            </div>
          </div>
          {/* The same greeting in white, cut to the edge of the photo, so the letters change colour as they cross it. */}
          <div className="hello-over" aria-hidden="true"><div className="wrap"><span className="hello">Hi, I’m Asad.</span></div></div>
        </section>

        <section className="later" id="projects">
          <h2 className="wrap projects-title">Projects</h2>
          <article className="sheet sheet-sky">
            <div className="wrap sheet-row">
              <ProjectText project={projects.smartrent} />
              <div className="shot shot-tilt"><img src={media('smartrent.webp')} width="1600" height="766" loading="lazy" alt="SmartRent home page with property search and a listing photo" /></div>
            </div>
          </article>
          <article className="sheet sheet-pine">
            <div className="wrap sheet-row">
              <ProjectText project={projects.handsfree} />
              <DemoVideo />
            </div>
          </article>
          <article className="sheet sheet-cream">
            <div className="wrap sheet-row">
              <ProjectText project={projects.lut} />
              <Compare />
            </div>
          </article>
          <article className="sheet sheet-rose">
            <div className="wrap sheet-row">
              <ProjectText project={projects.pressd} />
              <div className="shot"><img src={media('pressd.png')} width="1600" height="900" loading="lazy" alt="press'd home page: a pink hero reading Press-on nails, painted by hand, above a row of yellow French-tip nails" /></div>
            </div>
          </article>
          <article className="sheet sheet-pine sheet-map" id="interpolation">
            <div className="wrap sheet-row">
              <div className="project-text">
                <h3>Weather between cities</h3>
                <p>The interpolation method I used on station data at WeatherWalayPK, running live. Ten real city readings, and every other point estimated from its neighbours. Click a city to remove it and see how far off the guess gets.</p>
                <p className="tech">Inverse distance weighting, Canvas, Open-Meteo data</p>
              </div>
              <PakistanMap />
            </div>
          </article>
          <div className="more-projects">
          <ul className="project-list">
            {moreProjects.map(id => {
              const { title, text, tech, url } = projects[id];
              return (
                <li key={id}>
                  <a href={url} target="_blank" rel="noreferrer"><span className="wrap"><b>{title}</b><span>{text}<small>{tech}</small></span><Icon name="out" /></span></a>
                </li>
              );
            })}
          </ul>
          </div>
        </section>

        <Experience />

        <section className="section section-tint later" id="skills">
          <div className="wrap">
            <h2>Skills, and where I used them</h2>
            <Skills />
          </div>
        </section>

        <About />

        <section className="section wrap later" id="certificates">
          <h2>Certificates</h2>
          <Certificates />
        </section>
      </main>

      <Contact />
    </>
  );
}
