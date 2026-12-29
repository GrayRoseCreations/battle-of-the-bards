import { CARDS, getCard, type CardId } from '../data/cards';
import { HEROES, ROLES, TARGET_ORDER, type Role } from '../data/heroes';
import { applyCard, healUnit, legalPlays, sameRef, targetsFor, type Play } from './plays';
import { fighting, has, other, statsOf, team, type Match, type PlayerId, type PlayerState, type Random, type Step, type Unit, type UnitRef } from './state';

export const STARTING_HAND = 3;

export const MAX_SWAP = 2;

export type Action =
  | ({ type: 'play' } & Play)
  /** Once a turn: discard up to 2 cards and draw as many. The turn goes on. */
  | { type: 'swap'; cards: readonly CardId[] }
  /** Only when nothing in hand can be played. */
  | { type: 'end' };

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
  const match: Match = { round: 0, first: 0, turn: 0, swapped: false, players: [newPlayer(), newPlayer()], winner: null, names, steps: [], log: [] };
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
  const actor: UnitRef = { owner: player, hero: 'bard' };
  const take = (card: CardId) => {
    const index = hand.indexOf(card);
    if (index < 0) throw new Error('That card is not in your hand');
    hand.splice(index, 1);
  };
  if (action.type === 'swap') {
    const count = action.cards.length;
    if (match.swapped) throw new Error('You already swapped cards this turn');
    if (count < 1 || count > MAX_SWAP) throw new Error(`Swap 1 to ${MAX_SWAP} cards`);
    action.cards.forEach(take);
    // Draw first, so a reshuffle can't hand the same cards straight back.
    draw(match.players[player], count, random);
    match.players[player].discard.push(...action.cards);
    match.swapped = true;
    note(match, { text: `${match.names[player]} swaps ${count} ${count === 1 ? 'card' : 'cards'}.`, actor });
    return match;
  }
  if (action.type === 'end') {
    if (legalPlays(match, player).length > 0) throw new Error('You have a card you can play');
    note(match, { text: `${match.names[player]} has no card to play.`, actor });
  } else {
    if (!targetsFor(match, player, action.card).some((t) => sameRef(t, action.target))) throw new Error('That card cannot be played there');
    take(action.card);
    discard.push(action.card);
    const name = getCard(action.card).name;
    const change = applyCard(match, player, action);
    const on = action.target ? ` on ${label(match, action.target)}` : '';
    note(match, { text: `${match.names[player]} plays ${name}${on}.`, actor, card: action.card, target: action.target ?? undefined, change: change || undefined });
  }
  match.swapped = false;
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

/** What the game plays for someone whose time ran out. */
export function randomAction(match: Match, random: Random): Action {
  const plays = legalPlays(match, match.turn);
  const play = plays[Math.floor(random() * plays.length)];
  return play ? { type: 'play', ...play } : { type: 'end' };
}

export const label = (match: Match, { owner, hero }: UnitRef) => `${match.names[owner]}'s ${HEROES[hero].name}`;

function note(match: Match, step: Omit<Step, 'board'>) {
  const [a, b] = match.players;
  match.steps.push({ ...step, board: structuredClone([{ bard: a.bard, units: a.units }, { bard: b.bard, units: b.units }]) });
  match.log.push(step.text);
}

function draw(player: PlayerState, count: number, random: Random) {
  for (let i = 0; i < count; i++) {
    if (player.deck.length === 0) {
      player.deck = shuffle(player.discard, random);
      player.discard = [];
    }
    const card = player.deck.shift();
    if (card) player.hand.push(card);
  }
}

function startRound(match: Match, random: Random) {
  match.round += 1;
  match.first = random() < 0.5 ? 0 : 1;
  match.turn = match.first;
  for (const player of match.players) draw(player, 1, random);
  match.log.push(`Round ${match.round}: ${match.names[match.first]} goes first.`);
}

export function endRound(match: Match) {
  for (const player of match.players) for (const role of ROLES) {
    const unit = player.units[role];
    unit.effects = unit.effects.filter((e) => --e.left > 0);
    if (unit.seduced) unit.seduced -= 1;
  }
}

/** Lullaby turns a hero's ability off while it lasts. */
const awake = (unit: Unit) => !has(unit, 'lullaby');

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
    if (has(me.unit, 'lullaby')) report(match, { text: `${label(match, actor)} is asleep. It skips an action and its ability is off.`, actor });
    for (let i = 0; i < actions; i++) {
      strike(match, side, role, actor, evaded, shielded, report);
      if (match.winner !== null) return;
      if (role === 'cleric' && i === 0 && awake(me.unit)) pray(match, side, actor, report);
    }
  }
}

function strike(match: Match, side: PlayerId, role: Role, actor: UnitRef, evaded: Set<object>, shielded: Set<PlayerId>, report: Report) {
  const foe = other(side);
  const { attack } = statsOf(role, fighting(match, side, role)!.unit);
  const who = label(match, actor);
  const target = TARGET_ORDER[role].map((r) => fighting(match, foe, r)).find((f) => f !== null);
  if (!target) {
    // A seduced hero is away but not eliminated, so its Bard still can't be attacked.
    if (ROLES.some((r) => match.players[foe].units[r].health > 0)) {
      report(match, { text: `${who} has no one to attack.`, actor });
      return;
    }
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
  if (hero === 'rogue' && awake(unit) && !evaded.has(unit)) {
    evaded.add(unit);
    report(match, { text: `${who} attacks. ${whom} evades.`, actor, target: ref, change: 0 });
    return;
  }
  let damage = Math.max(0, attack - statsOf(hero, unit).armor);
  if (hero === 'fighter' && awake(unit)) damage = Math.max(0, damage - 2);
  let absorbed = 0;
  const wizard = fighting(match, foe, 'wizard');
  if (damage > 0 && !shielded.has(foe) && wizard && awake(wizard.unit)) {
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
