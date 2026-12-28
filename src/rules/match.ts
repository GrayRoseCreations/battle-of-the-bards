import { CARDS, getCard, type CardId } from '../data/cards';
import { HEROES, ROLES, TARGET_ORDER, type Role } from '../data/heroes';
import { applyCard, healUnit, sameRef, targetsFor, type Play } from './plays';
import { fighting, has, other, statsOf, team, type Match, type PlayerId, type PlayerState, type Random, type Step, type UnitRef } from './state';

export const STARTING_HAND = 3;
/** From this round on, every hero gains 1 more Attack each round, so matches end. Off until approved. */
export const FINALE_ROUND = Number(globalThis.process?.env?.FINALE ?? Infinity);
export const finaleBonus = (round: number) => Math.max(0, round - FINALE_ROUND + 1);

/** Every turn a player plays one card or discards one. */
export type Action = ({ type: 'play' } & Play) | { type: 'discard'; card: CardId };

export function shuffle<T>(items: readonly T[], random: Random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

export const buildDeck = (): CardId[] => CARDS.flatMap((card) => Array<CardId>(card.count).fill(card.id));

export function newMatch(random: Random, names: [string, string] = ['Player 1', 'Player 2']): Match {
  const newPlayer = (): PlayerState => {
    const deck = shuffle(buildDeck(), random);
    const units = Object.fromEntries(ROLES.map((r) => [r, { health: HEROES[r].health, effects: [], seduced: 0 }])) as unknown as PlayerState['units'];
    return { bard: HEROES.bard.health, units, hand: deck.splice(0, STARTING_HAND), deck, discard: [] };
  };
  const match: Match = { round: 0, first: 0, turn: 0, players: [newPlayer(), newPlayer()], winner: null, names, steps: [], log: [] };
  startRound(match, random);
  return match;
}

/** Applies one action and returns the new match. Throws if the action breaks the rules. */
export function act(before: Match, action: Action, random: Random): Match {
  if (before.winner !== null) throw new Error('The match is over');
  const { steps: _, ...rest } = before;
  const match: Match = { ...structuredClone(rest), steps: [] };
  const player = match.turn;
  const { hand, discard } = match.players[player];
  const index = hand.indexOf(action.card);
  if (index < 0) throw new Error('That card is not in your hand');
  if (action.type === 'play' && !targetsFor(match, player, action.card).some((t) => sameRef(t, action.target))) {
    throw new Error('That card cannot be played there');
  }
  hand.splice(index, 1);
  discard.push(action.card);
  const name = getCard(action.card).name;
  const actor: UnitRef = { owner: player, hero: 'bard' };
  if (action.type === 'discard') {
    note(match, { text: `${match.names[player]} discards ${name}.`, actor });
  } else {
    const change = applyCard(match, player, action);
    const on = action.target ? ` on ${label(match, action.target)}` : '';
    note(match, { text: `${match.names[player]} plays ${name}${on}.`, actor, card: action.card, target: action.target ?? undefined, change: change || undefined });
  }
  if (player === match.first) {
    match.turn = other(player);
    return match;
  }
  resolveHeroes(match, match.first);
  if (match.winner === null) {
    endRound(match);
    startRound(match, random);
  }
  return match;
}

export const label = (match: Match, { owner, hero }: UnitRef) => `${match.names[owner]}'s ${HEROES[hero].name}`;

function note(match: Match, step: Omit<Step, 'board'>) {
  const [a, b] = match.players;
  match.steps.push({ ...step, board: structuredClone([{ bard: a.bard, units: a.units }, { bard: b.bard, units: b.units }]) });
  match.log.push(step.text);
}

function startRound(match: Match, random: Random) {
  match.round += 1;
  match.first = random() < 0.5 ? 0 : 1;
  match.turn = match.first;
  for (const player of match.players) {
    if (player.deck.length === 0) {
      player.deck = shuffle(player.discard, random);
      player.discard = [];
    }
    const card = player.deck.shift();
    if (card) player.hand.push(card);
  }
  match.log.push(`Round ${match.round}: ${match.names[match.first]} goes first.`);
}

export function endRound(match: Match) {
  for (const player of match.players) for (const role of ROLES) {
    const unit = player.units[role];
    unit.effects = unit.effects.filter((e) => --e.left > 0);
    if (unit.seduced) unit.seduced -= 1;
  }
}

type Report = (match: Match, step: Omit<Step, 'board'>) => void;

/** Every hero acts, fastest first. In each slot the round's first player goes first. */
export function resolveHeroes(match: Match, first: PlayerId, report: Report = note) {
  const evaded = new Set<object>();
  const shielded = new Set<PlayerId>();
  for (const role of ROLES) for (const side of [first, other(first)]) {
    const me = fighting(match, side, role);
    if (!me) continue;
    const actor: UnitRef = { owner: me.owner, hero: role };
    const actions = (has(me.unit, 'haste') ? 2 : 1) - (has(me.unit, 'lullaby') ? 1 : 0);
    if (has(me.unit, 'lullaby')) report(match, { text: `${label(match, actor)} is asleep and skips an action.`, actor });
    for (let i = 0; i < actions; i++) {
      strike(match, side, role, actor, evaded, shielded, report);
      if (match.winner !== null) return;
      if (role === 'cleric' && i === 0) pray(match, side, actor, report);
    }
  }
}

function strike(match: Match, side: PlayerId, role: Role, actor: UnitRef, evaded: Set<object>, shielded: Set<PlayerId>, report: Report) {
  const foe = other(side);
  const attack = statsOf(role, fighting(match, side, role)!.unit).attack + finaleBonus(match.round);
  const who = label(match, actor);
  const target = TARGET_ORDER[role].map((r) => fighting(match, foe, r)).find((f) => f !== null);
  if (!target) {
    const damage = Math.min(match.players[foe].bard, Math.max(0, attack - HEROES.bard.armor));
    match.players[foe].bard -= damage;
    if (match.players[foe].bard <= 0) match.winner = side;
    const bard: UnitRef = { owner: foe, hero: 'bard' };
    report(match, { text: `${who} hits ${label(match, bard)} for ${damage}.`, actor, target: bard, change: -damage });
    return;
  }
  const { unit, hero, owner } = target;
  const ref: UnitRef = { owner, hero };
  const whom = label(match, ref);
  if (hero === 'rogue' && !evaded.has(unit)) {
    evaded.add(unit);
    report(match, { text: `${who} attacks. ${whom} evades.`, actor, target: ref, change: 0 });
    return;
  }
  let damage = Math.max(0, attack - statsOf(hero, unit).armor);
  if (hero === 'fighter') damage = Math.max(0, damage - 2);
  let absorbed = 0;
  if (damage > 0 && !shielded.has(foe) && fighting(match, foe, 'wizard')) {
    shielded.add(foe);
    absorbed = Math.min(4, damage);
    damage -= absorbed;
  }
  damage = Math.min(damage, unit.health);
  unit.health -= damage;
  const fell = unit.health <= 0;
  if (fell) { unit.effects = []; unit.seduced = 0; }
  const shield = absorbed ? ` Arcane Shield absorbs ${absorbed}.` : '';
  report(match, {
    text: damage || absorbed ? `${who} hits ${whom} for ${damage}.${shield}${fell ? ' It falls!' : ''}` : `${who} attacks ${whom}. No damage.`,
    actor, target: ref, change: -damage
  });
}

function pray(match: Match, side: PlayerId, actor: UnitRef, report: Report) {
  const hurt: { ref: UnitRef; missing: number; health: number }[] = team(match, side).map(({ owner, hero, unit }) =>
    ({ ref: { owner, hero }, missing: HEROES[hero].health - unit.health, health: unit.health }));
  const { bard } = match.players[side];
  hurt.push({ ref: { owner: side, hero: 'bard' }, missing: HEROES.bard.health - bard, health: bard });
  const [most] = hurt.sort((a, b) => b.missing - a.missing || a.health - b.health);
  if (!most || most.missing <= 0) return;
  const healed = healUnit(match, most.ref, 2);
  report(match, { text: `${label(match, actor)} heals ${label(match, most.ref)} for ${healed}.`, actor, target: most.ref, change: healed });
}
