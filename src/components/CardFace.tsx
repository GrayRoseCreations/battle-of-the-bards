import type { Card } from '../data/cards';

export const duration = (card: Card) => (card.rounds === 0 ? 'Instant' : card.rounds === 1 ? 'This round' : `${card.rounds} rounds`);

export function CardFace({ card }: { card: Card }) {
  return (
    <>
      <strong>{card.name}</strong>
      <span className="card-text">{card.text}</span>
      <span className="card-foot">{card.target}<br />{duration(card)}</span>
    </>
  );
}
