import type { CardId } from '../data/cards';
import { canPlay, note, rush, tune } from './engine';

/** Each song card is a short phrase on a lute. */
const lute = (pitches: readonly number[], gap = 0.09, length = 0.3, at = 0) => tune(pitches, gap, length, 0.4, 'triangle', at);
const CARD_SOUNDS: Record<CardId, () => void> = {
  inspire: () => lute([392, 494, 587, 784]),
  encourage: () => lute([392, 392, 523, 523], 0.11),
  insult: () => { lute([440, 415, 330], 0.1); note(196, 147, 0.32, 0.25, 0.18, 'sawtooth'); },
  distract: () => lute([659, 523, 698, 494, 740], 0.07, 0.14),
  haste: () => lute([523, 587, 659, 784, 880, 1047], 0.045, 0.14),
  reprise: () => lute([294, 370, 440, 587], 0.13, 0.4),
  encore: () => { lute([294, 370, 440, 587, 740, 880], 0.09, 0.4); rush(3000, 5000, 0.2, 0.8, 0.16); },
  seduce: () => { note(440, 660, 0, 0.35, 0.25, 'sine'); note(660, 440, 0.35, 0.5, 0.25, 'sine'); },
  'soothing-melody': () => lute([523, 659, 784, 659], 0.15, 0.45),
  'counter-song': () => lute([784, 659, 523, 392, 523], 0.07, 0.2),
  lullaby: () => lute([659, 523, 587, 392], 0.2, 0.5),
  crescendo: () => [0.1, 0.18, 0.28, 0.42].forEach((volume, i) => tune([294, 370, 440], 0, 0.2, volume, 'triangle', i * 0.14)),
  mockery: () => [0, 0.12, 0.24, 0.36].forEach((at, i) => note(560 - i * 40, 430 - i * 40, at, 0.1, 0.2))
};

const SOUNDS = {
  tap: () => note(660, 520, 0, 0.05, 0.12),
  yourTurn: () => lute([587, 880], 0.1, 0.25),
  swap: () => { for (let i = 0; i < 4; i++) rush(1800 + i * 300, 3500, i * 0.06, 0.05, 0.3); },
  card: (id: CardId) => CARD_SOUNDS[id](),
  /** Bigger hits are lower and longer. */
  hit: (damage: number) => { rush(1400 - damage * 80, 150, 0, 0.12 + damage * 0.015, 0.6); note(280 - damage * 12, 80, 0.01, 0.16, 0.25); },
  clang: () => { note(1400, 1300, 0, 0.12, 0.14); note(1900, 1850, 0, 0.16, 0.09); rush(5000, 3000, 0, 0.05, 0.2); },
  evade: () => rush(700, 3200, 0, 0.18, 0.35),
  heal: () => tune([784, 988, 1175], 0.07, 0.2, 0.18, 'sine'),
  asleep: () => { note(220, 165, 0, 0.35, 0.2, 'triangle'); note(330, 440, 0.4, 0.2, 0.1, 'sine'); },
  fall: () => { rush(1000, 120, 0, 0.25, 0.7); tune([392, 330, 262, 196], 0.1, 0.16, 0.25, 'square', 0.08); },
  victory: () => { lute([587, 740, 880, 1175], 0.12, 0.3); lute([880, 1175, 1480], 0.12, 0.5, 0.56); tune([294, 370, 440], 0.24, 0.3, 0.25, 'triangle'); },
  defeat: () => { tune([440, 415, 392], 0.24, 0.24, 0.25, 'triangle'); note(349, 262, 0.72, 0.7, 0.25, 'triangle'); },
  clock: () => note(1000, 1000, 0, 0.04, 0.16)
};
export type Sounds = typeof SOUNDS;

export function play<K extends keyof Sounds>(name: K, ...args: Parameters<Sounds[K]>): void {
  if (canPlay()) (SOUNDS[name] as (...values: unknown[]) => void)(...args);
}
