import { useEffect, useState } from 'react';
import ContactSignature from '../ContactSignature.jsx';
import Icon from './Icon.jsx';
import Lightfall from './Lightfall.jsx';
import WhenNear from './WhenNear.jsx';
import { CopyEmail, External } from './parts.jsx';
import { email, github, linkedin, resumeUrl } from './content.js';
import { useLook } from './look.js';

const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit', hour12: false });

export default function Contact() {
  const [now, setNow] = useState(() => parts.format(new Date()));
  const colours = useLook()?.colours;

  useEffect(() => {
    const id = setInterval(() => setNow(parts.format(new Date())), 10000);
    return () => clearInterval(id);
  }, []);

  return (
    <footer className="contact later" id="contact" data-sky="dark">
      <WhenNear><Lightfall
        className="contact-lightfall"
        colors={[colours?.paper ?? '#ffffff']}
        backgroundColor={colours?.haze ?? '#94a3b8'}
        speed={0.3}
        streakCount={2}
        streakWidth={0.8}
        twinkle={0.3}
        backgroundGlow={0.1}
        headGlow={0.6}
        bloom={0.35}
        mouseInteraction
        holdToWarp={false}
        intro
        dpr={1.5}
      /></WhenNear>
      <div className="wrap contact-top">
        <h2>I’m looking for AI engineering roles. Send me an email.</h2>
        <a className="contact-email" href={`mailto:${email}`}>{email}</a>
        <div className="actions">
          <CopyEmail />
          <a className="button button-ghost" href={resumeUrl} target="_blank" rel="noreferrer">Read my résumé<Icon name="out" /></a>
        </div>
      </div>
      <div className="contact-ground">
        <div className="wrap">
          <div className="contact-close">
            <div className="sky-control">
              <p>It’s <b>{now}</b> in Islamabad.</p>
            </div>
            <ContactSignature animated trigger=".contact" threshold={0.7} />
          </div>
          <div className="contact-foot">
            <External href={linkedin}>LinkedIn</External>
            <External href={github}>GitHub</External>
            <a className="link" href="tel:+923365447781">+92 336 544 7781</a>
            <span>© {new Date().getFullYear()} Asad Baig</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
