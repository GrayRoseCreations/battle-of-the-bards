import { getCard, type CardId } from '../data/cards';
import { HEROES, ROLES, type HeroId, type Role } from '../data/heroes';
import { fighting, other, team, type Match, type PlayerId, type UnitRef } from './state';

/** Legal targets for a card. A card that hits a whole team has one entry: null. Empty means unplayable. */
export function targetsFor(match: Match, player: PlayerId, card: CardId): (UnitRef | null)[] {
  const mine = team(match, player);
  const theirs = team(match, other(player));
  const refs = (list: typeof mine): UnitRef[] => list.map(({ owner, hero }) => ({ owner, hero }));
  switch (card) {
    case 'inspire': case 'encourage': case 'haste': return refs(mine);
    case 'insult': case 'distract': case 'lullaby': case 'mockery': return refs(theirs);
    case 'crescendo': return mine.length ? [null] : [];
    case 'counter-song': return refs([...mine, ...theirs].filter((f) => f.unit.effects.length > 0 || f.unit.seduced > 0));
    case 'soothing-melody': {
      const hurt = refs(mine.filter((f) => f.unit.health < HEROES[f.hero].health));
      return match.players[player].bard < HEROES.bard.health ? [...hurt, { owner: player, hero: 'bard' }] : hurt;
    }
    case 'reprise': return fallen(match, player).map((hero) => ({ owner: player, hero }));
    case 'encore': return fallen(match, player).length && theirs.length - mine.length >= 2 ? [null] : [];
    // The enemy's last living hero can't be seduced.
    case 'seduce': return theirs.filter((f) => f.owner === other(player)).length < 2 ? [] : fallen(match, player)
      .filter((role) => fighting(match, other(player), role)?.owner === other(player))
      .map((hero) => ({ owner: other(player), hero }));
  }
}

/** Fallen heroes who can come back. A seduced enemy holding the place keeps it until it leaves. */
export const fallen = (match: Match, player: PlayerId): Role[] =>
  ROLES.filter((role) => match.players[player].units[role].health <= 0 && !fighting(match, player, role));

export interface Play { card: CardId; target: UnitRef | null }

export function legalPlays(match: Match, player: PlayerId): Play[] {
  return [...new Set(match.players[player].hand)].flatMap((card) => targetsFor(match, player, card).map((target) => ({ card, target })));
}

export const sameRef = (a: UnitRef | null | undefined, b: UnitRef | null | undefined) => a?.owner === b?.owner && a?.hero === b?.hero;

/** Changes the board. The play must already be known to be legal. Returns Health restored. */
export function applyCard(match: Match, player: PlayerId, { card, target }: Play): number {
  const info = getCard(card);
  const revive = (role: Role) => {
    match.players[player].units[role] = { health: Math.min(2, HEROES[role].health), effects: [], seduced: 0 };
  };
  if (card === 'encore') { fallen(match, player).forEach(revive); return 0; }
  if (card === 'crescendo') { team(match, player).forEach((f) => f.unit.effects.push({ card, left: info.rounds })); return 0; }
  if (target!.hero === 'bard') return healUnit(match, target!, 2);
  const unit = match.players[target!.owner].units[target!.hero];
  switch (card) {
    case 'reprise': revive(target!.hero); return 2;
    case 'seduce': unit.seduced = info.rounds; return 0;
    case 'counter-song': unit.effects = []; unit.seduced = 0; return 0;
    case 'soothing-melody': return healUnit(match, target!, 2);
    default: unit.effects.push({ card, left: info.rounds }); return 0;
  }
}

export function healUnit(match: Match, ref: UnitRef, amount: number): number {
  const player = match.players[ref.owner];
  const now = ref.hero === 'bard' ? player.bard : player.units[ref.hero].health;
  const healed = Math.min(amount, HEROES[ref.hero as HeroId].health - now);
  if (ref.hero === 'bard') player.bard += healed;
  else player.units[ref.hero].health += healed;
  return healed;
}
