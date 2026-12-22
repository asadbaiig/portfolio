import { useEffect, useState, useCallback, lazy, Suspense } from 'react';
import AsciiScroll from './AsciiScroll.jsx';
import StartupIntro from './StartupIntro.jsx';
import CustomCursor from './CustomCursor.jsx';
import RoleTicker from './RoleTicker.jsx';
import ScrollProgress from './ScrollProgress.jsx';
import MagneticButton from './MagneticButton.jsx';
import GlowCard from './GlowCard.jsx';
import usePageMotion from './usePageMotion.js';
import RollText from './RollText.jsx';
import HeroName from './HeroName.jsx';
import LocalTime from './LocalTime.jsx';
import VelocityMarquee from './VelocityMarquee.jsx';
import FooterReveal from './FooterReveal.jsx';
import { baseUrl, resumeUrl, certificates, projects } from './portfolio-data.js';
import SplitText from './components/SplitText.jsx';

// Below-the-fold sections load as separate chunks so the hero renders first.
const ContactSignature = lazy(() => import('./ContactSignature.jsx'));
const LutComparison = lazy(() => import('./LutComparison.jsx'));
const SkillsConstellation = lazy(() => import('./SkillsConstellation.jsx'));

const introSeen = () => { try { return sessionStorage.getItem('introSeen') === '1'; } catch { return false; } };

function LazyVideo({ src, label }) {
  const ref = useCallback((node) => {
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) node.play().catch(() => {});
      else node.pause();
    }, { threshold: 0.2 });
    observer.observe(node);
  }, []);
  return <video ref={ref} src={src} loop muted playsInline preload="metadata" aria-label={label} />;
}

function ProjectCard({ project, index, tilt = true }) {
  const Card = project.comparison ? "article" : "a";
  const linkProps = project.comparison ? {} : { href: project.url, target: "_blank", rel: "noreferrer" };
  return (
    <GlowCard
      as={Card}
      id={`project-${index}`}
      tilt={tilt}
      tabIndex={project.comparison ? -1 : 0}
      className={`project-card project-${index % 3} ${project.featured ? 'project-featured' : ''}`}
      {...linkProps}
    >
      <span className="card-dim" aria-hidden="true" />
      {project.comparison ? (
        <Suspense fallback={<div className="project-art" aria-hidden="true" />}>
          <LutComparison image={project.comparison} />
        </Suspense>
      ) : project.video ? (
        <div className="project-art project-art-video">
          <LazyVideo src={`${baseUrl}${project.video}`} label={project.imageAlt} />
        </div>
      ) : project.image ? (
        <div className="project-art project-art-image">
          <img src={`${baseUrl}${project.image}`} alt={project.imageAlt} loading="lazy" />
        </div>
      ) : (
        <div className="project-art" aria-hidden="true">
          <span className="art-label">{['DECENTRALIZED LIVING', 'INTELLIGENCE, CONNECTED', 'DATA INTO INSIGHT'][index % 3]}</span>
          <div className="art-object"><i /><i /><i /><i /></div>
          <span className="art-number">0{index + 1} / BUILD</span>
        </div>
      )}
      <div className="project-body">
        <div className="project-header">
          <p className="eyebrow">{project.badge ? 'FINAL YEAR PROJECT · CAPSTONE' : 'ENGINEERING & DEVELOPMENT'}</p>
          {project.badge && <span className="featured-badge">FEATURED</span>}
        </div>
        <h3>{project.title}</h3>
        <p className="project-desc">{project.shortDesc || project.description}</p>
        {project.highlights && project.badge && (
          <ul className="project-highlights">
            {project.highlights.map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ul>
        )}
        <div className="tags">
          {project.tech.split(' - ').slice(0, 5).map(tag => (
            <span key={tag} className="tag-glow">{tag}</span>
          ))}
        </div>
        {project.comparison ? (
          <a className="code-link" href={project.url} target="_blank" rel="noreferrer">
            Explore repository <span className="arrow-icon">↗</span>
          </a>
        ) : (
          <span className="code-link">
            Explore repository <span className="arrow-icon">↗</span>
          </span>
        )}
      </div>
    </GlowCard>
  );
}

function StatCounter({ value, label, suffix = '+' }) {
  const [count, setCount] = useState(0);
  const ref = useCallback((node) => {
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const end = parseInt(value, 10);
      const duration = 1400;
      const startTime = performance.now();
      const animate = (now) => {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setCount(Math.floor(eased * end));
        if (progress < 1) requestAnimationFrame(animate);
      };
      requestAnimationFrame(animate);
    }, { threshold: 0.4 });
    observer.observe(node);
  }, [value]);

  return (
    <div className="stat-counter" ref={ref}>
      <span className="stat-number">{count}{suffix}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

function CopyEmail() {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText('asadbaig215@gmail.com');
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };
  return (
    <button className="copy-email" onClick={handleCopy} aria-label="Copy email address">
      <span className="copy-icon">{copied ? '✓' : '❐'}</span>
      <span className="copy-address">asadbaig215@gmail.com</span>
      <span className={`copy-toast ${copied ? 'is-visible' : ''}`}>{copied ? 'Copied to clipboard!' : 'Click to copy'}</span>
    </button>
  );
}

