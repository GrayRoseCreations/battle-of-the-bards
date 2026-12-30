import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MuteButton } from '../audio/AudioControls';
import { play } from '../audio/sounds';
import { useMatchMusic } from '../audio/useMatchMusic';
import { CardArt, CardFace } from '../components/CardFace';
import { TeamRow } from '../components/TeamRow';
import { getCard } from '../data/cards';
import { HEROES } from '../data/heroes';
import { MAX_SWAP, randomAction, type Action } from '../rules/match';
import { legalPlays, targetsFor } from '../rules/plays';
import { other, type Match, type PlayerId, type UnitRef } from '../rules/state';
import type { Speed } from '../savedMatch';
import { useStats } from '../stats';
import { addMoment, newest, showUpTo, startPlayback, type Moment } from './playback';
import { useBattleSounds } from './useBattleSounds';

export const STEP_TIME: Record<Speed, number> = { slow: 2000, normal: 1200, fast: 450 };
export const TURN_SECONDS = 60;

interface Props {
  moment: Moment;
  /** Names as shown on the board, with a bot's difficulty. */
  names: readonly [string, string];
  speed: Speed;
  /** The seats played on this device. Two means people pass it back and forth. */
  controls: readonly PlayerId[];
  /** True while a sent move waits for the host's answer. */
  isLocked?: boolean;
  notice?: string;
  exit: { label: string; run: () => void };
  send: (action: Action) => void;
  /** Plays the bot whose turn it is. Leave out when no bot is up. */
  playBot?: () => void;
  onPlayAgain?: () => void;
}

export function MatchTable({ moment, names, speed, controls, isLocked = false, notice, exit, send, playBot, onPlayAgain }: Props) {
  const [saved, setPlayback] = useState(() => startPlayback(moment));
  let playback = saved;
  if (moment.seq > newest(saved).seq) {
    playback = addMoment(saved, moment, controls);
    setPlayback(playback);
  }
  const { queue: [{ match, seq }], shown } = playback;
  // Which event is being played back. Past the last one, the match waits for a card.
  const step = match.steps[shown];
  const waiting = !step && match.winner === null;
  const sharing = controls.length === 2;
  // Hands are secret, so with two people each confirms they hold the device first.
  const turnKey = `${match.round}-${match.turn}`;
  const [holder, setHolder] = useState('');
  const isBotTurn = waiting && playBot !== undefined;

  const show = (count: number) => setPlayback((now) => (now.queue[0].seq === seq ? showUpTo(now, count, controls) : now));

  useEffect(() => {
    if (!step && !isBotTurn) return undefined;
    const timer = setTimeout(() => (step ? show(shown + 1) : playBot?.()), STEP_TIME[speed]);
    return () => clearTimeout(timer);
  }, [seq, shown, isBotTurn]);

  useMatchMusic();
  useStats({ match: moment.match, names, seats: controls, isHost: onPlayAgain !== undefined });
  useBattleSounds(match, seq, shown, controls);

  const isMine = controls.includes(match.turn);
  if (waiting && sharing && holder !== turnKey) {
    return (
      <main className="page">
        <button type="button" className="quiet" onClick={exit.run}>{exit.label}</button>
        <div className="spacer" />
        <h1 className="title small">Pass the device to {match.names[match.turn]}</h1>
        <p className="center muted">Round {match.round}. Pick a card in secret.</p>
        <button type="button" className="primary" onClick={() => setHolder(turnKey)}>I'm {match.names[match.turn]}</button>
        <div className="spacer" />
      </main>
    );
  }

  const log = (
    <details className="log">
      <summary>Game log</summary>
      <ol reversed>{match.log.slice(0, match.log.length - (step ? match.steps.length - shown : 0)).reverse().map((line, i) => <li key={match.log.length - i}>{line}</li>)}</ol>
    </details>
  );
  const banner = notice ? <p className="warning" role="status">{notice}</p> : null;

  if (waiting && isMine) {
    return <Choose key={turnKey} match={match} player={match.turn} names={names} isLocked={isLocked} banner={banner} exit={exit} send={send} log={log} />;
  }

  // On a shared device, a round is shown from the side of whoever just played.
  const viewer: PlayerId = sharing ? match.steps[0]?.actor?.owner ?? 0 : controls[0] ?? 0;
  const board = step?.board ?? match.players;
  // The round number moves on before its last events are shown.
  const roundEnds = step && match.steps.some((s) => s.actor && s.actor.hero !== 'bard') && match.winner === null;
  const round = roundEnds ? match.round - 1 : match.round;
  const props = { board, step };

  return (
    <main className="game">
      <header className="row"><button type="button" className="quiet" onClick={exit.run}>{exit.label}</button><strong>Round {round}</strong><MuteButton /></header>
      {banner}
      <TeamRow {...props} side={other(viewer)} name={names[other(viewer)]} top />
      <div className="center-bar" role="status">
        {step ? (
          <>
            {step.card && <CardArt id={step.card} />}
            <p>{step.text}</p>
            <button type="button" className="quiet" onClick={() => show(match.steps.length)}>Skip</button>
          </>
        ) : match.winner !== null ? <h1 className="title small">{match.names[match.winner]} wins!</h1>
          : <p>{match.names[match.turn]} is picking a card…</p>}
      </div>
      <TeamRow {...props} side={viewer} name={names[viewer]} />
      {waiting && controls.length === 1 && (
        <ul className="hand" aria-label="Your hand">
          {match.players[viewer].hand.map((id, index) => <li key={index}><div className={`card ${getCard(id).kind}`}><CardFace card={getCard(id)} /></div></li>)}
        </ul>
      )}
      {!step && match.winner !== null && (
        <div className="halves">
          <button type="button" onClick={exit.run}>{exit.label}</button>
          {onPlayAgain
            ? <button type="button" className="primary" onClick={onPlayAgain}>Play again</button>
            : <p className="muted center">The host can start another match.</p>}
        </div>
      )}
      {log}
    </main>
  );
}

