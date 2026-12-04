import {useEffect, useRef, useState} from 'react';
import gsap from 'gsap';
import {asset, wedding} from './wedding';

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
      .set([select('.seal'), select('.envelope-flap'), select('.paper-card')], {willChange: 'transform, opacity'})
      .to(select('.seal'), {opacity: 0, scale: 0.96, duration: 0.4}, 0)
      .to(select('.envelope-flap'), {rotationX: 180, duration: 1.8, ease: 'power2.inOut'}, 0.28)
      .call(() => setStatus('Revealing your invitation…'), [], 1.45)
      .set(select('.paper-card'), {visibility: 'visible'}, 1.45)
      .fromTo(select('.paper-card'), {yPercent: 155, y: 0, opacity: 0},
        {yPercent: 0, opacity: 1, duration: 1.85, ease: 'power2.out'}, 1.45)
      .to(select('.envelope-crop'), {opacity: 0, duration: 0.95}, 2.35)
      .set([select('.seal'), select('.envelope-flap'), select('.paper-card')], {willChange: 'auto'});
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
      <div className="paper-window" aria-hidden="true">
        <div className="paper-card">
          <img src={asset('stationery/invitation-card.png')} alt="" width="1000" height="1094"/>
          <div className="paper-copy">
            <p className="eyebrow">The wedding of</p>
            <h2>{wedding.names}</h2>
            <p>9 January 2027</p>
            <p>Glee Hotel, Nairobi</p>
          </div>
        </div>
      </div>
    </div>
    {opening && <button type="button" className="envelope-skip quiet" onClick={finish}>Skip animation</button>}
    <p className="sr-only" role="status" aria-live="polite">{status}</p>
  </div>;
}
