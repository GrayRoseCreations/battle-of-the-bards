import type { Match, PlayerId } from '../rules/state';

/** The match after one action. `seq` goes up with every action. */
export interface Moment { match: Match; seq: number }
/**
 * Battles are replayed step by step, at each device's own pace. New moments wait here until the
 * earlier ones have been shown, so a fast opponent can't cut a battle short.
 */
export interface Playback { queue: readonly [Moment, ...Moment[]]; shown: number }

/** Someone this far behind, such as after leaving the tab, jumps to the newest moment. */
const MAX_WAITING = 4;

/** Your own card swap needs no replay. */
const firstStep = ({ match }: Moment, controls: readonly PlayerId[]) =>
  match.swapped && controls.includes(match.turn) ? match.steps.length : 0;

export const startPlayback = (moment: Moment): Playback => ({ queue: [moment], shown: moment.match.steps.length });

export const newest = ({ queue }: Playback): Moment => queue[queue.length - 1]!;

export function addMoment(playback: Playback, moment: Moment, controls: readonly PlayerId[]): Playback {
  if (moment.seq <= newest(playback).seq) return playback;
  if (playback.queue.length > MAX_WAITING) return { queue: [moment], shown: firstStep(moment, controls) };
  return showUpTo({ ...playback, queue: [...playback.queue, moment] }, playback.shown, controls);
}

/** Moves on to the next moment once this one has been shown in full. */
export function showUpTo({ queue }: Playback, shown: number, controls: readonly PlayerId[]): Playback {
  const [now, next, ...later] = queue;
  if (shown < now.match.steps.length || !next) return { queue, shown };
  return showUpTo({ queue: [next, ...later], shown: 0 }, firstStep(next, controls), controls);
}
