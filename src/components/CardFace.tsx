import type { Card, CardId } from '../data/cards';

/** Pixel art that flips between two pictures. */
export const CardArt = ({ id }: { id: CardId }) => (
  <span className="sprite art" aria-hidden="true">
    {/* Keyed by card, so a redrawn card never shows the old picture while its own loads. */}
    <img key={`${id}-1`} src={`./cards/${id}-1.png`} alt="" className="pose-1" />
    <img key={`${id}-2`} src={`./cards/${id}-2.png`} alt="" className="pose-2" />
  </span>
);

export const duration = (card: Card) => (card.rounds === 0 ? 'Instant' : card.rounds === 1 ? 'This round' : `${card.rounds} rounds`);

export function CardFace({ card }: { card: Card }) {
  return (
    <>
      <strong>{card.name}</strong>
      <CardArt id={card.id} />
      <span className="card-text">{card.text}</span>
      <span className="card-foot">{card.target}<br />{duration(card)}</span>
    </>
  );
}
