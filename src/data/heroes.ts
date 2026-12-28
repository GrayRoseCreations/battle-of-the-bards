export type Role = 'rogue' | 'fighter' | 'wizard' | 'cleric';
export type HeroId = Role | 'bard';

export interface Hero {
  name: string; health: number; attack: number; armor: number; initiative: number;
  ability: { name: string; text: string };
}

export const HEROES: Readonly<Record<HeroId, Hero>> = {
  bard: {
    name: 'Bard', health: 2, attack: 0, armor: 6, initiative: 5,
    ability: { name: 'Play a card', text: 'This is you. Your Bard never attacks. If it reaches 0 Health, you lose.' }
  },
  rogue: {
    name: 'Rogue', health: 6, attack: 8, armor: 6, initiative: 4,
    ability: { name: 'Evade', text: 'Dodges the first attack against it each round.' }
  },
  fighter: {
    name: 'Fighter', health: 10, attack: 10, armor: 8, initiative: 3,
    ability: { name: 'Guard', text: 'Takes 2 less damage from every attack.' }
  },
  wizard: {
    name: 'Wizard', health: 4, attack: 10, armor: 4, initiative: 2,
    ability: { name: 'Arcane Shield', text: 'Once a round, absorbs up to 4 damage for the first ally to take damage.' }
  },
  cleric: {
    name: 'Cleric', health: 8, attack: 8, armor: 6, initiative: 1,
    ability: { name: 'Healing Prayer', text: 'After acting, heals the most injured living ally for 2 Health, once a round.' }
  }
};

/** In the order they act. */
export const ROLES: readonly Role[] = ['rogue', 'fighter', 'wizard', 'cleric'];

/** Who each hero attacks first. The Bard can only be attacked once all of them are eliminated. */
export const TARGET_ORDER: Readonly<Record<Role, readonly Role[]>> = {
  fighter: ['fighter', 'wizard', 'cleric', 'rogue'],
  rogue: ['rogue', 'fighter', 'wizard', 'cleric'],
  wizard: ['wizard', 'fighter', 'cleric', 'rogue'],
  cleric: ['cleric', 'fighter', 'rogue', 'wizard']
};
