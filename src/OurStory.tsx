import {useEffect, useState, useRef} from 'react';
import {motion, useReducedMotion} from 'motion/react';
import {requestJson} from './request';
import {wedding} from './wedding';
import {enterOnView, entranceEase} from './entrance';
export type StoryPhoto = {path: string; caption: string; url?: string};
export type Story = {title: string; body: string; photos: StoryPhoto[]; published: boolean};
export function OurStory() {
  const [story, setStory] = useState<Story | null>(null);
  const [selected, setSelected] = useState<StoryPhoto | null>(null);
  const reduced = useReducedMotion();
  const photos: StoryPhoto[] = [{"path":"IMG-20261125-WA0056.jpg","caption":"Flois & Åge · 1","url":"/assets/story/IMG-20261125-WA0056.jpg"},{"path":"IMG-20261125-WA0057.jpg","caption":"Flois & Åge · 2","url":"/assets/story/IMG-20261125-WA0057.jpg"},{"path":"IMG-20261125-WA0058.jpg","caption":"Flois & Åge · 3","url":"/assets/story/IMG-20261125-WA0058.jpg"},{"path":"IMG-20261125-WA0059.jpg","caption":"Flois & Åge · 4","url":"/assets/story/IMG-20261125-WA0059.jpg"}];
  const stage = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [ratios, setRatios] = useState<Record<number, number>>({});
  const [previousIndex, setPreviousIndex] = useState<number | null>(null);
  const [readyPhotos, setReadyPhotos] = useState<Set<number>>(() => new Set());
  const [failedPhotos, setFailedPhotos] = useState<Set<number>>(() => new Set());
  const [active, setActive] = useState(false);
  const [complete, setComplete] = useState(false);
  const gesture = useRef<{x:number;y:number}|null>(null);
  const suppressClick = useRef(false);
  function choosePhoto(next: number) {
    if (next < 0 || next >= photos.length || !readyPhotos.has(next)) return;
    setComplete(true);
    if (next !== index) { setPreviousIndex(index); setIndex(next); }
  }
  useEffect(() => {
    const node = stage.current;
    if (!node || reduced) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setActive(true); observer.disconnect(); }
    }, {threshold: 0.55});
    observer.observe(node);
    return () => observer.disconnect();
  }, [reduced]);
  useEffect(() => {
    if (!active || complete || selected || reduced || (!readyPhotos.has(index) && !failedPhotos.has(index))) return;
    let elapsed = 0;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      elapsed += 100;
      if (elapsed < 4500 && !failedPhotos.has(index)) return;
      const next = photos.findIndex((_, i) => i > index && !failedPhotos.has(i));
      if (next !== -1 && !readyPhotos.has(next)) return;
      window.clearInterval(timer);
      if (next !== -1) { setPreviousIndex(index); setIndex(next); }
      else setComplete(true);
    }, 100);
    return () => window.clearInterval(timer);
  }, [active, complete, index, selected, reduced, photos.length, readyPhotos, failedPhotos]);
  useEffect(() => {const controller = new AbortController(); void requestJson('/api/story', undefined, {signal: controller.signal}).then(result => {if (!controller.signal.aborted) setStory(result.story);}).catch(() => {}); return () => controller.abort();}, []);
  useEffect(() => {
    if (!selected) return;
    const previous = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {if (event.key === 'Escape') setSelected(null);};
    document.addEventListener('keydown', onKey);
    return () => {document.documentElement.style.overflow = previous; document.removeEventListener('keydown', onKey);};
  }, [selected]);
  return <motion.section className="our-story" aria-labelledby="our-story-title" initial={reduced ? false : {opacity: 0, y: 20}} whileInView={{opacity: 1, y: 0}} viewport={{once: true, amount: .1}} transition={{duration: reduced ? 0 : 1.4}}>
    <div className="story-heading">
      <motion.p className="eyebrow couple-names" {...enterOnView(reduced)}>Flois &amp; Åge</motion.p>
      <motion.h2 id="our-story-title" {...enterOnView(reduced, 0.1)}>{story?.title || wedding.storyTitle}</motion.h2>
      <motion.span className="story-rule" aria-hidden="true" initial={reduced ? false : {scaleX: 0}} whileInView={{scaleX: 1}}
        viewport={{once: true}} transition={{duration: reduced ? 0 : 1.1, delay: reduced ? 0 : 0.2, ease: entranceEase}}/>
    </div>
    <div className="story-editorial">
      <div className="story-artwork">
        <div ref={stage} className="story-cinema" style={{aspectRatio: ratios[index] || 0.7, width: `min(100%, ${Math.round((ratios[index] || 0.7) * 520)}px, ${(ratios[index] || 0.7) * 62}svh)`}} data-story-complete={complete || !!reduced ? 'true' : 'false'}
          onTouchStart={e => { const p=e.touches[0]; gesture.current=e.touches.length===1 ? {x:p.clientX,y:p.clientY} : null; suppressClick.current=false; }}
          onTouchCancel={() => {gesture.current=null;}}
          onTouchEnd={e => { const start=gesture.current; gesture.current=null; if (!start) return; const p=e.changedTouches[0]; const dx=p.clientX-start.x, dy=p.clientY-start.y; if (Math.abs(dx)<40 || Math.abs(dx)<Math.abs(dy)*1.4) return; suppressClick.current=true; setComplete(true); choosePhoto(index+(dx<0?1:-1)); }}
          onKeyDown={e => { if(e.key==='ArrowLeft' || e.key==='ArrowRight') { e.preventDefault(); choosePhoto(index+(e.key==='ArrowRight'?1:-1)); } }}>
          <div hidden aria-hidden="true">{photos.map((photo, i) => <img key={photo.path} src={photo.url} alt="" decoding="async"
              onLoad={event => {const img = event.currentTarget; if (img.naturalHeight) setRatios(old => ({...old, [i]: img.naturalWidth / img.naturalHeight})); void img.decode().catch(() => {}).then(() => setReadyPhotos(ready => new Set(ready).add(i)));}}
              onError={() => setFailedPhotos(failed => new Set(failed).add(i))}/>)}</div>
          <div className="story-cinema-photo" aria-hidden="true" style={{pointerEvents:'none'}}>
            <img src={photos[previousIndex ?? index].url} alt="" decoding="async"/>
          </div>
          <motion.button key={photos[index].path} type="button" className="story-cinema-photo"
            onClick={e => { if(suppressClick.current && e.detail!==0) {suppressClick.current=false;return;} setSelected(photos[index]); }} aria-label={photos[index].caption} style={{zIndex:1}}
            initial={reduced ? false : {opacity:0, scale:1.015}} animate={{opacity:1, scale:1}}
            transition={{duration: reduced ? 0 : 0.85, ease:'easeOut'}}>
            <img src={photos[index].url} alt={photos[index].caption} decoding="async"/>
          </motion.button>
          <div className="story-frame-ornaments" aria-hidden="true"><img className="story-frame-top" src="/assets/florals/champagne-top-left.png" alt=""/><img className="story-frame-bottom" src="/assets/florals/champagne-bottom-right.png" alt=""/></div>
        </div>
        <div className="story-cinema-dots" aria-label="Choose a photograph">{photos.map((photo,i) => <button key={photo.path} type="button" aria-label={'Photo '+(i+1)} aria-pressed={index===i} disabled={!readyPhotos.has(i)} onClick={()=>choosePhoto(i)}/>)}</div>
        <p className="story-photo-note" aria-live="polite">{String(index+1).padStart(2,'0')} / {String(photos.length).padStart(2,'0')}</p>
        <p className="story-swipe-hint">Swipe to explore our photos</p>
      </div>
      <div className="story-prose"><motion.span className="story-number" aria-hidden="true" {...enterOnView(reduced)}>01 / Forever begins</motion.span>
        {story?.body ? story.body.split(/\n\s*\n/).map((paragraph, i) => <motion.p {...enterOnView(reduced, 0.08)} key={i}>{paragraph}</motion.p>) : <><motion.h3 {...enterOnView(reduced, 0.1)}>A lifetime of<br/><em>choosing each other</em></motion.h3>{wedding.story.map(paragraph => <motion.p {...enterOnView(reduced, 0.08)} key={paragraph}>{paragraph}</motion.p>)}</>}
        <motion.p className="story-signature couple-names" {...enterOnView(reduced, 0.12)}>Flois &amp; Åge</motion.p>
      </div>
    </div>
    {selected && <dialog className="photo-lightbox" ref={node => {if (node && !node.open) node.showModal();}} onCancel={() => setSelected(null)} onClick={e => {if (e.target === e.currentTarget) setSelected(null);}} aria-label="Wedding photograph"><button className="lightbox-close" autoFocus onClick={() => setSelected(null)}>Close photo</button><img src={selected.url} alt={selected.caption}/><p>{selected.caption}</p></dialog>}
  </motion.section>;
}
