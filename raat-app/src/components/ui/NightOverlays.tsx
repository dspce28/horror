'use client';
import { useEffect, useRef, useState } from 'react';
import { useT } from '@/hooks/useT';
import { events, live, useStore } from '@/lib/store';
import { audio } from '@/lib/audio/engine';
import { scroll } from '@/lib/scroll';
import { SCENES } from '@/data/stories/last-passenger';
import type { Key } from '@/data/translations';
import { Choice, ColdOpen, Scare, ramp, show, useStage } from './Part3Overlays';

/** this story has its own night, whatever the visitor's clock says */
const CLOCK = '01:47';

/** when each message arrives (scene, local progress); `me` is the visitor */
const MSGS: { s: string; at: number; k: Key; me?: boolean }[] = [
  { s: 'nsdesk', at: .12, k: 'ns_m1' }, { s: 'nsdesk', at: .2, k: 'ns_m2', me: true }, { s: 'nsdesk', at: .27, k: 'ns_m3' }, { s: 'nsdesk', at: .35, k: 'ns_m4' },
  { s: 'nsdesk', at: .5, k: 'ns_m5', me: true }, { s: 'nsdesk', at: .62, k: 'ns_m6' }, { s: 'nscam', at: .5, k: 'ns_m7' }, { s: 'nssix', at: .96, k: 'ns_m8' },
  { s: 'nsgo', at: .05, k: 'ns_go', me: true }, { s: 'nsgo', at: .5, k: 'ns_m9' }, { s: 'nsgo', at: .6, k: 'ns_m10' }, { s: 'nsgo', at: .72, k: 'ns_m11' },
];
/** Meera's profile picture: the same woman, closer every time */
const picture = (s: string, l: number) => (s === 'nsdesk' ? (l < .45 ? 1 : 2) : s === 'nscam' || s === 'nssix' ? 3 : l < .5 ? 3 : l < .72 ? 2 : 4);

function Chat() {
  const t = useT(), ask = useStore((st) => st.p3choice === 'ask'), done = useStore((st) => st.p3done);
  const [view, setView] = useState({ s: '', n: 0, pic: 1, typing: false });
  useEffect(() => {
    const id = window.setInterval(() => {
      const s = SCENES[live.sceneIndex]?.id ?? '', l = live.local, mine = MSGS.filter((m) => m.s === s), n = mine.filter((m) => l >= m.at).length, next = mine[n];
      const open = n > 0 && !(s === 'nsdesk' && l > .8) && !(s === 'nscam' && l > .7) && !(s === 'nsgo' && l > .9);
      const typing = (!!next && !next.me && l > next.at - .05) || (s === 'nsgo' && l > .8);
      setView((v) => { const w = open || typing ? { s, n, pic: picture(s, l), typing } : { s: '', n: 0, pic: 1, typing: false }; return v.s === w.s && v.n === w.n && v.pic === w.pic && v.typing === w.typing ? v : w; });
    }, 90);
    return () => window.clearInterval(id);
  }, []);
  if (!view.s || ask || done) return null;
  const list = MSGS.filter((m) => m.s === view.s).slice(0, view.n).slice(-3);
  return (
    <div className="ns-chat" role="log" aria-label={t('ns_meera')}>
      <header><img src={`/assets/episode3/ns-meera-${view.pic}.webp`} alt="" key={view.pic} /><div><b>{t('ns_meera')}</b><span>{view.typing ? t('ns_typing') : t('ns_online')}</span></div></header>
      {list.map((m) => <p key={m.k} className={m.me ? 'me' : ''}>{t(m.k)}</p>)}
      {view.typing && <p className="dots" aria-hidden><i /><i /><i /></p>}
    </div>
  );
}

/** The security camera app: which camera, a clock, a dirty monochrome picture. */
function Cctv() {
  const ref = useRef<HTMLDivElement>(null), label = useRef<HTMLSpanElement>(null);
  useStage((id, l) => { show(ref.current, id === 'nscam' ? ramp(l, .02, .03) : 0); if (label.current) label.current.textContent = `CAM ${l < .26 || l >= .7 ? 1 : l < .38 ? 2 : 3}`; });
  return <div ref={ref} className="ns-cctv" aria-hidden><span ref={label} /><span>{CLOCK}</span></div>;
}

/** {N} rings the watchman. He picks up. He doesn't hear anyone. */
function WatchmanCall() {
  const t = useT(), [on, setOn] = useState(false), [line, setLine] = useState<Key | ''>('');
  useEffect(() => events.on((id) => { if (id === 'ns-call') setOn(true); }), []);
  useEffect(() => {
    if (!on) return; scroll.lock(true); setLine('');
    let alive = true; const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
    void (async () => {
      audio.setLine(.5); await wait(2300); if (!alive) return; audio.callConnect(); audio.setLine(1);
      for (const [k, ms] of [['ns_w1', 3000], ['ns_w2', 3000], ['ns_w3', 3800]] as [Key, number][]) { if (!alive) return; setLine(k); await wait(ms); }
      if (!alive) return; audio.setLine(0); audio.callEnd(); setOn(false);
    })();
    return () => { alive = false; audio.setLine(0); scroll.lock(false); };
  }, [on]);
  if (!on) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur" role="dialog" aria-modal="true" aria-label={t('ns_watch')}>
      <div className="phone-call"><p className="text-xs text-ash/60">{CLOCK}</p><p className="mt-6 font-display text-3xl tracking-[.1em] text-bone">{t('ns_watch')}</p>
        <p key={line} className="mt-8 min-h-[6rem] font-display text-xl text-bone" style={{ animation: 'lineIn .7s ease both' }} aria-live="polite">{line ? t(line) : <span className="text-sm text-ash">{t('ns_calling')}</span>}</p></div>
    </div>
  );
}

/** cuts to black: into the choice's endings, and the scream */
function Dark() {
  const ref = useRef<HTMLDivElement>(null);
  useStage((id, l) => show(ref.current, id === 'nshello' ? Math.max(1 - ramp(l, 0, .05), l > .66 ? 1 : 0) : id === 'nsgo' ? Math.max(1 - ramp(l, 0, .04), ramp(l, .93, .95)) : id === 'nsdesk' ? 1 - ramp(l, 0, .04) : id === 'nslights' ? Math.max(1 - ramp(l, 0, .04), ramp(l, .97, 1)) : id === 'nslift' ? 1 - ramp(l, 0, .03) : id === 'nscam' ? ramp(l, .94, .945) : 0));
  return <div ref={ref} className="ns-dark" aria-hidden />;
}

export default function NightOverlays() {
  const t = useT();
  return (
    <>
      <ColdOpen scene="nsopen" part="ns_part" title="ns_title" /><Cctv /><Dark /><Chat /><WatchmanCall />
      <Choice ask="ns_ask" run="ns_hello" turn="ns_go" timed={false}>
        <div className="ns-chat inline"><header><img src="/assets/episode3/ns-meera-3.webp" alt="" /><div><b>{t('ns_meera')}</b><span>{t('ns_online')}</span></div></header><p>{t('ns_m8')}</p></div>
      </Choice>
      <Scare />
    </>
  );
}
