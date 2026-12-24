import { useEffect, useState } from 'react';
import About from './About.jsx';
import Contact from './Contact.jsx';
import GooeyNav from './GooeyNav.jsx';
import HeroPhoto from './HeroPhoto.jsx';
import Icon from './Icon.jsx';
import LutDemo from './LutDemo.jsx';
import PageLook from './PageLook.jsx';
import RagDemo from './RagDemo.jsx';
import SalesChart from './SalesChart.jsx';
import useScrollMotion from './scrollMotion.js';
import { Certificates, DemoVideo, Experience, External, Skills } from './parts.jsx';
import { media, moreProjects, projects, resumeUrl } from './content.js';

const links = [['Projects', '#projects'], ['Experience', '#experience'], ['Skills', '#skills'], ['About', '#about']];
const gooeyItems = links.map(([label, href]) => ({ label, href }));
// The effect's own dark theme leaves the labels too faint to read over the light page.
const navColours = { '--gn-frame': 'rgba(24, 28, 28, 0.84)', '--gn-muted': 'rgba(244, 244, 245, 0.86)' };

// Which section is on screen, so the nav pill can follow the scroll.
function useActiveSection() {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const sections = links.map(([, href]) => document.querySelector(href)).filter(Boolean);
    const watch = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) setActive(sections.indexOf(entry.target));
      }
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(section => watch.observe(section));
    return () => watch.disconnect();
  }, []);
  return [active, setActive];
}

function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useActiveSection();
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
          <GooeyNav className="nav-gooey" items={gooeyItems} activeIndex={active} onChange={setActive} theme="dark" size="md" particleCount={15} spread={56} animationTime={600} timeVariance={300} gooeyness={0.5} wobble={0.5} style={navColours} />
          {links.map(([label, href]) => <a key={href} className="nav-plain" href={href}>{label}</a>)}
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
      <External href={project.url}>See the code</External>
      {project.credit && <p className="credit">{project.credit}</p>}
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
          <article className="sheet sheet-dark sheet-pine">
            <div className="wrap sheet-row">
              <ProjectText project={projects.chatbot} />
              <RagDemo />
            </div>
          </article>
          <article className="sheet sheet-sky">
            <div className="wrap sheet-row">
              <ProjectText project={projects.smartrent} />
              <div className="shot shot-tilt"><img src={media('smartrent.webp')} width="1600" height="720" loading="lazy" alt="SmartRent home page, with buttons to list a property or find one" /></div>
            </div>
          </article>
          <article className="sheet sheet-dark sheet-plum" id="sales">
            <div className="wrap sheet-row">
              <ProjectText project={projects.sales} />
              <SalesChart />
            </div>
          </article>
          <article className="sheet sheet-cream" id="lut">
            <div className="wrap sheet-row">
              <ProjectText project={projects.lut} />
              <LutDemo />
            </div>
          </article>
          <article className="sheet sheet-dark sheet-slate">
            <div className="wrap sheet-row">
              <ProjectText project={projects.handsfree} />
              <DemoVideo />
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
      <PageLook />
    </>
  );
}
