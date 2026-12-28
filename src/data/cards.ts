export type CardId =
  | 'inspire' | 'encourage' | 'insult' | 'distract' | 'haste' | 'reprise' | 'encore' | 'seduce'
  | 'soothing-melody' | 'counter-song' | 'lullaby' | 'crescendo' | 'mockery';

export interface Card {
  id: CardId; name: string; count: number;
  kind: 'buff' | 'debuff' | 'heal' | 'control';
  target: string; text: string;
  /** Rounds it lasts, counting the round it is played. 0 is instant. */
  rounds: number;
  attack?: number; armor?: number;
}

export const CARDS: readonly Card[] = [
  { id: 'inspire', name: 'Inspire', count: 5, kind: 'buff', target: '1 ally hero', text: '+3 Attack', rounds: 2, attack: 3 },
  { id: 'encourage', name: 'Encourage', count: 5, kind: 'buff', target: '1 ally hero', text: '+3 Armor', rounds: 2, armor: 3 },
  { id: 'insult', name: 'Insult', count: 5, kind: 'debuff', target: '1 enemy hero', text: '-3 Armor', rounds: 2, armor: -3 },
  { id: 'distract', name: 'Distract', count: 5, kind: 'debuff', target: '1 enemy hero', text: '-3 Attack', rounds: 3, attack: -3 },
  { id: 'haste', name: 'Haste', count: 3, kind: 'buff', target: '1 ally hero', text: 'Acts twice', rounds: 1 },
  { id: 'reprise', name: 'Reprise', count: 2, kind: 'heal', target: '1 fallen ally hero', text: 'Returns with 2 Health', rounds: 0 },
  { id: 'encore', name: 'Encore', count: 1, kind: 'heal', target: 'All fallen ally heroes', text: 'All return with 2 Health. Only when 2 or more heroes behind', rounds: 0 },
  { id: 'seduce', name: 'Seduce', count: 1, kind: 'control', target: '1 enemy hero', text: 'Fights for you, if your own of that type has fallen. Not on the last enemy hero', rounds: 3 },
  { id: 'soothing-melody', name: 'Soothing Melody', count: 4, kind: 'heal', target: '1 ally hero or your Bard', text: 'Heals 2 Health', rounds: 0 },
  { id: 'counter-song', name: 'Counter-Song', count: 3, kind: 'control', target: 'Any 1 hero', text: 'Removes all buffs and debuffs, and ends Seduce', rounds: 0 },
  { id: 'lullaby', name: 'Lullaby', count: 2, kind: 'debuff', target: '1 enemy hero', text: 'Skips its next action. Its ability is off this round', rounds: 1 },
  { id: 'crescendo', name: 'Crescendo', count: 2, kind: 'buff', target: 'All ally heroes', text: '+1 Attack and +1 Armor', rounds: 2, attack: 1, armor: 1 },
  { id: 'mockery', name: 'Mockery', count: 2, kind: 'debuff', target: '1 enemy hero', text: '-1 Attack and -1 Armor', rounds: 2, attack: -1, armor: -1 }
];

const BY_ID = new Map(CARDS.map((card) => [card.id, card]));
export const getCard = (id: CardId): Card => BY_ID.get(id)!;