interface ChooseProps {
  match: Match; player: PlayerId; names: readonly [string, string]; isLocked: boolean;
  banner: ReactNode; exit: Props['exit']; send: (action: Action) => void; log: ReactNode;
}

/** Pick a card, then who it is for, then confirm. */
function Choose({ match, player, names, isLocked, banner, exit, send, log }: ChooseProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const [target, setTarget] = useState<UnitRef | null>(null);
  const { hand, deck, discard } = match.players[player];
  const [swapping, setSwapping] = useState<readonly number[] | null>(null);
  const stuck = legalPlays(match, player).length === 0;
  const card = picked === null ? null : hand[picked] ?? null;
  const targets = card ? targetsFor(match, player, card) : [];
  const wholeTeam = targets[0] === null;
  const canPlay = card !== null && targets.length > 0 && (wholeTeam || target !== null);

  const seconds = useCountdown(TURN_SECONDS, () => { if (!isLocked) send(randomAction(match, Math.random)); });

  useEffect(() => play('yourTurn'), []);

  const startSwap = (on: boolean) => { setSwapping(on ? [] : null); setPicked(null); setTarget(null); };
  const pick = (index: number) => {
    if (swapping) {
      setSwapping(swapping.includes(index) ? swapping.filter((i) => i !== index) : [...swapping, index].slice(-MAX_SWAP));
      return;
    }
    setPicked(index === picked ? null : index); setTarget(null);
  };
  const where = target ? ` on ${target.owner === player ? 'your' : 'enemy'} ${HEROES[target.hero].name}` : '';
  const help = isLocked ? 'Sending your move…'
    : swapping ? `Tap up to ${MAX_SWAP} cards to discard and redraw.`
    : !card ? (stuck ? (match.swapped ? 'Nothing can be played. End your turn.' : 'Nothing can be played. Swap cards or end your turn.') : 'Pick a card to play.')
    : targets.length === 0 ? `${getCard(card).name} can't be played right now.`
      : wholeTeam || target ? `Ready to play ${getCard(card).name}${where}.`
        : `Tap an outlined hero for ${getCard(card).name}.`;
  const row = { board: match.players, targets, picked: target, onPick: setTarget };

  return (
    <main className="game">
      <header className="row"><button type="button" className="quiet" onClick={exit.run}>{exit.label}</button><strong>Round {match.round}</strong><span className="row"><span className={seconds <= 10 ? 'low' : 'muted'}>{seconds}s</span><MuteButton /></span></header>
      {banner}
      <TeamRow {...row} side={other(player)} name={names[other(player)]} top />
      <div className="center-bar" role="status"><p>{help}</p></div>
      <TeamRow {...row} side={player} name={names[player]} />
      <ul className="hand">
        {hand.map((id, index) => (
          <li key={index}>
            <button type="button" className={`card ${getCard(id).kind}${swapping || targetsFor(match, player, id).length ? '' : ' blocked'}`} aria-pressed={swapping ? swapping.includes(index) : index === picked} onClick={() => pick(index)}>
              <CardFace card={getCard(id)} />
            </button>
          </li>
        ))}
      </ul>
      <div className="halves">
        {swapping ? (
          <>
            <button type="button" className="quiet" onClick={() => startSwap(false)}>Cancel</button>
            <button type="button" className="primary" disabled={isLocked || swapping.length === 0} onClick={() => { startSwap(false); play('swap'); send({ type: 'swap', cards: swapping.map((i) => hand[i]!) }); }}>
              Swap {swapping.length || ''} {swapping.length === 1 ? 'card' : 'cards'}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="quiet" disabled={isLocked || match.swapped} onClick={() => startSwap(true)}>{match.swapped ? 'Swap used' : 'Swap cards'}</button>
            {stuck
              ? <button type="button" className="primary" disabled={isLocked} onClick={() => send({ type: 'end' })}>End turn</button>
              : <button type="button" className="primary" disabled={isLocked || !canPlay} onClick={() => send({ type: 'play', card: card!, target })}>Play card</button>}
          </>
        )}
      </div>
      <p className="muted center">Deck {deck.length} · Discard pile {discard.length}</p>
      {log}
    </main>
  );
}

function useCountdown(from: number, onEnd: () => void): number {
  const [left, setLeft] = useState(from);
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    const deadline = Date.now() + from * 1000;
    let last = from;
    const timer = setInterval(() => {
      const now = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      if (now !== last && now > 0 && now <= 5) play('clock');
      last = now;
      setLeft(now);
      if (now === 0) { clearInterval(timer); end.current(); }
    }, 250);
    return () => clearInterval(timer);
  }, [from]);
  return left;
}
