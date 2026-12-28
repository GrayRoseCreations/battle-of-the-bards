import type { HeroId } from '../data/heroes';

/** Pixel art that flips between two poses. */
export function HeroSprite({ hero, flip = false, inverted = false }: { hero: HeroId; flip?: boolean; inverted?: boolean }) {
  return (
    <span className={`sprite${flip ? ' flip' : ''}${inverted ? ' inverted' : ''}`} aria-hidden="true">
      <img src={`./heroes/${hero}-1.png`} alt="" className="pose-1" />
      <img src={`./heroes/${hero}-2.png`} alt="" className="pose-2" />
    </span>
  );
}
