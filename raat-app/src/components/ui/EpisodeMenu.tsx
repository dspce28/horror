'use client';
import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useT } from '@/hooks/useT';
import { store, useStore } from '@/lib/store';
import { scroll } from '@/lib/scroll';
import { openEpisode } from '@/lib/replay';
import { EPISODES, type EpisodeId } from '@/data/episodes';

/** The list of stories. On the first screen it picks one (a radio group); in the menu each card opens its story. */
export function EpisodeCards({ value, onPick, pick = false }: { value: EpisodeId | null; onPick: (id: EpisodeId) => void; pick?: boolean }) {
  const t = useT(), box = useRef<HTMLDivElement>(null);
  const arrows = (e: React.KeyboardEvent) => {
    const d = ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 0; if (!pick || !d) return;
    e.preventDefault(); const i = (EPISODES.findIndex((x) => x.id === value) + d + EPISODES.length) % EPISODES.length; onPick(EPISODES[i].id); (box.current?.children[i] as HTMLElement | undefined)?.focus();
  };
  return (
    <div ref={box} className="ep-list" role={pick ? 'radiogroup' : undefined} aria-label={pick ? t('ep_pick') : undefined} onKeyDown={arrows}>
      {EPISODES.map((e) => (
        <button key={e.id} type="button" className={`ep-card ${value === e.id ? 'on' : ''}`} onClick={() => onPick(e.id)} {...(pick ? { role: 'radio', 'aria-checked': value === e.id, tabIndex: value === e.id ? 0 : -1 } : { 'aria-current': value === e.id ? true : undefined })}>
          <img src={e.image} alt="" />
          <span className="ep-text"><span className="ep-tag">{t(e.tag)}{e.fresh && <i>{t('ep_new')}</i>}</span><b>{t(e.title)}</b><span className="ep-about">{t(!pick && value === e.id ? 'ep_again' : e.about)}</span></span>
        </button>
      ))}
    </div>
  );
}

/** The menu inside the story. */
export default function EpisodeMenu() {
  const t = useT(), open = useStore((s) => s.menu), part = useStore((s) => s.part), close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const back = document.activeElement as HTMLElement | null; scroll.lock(true); close.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') store.set({ menu: false }); }; addEventListener('keydown', onKey);
    return () => { removeEventListener('keydown', onKey); scroll.lock(false); back?.focus?.(); };
  }, [open]);
  if (!open) return null;
  return (
    <div className="ep-menu" role="dialog" aria-modal="true" aria-label={t('ep_menu')}>
      <button ref={close} type="button" className="hud-btn ep-close" aria-label={t('ep_close')} onClick={() => store.set({ menu: false })}><X size={17} /></button>
      <h2>{t('ep_menu')}</h2>
      <EpisodeCards value={part === 4 ? null : part} onPick={(id) => { store.set({ menu: false }); openEpisode(id); }} />
    </div>
  );
}
