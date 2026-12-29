import type { CardId } from '../data/cards';
import { act, type Action } from '../rules/match';
import type { Match, PlayerId, PlayerState, Random } from '../rules/state';

const HIDDEN: CardId = 'inspire';
/** Matches have no round limit, so only the newest lines are sent. */
const LOG_LINES = 200;
const hide = (cards: readonly CardId[]): CardId[] => cards.map(() => HIDDEN);

/**
 * The match as one player may see it. Decks, discard piles and the opponent's hand keep their size but not their cards.
 * Someone who is only watching gets both hands hidden.
 */
export function viewFor(match: Match, viewer: PlayerId | null): Match {
  const mask = (player: PlayerId): PlayerState => {
    const state = match.players[player];
    // Swapped cards are discarded in secret.
    return { ...state, deck: hide(state.deck), discard: hide(state.discard), hand: player === viewer ? state.hand : hide(state.hand) };
  };
  return { ...match, players: [mask(0), mask(1)], log: match.log.slice(-LOG_LINES) };
}

/** Applies a move that arrived from another device. Throws unless it is that player's turn and the move is legal. */
export function applyRemoteMove(match: Match, player: PlayerId, action: Action, random: Random): Match {
  if (match.turn !== player) throw new Error('It is not your turn');
  return act(match, action, random);
}
