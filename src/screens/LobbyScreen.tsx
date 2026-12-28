import { useState } from 'react';
import { BOTS, LEVELS, type Level } from '../rules/bots';
import { newMatch } from '../rules/match';
import { loadMatch, saveMatch, type Seat, type Speed } from '../savedMatch';

type BotChoice = Level | 'surprise';
type SeatChoice = 'empty' | 'human' | 'bot';

const randomOf = <T,>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)]!;

export function LobbyScreen({ onOpenSettings }: { onOpenSettings: () => void }) {
  const [isPublic, setPublic] = useState(false);
  const [spectating, setSpectating] = useState(false);
  const [seat2, setSeat2] = useState<SeatChoice>('empty');
  const [levels, setLevels] = useState<[BotChoice, BotChoice]>(['surprise', 'surprise']);
  const [speed, setSpeed] = useState<Speed>('normal');
  const [ready, setReady] = useState(false);
  const [unfinished] = useState(loadMatch);
  const hasBot = seat2 === 'bot' || spectating;
  const canStart = seat2 !== 'empty' && (ready || spectating);

  const start = () => {
    const seat = (choice: SeatChoice, level: BotChoice): Seat =>
      choice === 'human' ? 'human' : level === 'surprise' ? randomOf(LEVELS) : level;
    const seats: [Seat, Seat] = [seat(spectating ? 'bot' : 'human', levels[0]), seat(seat2, levels[1])];
    const names = seats.map((s, i) => (s === 'human' ? `Player ${i + 1}` : randomOf(BOTS[s].names))) as [string, string];
    if (names[0] === names[1]) names[1] = BOTS[seats[1] as Level].names.find((n) => n !== names[0])!;
    saveMatch({ match: newMatch(Math.random, names), seats, speed });
  };
  const levelPicker = (index: 0 | 1) => (
    <label className="row">
      Difficulty
      <select value={levels[index]} onChange={(e) => setLevels(levels.map((l, i) => (i === index ? e.target.value : l)) as [BotChoice, BotChoice])}>
        <option value="surprise">Surprise me</option>
        {LEVELS.map((level) => <option key={level} value={level}>{level[0]!.toUpperCase() + level.slice(1)} ({BOTS[level].title})</option>)}
      </select>
    </label>
  );

  return (
    <main className="page">
      <header className="row">
        <a className="button quiet" href="#main">Leave</a>
        <h1 className="title small">Lobby</h1>
        <button type="button" className="quiet" onClick={onOpenSettings}>Settings</button>
      </header>
      <div className="panel row">
        <div><p className="muted">Lobby key</p><p>Made when online play opens</p></div>
        <button type="button" disabled>Copy</button>
      </div>
      <button type="button" aria-pressed={isPublic} onClick={() => setPublic(!isPublic)}>
        {isPublic ? 'Public: listed on the main page' : 'Private: key required'}
      </button>
      <div className="panel stack">
        <div className="row">
          <div><p className="muted">Seat 1</p><p><strong>{spectating ? 'Bot (you are watching)' : 'You'}</strong></p></div>
          <button type="button" className="quiet" onClick={() => { setSpectating(!spectating); setReady(false); if (!spectating) setSeat2('bot'); }}>
            {spectating ? 'Take seat' : 'Spectate'}
          </button>
        </div>
        {spectating && levelPicker(0)}
      </div>
      <div className="panel stack">
        <div className="row">
          <div><p className="muted">Seat 2</p><p><strong>{{ empty: 'Waiting for player', human: 'Player 2 (this device)', bot: 'Bot' }[seat2]}</strong></p></div>
          {seat2 !== 'empty' && !spectating && <button type="button" className="quiet" onClick={() => { setSeat2('empty'); setReady(false); }}>Empty</button>}
        </div>
        {seat2 === 'bot' && levelPicker(1)}
        {seat2 === 'empty' && (
          <div className="halves">
            <button type="button" className="quiet" onClick={() => setSeat2('human')}>Share device</button>
            <button type="button" className="quiet" onClick={() => setSeat2('bot')}>Add bot</button>
          </div>
        )}
      </div>
      <label className="panel row">
        Battle speed (this match)
        <select value={speed} onChange={(e) => setSpeed(e.target.value as Speed)}>
          <option value="slow">Slow</option>
          <option value="normal">Normal</option>
          <option value="fast">Fast</option>
        </select>
      </label>
      {hasBot && <p className="muted">You'll find out which bot you got when the match starts.</p>}
      <div className="spacer" />
      {!spectating && (
        <button type="button" aria-pressed={ready} disabled={seat2 === 'empty'} onClick={() => setReady(!ready)}>
          {ready ? 'Ready. Tap to undo' : 'Ready'}
        </button>
      )}
      {canStart
        ? <a className="button primary" href="#game" onClick={start}>Start match</a>
        : <button type="button" className="primary" disabled>Start match</button>}
      {unfinished && unfinished.match.winner === null && <a className="center" href="#game">Continue your match</a>}
    </main>
  );
}
