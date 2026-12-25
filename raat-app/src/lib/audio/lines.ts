// Which lines are spoken aloud, by whom, and how. Shared by the voice route (server) and the story (browser).
import type { Key } from '@/data/translations/en';

export type Who = 'kokila' | 'ramesh';
export type Style = 'normal' | 'whisper' | 'close' | 'phone';


/** every line a character says aloud, who says it and how */
export const VOICED: Partial<Record<Key, { who: Who; style: Style }>> = {
  b3: { who: 'ramesh', style: 'normal' }, b5: { who: 'ramesh', style: 'normal' }, b7: { who: 'ramesh', style: 'normal' },
  d4: { who: 'ramesh', style: 'normal' }, d7: { who: 'ramesh', style: 'normal' }, fw_watch: { who: 'ramesh', style: 'normal' }, r4: { who: 'ramesh', style: 'normal' },
  i_name: { who: 'kokila', style: 'whisper' }, i7: { who: 'kokila', style: 'whisper' }, i10: { who: 'kokila', style: 'whisper' },
  r6: { who: 'kokila', style: 'whisper' }, r8: { who: 'kokila', style: 'close' },
  call_line1: { who: 'kokila', style: 'phone' }, call_line2: { who: 'kokila', style: 'phone' },
  call_scare: { who: 'kokila', style: 'close' },
  // the last line plays only from a real recording or a voice provider (never the browser's voice); otherwise it is text
  whisper_end: { who: 'kokila', style: 'whisper' },
  // Part 2 (spoken with a voice provider or recordings; otherwise subtitles)
  p2_call1: { who: 'kokila', style: 'phone' },
  p2_c4: { who: 'kokila', style: 'close' },
  p2_e10: { who: 'kokila', style: 'close' },
  p2_call2: { who: 'kokila', style: 'phone' },
  // Part 3
  p3_call_a1: { who: 'kokila', style: 'phone' }, p3_call_a2: { who: 'kokila', style: 'phone' }, p3_call_a3: { who: 'kokila', style: 'phone' },
  p3_call_b: { who: 'kokila', style: 'phone' }, p3_e8: { who: 'kokila', style: 'close' }, p3_h2: { who: 'kokila', style: 'close' }, p3_g4: { who: 'kokila', style: 'close' }, p3_g2: { who: 'ramesh', style: 'normal' },
};

/** keep letters, combining marks (Devanagari/Gujarati vowel signs), spaces, dots, apostrophes, hyphens; 32 chars max */
export function cleanName(raw: string | null): string {
  return (raw ?? '').normalize('NFC').replace(/[^\p{L}\p{M}\s.'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 32);
}


/** Lines the server can always speak without an account: the name, and the one who copies Kokila's voice (it should not sound human) */
export const SERVER_VOICE: ReadonlySet<string> = new Set(['i_name', 'p3_call_b', 'p3_e8', 'p3_h2']);
