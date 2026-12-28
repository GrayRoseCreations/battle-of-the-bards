import { BOTS, chooseAction, LEVELS, type Level } from '../src/rules/bots';
import { act, newMatch } from '../src/rules/match';

// Usage: tsx tools/simulate.ts [matches per pairing] [round cap]
const matches = Number(process.argv[2] ?? 1000);
const cap = Number(process.argv[3] ?? 40);

for (const [i, a] of LEVELS.entries()) for (const b of LEVELS.slice(i)) {
  const wins = [0, 0]; const rounds: number[] = [];
  for (let n = 0; n < matches; n++) {
    let match = newMatch(Math.random);
    const levels: [Level, Level] = [a, b];
    while (match.winner === null && match.round <= cap) match = act(match, chooseAction(match, levels[match.turn], Math.random), Math.random);
    if (match.winner !== null) wins[match.winner]! += 1;
    rounds.push(Math.min(match.round, cap));
  }
  rounds.sort((x, y) => x - y);
  const pct = (x: number) => `${((100 * x) / matches).toFixed(1)}%`;
  console.log(`${BOTS[a].title} vs ${BOTS[b].title}: ${pct(wins[0]!)} / ${pct(wins[1]!)}, unfinished ${pct(matches - wins[0]! - wins[1]!)}, median ${rounds[matches >> 1]} rounds`);
}
