'use client';
import { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink, Film, LayoutGrid, Music2, RotateCcw, SkipForward } from 'lucide-react';
import { useT } from '@/hooks/useT';
import { events, store, useStore } from '@/lib/store';
import { audio } from '@/lib/audio/engine';
import { backToChoice, chooseEnding, replayStory, startPart, startPart2, startPart3 } from '@/lib/replay';
import { FILMS, SONGS } from '@/data/recommendations';

type Panel = 'menu' | 'films' | 'songs';

/** END OF PART ONE: a quiet title card, one question, and four ways out. */
export default function EndScreen() {
  const t = useT();
  const p1 = useStore((s) => s.finished);
  const p2 = useStore((s) => s.p2done);
  const p3 = useStore((s) => s.p3done);
  const night = useStore((s) => s.part === 3); // Episode 3; the other branching part is the hidden finale
  const finished = p1 || p2 || !!p3;
  const lang = useStore((s) => s.lang);
  const [panel, setPanel] = useState<Panel>('menu');
  useEffect(() => { if (finished) setPanel('menu'); }, [finished]);
  // she is not quite gone: half a minute later, her bangles, a breath of her tune, and for a moment, her face
  useEffect(() => {
    if (!finished) return;
    const id = window.setTimeout(() => { audio.bangles(.35, .6); audio.hum(.3, true, .4); window.setTimeout(() => events.emit('subliminal'), 2600); }, 30000);
    return () => window.clearTimeout(id);
  }, [finished]);
  if (!finished) return null;

  return (
    <section className="end-screen fixed inset-0 z-40 overflow-y-auto bg-black px-5 py-16" aria-labelledby="end-title" lang={lang}>
      {panel === 'menu' && (
        <div className="mx-auto flex min-h-full max-w-xl flex-col items-center justify-center text-center">
          <p className="end-line text-[11px] uppercase tracking-[.5em] text-ash/70" style={{ animationDelay: '.2s' }}>{t('end_presents')}</p>
          <h2 id="end-title" className="end-line mt-5 font-display text-4xl tracking-[.18em] text-bone sm:text-6xl" style={{ animationDelay: '1.4s' }}>{t(p3 && night ? 'ns_title' : 'end_title')}</h2>
          {(p2 || (p3 && !night)) && <p className="end-line mt-3 font-display text-2xl tracking-[.3em] text-bone/80" style={{ animationDelay: '2.1s' }}>{t(p3 ? (night ? 'ns_title' : 'p3_title') : 'p2_end_title')}</p>}
          <p className="end-line mt-4 text-xs uppercase tracking-[.4em] text-[#b3262f]" style={{ animationDelay: '2.8s' }}>{t(p3 ? (night ? 'ns_end_part' : 'p3_end_part') : p2 ? 'p2_end_part' : 'end_part')}</p>
          <p className="end-line mt-12 max-w-md font-display text-xl text-bone/90 sm:text-2xl" style={{ animationDelay: '4.4s' }}>{t(p3 ? (night ? (p3 === 'run' ? 'ns_end_q_run' : 'ns_end_q_turn') : p3 === 'run' ? 'p3_end_q_run' : 'p3_end_q_turn') : p2 ? 'p2_end_q' : 'end_q')}</p>
          <div className="end-line mt-14 grid w-full max-w-sm grid-cols-1 gap-3 sm:grid-cols-2" style={{ animationDelay: '6.2s' }}>
            {/* each part goes straight on into the next; after Part 3, the ending not taken */}
            {p3
              ? <button type="button" className="end-opt" onClick={() => { if (p3 === 'turn' && !night) backToChoice(); else { store.set({ p3done: '' }); chooseEnding(p3 === 'run' ? 'turn' : 'run'); } }}><SkipForward size={16} aria-hidden />{t(night ? (p3 === 'run' ? 'ns_other_go' : 'ns_other_hello') : p3 === 'run' ? 'p3_other' : 'p3_retry')}</button>
              : <button type="button" className="end-opt" onClick={() => (p2 ? startPart3() : startPart2())}><SkipForward size={16} aria-hidden />{t('end_next')}</button>}
            <button type="button" className="end-opt" onClick={() => setPanel('films')}><Film size={16} aria-hidden />{t('end_films')}</button>
            <button type="button" className="end-opt" onClick={() => setPanel('songs')}><Music2 size={16} aria-hidden />{t('end_songs')}</button>
            {p2 || p3
              ? <button type="button" className="end-opt" onClick={() => (p3 ? startPart(night ? 3 : 4) : startPart2())}><RotateCcw size={16} aria-hidden />{t(p3 ? (night ? 'ns_replay' : 'p3_replay') : 'p2_replay')}</button>
              : <button type="button" className="end-opt" onClick={() => replayStory()}><RotateCcw size={16} aria-hidden />{t('end_replay')}</button>}
            <button type="button" className="end-opt sm:col-span-2" onClick={() => store.set({ menu: true })}><LayoutGrid size={16} aria-hidden />{t('ep_menu')}</button>
          </div>
        </div>
      )}

      {panel === 'films' && (
        <List title={t('end_films')} note={t('end_films_note')} onBack={() => setPanel('menu')} back={t('end_back')}>
          {FILMS.map((f) => (
            <li key={f.title} className="end-item">
              <div className="min-w-0">
                <p className="font-display text-xl text-bone">{f.title} <span className="text-sm text-ash">· {f.year} · {f.language[lang]}</span></p>
                <p className="mt-1 text-sm text-ash">{f.about[lang]}</p>
              </div>
              <a href={f.url} target="_blank" rel="noopener noreferrer" className="end-link">{t('end_find')}<ExternalLink size={13} aria-hidden /></a>
            </li>
          ))}
        </List>
      )}

      {panel === 'songs' && (
        <List title={t('end_songs')} note={t('end_songs_note')} onBack={() => setPanel('menu')} back={t('end_back')}>
          {SONGS.map((s) => (
            <li key={s.title} className="end-item">
              <div className="min-w-0">
                <p className="font-display text-xl text-bone">{s.title}</p>
                <p className="mt-1 text-sm text-ash">{s.artist} · {s.source}</p>
              </div>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="end-link">{t('end_listen')}<ExternalLink size={13} aria-hidden /></a>
            </li>
          ))}
        </List>
      )}
    </section>
  );
}

function List({ title, note, back, onBack, children }: { title: string; note: string; back: string; onBack: () => void; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl">
      <button type="button" onClick={onBack} className="ghost-btn flex items-center gap-2"><ArrowLeft size={15} aria-hidden />{back}</button>
      <h3 className="mt-8 font-display text-3xl text-bone">{title}</h3>
      <p className="mt-2 text-xs text-ash/80">{note}</p>
      <ul className="mt-8 flex flex-col gap-3">{children}</ul>
    </div>
  );
}
