import {useEffect, useRef, useState} from 'react';
import gsap from 'gsap';
import {asset, wedding} from './wedding';

type Props = {reduced: boolean; onOpening: () => void; onComplete: () => void};

export function Envelope({reduced, onOpening, onComplete}: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const busy = useRef(false);
  const [status, setStatus] = useState('');

  useEffect(() => () => { timeline.current?.kill(); }, []);

  function open() {
    if (busy.current || !stage.current) return;
    busy.current = true;
    onOpening();
    if (reduced) { onComplete(); return; }
    setStatus('Opening the envelope…');
    const el = stage.current;
    const select = (selector: string) => el.querySelector(selector);
    timeline.current = gsap.timeline({defaults: {ease: 'sine.inOut'}, onComplete})
      .to(select('.seal'), {opacity: 0, duration: 0.62})
      .to(select('.envelope-flap'), {rotationX: -180, duration: 2.4, ease: 'power2.inOut'}, '-=0.12')
      .set(select('.envelope-flap'), {zIndex: 0})
      // The bottom of the paper window conceals the card until it reaches the opening.
      .set(select('.paper-card'), {visibility: 'visible'}, '+=0.28')
      .call(() => setStatus('Revealing your invitation…'))
      .to(select('.paper-card'), {y: 0, duration: 2.5, ease: 'power2.inOut'})
      .to(select('.envelope-crop'), {opacity: 0, duration: 1.5}, '-=0.72')
      .to({}, {duration: 0.22});
  }

  return <div className="envelope-presentation" aria-busy={busy.current}>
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
    <p className="sr-only" role="status" aria-live="polite">{status}</p>
  </div>;
}
