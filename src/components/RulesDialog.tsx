import { useState } from 'react';
import { CARDS } from '../data/cards';
import { HEROES, ROLES, TARGET_ORDER } from '../data/heroes';
import { CardFace } from './CardFace';
import { Dialog } from './Dialog';
import { HeroSprite } from './HeroSprite';

export function RulesDialog({ onClose }: { onClose: () => void }) {
  const [showCards, setShowCards] = useState(false);
  return (
    <Dialog title={showCards ? 'Card List' : 'Rules'} onClose={onClose}>
      <button type="button" onClick={() => setShowCards(!showCards)}>{showCards ? 'Back to rules' : 'Card List'}</button>
      {showCards ? (
        <ul className="card-list">
          {CARDS.map((card) => (
            <li key={card.id}><div className={`card ${card.kind}`}><CardFace card={card} /></div><span className="muted">{card.count} in deck</span></li>
          ))}
        </ul>
      ) : <Summary />}
    </Dialog>
  );
}

function Summary() {
  return (
    <>
      <ul className="rules">
        <li><strong>Goal:</strong> bring the enemy Bard to 0 Health. A Bard can only be attacked once all 4 of its heroes are eliminated. A seduced hero is not eliminated.</li>
        <li><strong>Each round:</strong> a coin flip picks who goes first. Both players draw a card, then each Bard plays one card.</li>
        <li><strong>Swap:</strong> once a turn, before playing, you can discard up to 2 cards and draw the same number. If you still can't play anything, end your turn.</li>
        <li><strong>Then the heroes fight on their own,</strong> in this order: Rogue, Fighter, Wizard, Cleric.</li>
        <li><strong>Damage</strong> is Attack minus the target's Armor.</li>
        <li><strong>Targets:</strong> each hero attacks its own match first. If that hero is gone, it moves down its list. Each hero's list is below.</li>
        <li><strong>No round limit:</strong> a match lasts until a Bard falls.</li>
        <li><strong>Cards on the same hero add up.</strong> Attack and Armor can't go below 0.</li>
        <li><strong>Empty deck:</strong> your discard pile is shuffled into a new one.</li>
      </ul>
      <ul className="monsters">
        {[...ROLES, 'bard' as const].map((id) => {
          const hero = HEROES[id];
          return (
            <li key={id}>
              <HeroSprite hero={id} />
              <div>
                <h3>{hero.name}</h3>
                <p className="muted">Health {hero.health}, {id === 'bard' ? '' : `Attack ${hero.attack}, `}Armor {hero.armor}, Initiative {hero.initiative}</p>
                <p><strong>{hero.ability.name}:</strong> {hero.ability.text}</p>
                {id !== 'bard' && <p><strong>Attacks in this order:</strong> {[...TARGET_ORDER[id], 'bard' as const].map((t) => HEROES[t].name).join(' → ')}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
