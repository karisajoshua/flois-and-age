import {useEffect, useRef, useState} from 'react';
import gsap from 'gsap';

type Props = {reduced: boolean; onOpening: () => void; onComplete: () => void};

export function Envelope({reduced, onOpening, onComplete}: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const busy = useRef(false);
  const completed = useRef(false);
  const mounted = useRef(false);
  const [opening, setOpening] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; timeline.current?.kill(); };
  }, []);

  function finish() {
    if (completed.current || !mounted.current) return;
    completed.current = true;
    timeline.current?.kill();
    onComplete();
  }

  useEffect(() => {
    if (reduced && busy.current) finish();
  }, [reduced]);

  async function open() {
    if (busy.current || !stage.current) return;
    busy.current = true;
    setOpening(true);
    onOpening();
    if (reduced) { finish(); return; }
    setStatus('Preparing your invitation…');
    const el = stage.current;
    // Decode the layers before moving them, including on a cold mobile connection.
    await Promise.all(Array.from(el.querySelectorAll('img'), img => img.decode().catch(() => {})));
    if (!mounted.current || completed.current) return;
    setStatus('Opening the envelope…');
    const select = (selector: string) => el.querySelector(selector);
    timeline.current = gsap.timeline({defaults: {ease: 'sine.inOut'}, onComplete: finish})
      .set([select('.seal'), select('.envelope-flap')], {willChange: 'transform, opacity'})
      .to(select('.seal'), {opacity: 0, scale: 0.96, duration: 0.4}, 0)
      .to(select('.envelope-flap'), {rotationX: 180, duration: 1.8, ease: 'power2.inOut'}, 0.28)
      .call(() => setStatus('Revealing your invitation…'), [], 1.45)
      .set([select('.seal'), select('.envelope-flap')], {willChange: 'auto'});
  }

  return <div className="envelope-presentation" aria-busy={opening}>
    <div className="envelope-stage" ref={stage}>
      <div className="envelope-crop">
        <div className="envelope-shell">
          <div className="envelope-back"><img src="/assets/envelope/champagne-body.png" alt="" fetchPriority="high"/></div>
          <div className="envelope-flap"><img className="flap-front" src="/assets/envelope/champagne-flap.png" alt="" fetchPriority="high"/><img className="flap-reverse" src="/assets/envelope/champagne-flap.png" alt="" aria-hidden="true"/></div>
          <button type="button" className="seal" onClick={open} disabled={busy.current} aria-label="Open wedding invitation">
            <img src="/assets/envelope/champagne-seal.png" alt="" fetchPriority="high"/>
          </button>
        </div>
      </div>
    </div>
    {!opening && <button type="button" className="envelope-open-prompt" onClick={open}>Tap to open your invitation</button>}
    <p className="sr-only" role="status" aria-live="polite">{status}</p>
  </div>;
}