export default function App() {
  const [wireframe, setWireframe] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showAllCerts, setShowAllCerts] = useState(false);
  const [projectTarget, setProjectTarget] = useState(null);
  const selectProject = index => {
    if (index >= 3) setExpanded(true);
    setProjectTarget(index);
  };
  useEffect(() => {
    if (projectTarget === null) return;
    const frame = requestAnimationFrame(() => {
      const card = document.getElementById('project-' + projectTarget);
      if (card) {
        card.focus({ preventScroll: true });
        card.scrollIntoView({ behavior: 'instant', block: 'center' });
      }
      setProjectTarget(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [projectTarget, expanded]);
  const [menu, setMenu] = useState(false);
  const [motion, setMotion] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [intro, setIntro] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !introSeen());
  usePageMotion(motion && !intro, expanded);

  return (
    <>
      {intro && <StartupIntro onComplete={setIntro} />}
      <CustomCursor />
      <ScrollProgress />
      <div className="grain" aria-hidden="true" />
      <div inert={intro} className={motion ? 'portfolio-page' : 'portfolio-page motion-paused'}>
        <a className="skip-link" href="#main">Skip to content</a>
        <header className="nav-shell">
          <nav className="nav wrap" aria-label="Main navigation">
            <a className="brand" href="#home">
              <span className="brand-lockup">
                <span className="brand-fullname">Asad Baig</span>
                <span className="brand-profession">SOFTWARE ENGINEER</span>
              </span>
            </a>
            <button className="menu-toggle" aria-expanded={menu} aria-controls="nav-links" onClick={() => setMenu(!menu)}>
              {menu ? 'Close' : 'Menu'}
            </button>
            <div id="nav-links" className={`nav-links ${menu ? 'is-open' : ''}`}>
              <a href="#projects" onClick={() => setMenu(false)}><RollText>Work</RollText></a>
              <a href="#about" onClick={() => setMenu(false)}><RollText>About</RollText></a>
              <a href="#experience" onClick={() => setMenu(false)}><RollText>Experience</RollText></a>
              <a href="#certifications" onClick={() => setMenu(false)}><RollText>Certifications</RollText></a>
              <MagneticButton className="nav-contact" href="#contact" onClick={() => setMenu(false)}>
                <RollText>Let's talk</RollText> <span>→</span>
              </MagneticButton>
            </div>
          </nav>
        </header>

        <main id="main" className="wrap">
          <section className={`hero hero-v2 ${intro ? 'is-waiting' : ''}`} id="home">
            <div className="hero-hud">
              <span>Software Engineer</span>
              <span className="hero-hud-mid">Full-stack · AI · Data</span>
              <LocalTime />
            </div>
            <div className="hero-stage">
              <div className="hero-content">
                <p className="hero-hello">
                  <span className="pulse-indicator" />
                  <span>Hi, I'm <strong>Asad</strong></span>
                  <span className="hero-hello-sep" aria-hidden="true" />
                  <RoleTicker />
                </p>
                <p className="hero-lede">I build <em>full-stack products</em> and <em>AI systems</em> that make complex problems feel simple.</p>
                <div className="hero-actions">
                  <MagneticButton className="button primary" href="#projects">
                    <RollText>Explore my work</RollText> <span>↓</span>
                  </MagneticButton>
                  <MagneticButton className="button secondary" href={resumeUrl} target="_blank" rel="noreferrer">
                    <RollText>View résumé</RollText> <span>↗</span>
                  </MagneticButton>
                </div>
                <p className="hero-meta">
                  <span>Currently at PakDatacom</span>
                  <span className="hero-meta-dot" aria-hidden="true" />
                  <span>Open to collaborations</span>
                </p>
              </div>
              <div className="hero-visual ascii-hero">
                <div className="visual-grid" />
                <AsciiScroll animated={motion && !intro} wireframe={wireframe} />
                <div className="visual-caption">
                  <button className="wireframe-toggle" type="button" aria-pressed={wireframe} aria-controls="ascii-portrait" onClick={() => setWireframe(!wireframe)}>
                    Wireframe {wireframe ? "on" : "off"}
                  </button>
                  <button onClick={() => setMotion(!motion)} aria-pressed={motion}>
                    {motion ? 'Pause' : 'Play'} motion
                  </button>
                </div>
              </div>
            </div>
            <HeroName ready={motion && !intro} />
          </section>

          <VelocityMarquee animated={motion && !intro} />

          <section className="manifesto" aria-label="Introduction">
            <p className="manifesto-label">(Intro)</p>
            <p className="manifesto-text">
              From smart contracts to gesture-controlled music, I build software where <em>full-stack</em>, <em>AI</em> and <em>data</em> meet, and I care as much about how it <em>feels</em> as how it works.
            </p>
          </section>

          <section id="projects" className="section">
            <div className="section-heading">
              <div>
                <SplitText tag="p" className="eyebrow" text="01 / SELECTED WORK" splitType="chars" delay={25} duration={0.8} effect="blur" textAlign="inherit" />
                <h2>Ideas made <em>real.</em></h2>
              </div>
              <p>Thoughtful solutions, front to back.</p>
            </div>
            <div className="project-stack">
              {projects.slice(0, 3).map((project, index) => (
                <div className="project-stack-item" key={project.url} style={{ "--card-index": index }}>
                  <div className="project-chapter" aria-hidden="true">
                    <span>SELECTED WORK</span>
                    <span className="chapter-track"><i style={{ width: `${((index + 1) / 3) * 100}%` }} /></span>
                    <span>0{index + 1} / 03</span>
                  </div>
                  <ProjectCard project={project} index={index} tilt={false} />
                </div>
              ))}
            </div>
            {expanded && (
              <div className="projects-grid additional-projects">
                {projects.slice(3).map((project, index) => (
                  <ProjectCard key={project.url} project={project} index={index + 3} />
                ))}
              </div>
            )}
            <button className="button secondary more-button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
              <RollText>{expanded ? 'Show selected projects' : `View all ${projects.length} projects`}</RollText> <span>{expanded ? '−' : '+'}</span>
            </button>
          </section>

          <section id="about" className="section about">
            <div className="about-intro">
              <SplitText tag="p" className="eyebrow" text="02 / THE PERSON BEHIND THE CODE" splitType="chars" delay={25} duration={0.8} effect="blur" textAlign="inherit" />
              <h2 className="about-reveal">
                <span className="reveal-word">Curious</span>{" "}
                <span className="reveal-word">mind.</span><br />
                <em>
                  <span className="reveal-word">Builder</span>{" "}
                  <span className="reveal-word">at</span>{" "}
                  <span className="reveal-word">heart.</span>
                </em>
              </h2>
              <p className="about-copy">
                Software engineer at the intersection of full-stack, AI, and data — connecting complex challenges to experiences that feel simple.
              </p>
              <div className="stat-row">
                <StatCounter value="10" label="Projects" />
                <StatCounter value="1" label="Year experience" />
                <StatCounter value="30" label="Skills" />
              </div>
              <a className="text-link" href={resumeUrl} target="_blank" rel="noreferrer">
                More about my background <span>→</span>
              </a>
              <div className="education">
                <span className="education-icon">🎓</span>
                <div>
                  <strong>Bachelor of Software Engineering</strong>
                  <p>Air University, Islamabad · 2022–2026</p>
                </div>
              </div>
              <div className="about-now">
                <div className="about-now-head">
                  <span className="availability-dot" />
                  <span>CURRENTLY</span>
                </div>
                <p><strong>Management Trainee Officer</strong> at PakDatacom Limited — working on ERP systems and legacy website optimization.</p>
              </div>
            </div>
            <Suspense fallback={<div className="section-placeholder" aria-hidden="true" />}><SkillsConstellation onProjectSelect={selectProject} /></Suspense>
          </section>

          <section id="experience" className="section">
            <div className="section-heading">
              <div>
                <SplitText tag="p" className="eyebrow" text="03 / ALONG THE WAY" splitType="chars" delay={25} duration={0.8} effect="blur" textAlign="inherit" />
                <h2>Learning. Building. <em>Growing.</em></h2>
              </div>
            </div>
            <div className="experience-timeline">
              <span className="timeline-track" aria-hidden="true">
                <span className="timeline-progress" />
              </span>
              <div className="experience-row">
                <span className="timeline-node" aria-hidden="true" />
                <p className="experience-date">SEP 2026 — PRESENT</p>
                <div>
                  <div className="company-heading">
                    <h3>Management Trainee Officer (MTO)</h3>
                    <span className="company">PakDatacom Limited</span>
                  </div>
                  <div className="impact-chips">
                    <span>ERP Systems</span>
                    <span>Legacy Website Optimization</span>
                  </div>
                </div>
                <span className="experience-tag">FULL-TIME</span>
              </div>
              <div className="experience-row">
                <span className="timeline-node" aria-hidden="true" />
                <p className="experience-date">JUL 2025 — PRESENT</p>
                <div>
                  <div className="company-heading">
                    <h3>AI / Machine Learning Intern</h3>
                    <span className="company">WeatherWalayPK · Islamabad</span>
                  </div>
                  <div className="impact-chips">
                    <span>Weather X Portal</span>
                    <span>3D Interactive Maps</span>
                    <span>FastAPI Services</span>
                    <span>PostgreSQL Pipelines</span>
                  </div>
                </div>
                <span className="experience-tag">AI &amp; DATA</span>
              </div>
              <div className="experience-row">
                <span className="timeline-node" aria-hidden="true" />
                <p className="experience-date">JUN — AUG 2024</p>
                <div>
                  <div className="company-heading">
                    <h3>Frontend Developer Intern</h3>
                    <span className="company">Rex Technologies · Lahore</span>
                  </div>
                  <div className="impact-chips">
                    <span>React Interfaces</span>
                    <span>REST API Integration</span>
                    <span>Component Library</span>
                    <span>Performance Optimization</span>
                  </div>
                </div>
                <span className="experience-tag">FRONTEND</span>
              </div>
            </div>
          </section>

          <section id="certifications" className="section certifications">
            <div className="section-heading">
              <div>
                <SplitText tag="p" className="eyebrow" text="04 / CONTINUOUS LEARNING" splitType="chars" delay={25} duration={0.8} effect="blur" textAlign="inherit" />
                <h2>Always <em>evolving.</em></h2>
              </div>
              <p>Credentials that support the craft.</p>
            </div>
            <div className="cert-scroll">
              <div className="cert-track">
                {(showAllCerts ? certificates : certificates.slice(0, 4)).map((c, i) => (
                  <a key={c.file} href={c.url ?? `${baseUrl}utils/${c.file}`} target="_blank" rel="noreferrer" className="cert-card">
                    <div className="cert-thumb">
                      <img src={`${baseUrl}utils/${c.file}`} alt={c.title || `Certificate ${i + 1}`} loading="lazy" />
                      {c.issuer && <span className="cert-issuer-badge">{c.issuer}</span>}
                    </div>
                    <div className="cert-meta">
                      <h4>{c.title || `Specialization ${i + 1}`}</h4>
                      <span className="cert-action">
                        View credential <span className="cert-arrow">→</span>
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
            {certificates.length > 4 && (
              <button className="button secondary more-button" onClick={() => setShowAllCerts(!showAllCerts)} aria-expanded={showAllCerts}>
                <RollText>{showAllCerts ? 'Show fewer' : `View all ${certificates.length} certificates`}</RollText> <span>{showAllCerts ? '−' : '+'}</span>
              </button>
            )}
          </section>
        </main>

        <FooterReveal id="contact">
          <footer className="finale">
            <div className="finale-inner wrap">
              <div className="finale-top">
                <div className="availability-badge">
                  <span className="availability-dot" />
                  <span>Open to collaborations</span>
                </div>
                <Suspense fallback={null}>
                  <ContactSignature animated={motion && !intro} trigger=".finale-reveal" threshold={0.85} />
                </Suspense>
              </div>
              <SplitText tag="p" className="eyebrow" text="HAVE SOMETHING IN MIND?" splitType="chars" delay={25} duration={0.8} effect="blur" textAlign="inherit" />
              <h2 className="finale-title">Let's <em>talk.</em></h2>
              <div className="contact-actions">
                <MagneticButton className="button primary contact-btn" href="mailto:asadbaig215@gmail.com">
                  <RollText>Start a conversation</RollText> <span>✉</span>
                </MagneticButton>
                <CopyEmail />
              </div>
              <div className="finale-bottom">
                <nav className="finale-links" aria-label="Elsewhere">
                  <a href="https://www.linkedin.com/in/asad-baig1744/" target="_blank" rel="noreferrer"><RollText>LinkedIn</RollText> <span>↗</span></a>
                  <a href="https://github.com/asadbaiig" target="_blank" rel="noreferrer"><RollText>GitHub</RollText> <span>↗</span></a>
                  <a href="mailto:asadbaig215@gmail.com"><RollText>Email</RollText> <span>↗</span></a>
                  <a href="tel:+923365447781"><RollText>Phone</RollText> <span>↗</span></a>
                </nav>
                <LocalTime />
                <p>© {new Date().getFullYear()} Asad Baig · Crafted with intention.</p>
              </div>
            </div>
          </footer>
        </FooterReveal>
      </div>
    </>
  );
}
