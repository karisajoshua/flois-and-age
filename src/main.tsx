import {OurStory} from './OurStory';
import {StrictMode, Suspense, lazy, useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {asset, wedding} from './wedding';
import {enterOnView, entranceEase} from './entrance';
import {Envelope} from './Envelope';
import {EventDetails} from './EventDetails';
import {Rsvp} from './Rsvp';
import './styles.css';

const Admin = lazy(() => import('./Admin').then(module => ({default: module.Admin})));

function Countdown() {
  const reduced = useReducedMotion();
  const remaining = () => Math.max(0, Math.floor((Date.parse(wedding.date + 'T00:00:00+03:00') - Date.now()) / 1000));
  const [seconds, setSeconds] = useState(remaining);
  useEffect(() => {
    const id = window.setInterval(() => setSeconds(remaining()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const units = [
    ['Days', Math.floor(seconds / 86400)],
    ['Hours', Math.floor(seconds / 3600) % 24],
    ['Minutes', Math.floor(seconds / 60) % 60],
    ['Seconds', seconds % 60],
  ] as const;
  return <section className="live-countdown" aria-label="Countdown to the wedding day">
    <motion.p className="eyebrow" {...enterOnView(reduced)}>{seconds > 0 ? 'Countdown To Our Special Day' : 'Our wedding day has arrived'}</motion.p>
    <div className="countdown-units" role="timer" aria-live="off">
      {units.map(([label, value], index) => <motion.div className="countdown-unit" key={label}
        initial={reduced ? false : {opacity: 0, y: 26, rotateX: 14, scale: 0.96}}
        whileInView={{opacity: 1, y: 0, rotateX: 0, scale: 1}}
        viewport={{once: true, amount: 0.35}}
        transition={{duration: reduced ? 0 : 0.9, delay: reduced ? 0 : index * 0.13, ease: entranceEase}}>
        <strong className="countdown-number">
          <span className="sr-only">{String(value).padStart(2, '0')}</span>
          <AnimatePresence initial={false}>
            <motion.span className="countdown-digit" key={value} aria-hidden="true"
              initial={reduced ? false : {opacity: 0, y: '45%'}} animate={{opacity: 1, y: 0}}
              exit={reduced ? {opacity: 0} : {opacity: 0, y: '-45%'}}
              transition={{duration: reduced ? 0 : 0.3, ease: entranceEase}}>
              {String(value).padStart(2, '0')}
            </motion.span>
          </AnimatePresence>
        </strong>
        <span className="countdown-label">{label}</span>
      </motion.div>)}
    </div>
  </section>;
}

function App() {
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (!started || !('wakeLock' in navigator)) return;
    let disposed = false;
    let lock: WakeLockSentinel | null = null;
    let pending = false;
    const acquire = async () => {
      if (disposed || document.hidden || pending || (lock && !lock.released)) return;
      pending = true;
      try {
        const next = await navigator.wakeLock.request('screen');
        if (disposed) await next.release();
        else lock = next;
      } catch { /* Unsupported or denied by the browser or operating system. */ }
      finally { pending = false; }
    };
    void acquire();
    document.addEventListener('visibilitychange', acquire);
    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', acquire);
      if (lock && !lock.released) void lock.release().catch(() => {});
    };
  }, [started]);
  const [confetti, setConfetti] = useState(false);
  useEffect(() => {
    if (!confetti) return;
    const timer = window.setTimeout(() => setConfetti(false), 4800);
    return () => window.clearTimeout(timer);
  }, [confetti]);
  const [opened, setOpened] = useState(false);
  const [dissolving, setDissolving] = useState(false);
  const [opening, setOpening] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [musicError, setMusicError] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const musicMuted = useRef(false);
  const musicWanted = useRef(false);
  const musicPending = useRef(false);
  const musicRetries = useRef(0);
  const musicRetryTimer = useRef<number | undefined>(undefined);
  const reduced = useReducedMotion();

  useEffect(() => {
    document.addEventListener('visibilitychange', resumeMusic);
    window.addEventListener('pageshow', resumeMusic);
    return () => {
      document.removeEventListener('visibilitychange', resumeMusic);
      window.removeEventListener('pageshow', resumeMusic);
      window.clearTimeout(musicRetryTimer.current);
    };
  }, []);

  useEffect(() => { resumeMusic(); }, [opened, dissolving]);
  useEffect(() => {
    if (opened) {
      window.scrollTo({top: 0, behavior: 'instant'});
      heading.current?.focus({preventScroll: true});
    }
  }, [opened]);

  useEffect(() => {
    if (!dissolving) return;
    const timer = window.setTimeout(() => {
      setDissolving(false);
      setConfetti(true);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [dissolving]);

  useEffect(() => {
    if (!opening && !dissolving) return;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = previous; };
  }, [opening, dissolving]);

  useEffect(() => {
    if (!opened || dissolving || reduced) return;
    let frame = 0, last = 0, elapsed = 0, stopped = false;
    let position = window.scrollY;
    let end = 0, galleryTop = Infinity, galleryHeight = 0;
    let speed = 0;
    const gallery = document.querySelector<HTMLElement>('.story-cinema');
    const measure = () => {
      const target = document.getElementById('rsvp');
      const bottom = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      end = Math.min(bottom, target ? target.getBoundingClientRect().top + window.scrollY - 24 : bottom);
      if (gallery) {
        const rect = gallery.getBoundingClientRect();
        galleryTop = rect.top + window.scrollY;
        galleryHeight = rect.height;
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    const content = document.querySelector('.reveal');
    if (content) observer.observe(content);
    if (gallery) observer.observe(gallery);
    window.addEventListener('resize', measure);
    const stop = () => { stopped = true; cancelAnimationFrame(frame); };
    const tick = (now: number) => {
      if (stopped) return;
      const dt = last ? Math.min(now - last, 50) : 0;
      last = now;
      if (!document.hidden) {
        elapsed += dt;
        // Let the staggered introduction settle before guided scrolling begins.
        if (elapsed > 4500) {
          if (position >= end - 1) { stop(); return; }
          const pauseAt = galleryTop - Math.max(16, (window.innerHeight - galleryHeight) / 2);
          const destination = gallery && gallery.dataset.storyComplete !== 'true' ? Math.min(end, pauseAt) : end;
          const remaining = destination - position;
          // Ease into the journey and each gallery pause; retain fractional pixels.
          const desiredSpeed = Math.min(0.045, Math.max(0, remaining) / 900);
          speed += (desiredSpeed - speed) * Math.min(1, dt / 240);
          if (remaining > 0.5) {
            position = Math.min(destination, position + dt * speed);
            window.scrollTo({top: position, behavior: 'instant'});
          } else speed = 0;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const interact = (event: Event) => {
      if (event.type === 'click' && event.target instanceof Element && !event.target.closest('a,button,input,textarea,select,summary')) return;
      stop();
    };
    const events = ['wheel', 'touchmove', 'keydown', 'click', 'focusin'];
    events.forEach(name => window.addEventListener(name, interact, {passive: true}));
    return () => {
      stop(); observer.disconnect(); window.removeEventListener('resize', measure);
      events.forEach(name => window.removeEventListener(name, interact));
    };
  }, [opened, dissolving, reduced]);

  function reveal() {
    setOpening(false);
    setDissolving(!reduced);
    setOpened(true);
  }

  function replay() {
    window.scrollTo({top: 0, behavior: 'instant'});
    setOpening(false);
    setOpened(false);
    setDissolving(false);
    setStarted(false);
    setConfetti(false);
    requestAnimationFrame(() => document.querySelector<HTMLElement>('.seal')?.focus({preventScroll: true}));
  }

  function startInvitation() {
    setOpening(true);
    const player = audio.current;
    musicMuted.current = false;
    musicWanted.current = true;
    if (player) {
      player.muted = false;
      player.volume = 0.7;
      musicPending.current = true;
      void player.play().then(() => { if (!musicWanted.current) player.pause(); else setMusicError(false); }).catch(() => { if (musicWanted.current) { setPlaying(false); setMusicError(true); } }).finally(() => { musicPending.current = false; });
    }
    setStarted(true);
  }

  function resumeMusic() {
    const player = audio.current;
    if (!player || !musicWanted.current || document.hidden || !player.paused || musicPending.current) return;
    musicPending.current = true;
    // Keep the original media element and playback position through every chapter.
    void player.play().then(() => {
      if (!musicWanted.current) player.pause();
      else setMusicError(false);
    }).catch(() => {
      if (musicWanted.current) { setPlaying(false); setMusicError(true); }
    }).finally(() => { musicPending.current = false; });
  }

  function musicPlaying() {
    setPlaying(true);
    setMusicError(false);
    musicRetries.current = 0;
    window.clearTimeout(musicRetryTimer.current);
  }

  function musicPaused() {
    setPlaying(false);
    window.clearTimeout(musicRetryTimer.current);
    if (!musicWanted.current || document.hidden || audio.current?.error || musicRetries.current >= 2) return;
    // Recover interruptions without overriding the guest's mute choice.
    musicRetries.current += 1;
    musicRetryTimer.current = window.setTimeout(resumeMusic, 150);
  }

  function toggleMusic() {
    const player = audio.current;
    if (!player) return;
    setMusicError(false);
    if (!player.paused) {
      musicMuted.current = true;
      musicWanted.current = false;
      window.clearTimeout(musicRetryTimer.current);
      player.pause();
      return;
    }
    musicMuted.current = false;
    musicWanted.current = true;
    musicRetries.current = 0;
    player.muted = false;
    player.volume = 0.35;
    resumeMusic();
  }

  const enterWords = (delay: number, rise = 14) => ({
    initial: reduced ? false as const : {opacity: 0, y: rise},
    animate: {opacity: 1, y: 0},
    transition: {duration: reduced ? 0 : 1.05, delay: reduced ? 0 : delay, ease: entranceEase},
  });

  return <main className="experience">
    {wedding.music && <audio key="wedding-soundtrack" ref={audio} src={wedding.music} loop preload="auto"
      onPlaying={musicPlaying} onPause={musicPaused} onCanPlay={resumeMusic} onEnded={resumeMusic}
      onError={() => { setPlaying(false); setMusicError(true); }}/>}
    {opened && !reduced && <div className="falling-petals" aria-hidden="true">{Array.from({length:16},(_,i)=><span key={i} style={{left:`${(i*37+9)%100}%`,width:`${10+i%5*3}px`,height:`${15+i%5*3}px`,animationDuration:`${13+i%7*2}s`,animationDelay:`-${i*2.7}s`,backgroundColor:['#f5e9da','#e8d5bf','#fff8ef','#dfcbb6'][i%4]}}/>)}</div>}
    {confetti && <div className="wedding-confetti" aria-hidden="true">
      {Array.from({length: 72}, (_, i) => <span key={i} style={{
        left: ((i * 37 + 11) % 100) + '%',
        backgroundColor: ['#c5b8a8','#eaded1','#fffaf0','#d9bbb4','#aa9789'][i % 5],
        width: 5 + i % 5,
        height: 7 + i % 8,
        borderRadius: i % 3 === 0 ? '50%' : '2px',
        animationDelay: (i % 12) * 0.075 + 's',
        animationDuration: (2.7 + (i % 9) * 0.13) + 's',
      }}/>)}
    </div>}
    {wedding.music && <>
      {opened && <button className="music quiet" onClick={toggleMusic} aria-label={playing ? 'Mute background music' : 'Play background music'} aria-pressed={playing}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9z"/>{playing ? <><path d="M16 9a4 4 0 0 1 0 6"/><path d="M19 6a8 8 0 0 1 0 12"/></> : <path d="m16 9 5 6m0-6-5 6"/>}</svg>
      </button>}
      {opened && musicError && <p className="music-error" role="status">Music is unavailable. Please try again.</p>}
    </>}
    {opened && <nav className="floating-guest-actions" aria-label="Wedding guest actions">
      <a href={wedding.directions} target="_blank" rel="noreferrer" aria-label="Get directions to the wedding venue"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m12 2 10 10-10 10L2 12zM8 15v-5h8m-3-3 3 3-3 3"/></svg><span>Directions</span></a>
    </nav>}
    {opened && <details className="calendar-picker">
      <summary className="floating-calendar" aria-label="Add wedding day to calendar" title="Add wedding day to calendar"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-9 3v5m-2.5-2.5h5"/></svg></summary>
      <div className="calendar-options">
        <p>Add to your calendar</p>
        <a href="https://calendar.google.com/calendar/render?action=TEMPLATE&amp;text=Flois%20%26%20%C3%85ge%20Wedding&amp;dates=20270109%2F20270110&amp;location=Glee%20Hotel%2C%20Nairobi%2C%20Kenya&amp;details=Guest%20arrival%3A%2011%3A15%20AM.%20Garden%20ceremony%3A%2012%3A00%20PM.%20Nairobi%20time." target="_blank" rel="noreferrer">Google Calendar</a>
        <a href="https://outlook.live.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&amp;rru=addevent&amp;subject=Flois%20%26%20%C3%85ge%20Wedding&amp;startdt=2027-01-09&amp;enddt=2027-01-10&amp;allday=true&amp;location=Glee%20Hotel%2C%20Nairobi%2C%20Kenya&amp;body=Guest%20arrival%3A%2011%3A15%20AM.%20Garden%20ceremony%3A%2012%3A00%20PM.%20Nairobi%20time." target="_blank" rel="noreferrer">Outlook Calendar</a>
        <a href="/flois-and-age-wedding.ics">Apple / device calendar <small>Calendar file import if required</small></a>
        <button type="button" onClick={event => event.currentTarget.closest('details')?.removeAttribute('open')}>Close</button>
      </div>
    </details>}
    {(!opened || dissolving) && <section className={`envelope-hero${dissolving ? ' is-dissolving' : ''}`} aria-label="Sealed wedding invitation" inert={opened}>
      <Envelope reduced={Boolean(reduced)} onOpening={startInvitation} onComplete={reveal}/>
    </section>}
    {opened && <motion.section className="reveal" initial={reduced ? false : {opacity: 0}} animate={{opacity: 1}}
      transition={{duration: reduced ? 0 : 0.9, ease: 'easeInOut'}}>
      <article className="invitation" aria-labelledby="invitation-title">
        <div className="invitation-copy">
          <motion.p className="eyebrow" {...enterWords(0.12)}>We’re getting married</motion.p>
          <div className="wedding-name-stage">
            <motion.img className="wedding-name-ornament drape-left" src="/assets/ornaments/wedding-drape-portrait.png" alt="" aria-hidden="true" initial={reduced ? false : {x:"-18%",opacity:0}} animate={{x:0,opacity:1}} transition={{duration:reduced ? 0 : 2.1,delay:reduced ? 0 : 0.08,ease:[0.22,1,0.36,1]}} />
            <motion.img className="wedding-name-ornament drape-right" src="/assets/ornaments/wedding-drape-portrait.png" alt="" aria-hidden="true" initial={reduced ? false : {x:"18%",opacity:0}} animate={{x:0,opacity:1}} transition={{duration:reduced ? 0 : 2.1,delay:reduced ? 0 : 0.08,ease:[0.22,1,0.36,1]}} />
          <h1 ref={heading} id="invitation-title" tabIndex={-1} aria-label={wedding.names}>
            <motion.span aria-hidden="true" initial={reduced ? false : {opacity:0,x:-32}} animate={{opacity:1,x:0}} transition={{duration:reduced ? 0 : 1.05,delay:reduced ? 0 : 1.25,ease:entranceEase}}>{wedding.names.split(' & ')[0]}</motion.span>
            <motion.span className="invitation-ampersand" aria-hidden="true" {...enterWords(1.43, 10)}>&amp;</motion.span>
            <motion.span aria-hidden="true" initial={reduced ? false : {opacity:0,x:32}} animate={{opacity:1,x:0}} transition={{duration:reduced ? 0 : 1.05,delay:reduced ? 0 : 1.61,ease:entranceEase}}>{wedding.names.split(' & ')[1]}</motion.span>
          </h1>
          </div>
          <motion.p className="invitation-welcome" {...enterWords(1.65)}>A lifetime of choosing each other</motion.p>
          <div className="invitation-date">
            <motion.p className="date" {...enterWords(1.85)}>Saturday, 9 January</motion.p>
            <motion.p className="year" {...enterWords(2.03)}>2027</motion.p>
            <motion.p className="venue" {...enterWords(2.21)}>Nairobi, Kenya</motion.p>
          </div>
        </div>
      </article>
      <Countdown/>

      <section className="welcome-message" aria-labelledby="welcome-title">
        <motion.h2 className="eyebrow" id="welcome-title" {...enterOnView(reduced)}>Dear Family &amp; Friends</motion.h2>
        {wedding.welcome.map(paragraph => <div className="welcome-verse" key={paragraph}>
          {paragraph.match(/[^.!?]+[.!?]*/g)?.map(sentence => <motion.p {...enterOnView(reduced, 0.08)} key={sentence}>{sentence.trim()}</motion.p>)}
        </div>)}
      </section>

      <motion.p className="scroll-cue" {...enterOnView(reduced)}>A new chapter awaits<span aria-hidden="true">⌄</span></motion.p>
      <OurStory/>
      <EventDetails/>
      <section className="detail-sheet gifting-sheet" aria-labelledby="gifting-title">
        <motion.h2 id="gifting-title" {...enterOnView(reduced)}>Gifting</motion.h2>
        <motion.div className="gifting-copy" {...enterOnView(reduced, 0.12)}>
          <p>Your presence at our wedding is the greatest gift we could ask for. We deeply appreciate the time, effort and distance many of you are travelling to celebrate with us. Should you wish to honour us with a gift, we would warmly appreciate a gift in an envelope.</p>
        </motion.div>
      </section>
      <Rsvp/>
      <motion.footer className="thank-you" {...enterOnView(reduced)}>
        <motion.h2 {...enterOnView(reduced)}>Get in Touch</motion.h2>
        <motion.p className="section-intro" {...enterOnView(reduced, 0.08)}>Should you have any questions regarding our wedding celebration, please feel free to contact us.</motion.p>
        <motion.div className="wedding-contacts" {...enterOnView(reduced, 0.12)}><p>Flois: <a href="tel:+254723767637">+254723767637</a></p><p>Ciku: <a href="tel:+254711204548">+254711204548</a></p></motion.div>
        <motion.p className="section-intro" {...enterOnView(reduced, 0.08)}>We cannot wait to celebrate with you and create memories that we will cherish for a lifetime.</motion.p>
        <img src={asset('ornaments/gold-hearts.png')} alt="" loading="lazy" width="90" height="70"/>
        <motion.p className="eyebrow" {...enterOnView(reduced)}>With love</motion.p>
        <motion.p className="signature couple-names" {...enterOnView(reduced, 0.12)}>{wedding.names}</motion.p>
        <button className="quiet" onClick={replay}>Replay invitation</button>
      </motion.footer>
    </motion.section>}
  </main>;
}

createRoot(document.getElementById('root')!).render(<StrictMode>{(window.location.pathname === '/admin' || (import.meta.env.DEV && window.location.pathname === '/qa/admin.html')) ? <Suspense fallback={<p className="section-intro">Opening dashboard…</p>}><Admin/></Suspense> : <App/>}</StrictMode>);
