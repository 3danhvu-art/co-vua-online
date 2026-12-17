import type { SkillCode, WeirdEvent } from 'shared';
import type { WeirdSfxName } from '../audio/themes';

const weatherSounds = {
  wall: 'weird-wall',
  chill: 'weird-chill',
  carpet: 'weird-carpet',
  quake: 'weird-quake',
  collapse: 'weird-collapse',
} satisfies Record<Exclude<SkillCode, 'rock'>, WeirdSfxName>;

/** Ambient weather makes a sound once on activation, even when it covers several tiles. */
export function turnSounds(events: readonly WeirdEvent[], extra: boolean): WeirdSfxName[] {
  const sounds = new Set<WeirdSfxName>();
  for (const event of events) {
    if (event.type === 'skill' && event.skill !== 'rock') sounds.add(weatherSounds[event.skill]);
    if (event.type === 'pass') sounds.add(extra ? 'weird-pass-extra' : 'weird-pass-stunned');
  }
  return [...sounds];
}

/** WAV anchor from the approved preview and the matching frame in the live VFX, in ms. */
const shotSounds: Partial<Record<string, { name: WeirdSfxName; preview: number; frame: number }>> = {
  'ability.shield': { name: 'weird-shield', preview: 160, frame: 2 },
  'ability.break': { name: 'weird-break', preview: 551, frame: 5 },
  'ability.jump': { name: 'weird-jump', preview: 404, frame: 4 },
  'ability.quick': { name: 'weird-quick', preview: 246, frame: 3 },
  'ability.boom': { name: 'weird-boom', preview: 505, frame: 3 },
  'ability.confident': { name: 'weird-confident', preview: 325, frame: 2 },
  'ability.zombie': { name: 'weird-zombie', preview: 314, frame: 4 },
  'ability.castle': { name: 'weird-castle', preview: 427, frame: 5 },
  'ability.struggle': { name: 'weird-struggle', preview: 480, frame: 6 },
  'ability.fear': { name: 'weird-fear', preview: 355, frame: 2 },
  'ability.bash': { name: 'weird-bash', preview: 261, frame: 0 },
  'weather.rock': { name: 'weird-rock', preview: 560, frame: 6 },
  'death.burned': { name: 'weird-burned', preview: 391, frame: 4 },
  'death.fell': { name: 'weird-fell', preview: 855, frame: 10 },
};

const SLIDE_MS = 180;
const FRAME_MS = 1000 / 12;

export function shotTiming(shot: string) {
  // Recipient response starts just as the cast/death wave reaches the ally.
  if (shot === 'ability.bless.cleanse' || shot === 'ability.bless.ward') return {visualDelay:420};
  const sound = shotSounds[shot === 'ability.break.recoil' ? 'ability.break' : shot];
  if (!sound) return { visualDelay: SLIDE_MS };
  const offset = sound.frame * FRAME_MS - sound.preview;
  // Allow the quiet lead-in to begin during the slide. Delay the first frame if the WAV needs more room.
  const visualDelay = Math.max(SLIDE_MS, -offset);
  return { visualDelay, audioDelay: visualDelay + offset, sound: sound.name };
}
