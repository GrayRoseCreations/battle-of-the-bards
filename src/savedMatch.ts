import type { Level } from './rules/bots';
import type { Match } from './rules/state';

export type Seat = 'human' | Level;
export type Speed = 'slow' | 'normal' | 'fast';
export interface SavedMatch { match: Match; seats: [Seat, Seat]; speed: Speed }

// Kept for this browser tab only, so a refresh doesn't lose the match.
// Change the number whenever the shape of a match changes.
const KEY = 'battle-of-the-bards-match-2';
// Storage can be blocked. The match then lives here until the page closes.
let current: SavedMatch | null = null;

export function loadMatch(): SavedMatch | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as SavedMatch | null ?? current;
  } catch {
    return current;
  }
}

export function saveMatch(saved: SavedMatch): void {
  current = saved;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Kept in memory instead.
  }
}

/** Names for the board, with each bot's difficulty. */
export const boardNames = ({ names }: Match, seats: readonly [Seat, Seat]) => names.map((name, i) => {
  const seat = seats[i]!;
  return seat === 'human' ? name : `${name} (${seat[0]!.toUpperCase() + seat.slice(1)} bot)`;
}) as [string, string];
