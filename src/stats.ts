import { useEffect, useRef } from 'react';
import { getCard } from './data/cards';
import { HEROES } from './data/heroes';
import { other, team, type Match, type PlayerId } from './rules/state';
import { add, tracker, type Row, type Use } from './track';

type Seats<T> = [T, T];
interface Run {
  id: string;
  /** Where the match was when it was last counted. */
  mark: string;
  progress: number;
  isDone: boolean;
  seconds: number;
  uses: Seats<Record<string, Use>>;
}
const KEY = 'battle-of-the-bards-count';
const markOf = (match: Match) => `${match.log.length} ${match.log[match.log.length - 1] ?? ''}`;

function saved(match: Match): Run | null {
  try {
    const run = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Run | null;
    return run?.mark === markOf(match) ? run : null;
  } catch {
    return null;
  }
}
function keep(run: Run) {
  try { sessionStorage.setItem(KEY, JSON.stringify(run)); } catch { /* Only matters after a refresh. */ }
}

interface Table {
  match: Match;
  /** Names with a bot's difficulty in brackets, or plain for a person. */
  names: readonly [string, string];
  /** The seats played on this device. */
  seats: readonly PlayerId[];
  /** True where the rules run: a match on this device, or an online host. */
  isHost: boolean;
}

/** Counts a match for the owner's sheet: how it ended, and how each card and hero did. */
export function useStats(table: Table) {
  const latest = useRef(table);
  latest.current = table;
  const run = useRef<Run | null>(null);
  const { match } = table;

  useEffect(() => {
    const track = tracker();
    const { seats, isHost } = latest.current;
    // Someone who is only watching is not playing.
    if (!track || (!isHost && seats.length === 0)) return;
    let now = run.current;
    if (!now || (now.isDone && match.winner === null) || progressOf(match) < now.progress) {
      if (now && !now.isDone) track.end('Quit');
      now = saved(match);
      if (!now) {
        if (match.winner !== null) return;
        now = { id: `BB${track.code()}`, mark: '', progress: 0, isDone: false, seconds: 0, uses: [{}, {}] };
      }
      run.current = now;
      if (!now.isDone) begin(now, latest);
    }
    if (now.isDone) return;
    if (now.mark !== markOf(match)) count(now, match);
    now.mark = markOf(match);
    now.progress = progressOf(match);
    if (match.winner !== null) {
      now.isDone = true;
      track.end(resultFor(latest.current));
    }
    keep(now);
  }, [match]);

  useEffect(() => () => {
    const now = run.current;
    if (!now || now.isDone) return;
    tracker()?.end('Quit');
    keep(now);
  }, []);
}

function resultFor({ match, seats }: Table): string {
  if (match.winner === null) return 'Quit';
  return seats.length === 1 ? (match.winner === seats[0] ? 'Won' : 'Lost') : 'Finished';
}

function begin(run: Run, latest: { readonly current: Table }) {
  const started = Date.now() - run.seconds * 1000;
  const isBot = (player: PlayerId) => / bot\)?$|bot, /.test(latest.current.names[player]);
  const mode = () => {
    const { seats } = latest.current;
    if (window.location.hash !== '#game') return 'Online';
    return seats.length === 2 ? 'Shared device' : seats.length === 1 ? 'Against a bot' : 'Bots only';
  };
  const both = [0, 1] as const;
  const bots = () => both.filter(isBot);
  tracker()!.begin({
    id: run.id,
    before: run.seconds,
    sum: () => {
      run.seconds = Math.round((Date.now() - started) / 1000);
      return { Mode: mode(), Difficulty: levelOf(bots().map((b) => latest.current.names[b]).join()), Reached: reachedOf(latest.current.match), People: 2 - bots().length, Bots: bots().length };
    },
    rows: (result, { minutes, player }) => {
      const { match, seats, isHost, names } = latest.current;
      const me = seats[0] ?? 0;
      const counted = both.filter((p) => seats.includes(p) || (isHost && isBot(p)));
      return [
        ['Log Card Games', run.id, {
          Player: player, Game: 'Battle of the Bards', Mode: mode(), Result: result, Opponent: isBot(other(me)) ? levelOf(names[other(me)]) + ' bot' : 'Person',
          Rounds: roundsOf(match), Minutes: minutes, 'Own Score': scoreOf(match, me), 'Other Score': scoreOf(match, other(me)), Reached: reachedOf(match)
        }],
        ...counted.flatMap((p) => Object.entries(run.uses[p]).map(([name, use], i): Row => {
          const [kind = '', title = ''] = name.split(':');
          return ['Log Card Use', `${run.id}-${p}-${i}`, {
            Match: run.id, Game: 'Battle of the Bards', Who: isBot(p) ? levelOf(names[p]) + ' bot' : 'Person',
            Result: match.winner === null ? 'Not finished' : match.winner === p ? 'Won' : 'Lost', Kind: kind, Name: title, ...use
          }];
        }))
      ];
    }
  });
}

const levelOf = (name: string) => /(Easy|Medium|Normal|Hard|Expert)/.exec(name)?.[1] ?? '';
const progressOf = (match: Match) => match.round;
const roundsOf = progressOf;
const reachedOf = (match: Match) => `Round ${match.round}`;
/** Heroes still standing. */
const scoreOf = (match: Match, player: PlayerId) => team(match, player).length;

/** Adds what happened since the last card was asked for. */
function count(run: Run, match: Match) {
  for (const { actor, target, card, change = 0, text } of match.steps) {
    if (!actor) continue;
    if (actor.hero === 'bard') {
      if (card) add(run.uses[actor.owner], `Card:${getCard(card).name}`, 'Times');
      if (card && change > 0) add(run.uses[actor.owner], `Card:${getCard(card).name}`, 'Healing', change);
      if (text.includes(' swaps ')) add(run.uses[actor.owner], 'Move:Swap cards', 'Times');
      continue;
    }
    const hero = `Hero:${HEROES[actor.hero].name}`;
    if (change > 0) add(run.uses[actor.owner], hero, 'Healing', change);
    else if (target) {
      add(run.uses[actor.owner], hero, 'Times');
      add(run.uses[actor.owner], hero, 'Damage', -change);
      if (!text.includes('It falls!')) continue;
      add(run.uses[actor.owner], hero, 'Kills');
      add(run.uses[target.owner], `Hero:${HEROES[target.hero].name}`, 'Deaths');
    }
  }
}
