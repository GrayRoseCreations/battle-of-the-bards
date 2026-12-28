import type { CardId } from '../data/cards';
import { HEROES, type Role } from '../data/heroes';
import { endRound, MAX_SWAP, resolveHeroes, type Action } from './match';
import { applyCard, legalPlays, type Play } from './plays';
import { has, other, statsOf, team, type Match, type PlayerId, type Random } from './state';

export type Level = 'easy' | 'medium' | 'hard' | 'expert';
export const BOTS: Readonly<Record<Level, { title: string; names: readonly [string, string] }>> = {
  easy: { title: 'Apprentice', names: ['Toby', 'Daisy'] },
  medium: { title: 'Troubadour', names: ['Finn', 'Lyra'] },
  hard: { title: 'Maestro', names: ['Sebastian', 'Seraphina'] },
  expert: { title: 'Virtuoso', names: ['Victor', 'Victoria'] }
};
export const LEVELS = Object.keys(BOTS) as Level[];

/** One name per bot, his or hers at random. Two bots of the same level never share it. */
export function pickNames(seats: readonly ('human' | Level)[], random: Random): [string, string] {
  const names: string[] = [];
  seats.forEach((seat, i) => {
    const options = seat === 'human' ? [`Player ${i + 1}`] : BOTS[seat].names.filter((n) => !names.includes(n));
    names.push(options[Math.floor(random() * options.length)]!);
  });
  return names as [string, string];
}

const KEEP: readonly CardId[] = ['reprise', 'encore', 'seduce'];

/** Bots only look at the board and their own hand. */
export function chooseAction(match: Match, level: Level, random: Random): Action {
  const player = match.turn;
  const legal = legalPlays(match, player);
  const useful = legal.filter((play) => isUseful(match, player, play));
  if (!match.swapped) {
    // Swap cards that do nothing now. Better bots hold on to comeback cards.
    const idle = match.players[player].hand.filter((card) => !useful.some((p) => p.card === card));
    const cards = (useful.length === 0 ? idle : level === 'easy' ? [] : idle.filter((c) => !KEEP.includes(c))).slice(0, MAX_SWAP);
    if (cards.length > 0) return { type: 'swap', cards };
  }
  if (legal.length === 0) return { type: 'end' };
  const plays = useful.length > 0 ? useful : legal;
  const pick = <T,>(items: readonly T[]) => items[Math.floor(random() * items.length)]!;
  const wish = (card: CardId, ...heroes: Role[]) => {
    const options = plays.filter((p) => p.card === card);
    return heroes.length ? heroes.map((h) => options.find((p) => p.target?.hero === h)).find(Boolean) : options[0];
  };
  const first = (...wishes: (Play | undefined)[]) => wishes.find(Boolean) ?? pick(plays);
  const rescue = plays.find((p) => p.card === 'counter-song' && p.target?.owner === player && p.target.hero !== 'bard' && match.players[player].units[p.target.hero].seduced > 0);
  const play = (): Play => {
    switch (level) {
      case 'easy': {
        const lean = [wish('soothing-melody', 'cleric', 'rogue'), wish('encourage', 'cleric'), wish('insult', 'rogue')].filter((p) => p !== undefined);
        return lean.length && random() < 0.5 ? pick(lean) : pick(plays);
      }
      case 'medium': return first(
        wish('encore'), rescue, wish('reprise', 'fighter', 'wizard', 'cleric', 'rogue'), wish('seduce'),
        team(match, player).length >= 3 ? wish('crescendo') : undefined,
        wish('insult', 'fighter'), wish('inspire', 'fighter', 'wizard'));
      case 'hard': return first(
        wish('encore'), rescue, wish('seduce'), wish('reprise', 'fighter', 'wizard', 'cleric', 'rogue'),
        wish('insult', 'fighter'), wish('lullaby', 'wizard'), wish('distract', 'wizard'), wish('insult', 'wizard'),
        wish('inspire', 'wizard', 'fighter'), wish('lullaby', 'cleric'), wish('haste', 'fighter', 'wizard', 'rogue'), wish('crescendo'));
      case 'expert': return lookAhead(match, player, plays);
    }
  };
  return { type: 'play', ...play() };
}

/** Counter-Song must not help the other side. */
function isUseful(match: Match, player: PlayerId, { card, target }: Play): boolean {
  if (card !== 'counter-song' || !target || target.hero === 'bard') return true;
  const unit = match.players[target.owner].units[target.hero];
  if (unit.seduced) return target.owner === player;
  const base = HEROES[target.hero];
  const now = statsOf(target.hero, unit);
  const value = now.attack + now.armor - base.attack - base.armor + (has(unit, 'haste') ? 3 : 0) - (has(unit, 'lullaby') ? 3 : 0);
  const mine = team(match, player).some((f) => f.unit === unit);
  return mine ? value < 0 : value > 0;
}

/** Plays out the rest of the round for each option, under both turn orders. */
function lookAhead(match: Match, player: PlayerId, plays: readonly Play[]): Play {
  let best = plays[0]!;
  let bestScore = -Infinity;
  for (const play of plays) {
    let score = 0;
    for (const first of [0, 1] as const) {
      const copy: Match = { ...match, steps: [], log: [], players: [cloneBoard(match, 0), cloneBoard(match, 1)] };
      applyCard(copy, player, play);
      resolveHeroes(copy, first, () => {});
      endRound(copy);
      score += scoreSide(copy, player) - scoreSide(copy, other(player));
    }
    if (score > bestScore) { best = play; bestScore = score; }
  }
  return best;
}

function cloneBoard(match: Match, id: PlayerId): Match['players'][0] {
  const p = match.players[id];
  const units = Object.fromEntries(Object.entries(p.units).map(([r, u]) => [r, { ...u, effects: u.effects.map((e) => ({ ...e })) }])) as typeof p.units;
  return { ...p, units };
}

function scoreSide(match: Match, side: PlayerId): number {
  if (match.winner !== null) return match.winner === side ? 1000 : -1000;
  return match.players[side].bard * 5 + team(match, side).reduce((sum, { hero, owner, unit }) => {
    const base = HEROES[hero];
    const now = statsOf(hero, unit);
    return sum + (owner === side ? 12 : 8) + unit.health * 1.5 + (now.attack - base.attack + now.armor - base.armor) * 0.6;
  }, 0);
}
