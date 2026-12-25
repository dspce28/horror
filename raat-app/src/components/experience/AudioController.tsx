'use client';
import { useEffect } from 'react';
import { audio } from '@/lib/audio/engine';
import { events, live, store } from '@/lib/store';
import { SCENES, sceneIndex } from '@/data/stories/last-passenger';
import { soundAt } from '@/lib/animation/director';
import { film } from '@/lib/film/clock';
import { startCallIfIdle } from '@/components/ui/IncomingCall';
import { preload, say } from '@/lib/audio/voice';

function buzzPhone(pattern: number[]) {
  if (store.get().safe || !navigator.vibrate) return;
  try { navigator.vibrate(pattern); } catch { /* not supported */ }
}

/** Sound follows the scroll: layers are set from the current scene, one-shots come from story events. */
export default function AudioController() {
  useEffect(() => {
    const off = events.on((id) => {
      const s = store.get();
      switch (id) {
        case 'night': break;                                                    // wind only: a lonely, empty road
        case 'dog-cry': audio.dogCry(Math.random() < .5 ? -.7 : .6); break;
        case 'horn': audio.horn(.9); break;                                      // the bus, before it is seen
        case 'horn-far': audio.horn(.3); break;                                  // the bus, from inside the fog
        case 'window-tap': if (!s.safe) audio.windowTap(-.55); else audio.windowTap(-.55, 1); break;
        case 'breath-far': audio.breath(); break;
        case 'ping': audio.ping(); buzzPhone([60, 80, 60]); break;
        case 'bark': audio.bark(); break;
        case 'bike-ride': audio.setBike(1, .6); break;
        case 'bike-sputter': audio.bikeSputter(); break;
        case 'bike-stop': audio.bikeStop(); audio.hushAll(3); break;          // then a few seconds of silence
        case 'engine-far': break;
        case 'brake': audio.brake(); live.shake = .9; film.shake = 1.2; break;
        case 'stop': live.shake = .7; film.shake = .7; audio.thump(.4, 70); break;
        case 'door-open': audio.door(); break;
        case 'steps-metal': audio.stepsMetal(3); break;
        case 'door-close': audio.doorClose(); live.shake = .4; break;          // final
        case 'creak-back': audio.creak(.4, .8); break;
        case 'engine-start': audio.thump(.35, 60); break;
        case 'fabric': audio.fabric(-.4); break;
        case 'seat-spring': audio.seatSpring(.2); break;
        case 'bangles': audio.bangles(.55, Math.random() * 1.2 - .6); break;   // her: heard before (or instead of) seen
        case 'hum-far': audio.hum(.6, true, -.5); break;                    // she was on the highway before the bus came
        case 'hum-close': audio.hum(.8, false, .6); break;
        case 'mirror': audio.breath(); audio.creak(.15, -.2); break; // he inhales; the seat shifts under him
        case 'stutter': audio.stutter(); live.flash = 0; break;
        case 'hush': audio.hushAll(2.2); break;                                 // silence before her voice
        case 'breath-close': audio.breathClose(); break;
        case 'teleport': audio.creak(.45, .6); break;
        case 'flicker-out': audio.glitch(); break;
        case 'creak-metal': audio.creak(.3, .25); break;
        case 'stare': audio.themeLevel(0, .2); audio.heartbeat(.5); break;
        case 'lights-die': audio.creak(.55, .7); window.setTimeout(() => audio.vibrate(1), 900); live.shake = s.safe ? 0 : .4; buzzPhone([120]); break;
        case 'engine-cut': audio.engineCut(); audio.hushAll(1.5); break;
        case 'driver-turn': audio.breathClose(); break;
        case 'heartbeat': audio.heartbeat(.5); break;
        case 'jumpscare': if (s.safe) { audio.breathClose(); } else { audio.hit(); audio.shriek(.5); live.shake = .8; buzzPhone([300]); } break;
        case 'lights-back': audio.lightsBack(); break;
        case 'bus-slow': audio.brake(); break;
        case 'bus-away': break;                                                  // the engine fades with the fog (soundAt)
        case 'silence': audio.hushAll(4); break;
        case 'reveal-next': audio.thump(.4, 50); break;
        case 'burn': audio.burn(); break;
        case 'vibrate': audio.vibrate(2); buzzPhone([200, 100, 200]); break;
        case 'call': startCallIfIdle(); break;
        // ---------- Part 2 ----------
        case 'p2-night': audio.startBed(); break;
        case 'p2-walk': audio.footsteps(6, 'road'); break;
        case 'p2-run': audio.footsteps(8, 'road', true); audio.breathHeavy(3); live.shake = s.safe ? 0 : .3; break;
        case 'p2-run-stop': audio.breathHeavy(3); break;
        case 'anklet': audio.anklet(.3); break;
        case 'diya': audio.diya(); break;
        case 'metal-ring': audio.metalRing(.25); break;
        case 'rumble': audio.rumble(.5); break;
        case 'her-step': audio.fabric(.3); if (Math.random() < .6) audio.anklet(.18); break;   // closer each time: saree, anklets
        case 'diya-out': audio.hushAll(1.2); audio.breath(); break;
        case 'knock-1': audio.knock(1); break;
        case 'knock-2': audio.knock(2, false, .38); break;
        case 'chain': audio.chain(); break;
        case 'door-wood': audio.doorWood(); break;
        case 'steps-stone': audio.footsteps(4, 'stone'); break;
        case 'leaves': audio.leaves(.5); break;
        case 'rope-creak': audio.ropeCreak(.5); break;
        case 'metal-impact': if (s.safe) audio.thump(.3, 80); else { audio.metalImpact(.7); live.shake = .5; } break;
        case 'p2-silence': audio.hushAll(2.5); break;
        case 'metal-vibe': audio.metalVibe(.35); break;
        case 'msg-run': audio.vibrate(2); buzzPhone([150, 80, 150]); store.set({ notice: { id: Date.now(), k: 'p2_msg1', from: 'kokila' } }); break;
        case 'msg-enter': audio.vibrate(2); buzzPhone([150, 80, 150]); store.set({ notice: { id: Date.now(), k: 'p2_msg2', from: 'kokila' } }); break;
        case 'debris': audio.debris(); live.shake = s.safe ? .1 : .5; break;
        case 'ritual-move': audio.ritualMove(); break;
        case 'doll-amb': audio.hum(.25, true, -.3); break;
        case 'knocks-inside': audio.knock(3, true, .55); live.shake = s.safe ? 0 : .15; break;
        case 'traffic': audio.traffic(.4); break;
        case 'tank-open': audio.creak(.15, .3); window.setTimeout(() => audio.thump(.12, 400), 500); break;
        case 'laugh': audio.laugh(.7, true); break;
        case 'p2-end': audio.hushAll(1.5); window.setTimeout(() => { store.set({ p2done: true }); }, 900); break;
        // ---------- Episode 3: Night Shift ----------
        case 'typing': audio.typing(.6, live.sceneIndex && Math.random() * 1.4 - .7); break;
        case 'chat-in': audio.thump(.16, 210); buzzPhone([60]); break;
        case 'tube-on': audio.tubeOn(.6); break;
        case 'lights-off': audio.lightsOff(); audio.hushAll(1.2); break;
        case 'chair-roll': audio.chairRoll(); break;
        case 'corridor-flash': if (s.safe) audio.breathClose(); else { audio.sting(.75); audio.shriek(.25); live.shake = .5; buzzPhone([180]); } break;
        case 'cam-switch': audio.staticBurst(); break;
        case 'black-screen': audio.breathClose(); if (!s.safe) audio.sting(.35); break;
        case 'screens-eyes': if (s.safe) audio.whisper(0, .4); else { audio.sting(.7); live.shake = .3; } audio.laugh(.5, false, .55); break;
        case 'glass-hit': if (s.safe) audio.thump(.14, 160); else { audio.thump(.75, 130); audio.windowTap(Math.random() - .6); live.shake = .3; buzzPhone([90]); } break;
        case 'hang-scare': if (s.safe) audio.ropeCreak(.5); else { audio.sting(1); audio.shriek(.7); live.shake = .7; buzzPhone([300]); } break;
        case 'photo-snap': if (!s.safe) audio.sting(.4); break;
        case 'torch-out': audio.thump(.12, 300); audio.hushAll(.8); audio.breathClose(); break;
        case 'torch-her': if (s.safe) audio.breath(); else { audio.sting(.85); audio.shriek(.45); live.shake = .6; buzzPhone([220]); } break;
        case 'scare-third': if (s.safe) audio.whisper(0, .5); else { audio.staticBurst(); audio.thump(1, 48); audio.sting(1); audio.shriek(.5); live.shake = .8; buzzPhone([400]); } break;
        case 'lift-door': audio.liftDoor(); break;
        case 'lift-move': audio.liftMove(); break;
        case 'lift-stop': audio.thump(.8, 60); audio.creak(.5, 0); live.shake = .5; break;
        case 'hello-scream': if (s.safe) audio.hushAll(1); else { audio.shriek(.9); audio.sting(1); buzzPhone([350]); } window.setTimeout(() => audio.hushAll(2), 1100); break;
        // ---------- Part 3 ----------
        case 'tv-on': audio.startBed(); audio.staticBurst(); break;
        case 'ghungroo': audio.ghungroo(.6, Math.random() * 1.2 - .6); break;
        case 'riser': audio.riser(3.4, s.safe ? .2 : .5); break;
        case 'sting': audio.sting(.8); break;
        case 'pump-dies': audio.thump(.5, 70); audio.hushAll(2); break;
        case 'seat-dip': audio.seatSpring(0); audio.fabric(0); window.setTimeout(() => audio.breathClose(), 900); live.shake = .15; break;
        case 'call-tally': store.set({ calls: Math.min(3, s.calls + 1) }); audio.thump(.3, 55); break;
        case 'p3-hush': audio.hushAll(1.6); break;
        case 'rider-scream': if (s.safe) audio.breathClose(); else { audio.brake(); audio.shriek(.35); } break;
        case 'scare-grin': if (s.safe) audio.whisper(0, .5); else { audio.sting(1); audio.shriek(.8); live.shake = 1; buzzPhone([350]); } break;
        case 'well-drip': audio.drip(.6); break;
        case 'hand-slam': if (s.safe) audio.thump(.2, 80); else { audio.thump(1, 58); audio.sting(.5); live.shake = .9; buzzPhone([200]); } break;
        case 'photo-creep': audio.creak(.3, .4); audio.breath(); break;
        case 'wet-steps': audio.footsteps(8, 'road'); break;
        case 'laugh-low': audio.laugh(.9, false, .55); break;
        case 'drop-scare': if (s.safe) audio.ropeCreak(.5); else { audio.sting(.9); audio.shriek(.6); live.shake = .8; buzzPhone([250]); } break;
        case 'msg-turn': audio.vibrate(2); buzzPhone([150, 80, 150]); store.set({ notice: { id: Date.now(), k: 'p3_msg', from: 'kokila' } }); break;
        case 'p3-end-good': audio.hushAll(2); store.set({ p3done: 'run' }); break;
        case 'p3-end-bad': audio.stopRing(); audio.hushAll(2); store.set({ p3done: 'turn' }); break;
        default: break;
      }
    });

    // a voiced line is spoken when the visitor reaches it (scrolling forward); upcoming lines are fetched early
    let lastCue = '', lastScene = -1;
    const offCue = store.subscribe(() => {
      const st = store.get(); const key = st.cueKey;
      if (key === lastCue) return;
      const prev = lastCue; lastCue = key;
      const [sid, k] = key.split(':');
      const scene = SCENES.find((x) => x.id === sid); const cue = scene?.cues.find((c) => c.k === k);
      if (!cue?.voice || st.game) return;
      // only when moving forward onto it (not when scrolling back past it)
      const order = (ck: string) => { const [a, b] = ck.split(':'); const si = SCENES.findIndex((x) => x.id === a); return si * 100 + (SCENES[si]?.cues.findIndex((c) => c.k === b) ?? 0); };
      if (prev && order(key) <= order(prev)) return;
      void say(cue.k, { from: cue.from });
    });

    // continuous layers, 10 times a second
    const tick = window.setInterval(() => {
      if (!audio.ok || !store.get().entered) return;
      const i = live.sceneIndex, t = live.local, id = SCENES[i].id;
      if (i !== lastScene) { lastScene = i; [i, i + 1].forEach((j) => SCENES[j] && preload(SCENES[j].cues.map((c) => c.k))); }
      const w = soundAt(id, t);
      const s = store.get();
      // before boarding: the empty road (soft wind, the bus arriving). After the door shuts: only the horror theme and
      // single effects (no rain, no wind, no engine drone, no tube hum, no rattle)
      const p2 = id.startsWith('p2') || id.startsWith('p3'); // Episode 3 is indoors: no wind at all, only the building
      const before = id === 'open' || id === 'highway' || id === 'bus' || (id === 'board' && t < .55);
      audio.setEngine(before && id !== 'open' ? w.engine * .7 : 0, w.rpm);
      audio.dread(w.dread);
      // Part 2: the petrol pump's tube light hums
      audio.setBuzz((id === 'p2pump' && t < .93) || (id === 'p3pump' && t < .55) ? .35 : id === 'nsdesk' && t < .43 ? .3 : id === 'nslights' && t > .5 && t < .9 ? .22 : id === 'nsdoor' ? .2 : 0);
      audio.setBike((id === 'highway' && t < .5) || (id === 'p3ride' && t < .94) ? 1 : 0, .6);
      // Part 2 outdoors: a few insects, very low, on the road and at the crossroads only
      audio.setInsects(id === 'p2call' || id === 'p2cross' ? .12 : 0);
      audio.setRain(0);
      const heart = (id === 'driver' && t > .7) || (id === 'reveal' && t > .4 && t < .9) ? 90 : id === 'inside' && t > .6 ? 70
        : (id === 'p2her' && t > .3 && t < .7) || (id === 'p2banyan' && t > .3 && t < .72) || (id === 'p2house' && t > .6 && t < .9) || (id === 'nslights' && t > .46 && t < .9) || (id === 'nssix' && t > .5 && t < .8) || (id === 'nshello' && t > .3 && t < .64) || (id === 'p3ride' && t > .5 && t < .78) || (id === 'p3photo' && t > .34) || (id === 'p3moon' && t > .4 && t < .66) || (id === 'p3run' && t < .78) ? 80 : s.p3choice === 'ask' ? 120 : 0;
      audio.setHeart(s.game ? 0 : heart);
      // the horror theme stays under the whole story, low; the effects sit above it
      const call = s.call !== 'IDLE' && s.call !== 'DONE';
      audio.themeLevel(s.game ? .07 : call || s.p2call === 'RING' || s.p2call === 'TALK' ? .05 : id === 'p2banyan' && t > .72 && t < .8 ? 0 : .12);
      // wind: before boarding in Part 1; everywhere outside in Part 2, but gone in the banyan's silence and the black at the end
      const p2wind = p2 && !(id === 'p2banyan' && t > .72 && t < .8) && !(id === 'p2pump' && t > .93) && !(id === 'p3bus' && t > .1) && !(id === 'p3run' && t > .78) && !(id === 'p3turn' && t < .1) ? (id === 'p2build' || id === 'p3ride' ? .9 : .6) : 0;
      audio.bedLevel(before ? .75 : p2wind, before || p2 ? 1 : 2.5);
      if (i < sceneIndex('reveal')) audio.restoreMusic();
      const c = store.get().call; if (c !== 'IDLE' && c !== 'DONE') audio.themeLevel(0);
    }, 100);

    return () => { off(); offCue(); window.clearInterval(tick); audio.stopRing(); audio.setLine(0); };
  }, []);
  return null;
}
