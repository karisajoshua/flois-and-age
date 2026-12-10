import {useEffect, useRef, useState, type FormEvent} from 'react';
import {motion, useInView, useReducedMotion} from 'motion/react';
import {validateRsvp, type RsvpResponse} from '../shared/rsvp.mjs';
import {requestJson} from './request';
import {asset, wedding} from './wedding';
import {entranceEase} from './entrance';

type Confirmation = {saved: true; attending: boolean; guestCount: number};
const empty: RsvpResponse = {name: '', partnerName: '', email: '', attending: true, dietary: '', song: ''};
export function Rsvp() {
  const reduced = useReducedMotion();
  const entrance = useRef<HTMLDivElement>(null);
  const inView = useInView(entrance, {once: true, amount: 1, margin: '0px 0px -25% 0px'});
  const [interacting, setInteracting] = useState(false);
  const [drapeAvailable, setDrapeAvailable] = useState(true);
  const revealed = Boolean(reduced || inView || interacting);
  const enter = (delay = 0, rise = 0) => ({
    initial: reduced ? false as const : {opacity: 0, y: rise},
    animate: {opacity: revealed ? 1 : 0, y: revealed ? 0 : rise},
    transition: {duration: reduced || interacting ? 0 : 0.9, delay: reduced || interacting || !revealed ? 0 : delay, ease: entranceEase},
  });
  const [availability, setAvailability] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [form, setForm] = useState(empty);
  const [couple, setCouple] = useState(false);
  const [attendance, setAttendance] = useState('');
  const [existing, setExisting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const thankYou = useRef<HTMLDialogElement>(null);
  const [showThanks, setShowThanks] = useState(false);
  useEffect(() => { if (showThanks && !thankYou.current?.open) thankYou.current?.showModal(); }, [showThanks]);
  const confirmedHeading = useRef<HTMLHeadingElement>(null);
  const mounted = useRef(false);
  const update = (key: keyof RsvpResponse, value: string) => setForm(previous => ({...previous, [key]: value}));
  async function load(signal?: AbortSignal) {
    setAvailability('loading');
    try {
      const result = await requestJson('/api/rsvp', undefined, {signal});
      if (!mounted.current || signal?.aborted) return;
      setAvailability(result.available ? 'ready' : 'unavailable');
      if (result.response) {
        setForm({name: result.response.name, partnerName: result.response.partnerName, email: result.response.email, attending: result.response.attending, dietary: result.response.dietary, song: result.response.song}); setCouple(Boolean(result.response.partnerName));
        setAttendance(result.response.attending ? 'yes' : 'no'); setExisting(true);
      }
    } catch { if (mounted.current && !signal?.aborted) setAvailability('unavailable'); }
  }
  useEffect(() => {
    mounted.current = true; const controller = new AbortController(); void load(controller.signal);
    return () => {mounted.current = false; controller.abort();};
  }, []);
  useEffect(() => { if (confirmation) confirmedHeading.current?.focus({preventScroll: true}); }, [confirmation]);
  async function submit(event: FormEvent) {
    event.preventDefault(); setError('');
    if (couple && !form.partnerName.trim()) {setError('Please add your partner’s full name, or untick the couple option.'); return;}
    const checked = validateRsvp({action: 'submit', ...form, partnerName: couple ? form.partnerName : '', attending: attendance === 'yes' ? true : attendance === 'no' ? false : undefined});
    if (!checked.ok) {setError(checked.error); return;}
    setBusy(true);
    try {
      const saved = await requestJson('/api/rsvp', {action: 'submit', ...checked.value});
      if (saved.saved !== true || typeof saved.guestCount !== 'number') throw new Error('Your response could not be confirmed. Please try again.');
      if (mounted.current) {setConfirmation(saved); setExisting(true); setShowThanks(true);}
    } catch (reason) { if (mounted.current) setError(reason instanceof Error ? reason.message : 'Please try again.'); }
    finally { if (mounted.current) setBusy(false); }
  }
  return <section id="rsvp" className="rsvp-stage" aria-labelledby="rsvp-title" onFocusCapture={() => setInteracting(true)}>
    <div ref={entrance} className="rsvp-entry-marker" aria-hidden="true"/>
    {drapeAvailable && <div className="rsvp-drapes" aria-hidden="true">
      {(['left', 'right'] as const).map(side => <motion.div key={side} className={`rsvp-drape rsvp-drape-${side}`}
        initial={reduced ? false : {opacity: 0, x: side === 'left' ? '18%' : '-18%', y: -8}}
        animate={{opacity: revealed ? 1 : 0, x: revealed ? '0%' : side === 'left' ? '18%' : '-18%', y: revealed ? 0 : -8}}
        transition={{duration: reduced || interacting ? 0 : 1.5, ease: entranceEase}}>
        <img src={asset('ornaments/rsvp-drape.png')} alt="" width="1024" height="1536" loading="lazy" decoding="async" onError={() => setDrapeAvailable(false)}/>
      </motion.div>)}
    </div>}
    <motion.div className="detail-sheet rsvp-sheet" {...enter(0.15)}>
      <motion.p className="eyebrow" {...enter(0.3, 10)}>Please respond by {wedding.rsvpDeadline}</motion.p>
      <motion.h2 id="rsvp-title" tabIndex={-1} {...enter(0.42, 16)}>Kindly RSVP</motion.h2>
      <motion.p className="section-intro" {...enter(0.54, 12)}>We look forward to celebrating with you!</motion.p>
      {confirmation ? <div className="rsvp-confirmation" role="status">
        <span className="confirmation-mark" aria-hidden="true">✓</span>
        <h3 ref={confirmedHeading} tabIndex={-1}>{confirmation.attending ? 'We can’t wait to celebrate with you' : 'Thank you for letting us know'}</h3>
        <p>{form.name}{couple && form.partnerName ? ` & ${form.partnerName}` : ''}</p>
        <p>{confirmation.attending ? `${confirmation.guestCount === 2 ? 'Two places are' : 'One place is'} confirmed for our wedding day.` : 'We’ll miss you and appreciate your warm wishes.'}</p>
        <button className="quiet" onClick={() => {setConfirmation(null); setError('');}}>Edit my response</button>
      </div> : <motion.form className="rsvp-form" onSubmit={submit} aria-busy={busy} {...enter(0.7, 12)}>
        {existing && <p className="saved-response">Your saved response is below. You can update it here.</p>}
        <label htmlFor="guest-name">First and last name</label>
        <input id="guest-name" autoComplete="name" placeholder="Enter your full name" required minLength={2} maxLength={100} value={form.name} onChange={e => update('name', e.target.value)}/>
        <label className="couple-choice"><input type="checkbox" checked={couple} onChange={e => setCouple(e.target.checked)}/>We are responding as a couple</label>
        {couple && <div className="partner-field"><label htmlFor="partner-name">Your partner’s full name</label><input id="partner-name" autoComplete="off" required minLength={2} maxLength={100} value={form.partnerName} onChange={e => update('partnerName', e.target.value)}/><p className="field-help">Only include a partner who has been personally invited by the couple.</p></div>}
        <label htmlFor="guest-email">Email address</label>
        <input id="guest-email" type="email" autoComplete="email" inputMode="email" required maxLength={254} value={form.email} onChange={e => update('email', e.target.value)} aria-describedby="email-help"/>
        <p id="email-help" className="field-help">One email per response. Return on this browser to make changes.</p>
        <fieldset><legend>Will you be joining us?</legend>
          <label className="attendance-choice"><input type="radio" name="attendance" required value="yes" checked={attendance === 'yes'} onChange={e => setAttendance(e.target.value)}/>Delighted to attend</label>
          <label className="attendance-choice"><input type="radio" name="attendance" required value="no" checked={attendance === 'no'} onChange={e => setAttendance(e.target.value)}/>Celebrating from afar</label>
        </fieldset>
        {attendance === 'yes' && <>
          <label htmlFor="guest-dietary">Dietary requirements <span>(optional)</span></label>
          <p className="field-help" id="dietary-help">Please indicate any dietary requirements, food allergies or intolerances so that we can make the necessary arrangements with our catering team.</p>
          <textarea id="guest-dietary" maxLength={500} value={form.dietary} onChange={e => update('dietary', e.target.value)} aria-describedby="dietary-help" placeholder="Please specify any food allergies or additional dietary requirements."/>
          <label htmlFor="guest-song">Dance floor request <span>(optional)</span></label>
          <input id="guest-song" maxLength={200} value={form.song} onChange={e => update('song', e.target.value)} placeholder="What song will get you dancing?"/>
        </>}
        {availability !== 'ready' && <div className="rsvp-notice" role="status">{availability === 'loading' ? 'Preparing your RSVP…' : <>RSVP is temporarily unavailable. Your response has not been sent. <button type="button" className="quiet" onClick={() => void load()}>Try again</button></>}</div>}
        {error && <p className="rsvp-error" role="alert">{error}</p>}
        <button className="primary" type="submit" disabled={busy || availability !== 'ready'}>{busy ? 'Saving your response…' : existing ? 'Update my RSVP' : 'Submit RSVP'}</button>
      </motion.form>}
      <dialog ref={thankYou} className="rsvp-thank-you" aria-labelledby="thanks-title" onClose={()=>setShowThanks(false)}>
        <img src="/assets/branding/monogram-fa.png" alt="" width="100" height="100"/>
        <h3 id="thanks-title">Thank you, {form.name}!</h3>
        <p>{confirmation?.attending ? "We are delighted to share this beautiful chapter of our lives with you. Thank you for confirming your attendance." : "Thank you for letting us know. We will miss you and appreciate your warm wishes."}</p>
        <p>With love and gratitude,<br/><strong className="couple-names">Flois & Åge</strong></p>
        <button type="button" className="primary" onClick={()=>thankYou.current?.close()}>Close</button>
      </dialog>
      <p className="rsvp-privacy">Your details are shared only with the wedding organisers to plan the celebration. This browser remembers your response securely.</p>
    </motion.div>
  </section>;
}
