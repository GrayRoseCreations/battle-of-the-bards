import { useEffect, useRef, useState } from 'react';
import { sendView, watchMoves, type Member } from '../net/rooms';
import { watchConnected } from '../net/store';
import { applyRemoteMove, viewFor } from '../net/view';
import { chooseAction } from '../rules/bots';
import { act, newMatch, randomAction } from '../rules/match';
import type { Match } from '../rules/state';
import { boardNames, type SavedMatch } from '../savedMatch';
import { MatchTable, STEP_TIME, TURN_SECONDS } from './MatchTable';
import type { Moment } from './playback';

/** Extra time for a guest's connection before the host plays for them. */
const GRACE = 10_000;

interface Props {
  roomKey: string;
  firstMatch: SavedMatch;
  /** The person in seat 2, or null when a bot has it. */
  guest: string | null;
  members: readonly Member[];
  onExit: () => void;
}

/** An online match on the host's device, which runs the rules for everyone. */
export function HostMatch({ roomKey, firstMatch: { match: firstMatch, seats, speed }, guest, members, onExit }: Props) {
  // Starts from the clock, so moves left over from an earlier match in this lobby never fit.
  const [moment, setMoment] = useState<Moment>(() => ({ match: firstMatch, seq: Date.now() }));
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({});
  const { match, seq } = moment;
  const names = boardNames(match, seats);

  // Moves arrive outside of rendering, so they need the newest match.
  const latest = useRef(moment);
  const update = (next: Match) => {
    latest.current = { match: next, seq: latest.current.seq + 1 };
    setMoment(latest.current);
    setErrors({});
  };

  useEffect(() => watchMoves(roomKey, (moves) => {
    for (const { uid, seq: answers, action } of moves) {
      if (uid !== guest || answers !== latest.current.seq) continue;
      try {
        update(applyRemoteMove(latest.current.match, 1, action, Math.random));
      } catch (error) {
        console.error(error);
        setErrors({ [uid]: 'That move is not allowed. Try another.' });
      }
    }
  }), [roomKey, guest]);

  // The guest's own device plays at random when their time runs out. This covers a guest who is gone.
  const isGuestTurn = guest !== null && match.turn === 1 && match.winner === null;
  const lastSteps = useRef(0);
  useEffect(() => {
    const steps = match.steps.length;
    const replay = (steps + lastSteps.current) * STEP_TIME[speed];
    lastSteps.current = steps;
    if (!isGuestTurn) return undefined;
    const timer = setTimeout(
      () => update(act(latest.current.match, randomAction(latest.current.match, Math.random), Math.random)),
      replay + TURN_SECONDS * 1000 + GRACE
    );
    return () => clearTimeout(timer);
  }, [`${match.round}-${match.turn}`, isGuestTurn]);

  // The server clears the views if this connection drops, so they are sent again after each reconnect.
  const [connections, setConnections] = useState(0);
  useEffect(() => watchConnected(() => setConnections((count) => count + 1)), []);

  // Everyone gets their own view, including people who join late.
  const version = useRef(0);
  const audience = members.map((member) => member.uid).join();
  useEffect(() => {
    version.current++;
    for (const uid of audience ? audience.split(',') : []) {
      const seat = uid === guest ? 1 : null;
      sendView(roomKey, uid, { version: version.current, seq, match: viewFor(match, seat), seat, names, speed, error: errors[uid] ?? '' })
        .catch(console.error);
    }
  }, [seq, errors, audience, roomKey, guest, connections]);

  const isGuestAway = guest !== null && !members.some((member) => member.uid === guest);
  const seat = seats[match.turn];
  const isBotTurn = match.winner === null && seat !== 'human';
  return (
    <MatchTable
      moment={moment} names={names} speed={speed}
      controls={seats[0] === 'human' ? [0] : []}
      notice={isGuestAway ? `${match.names[1]} is disconnected. A random card is played when their time runs out.` : undefined}
      exit={{ label: 'Lobby', run: onExit }}
      send={(action) => update(act(latest.current.match, action, Math.random))}
      playBot={isBotTurn ? () => update(act(latest.current.match, chooseAction(latest.current.match, seat, Math.random), Math.random)) : undefined}
      onPlayAgain={() => update(newMatch(Math.random, match.names))}
    />
  );
}
