import { getCard } from '../data/cards';
import { HEROES, ROLES, type HeroId } from '../data/heroes';
import { sameRef } from '../rules/plays';
import { fighting, statsOf, type Board, type PlayerId, type Step, type UnitRef } from '../rules/state';
import { HeroSprite } from './HeroSprite';

interface Props {
  board: Board; side: PlayerId; name: string;
  /** The viewer's opponent. Their heroes have inverted colors, even while seduced. */
  top?: boolean;
  /** The event being shown. */
  step?: Step;
  targets?: readonly (UnitRef | null)[];
  picked?: UnitRef | null;
  onPick?: (ref: UnitRef) => void;
}

/** One side of the arena: four heroes in the order they act, then the Bard. */
export function TeamRow({ board, side, name, top = false, step, targets = [], picked, onPick }: Props) {
  const cell = (hero: HeroId) => {
    const found = hero === 'bard' ? null : fighting({ players: board }, side, hero);
    const ref: UnitRef = { owner: found?.owner ?? side, hero };
    const health = hero === 'bard' ? board[side].bard : found?.unit.health ?? 0;
    const away = hero !== 'bard' && !found && board[side].units[hero].health > 0;
    const info = HEROES[hero];
    const stats = found && hero !== 'bard' ? statsOf(hero, found.unit) : { attack: info.attack, armor: info.armor };
    const guest = found && found.owner !== side ? found.unit.seduced : 0;
    const canPick = Boolean(onPick) && targets.some((t) => sameRef(t, ref));
    const hit = sameRef(step?.target, ref) && step?.actor;
    const classes = ['unit', health <= 0 && 'down', canPick && 'open', picked && sameRef(picked, ref) && 'picked',
      sameRef(step?.actor, ref) && 'acting', hit && ((step.change ?? 0) < 0 ? 'hurt' : 'helped')].filter(Boolean).join(' ');
    const tone = (now: number, base: number) => (now > base ? 'up' : now < base ? 'low' : undefined);
    const content = (
      <>
        <HeroSprite hero={hero} flip={top} inverted={top !== (guest > 0)} />
        <strong>{info.name}</strong>
        <span className="bar" aria-hidden="true"><span style={{ width: `${(100 * health) / info.health}%` }} /></span>
        <span>{away ? 'Seduced' : health > 0 ? `${health}/${info.health} HP` : 'Fallen'}</span>
        {hero === 'bard'
          ? <span className="stats"><span>Armor <b>{info.armor}</b></span></span>
          : <span className="stats"><span>Attack <b className={tone(stats.attack, info.attack)}>{stats.attack}</b></span> <span>Armor <b className={tone(stats.armor, info.armor)}>{stats.armor}</b></span></span>}
        <span className="effects">
          {guest > 0 && <span className="chip control">Seduced {guest}</span>}
          {found?.unit.effects.map((e, i) => <span key={i} className={`chip ${getCard(e.card).kind}`}>{getCard(e.card).name} {e.left}</span>)}
        </span>
        {hit && step.change !== undefined && <span className="pop" key={step.text}>{step.change === 0 ? 'Miss' : step.change > 0 ? `+${step.change}` : step.change}</span>}
      </>
    );
    return (
      <li key={hero}>
        {canPick
          ? <button type="button" className={classes} aria-pressed={sameRef(picked, ref)} onClick={() => onPick!(ref)}>{content}</button>
          : <div className={classes}>{content}</div>}
      </li>
    );
  };
  return (
    <section className={top ? 'team enemy' : 'team'} aria-label={`${name}'s team`}>
      <h2>{name}</h2>
      <ul>{[...ROLES, 'bard' as const].map(cell)}</ul>
    </section>
  );
}
