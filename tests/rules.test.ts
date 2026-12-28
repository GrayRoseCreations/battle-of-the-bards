import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCard, type CardId } from '../src/data/cards';
import { ROLES } from '../src/data/heroes';
import { BOTS, chooseAction, LEVELS } from '../src/rules/bots';
import { act, buildDeck, endRound, newMatch } from '../src/rules/match';
import { targetsFor } from '../src/rules/plays';
import { other, statsOf, type Match, type PlayerId, type UnitRef } from '../src/rules/state';

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Always picks player 1 to go first. */
const heads = () => 0;
const fresh = (change: (m: Match) => void = () => {}): Match => { const m = newMatch(heads); change(m); return m; };
const ref = (owner: PlayerId, hero: UnitRef['hero']): UnitRef => ({ owner, hero });
function play(match: Match, card: CardId, target: UnitRef | null): Match {
  match.players[match.turn].hand[0] = card;
  return act(match, { type: 'play', card, target }, heads);
}
const pass = (match: Match) => act(match, { type: 'discard', card: match.players[match.turn].hand[0]! }, heads);
const health = (m: Match, p: PlayerId) => ROLES.map((r) => m.players[p].units[r].health);
const fell = (p: PlayerId, ...roles: (typeof ROLES)[number][]) => (m: Match) => roles.forEach((r) => { m.players[p].units[r].health = 0; });

test('the deck has 40 cards and hands start at 3 plus the draw', () => {
  assert.equal(buildDeck().length, 40);
  const m = fresh();
  assert.deepEqual([m.players[0].hand.length, m.players[0].deck.length], [4, 36]);
});

test('a round with no cards: evades, Guard, Arcane Shield and Healing Prayer', () => {
  const m = pass(pass(fresh()));
  // Rogue, Fighter, Wizard, Cleric. Both Wizards lost 2 and were healed. Player 1's Cleric was hit after healing.
  assert.deepEqual([health(m, 0), health(m, 1)], [[6, 10, 4, 6], [6, 10, 4, 6]]);
  assert.equal(m.round, 2);
});

test('two teams that never play cards cannot beat each other', () => {
  const random = seeded(3);
  let m = newMatch(random);
  while (m.round < 200 && m.winner === null) m = act(m, { type: 'discard', card: m.players[m.turn].hand[0]! }, random);
  assert.equal(m.winner, null);
});

test('Arcane Shield applies after Guard', () => {
  const m = pass(play(fresh(), 'inspire', ref(0, 'fighter')));
  // 13 - 8 = 5, Guard makes 3, the shield absorbs all 3. The Wizard then takes 6 and falls.
  assert.deepEqual(health(m, 1).slice(1, 3), [10, 0]);
});

test('cards last the rounds printed on them, counting the round played', () => {
  let m = pass(play(fresh(), 'distract', ref(1, 'fighter')));
  assert.equal(statsOf('fighter', m.players[1].units.fighter).attack, 7);
  m = pass(pass(m)); assert.equal(m.players[1].units.fighter.effects.length, 1);
  m = pass(pass(m)); assert.equal(m.players[1].units.fighter.effects.length, 0);
});

test('the same card stacks and stats stop at 0', () => {
  const m = fresh((x) => { x.players[1].units.wizard.effects = Array.from({ length: 3 }, () => ({ card: 'insult' as const, left: 2 })); });
  assert.equal(statsOf('wizard', m.players[1].units.wizard).armor, 0);
});

test('Lullaby skips an action, and Counter-Song wakes the hero in time', () => {
  const asleep = play(fresh(), 'lullaby', ref(1, 'wizard'));
  assert.ok(pass(asleep).log.some((l) => l.includes('asleep')));
  assert.ok(!play(asleep, 'counter-song', ref(1, 'wizard')).log.some((l) => l.includes('asleep')));
});

test('Haste acts twice, beating Evade', () => {
  const m = pass(play(fresh(), 'haste', ref(0, 'rogue')));
  // The second hit does 2, which the shield absorbs. That leaves the Wizard bare.
  assert.deepEqual(health(m, 1).slice(0, 3), [6, 10, 0]);
});

test('Reprise needs a fallen hero and brings it back with 2 Health', () => {
  const m = fresh();
  assert.deepEqual(targetsFor(m, 0, 'reprise'), []);
  fell(0, 'rogue')(m);
  assert.equal(play(m, 'reprise', ref(0, 'rogue')).players[0].units.rogue.health, 2);
});

