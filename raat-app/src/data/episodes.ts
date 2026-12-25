import type { Key } from '@/data/translations';

/** The stories a visitor can open. The unreleased finale (part 4) is deliberately not listed. */
export type EpisodeId = 1 | 2 | 3;
export const EPISODES: { id: EpisodeId; tag: Key; title: Key; about: Key; image: string; fresh?: boolean }[] = [
  { id: 1, tag: 'ep_tag1', title: 'ep_title1', about: 'ep_about1', image: '/raat/scenes/bus-front-m.webp' },
  { id: 2, tag: 'ep_tag2', title: 'ep_title2', about: 'ep_about2', image: '/assets/part2/crossroads/p2-crossroads-wide-m.webp' },
  { id: 3, tag: 'ep_tag3', title: 'ep_title3', about: 'ep_about3', image: '/assets/episode3/ns-poster.webp', fresh: true },
];
/** ?episode=3 in the address opens that story; anything else is ignored */
export function episodeFromUrl(): EpisodeId | null {
  const n = Number(new URLSearchParams(window.location.search).get('episode'));
  return EPISODES.find((e) => e.id === n)?.id ?? null;
}
/** keep the address in step, so copying it shares this episode */
export function episodeToUrl(id: EpisodeId) {
  const u = new URL(window.location.href); if (id === 1) u.searchParams.delete('episode'); else u.searchParams.set('episode', String(id));
  window.history.replaceState(window.history.state, '', u);
}
