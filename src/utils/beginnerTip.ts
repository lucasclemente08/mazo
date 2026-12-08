import type { Card, Room } from '../types';
import { cardRank, side } from './truco';

interface BeginnerTip {
  cardId: Card['id'];
  message: string;
}

// Uses only the player's own cards and cards that are already on the table.
export function getBeginnerTip(
  hand: readonly Card[],
  room: Pick<Room, 'maxPlayers' | 'dealerPosition' | 'play'>,
  position: number,
): BeginnerTip | null {
  const { play } = room;
  if (!play || play.winner !== null || play.turn !== position || hand.length === 0) return null;

  const sorted = [...hand].sort((a, b) => cardRank(a) - cardRank(b));
  const low = sorted[0];
  const high = sorted[sorted.length - 1];
  const recommend = (card: Card, reason: string) => ({
    cardId: card.id, message: `${card.value} de ${card.suit}: ${reason}`,
  });
  if (sorted.length === 1) return recommend(low, 'es la única carta que te queda.');

  const team = side(position, room);
  const table = play.cards.filter(card => card.trick === play.trick);
  if (table.length === 0) {
    const mid = sorted[1];
    if (play.trick === 0 && sorted.length === 3 && cardRank(low) < cardRank(mid) && cardRank(mid) < cardRank(high)) {
      return recommend(mid, 'probá con una intermedia para disputar la primera sin gastar la más fuerte.');
    }
    return play.trick === 0
      ? recommend(low, 'podés abrir con la más baja y guardar fuerza para después.')
      : recommend(high, 'si querés tomar la iniciativa, podés abrir con la más fuerte que te queda.');
  }

  const rankOnTable = Math.max(...table.map(played => cardRank(played.card)));
  const leaders = table.filter(played => cardRank(played.card) === rankOnTable);
  const teamAhead = leaders.every(played => side(played.position, room) === team);
  if (teamAhead) return recommend(low, 'tu lado va arriba en esta vuelta. Podés guardar una carta fuerte.');

  const lastToPlay = table.length === room.maxPlayers - 1;
  const equal = sorted.find(card => cardRank(card) === rankOnTable);
  if (equal && lastToPlay && play.trick === 1 && play.results[0]?.winner === team) {
    return recommend(equal, 'empatás esta vuelta y ganás la mano porque ya ganaste la primera.');
  }
  const beat = sorted.find(card => cardRank(card) > rankOnTable);
  if (beat) {
    return recommend(beat, lastToPlay
      ? 'es la más baja con la que ganás esta vuelta.'
      : 'es la más baja con la que pasás al frente. Todavía quedan cartas por jugar.');
  }
  if (equal) return recommend(equal, lastToPlay ? 'no podés superar la carta de la mesa, pero sí empatar.' : 'no podés superar lo que hay en mesa; con esta empatás por ahora.');
  return recommend(low, 'ninguna supera lo que hay en la mesa. Podés gastar la más baja.');
}