test('Encore needs the enemy to have 2 more living heroes', () => {
  assert.deepEqual(targetsFor(fresh(fell(0, 'rogue')), 0, 'encore'), []);
  const m = play(fresh(fell(0, 'rogue', 'wizard')), 'encore', null);
  assert.deepEqual(health(m, 0), [2, 10, 2, 8]);
});

test('Seduce borrows the matching hero for 3 rounds, then it goes home', () => {
  assert.deepEqual(targetsFor(fresh(), 0, 'seduce'), []);
  let m = play(fresh(fell(0, 'fighter')), 'seduce', ref(1, 'fighter'));
  assert.deepEqual(targetsFor(m, 0, 'reprise'), [], 'its place is taken');
  m = pass(m); assert.equal(m.players[1].units.fighter.seduced, 2);
  endRound(m); endRound(m);
  assert.equal(m.players[1].units.fighter.seduced, 0);
  assert.equal(targetsFor(m, 0, 'reprise').length, 1, 'its place is free again');
});

test('Counter-Song ends Seduce, for either side', () => {
  const taken = play(fresh(fell(0, 'fighter')), 'seduce', ref(1, 'fighter'));
  const back = play(taken, 'counter-song', ref(1, 'fighter'));
  assert.equal(back.players[1].units.fighter.seduced, 0);
  assert.ok(back.log.some((l) => l.startsWith("Player 2's Fighter hits Player 1's")), 'it fights for its owner again this round');
});

test("Seduce can't take the enemy's last living hero", () => {
  const down = (...roles: (typeof ROLES)[number][]) => fresh((x) => { fell(0, 'fighter')(x); fell(1, ...roles)(x); });
  assert.equal(targetsFor(down('rogue', 'wizard'), 0, 'seduce').length, 1);
  assert.deepEqual(targetsFor(down('rogue', 'wizard', 'cleric'), 0, 'seduce'), []);
});

test('a Bard is safe while its last living hero is seduced', () => {
  const taken = play(fresh((x) => { fell(0, 'fighter')(x); fell(1, 'rogue', 'wizard')(x); }), 'seduce', ref(1, 'fighter'));
  fell(1, 'cleric')(taken);
  const m = pass(taken);
  assert.equal(m.winner, null);
  assert.equal(m.players[1].bard, 2);
  assert.ok(m.log.some((l) => l.includes('no one to attack')));
});

test('the Bard is only hit when all 4 heroes are down, and losing it ends the match', () => {
  const m = pass(pass(fresh(fell(1, ...ROLES))));
  assert.equal(m.winner, 0);
  assert.equal(m.players[1].bard, 0);
  assert.throws(() => pass(m));
});

test('illegal plays are refused and do not change the match', () => {
  const m = fresh();
  const before = JSON.stringify(m);
  m.players[0].hand[0] = 'inspire';
  assert.throws(() => act(m, { type: 'play', card: 'inspire', target: ref(1, 'rogue') }, heads));
  m.players[0].hand[0] = JSON.parse(before).players[0].hand[0];
  assert.equal(JSON.stringify(m), before);
});

test('an empty deck is refilled from the discard pile', () => {
  const random = seeded(8);
  let m = newMatch(random);
  for (let i = 0; i < 90 && m.winner === null; i++) {
    m = act(m, { type: 'discard', card: m.players[m.turn].hand[0]! }, random);
    for (const p of m.players) assert.equal(p.deck.length + p.hand.length + p.discard.length, 40);
  }
  assert.ok(m.round > 37);
});

test('every bot finishes legal matches', () => {
  assert.equal(new Set(LEVELS.flatMap((l) => BOTS[l].names)).size, 8);
  for (const level of LEVELS) for (let seed = 0; seed < 5; seed++) {
    const random = seeded(seed);
    let m = newMatch(random);
    while (m.winner === null) {
      m = act(m, chooseAction(m, level, random), random);
      assert.ok(m.round < 400);
    }
    assert.ok(m.players[m.winner].bard > 0 && m.players[other(m.winner)].bard === 0);
  }
});

test('a stronger bot beats a weaker one', () => {
  const random = seeded(1);
  let wins = 0;
  for (let n = 0; n < 60; n++) {
    let m = newMatch(random);
    while (m.winner === null) m = act(m, chooseAction(m, m.turn === 0 ? 'easy' : 'expert', random), random);
    wins += m.winner;
  }
  assert.ok(wins > 45, `Expert won ${wins} of 60`);
});

test('timed cards all say how long they last', () => {
  for (const id of new Set(buildDeck())) assert.equal(getCard(id).rounds > 0, Boolean(getCard(id).attack || getCard(id).armor || ['haste', 'lullaby', 'seduce'].includes(id)));
});
