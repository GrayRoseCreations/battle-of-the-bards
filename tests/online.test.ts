import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanKey, cleanName, showKey } from '../src/net/rooms';
import { applyRemoteMove, viewFor } from '../src/net/view';
import { chooseAction } from '../src/rules/bots';
import { act, newMatch, randomAction } from '../src/rules/match';
import type { Match } from '../src/rules/state';
import { addMoment, newest, showUpTo, startPlayback } from '../src/screens/playback';

/** A small repeatable random number generator. */
function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const isHidden = (cards: readonly string[]) => cards.every((card) => card === 'inspire');

test('a player sees their own hand, but no deck, discard pile or opposing hand', () => {
  const random = seeded(3);
  let match = newMatch(random);
  for (let i = 0; i < 6; i++) match = act(match, randomAction(match, random), random);
  const view = viewFor(match, 1);
  assert.deepEqual(view.players[1].hand, match.players[1].hand);
  for (const player of view.players) assert.ok(isHidden(player.deck) && isHidden(player.discard));
  assert.ok(isHidden(view.players[0].hand));
  assert.equal(view.players[0].hand.length, match.players[0].hand.length);
  assert.ok(viewFor(match, null).players.every((player) => isHidden(player.hand)), 'watchers see no hands');
});

test('a remote player can only move on their own turn, with cards they hold', () => {
  const random = seeded(5);
  const match = newMatch(random);
  const mover = match.turn;
  const action = randomAction(match, random);
  assert.throws(() => applyRemoteMove(match, mover === 0 ? 1 : 0, action, random));
  assert.throws(() => applyRemoteMove(match, mover, { type: 'play', card: 'not-a-card' } as never, random));
  assert.throws(() => applyRemoteMove(match, mover, { type: 'swap' } as never, random));
  assert.ok(applyRemoteMove(match, mover, action, random).steps.length > 0);
});

test('even a very long match fits in what the database accepts', () => {
  const random = seeded(7);
  let match = newMatch(random);
  let largest = 0;
  for (let i = 0; i < 4000; i++) {
    if (match.winner !== null) match = { ...newMatch(random), log: match.log };
    match = act(match, chooseAction(match, 'medium', random), random);
    largest = Math.max(largest, JSON.stringify(viewFor(match, 1)).length);
  }
  assert.ok(match.log.length > 5000);
  assert.ok(largest < 100_000, `${largest} characters`);
});

test('battles are shown in order, even when the next move arrives early', () => {
  const steps = (count: number, extra: Partial<Match> = {}): Match =>
    ({ ...newMatch(seeded(1)), steps: Array.from({ length: count }, () => ({})), ...extra }) as Match;
  let play = startPlayback({ match: steps(0), seq: 10 });
  play = addMoment(play, { match: steps(3), seq: 11 }, [1]);
  assert.deepEqual([play.queue[0].seq, play.shown], [11, 0]);
  play = addMoment(play, { match: steps(2), seq: 12 }, [1]);
  assert.equal(play.queue[0].seq, 11, 'the first battle keeps playing');
  assert.equal(addMoment(play, { match: steps(2), seq: 12 }, [1]), play, 'a repeated update changes nothing');
  play = showUpTo(play, 3, [1]);
  assert.deepEqual([play.queue[0].seq, play.shown], [12, 0]);

  const swap = { match: steps(1, { swapped: true, turn: 1 }), seq: 13 };
  assert.equal(addMoment(showUpTo(play, 2, [1]), swap, [1]).shown, 1, 'your own swap is not replayed');
  assert.equal(addMoment(showUpTo(play, 2, [0]), swap, [0]).shown, 0);

  for (let seq = 13; seq < 20; seq++) play = addMoment(play, { match: steps(2), seq }, [1]);
  assert.ok(play.queue.length <= 5 && newest(play).seq === 19, 'someone far behind catches up');
});

test('lobby keys can be typed in any style', () => {
  assert.equal(cleanKey(' abc-234 '), 'ABC234');
  assert.equal(cleanKey('abc'), '');
  assert.equal(showKey('ABC234'), 'ABC-234');
  assert.equal(cleanName('   '), 'Player');
});
