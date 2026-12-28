import type { CardId } from '../data/cards';
import { getCard } from '../data/cards';
import { HEROES, ROLES, type HeroId, type Role } from '../data/heroes';

export type PlayerId = 0 | 1;
export type Random = () => number;

export interface Effect { card: CardId; left: number }
export interface Unit {
  health: number;
  effects: Effect[];
  /** Rounds left fighting for the other side. */
  seduced: number;
}
/** A hero is named by the player who owns it, even while it is seduced. */
export interface UnitRef { owner: PlayerId; hero: HeroId }

export interface PlayerState {
  bard: number;
  units: Record<Role, Unit>;
  deck: CardId[]; hand: CardId[]; discard: CardId[];
}

/** One thing that happened, with the board right after it, so the screen can play a round back. */
export interface Step {
  text: string;
  actor?: UnitRef; target?: UnitRef;
  /** Health lost or gained by the target. */
  change?: number;
  card?: CardId;
  board: Board;
}
export type Side = Pick<PlayerState, 'bard' | 'units'>;
export type Board = readonly [Side, Side];

export interface Match {
  round: number;
  /** Who plays first this round. A coin flip decides it every round. */
  first: PlayerId;
  /** Whose card is awaited. */
  turn: PlayerId;
  /** Whether that player has used this turn's card swap. */
  swapped: boolean;
  players: [PlayerState, PlayerState];
  winner: PlayerId | null;
  names: [string, string];
  /** What happened since the last card was asked for. */
  steps: Step[];
  log: string[];
}

export const other = (player: PlayerId): PlayerId => (player === 0 ? 1 : 0);

/** The hero of this type fighting for a side: its own, or a seduced one filling the gap. */
export function fighting(match: { players: Board }, side: PlayerId, role: Role): { owner: PlayerId; hero: Role; unit: Unit } | null {
  const own = match.players[side].units[role];
  if (own.health > 0 && !own.seduced) return { owner: side, hero: role, unit: own };
  const guest = match.players[other(side)].units[role];
  if (guest.health > 0 && guest.seduced) return { owner: other(side), hero: role, unit: guest };
  return null;
}
export const team = (match: { players: Board }, side: PlayerId) =>
  ROLES.map((role) => fighting(match, side, role)).filter((f) => f !== null);

export function statsOf(role: Role, unit: Unit) {
  const sum = (stat: 'attack' | 'armor') =>
    Math.max(0, unit.effects.reduce((total, e) => total + (getCard(e.card)[stat] ?? 0), HEROES[role][stat]));
  return { attack: sum('attack'), armor: sum('armor') };
}
export const has = (unit: Unit, card: CardId) => unit.effects.some((e) => e.card === card);
