'use client';
import { live, store } from '@/lib/store';
import { scroll } from '@/lib/scroll';
import { audio } from '@/lib/audio/engine';
import { resetVoices } from '@/lib/audio/voice';
import { beginSession, clearSession, save } from '@/lib/session';
import { episodeToUrl, type EpisodeId } from '@/data/episodes';
import { BRANCH, RANGES, firstOf, sceneIndex, setPart, type SceneId } from '@/data/stories/last-passenger';

/**
 * Back to the beginning of Part 1 without reloading. Keeps the visitor's language, name, gender, scare mode
 * and sound settings; resets story progress, games, the call and its decline count, and starts a new story clock.
 */
export function replayStory() {
  audio.hush(); audio.stopRing(); audio.setLine(0); audio.restoreMusic();
  setPart(1);
  episodeToUrl(1);
  store.set({ results: {}, callAccepted: null, callOpen: false, finished: false, game: null, call: 'IDLE', declines: 0, sessionStart: null, notice: null, part: 1, p2call: 'IDLE', p2callN: 0, p2done: false, calls: 0, p3choice: 'none', p3done: '', sceneIndex: 0, cueKey: '' });
  live.sceneIndex = 0; live.local = 0;
  clearSession(); beginSession(); resetVoices();
  live.lookBacks = 0;
  scroll.lock(false);
  scroll.toProgress(0);
  window.setTimeout(() => scroll.toProgress(0), 60);
}

/**
 * Part 2 starts where Part 1 left the visitor: on the same road, after her call. Name, language, gender, scare mode,
 * sound and the story clock all carry over; the scroll track now covers Part 2's scenes only.
 */
export const startPart2 = () => startPart(2);
export const startPart3 = () => startPart(3);
export function startPart(part: 2 | 3 | 4) {
  audio.hush(); audio.stopRing(); audio.setLine(0); audio.restoreMusic();
  setPart(part);
  if (part !== 4) episodeToUrl(part);
  const first = firstOf(part);
  live.sceneIndex = first; live.local = 0; live.lookBacks = 0;
  store.set({ part, finished: false, callOpen: false, notice: null, game: null, p2call: 'IDLE', p2callN: 0, p2done: false, calls: 0, p3choice: 'none', p3done: '', sceneIndex: first, cueKey: '' });
  if (!store.get().sessionStart) beginSession();
  save();
  scroll.lock(false);
  // the track is resized for Part 2 on the next render; go to its top after that
  window.setTimeout(() => scroll.toProgress(0), 60);
}

/** open a story from its beginning (the menu, the first screen, restart) */
export function openEpisode(id: EpisodeId) {
  episodeToUrl(id);
  if (id === 1) replayStory(); else startPart(id);
}
/** start the story that is playing again */
export function restartEpisode() { const p = store.get().part; if (p === 4) startPart(4); else openEpisode(p); }

const goTo = (id: SceneId, local: number) => { const r = RANGES[sceneIndex(id)]; scroll.toProgress(r.a + local * (r.b - r.a)); };
/** The choice in a branching episode: 'run' takes its first ending, 'turn' its second (see BRANCH). */
export function chooseEnding(c: 'run' | 'turn') {
  store.set({ p3choice: c, calls: c === 'run' ? 0 : 3 });
  scroll.lock(false);
  const b = BRANCH[store.get().part]; if (b) goTo(c === 'run' ? b.first : b.second, .004);
}
/** back to just before the choice */
export function backToChoice() {
  audio.hush(); audio.restoreMusic();
  store.set({ p3choice: 'none', p3done: '', calls: 2 });
  scroll.lock(false);
  const b = BRANCH[store.get().part]; if (b) goTo(b.ask, .72);
}
