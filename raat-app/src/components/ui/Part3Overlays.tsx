'use client';
import { useEffect, useRef, useState } from 'react';
import { Phone, PhoneOff } from 'lucide-react';
import { useT } from '@/hooks/useT';
import { events, live, store, useStore } from '@/lib/store';
import { audio } from '@/lib/audio/engine';
import { storyTime } from '@/lib/session';
import { scroll } from '@/lib/scroll';
import { SCENES } from '@/data/stories/last-passenger';
import { say, sayAndWait } from '@/lib/audio/voice';
import { chooseEnding } from '@/lib/replay';
import { ghostFace } from '@/components/fx/Overlays';
import type { Key } from '@/data/translations';

const SMILE = '/assets/part3/p3-smile.webp', GRIN = '/assets/part3/p3-grin.webp';
export const ramp = (l: number, a: number, b: number) => Math.min(1, Math.max(0, (l - a) / (b - a)));

/** calls back every frame with the scene and its local progress (never re-renders React) */
export function useStage(fn: (id: string, l: number) => void) {
  const f = useRef(fn); useEffect(() => { f.current = fn; });
  useEffect(() => {
    let raf = 0; const loop = () => { f.current(SCENES[live.sceneIndex]?.id ?? '', live.local); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, []);
}
export const show = (el: HTMLElement | null, a: number) => { if (el) { el.style.opacity = String(a); el.style.visibility = a > .005 ? 'visible' : 'hidden'; } };

/** The cold open: an old television in a dark room, the rule, then the title. */
export function ColdOpen({ scene = 'p3open', part = 'p3_part', title: name = 'p3_title' }: { scene?: string; part?: Key; title?: Key }) {
  const t = useT(), tv = useRef<HTMLDivElement>(null), title = useRef<HTMLDivElement>(null);
  useStage((id, l) => { const on = id === scene ? 1 : 0; show(tv.current, on * (1 - ramp(l, .93, .99))); show(title.current, on * ramp(l, .76, .79) * (1 - ramp(l, .93, .98))); });
  return (
    <>
      <div ref={tv} className="p3-tv" aria-hidden />
      <div ref={title} className="p3-title"><p>{t(part)}</p><h2>{t(name)}</h2></div>
    </>
  );
}

/** The petrol receipt. Real text; the date is the night the bus never arrived. */
function Receipt() {
  const t = useT(), ref = useRef<HTMLDivElement>(null);
  useStage((id, l) => { const a = id === 'p3pump' ? ramp(l, .2, .25) * (1 - ramp(l, .5, .54)) : 0; show(ref.current, a); if (ref.current) ref.current.style.transform = `translate(-50%, ${(1 - a) * 40}px) rotate(-2.5deg)`; });
  return (
    <div ref={ref} className="p3-receipt">
      <strong>{t('p3_receipt')}</strong>
      <p><span>{t('p3_petrol')}</span><span>₹100.00</span></p>
      <p><span>{t('p3_total')}</span><span>₹100.00</span></p>
      <p className="date"><span>13-05-1999</span><span>03:12</span></p>
      <em>{t('p3_thanks')}</em>
    </div>
  );
}

/** The bike's mirror: empty road, the bus, then someone sitting behind. */
function Mirror() {
  const box = useRef<HTMLDivElement>(null), bus = useRef<HTMLDivElement>(null), her = useRef<HTMLImageElement>(null);
  useStage((id, l) => {
    show(box.current, id === 'p3ride' ? ramp(l, .1, .14) * (1 - ramp(l, .93, .94)) : 0); if (id !== 'p3ride') return;
    const k = ramp(l, .24, .4); show(bus.current, ramp(l, .24, .27) * (l > .4 ? 0 : 1)); if (bus.current) bus.current.style.transform = `translate(-50%, -50%) scale(${.15 + k * k * 1.1})`;
    // first only a paler patch in the dark; then a face; at .78 nothing
    const a = l < .56 ? 0 : l < .775 ? Math.pow(ramp(l, .56, .76), 1.6) : 0;
    show(her.current, a); if (her.current) { her.current.style.filter = `brightness(${.18 + a * .85}) saturate(.6) blur(${(1 - a) * 3}px)`; her.current.style.transform = `scale(${1.5 + a * .5}) translateY(${8 - a * 6}%)`; }
  });
  return (
    <div ref={box} className="p3-mirror" aria-hidden>
      <div className="glass"><i className="road" /><div ref={bus} className="bus"><b /><b /></div><img ref={her} src={SMILE} alt="" /></div>
    </div>
  );
}

/** One chalk mark for every time the name has been called. */
function Tally() {
  const calls = useStore((s) => s.calls), done = useStore((s) => s.p3done);
  if (!calls || done) return null;
  return <div className="p3-tally" aria-hidden>{[1, 2, 3].map((i) => <i key={i} className={i <= calls ? 'on' : ''} />)}</div>;
}

/** Full-screen scare. In no-jump-scare mode the face rises slowly and silently instead. */
export function Scare() {
  const safe = useStore((s) => s.safe), reduced = useStore((s) => s.reduced);
  const [n, setN] = useState(0);
  useEffect(() => { let id = 0; const off = events.on((e) => { if (e !== 'scare-grin') return; setN(Date.now()); window.clearTimeout(id); id = window.setTimeout(() => setN(0), store.get().safe ? 2200 : 1150); }); return () => { off(); window.clearTimeout(id); }; }, []);
  if (!n) return null;
  return <div key={n} className={`p3-scare ${safe || reduced ? 'soft' : ''}`} aria-hidden><img src={GRIN} alt="" /></div>;
}

type Phase = '' | 'ring1' | 'talk1' | 'gap' | 'ring2' | 'talk2';
/** Two calls, one after the other, from the same name. Only one of them is Kokila. The second can be declined; it doesn't matter. */
function TwoCalls() {
  const t = useT(), lang = useStore((s) => s.lang);
  const [phase, setPhase] = useState<Phase>(''), [line, setLine] = useState<Key | ''>(''), [auto, setAuto] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => events.on((id) => { if (id === 'p3-call-1' && store.get().p2callN < 3) { store.set({ p2callN: 3 }); setPhase('ring1'); } }), []);
  useEffect(() => { const on = phase !== ''; scroll.lock(on); return () => { if (on) scroll.lock(false); }; }, [phase]);
  useEffect(() => {
    let alive = true; const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
    if (phase === 'ring1' || phase === 'ring2') { audio.startRing(); btn.current?.focus(); return () => { audio.stopRing(); }; }
    if (phase === 'gap') { const id = window.setTimeout(() => setPhase('ring2'), 1500); return () => window.clearTimeout(id); }
    if (phase !== 'talk1' && phase !== 'talk2') return;
    audio.callConnect(); audio.setLine(1);
    void (async () => {
      if (phase === 'talk1') {
        await wait(1100);
        for (const k of ['p3_call_a1', 'p3_call_a2', 'p3_call_a3'] as Key[]) { if (!alive) return; setLine(k); await sayAndWait(k, { phone: true }, k === 'p3_call_a2' ? 2300 : 3600); }
      } else {
        await wait(1500); if (!alive) return; setLine('p3_call_b'); void say('p3_call_b', { phone: true }); await wait(5200);
        if (!alive) return; audio.laugh(.8, true, .62); await wait(2100);
      }
      if (!alive) return; audio.setLine(0); audio.callEnd(); setLine(''); setAuto(false); setPhase(phase === 'talk1' ? 'gap' : '');
    })();
    return () => { alive = false; audio.setLine(0); };
  }, [phase]);
  if (!phase || phase === 'gap') return null;
  const ringing = phase.startsWith('ring'), second = phase.endsWith('2');
  const answer = (byItself = false) => { audio.stopRing(); setAuto(byItself); setPhase(second ? 'talk2' : 'talk1'); };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 px-4 backdrop-blur" role="dialog" aria-modal="true" aria-label={t('call_in')}>
      <div className={`phone-call ${ringing ? 'ringing' : ''}`}>
        <p className="text-xs text-ash/60">{storyTime('now', lang)}</p>
        <p className="mt-2 text-xs uppercase tracking-[.25em] text-ash/70" aria-live="polite">{ringing ? t('call_in') : auto ? t('p3_auto') : t('call_connecting').replace(/[.…]+$/, '')}</p>
        {/* the same name; look at the picture */}
        <div className="mx-auto mt-6 h-24 w-24 overflow-hidden rounded-full border border-ash/20"><img src={second ? SMILE : ghostFace()} alt="" className={`h-full w-full object-cover grayscale ${second ? 'scale-[1.5]' : 'scale-125 blur-[1.5px]'}`} /></div>
        <p className="mt-4 font-display text-3xl tracking-[.15em] text-bone">{t('call_name')}</p>
        {!ringing && <p key={line} className="mt-6 min-h-[5.5rem] font-display text-xl text-bone" style={{ animation: 'lineIn .8s ease both' }} aria-live="polite">{line && t(line)}</p>}
        {ringing && (
          <div className="mb-8 mt-10 flex justify-center gap-14">
            {second && <button type="button" onClick={() => answer(true)} className="call-btn bg-[#72191F]" aria-label={t('call_decline')}><PhoneOff size={24} /><span>{t('call_decline')}</span></button>}
            <button ref={btn} type="button" onClick={() => answer()} className="call-btn bg-[#2f4a35]" aria-label={t('call_accept')}><Phone size={24} /><span>{t('call_accept')}</span></button>
          </div>
        )}
      </div>
    </div>
  );
}

