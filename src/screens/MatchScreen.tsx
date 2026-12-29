import { useState } from 'react';
import { chooseAction, pickNames } from '../rules/bots';
import { act, newMatch } from '../rules/match';
import type { Match, PlayerId } from '../rules/state';
import { boardNames, loadMatch, saveMatch, type SavedMatch } from '../savedMatch';
import { MatchTable } from './MatchTable';

const goToLobby = () => { window.location.hash = 'lobby'; };

/** A match played on this device only. */
export function MatchScreen() {
  const [saved, setSaved] = useState(loadMatch);
  if (!saved) return <main className="page"><p>There is no match to show.</p><a className="button primary" href="#lobby">Go to the lobby</a></main>;
  return <LocalMatch saved={saved} onChange={(next) => { saveMatch(next); setSaved(next); }} />;
}

function LocalMatch({ saved, onChange }: { saved: SavedMatch; onChange: (next: SavedMatch) => void }) {
  const { match, seats, speed } = saved;
  const [seq, setSeq] = useState(0);
  const update = (next: Match) => {
    onChange({ ...saved, match: next });
    setSeq(seq + 1);
  };
  const seat = seats[match.turn];
  return (
    <MatchTable
      moment={{ match, seq }} names={boardNames(match, seats)} speed={speed}
      controls={([0, 1] as const).filter((player: PlayerId) => seats[player] === 'human')}
      exit={{ label: 'Lobby', run: goToLobby }}
      send={(action) => update(act(match, action, Math.random))}
      playBot={match.winner === null && seat !== 'human' ? () => update(act(match, chooseAction(match, seat, Math.random), Math.random)) : undefined}
      onPlayAgain={() => update(newMatch(Math.random, pickNames(seats, Math.random)))}
    />
  );
}
