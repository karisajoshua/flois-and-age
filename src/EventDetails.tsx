import {motion, useReducedMotion} from 'motion/react';
import {dressCode, guestGuidance} from './eventDetails';
import {asset, wedding} from './wedding';
import {enterOnView} from './entrance';

export function EventDetails() {
  const reduced = useReducedMotion();
  return <div className="event-details">
    <motion.section className="detail-sheet programme-sheet" aria-labelledby="venue-title"
      initial={reduced ? false : {opacity: 0, y: 18}} whileInView={{opacity: 1, y: 0}}
      viewport={{once: true, amount: 0.1}} transition={{duration: reduced ? 0 : 1.1}}>
      <h2 id="venue-title">The Venue</h2>
      <motion.figure className="venue-photo" {...enterOnView(reduced, 0.08)}><img src="/assets/venue/glee-hotel.jpg" alt="Glee Nairobi wedding venue" loading="lazy" decoding="async"/></motion.figure>
      <h3>Glee Nairobi</h3>
      <p className="section-intro">Nairobi, Kenya</p>
      <a className="primary" href={wedding.directions} target="_blank" rel="noreferrer">View Location on Google Maps</a>
    </motion.section>
    <motion.section className="detail-sheet celebration-sheet" aria-labelledby="celebration-title" {...enterOnView(reduced)}>
      <h2 id="celebration-title">The Celebration</h2>
      <motion.div className="celebration-slot" {...enterOnView(reduced, 0.08)}><time dateTime="11:00">11:00 AM</time><p>Guests Arrival and Welcome Drinks</p></motion.div>
      <motion.div className="celebration-slot" {...enterOnView(reduced, 0.16)}><time dateTime="12:00">12:00 PM</time><p>Ceremony Begins</p></motion.div>
      <motion.p className="celebration-note" {...enterOnView(reduced, 0.24)}>We kindly request that you arrive at least 30 minutes before the ceremony to ensure a smooth and timely celebration.</motion.p>
    </motion.section>
    <motion.section className="detail-sheet dress-sheet" aria-labelledby="dress-title"
      initial={reduced ? false : {opacity: 0, y: 18}} whileInView={{opacity: 1, y: 0}}
      viewport={{once: true, amount: 0.1}} transition={{duration: reduced ? 0 : 1.1}}>
      <p className="eyebrow">An elegant occasion</p><h2 id="dress-title">Dress Code</h2>
      <p className="section-intro">{dressCode.theme}</p>
      <div className="dress-options">
        <motion.article {...enterOnView(reduced, 0.08, 24)}><svg className="dress-emblem" viewBox="0 0 80 90" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M28 10 10 22 7 78h66l-3-56-18-12-12 9-12-9Z M28 10l12 58 12-58 M23 14l-7 22 12 4-5 9 17 19 17-19-5-9 12-4-7-22 M35 16l5 8 5-8 M40 24l-5 26 5 8 5-8-5-26 M40 68v10"/></svg><h3>Gentlemen</h3><p>{dressCode.men}</p></motion.article>
        <motion.article {...enterOnView(reduced, 0.2, 24)}><svg className="dress-emblem" viewBox="0 0 80 90" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M29 8h8l3 6 3-6h8l-3 23 16 46q-24 9-48 0l16-46-3-23Z M32 31h16 M34 39 25 77 M46 39l9 38 M40 35v47"/></svg><h3>Ladies</h3><p>{dressCode.women}</p></motion.article>
      </div>
      <p className="section-intro">{dressCode.note}</p>
    </motion.section>
    <motion.section className="detail-sheet guidance-sheet" aria-labelledby="guidance-title"
      initial={reduced ? false : {opacity: 0}} whileInView={{opacity: 1}}
      viewport={{once: true, amount: 0.1}} transition={{duration: reduced ? 0 : 1.1}}>
      <img className="detail-ornament" src={asset('ornaments/gold-divider.png')} alt="" width="180" height="50" loading="lazy"/>
      <p className="eyebrow">With love &amp; consideration</p><h2 id="guidance-title">A Few Kindly Requests</h2>
      <dl className="guest-guidance">{guestGuidance.map(item => <motion.div key={item.title} {...enterOnView(reduced, 0.06, 12)}><dt>{item.title}</dt><dd>{item.text}</dd></motion.div>)}</dl>
      <p className="section-intro">Thank you for respecting our wishes and helping us make this day truly special.</p>
    </motion.section>
  </div>;
}