const SECONDS = 9;
/** The third call. Hesitate too long and the head turns by itself (no timer in no-jump-scare mode). */
export function Choice({ ask: q = 'p3_ask', run = 'p3_run', turn = 'p3_turn', timed = true, children }: { ask?: Key; run?: Key; turn?: Key; timed?: boolean; children?: React.ReactNode }) {
  const t = useT(), ask = useStore((s) => s.p3choice === 'ask'), safe = useStore((s) => s.safe);
  useEffect(() => {
    if (!ask) return;
    audio.setHeart(120); const h = window.setInterval(() => audio.breathClose(), 2600);
    const id = safe || !timed ? 0 : window.setTimeout(() => chooseEnding('turn'), SECONDS * 1000);
    return () => { window.clearInterval(h); window.clearTimeout(id); audio.setHeart(0); };
  }, [ask, safe, timed]);
  if (!ask) return null;
  return (
    <div className="p3-choice" role="dialog" aria-modal="true" aria-label={t(q)}>
      {children}
      <p>{t(q)}</p>
      <div><button type="button" onClick={() => chooseEnding('run')}>{t(run)}</button><button type="button" className="turn" onClick={() => chooseEnding('turn')}>{t(turn)}</button></div>
      {timed && !safe && <i style={{ animationDuration: `${SECONDS}s` }} />}
    </div>
  );
}

/** The bad ending's last image: a stranger's phone. The caller has the visitor's name. */
function StrangersPhone() {
  const t = useT(), name = useStore((s) => s.name), ref = useRef<HTMLDivElement>(null);
  useStage((id, l) => show(ref.current, id === 'p3turn' ? ramp(l, .72, .75) : 0));
  return <div ref={ref} className="p3-stranger"><div className="phone-call ringing"><p className="text-xs uppercase tracking-[.25em] text-ash/70">{t('call_in')}</p><p className="mt-6 font-display text-4xl text-bone">{name.trim() || t('default_name')}</p></div></div>;
}

export default function Part3Overlays() {
  return <><ColdOpen /><Receipt /><Mirror /><Tally /><TwoCalls /><StrangersPhone /><Choice /><Scare /></>;
}
