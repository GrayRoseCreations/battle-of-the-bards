import { useEffect } from 'react';
import { play } from '../audio/sounds';
import type { Match, PlayerId, Step } from '../rules/state';

/** Plays the sound for each event as it is shown, and for the end of the match. */
export function useBattleSounds(match: Match, seq: number, shown: number, controls: readonly PlayerId[]): void {
  const step = match.steps[shown];
  const isOver = !step && match.winner !== null;
  useEffect(() => {
    if (step) stepSound(step);
    // With two people on one device, someone always wins.
    if (isOver) play(controls.length === 1 && controls[0] !== match.winner ? 'defeat' : 'victory');
  }, [seq, shown, isOver]);
}

function stepSound({ card, change, target, board, text }: Step): void {
  if (card) return play('card', card);
  if (!target) {
    if (text.includes(' asleep')) play('asleep');
    else if (text.includes(' swaps ')) play('swap');
    return;
  }
  if (change === undefined) return;
  if (change > 0) return play('heal');
  // A miss can be a dodge, or armor that took the whole hit.
  if (change === 0) return play(text.includes('evades') ? 'evade' : 'clang');
  const side = board[target.owner];
  const health = target.hero === 'bard' ? side.bard : side.units[target.hero].health;
  if (health <= 0) play('fall');
  else play('hit', -change);
}
