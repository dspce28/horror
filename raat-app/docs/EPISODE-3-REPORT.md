# RAAT · Episode 3: Night Shift

A story of its own, in the anthology spirit of 1990s Indian television horror: one place, one rule, one twist. The story, characters and lines are original; nothing is taken from an existing episode of any show.

**The rule:** in this office, the lights only come on when something moves.
**The twist:** they never come on for the visitor. The visitor and Meera died in the fire on the sixth floor.

## Scenes
| Scene | What happens | Clue to the twist |
|---|---|---|
| `nsopen` | Old-television cold open, the rule, the title | |
| `nsdesk` | Alone past one, chatting with Meera from Accounts. The sensor switches the lights off. A chair rolls. Every dead screen wakes, typing. | The sensor "thinks nobody is here" |
| `nsdoor` | A black pattern with marigolds outside the glass door, facing inwards. The watchman picks up the phone. | He hears no one: "There is nobody up there" |
| `nslights` | Corridor lights come on one after another towards the visitor | The one above the visitor never does |
| `nscam` | Security cameras. Meera waves from beside the visitor's desk. | The chair, and the corridor the visitor is standing in, are empty |
| `nslift` | Ground floor pressed; the lift goes up, to a floor the building doesn't have | |
| `nssix` | The burnt floor. Garlanded photographs of Meera, closer in each. The last frame holds the visitor's own name. Then the choice. | |
| `nshello` / `nsgo` | Two endings: greet the new employee, or send them home | In `nshello` the lights finally come on for the visitor |

## Scares (each one a different kind)
| Where | What | In no-jump-scare mode |
|---|---|---|
| Desk | The screen dies with the lights; someone is standing behind the chair in the black glass | Same, breath only |
| Desk | Every monitor in the room shows her face | Whisper instead of the sting |
| Glass door | Burnt hands slap the glass from inside | Soft taps |
| Corridor | The light above the visitor comes on at last. A woman is hanging from it, upside down | Rope creak, no scream |
| Camera 2 | "Empty." It isn't: a pale, hairless figure stands in the aisle. Nobody points him out | Same |
| Lift | One reflection in the steel door, and it isn't the visitor's | Same |
| Sixth floor | The third photograph becomes the burnt face for a blink | No sound |
| Sixth floor | The torch fails; when it returns, she is in it | Breath only |
| Sixth floor | Ash and sparks; a dark figure in the red light behind Meera | Same |
| Ending "hello" | The new employee's webcam, and who is behind her | No scream |
| Ending "go home" | Camera 1: she never reached the lift. The third one is there | Slow fade, no lunge |

Tube lights starting up blink about three times a second at most, for half a second, to go easier on photosensitive viewers. This is not a certified safety check.

## How it is made
- `components/film/NightOffice.tsx`: the office, corridor and lift in real 3D. One small shader lights everything from a list of tube lights, so each can be switched alone, reflect in the floor tiles, and die.
- `components/ui/NightOverlays.tsx`: chat, camera feed, watchman's call, the choice.
- Photographs: `public/assets/episode3/` (the glass door, and four portraits of one woman, each closer than the last). No image was generated for this episode.
- Branching (`BRANCH` in `data/stories/last-passenger.ts`): the choice must be made before either ending; each ending is closed to the other; the end card offers the other one.
- No-jump-scare mode replaces the full-screen face with a slow, silent fade and drops the screams.

## The saved Kokila finale (hidden)
"The Third Call" is finished and tested, stored as part 4. Nothing on the site links to it. To release it, call `startPart(4)` from a button. **It uses the same woman's face as Meera**, so it needs a new face for its impostor before release.

## Tested (Chromium, production build)
- English / masculine / desktop; Gujarati / feminine / emulated iPhone 13; Hindi / neutral / no-jump-scare mode. Both endings, and switching to the other ending from the end card. No console errors, failed requests or sideways scrolling.
- Part 2 to its end with both calls, then Next part opens Episode 3. The hidden finale still plays.

## Not tested
- Real phones; performance of the 3D office on low-end Android.
- The sound mix, by ear.
- Hindi and Gujarati lines need a native reader.
