import React, { useEffect, useRef, useState } from 'react';
import { Lightbulb, Play, RotateCcw } from 'lucide-react';
import { SuitIcon } from './Card/Card';
import { getBeginnerTip } from '../utils/beginnerTip';
import { advancePlay, cardRank, initialPlay } from '../utils/truco';
import type { Card, PlayState, Room } from '../types';

const PLAYER = 1;
const OPPONENT = 0;
const room: Room = {
  id: 'practice', code: 'DEMO', hostPlayerId: 'vos', status: 'playing',
  maxPlayers: 2, dealerPosition: OPPONENT, roundNumber: 1, gameType: 'truco',
};
const makeCard = (value: Card['value'], suit: Card['suit']): Card => ({
  id: `${value}-${suit}`, value, suit,
});
const deals: [Card[], Card[]][] = [
  [[makeCard(5, 'copa'), makeCard(3, 'oro'), makeCard(1, 'espada')], [makeCard(4, 'basto'), makeCard(7, 'oro'), makeCard(12, 'espada')]],
  [[makeCard(6, 'basto'), makeCard(2, 'copa'), makeCard(7, 'espada')], [makeCard(3, 'basto'), makeCard(1, 'basto'), makeCard(4, 'oro')]],
  [[makeCard(7, 'copa'), makeCard(3, 'espada'), makeCard(1, 'basto')], [makeCard(6, 'copa'), makeCard(3, 'copa'), makeCard(11, 'oro')]],
];

interface PracticeState { hand: Card[]; opponent: Card[]; play: PlayState; deal: number }
export function startPractice(deal = 0): PracticeState {
  const [hand, opponent] = deals[deal % deals.length];
  return { hand: [...hand], opponent: [...opponent], play: initialPlay(room), deal };
}
export function playPracticeCard(state: PracticeState, cardId: string): PracticeState {
  const card = state.hand.find(item => item.id === cardId);
  if (!card || state.play.turn !== PLAYER || state.play.winner !== null) return state;
  const hand = state.hand.filter(item => item.id !== cardId);
  let play = advancePlay(room, state.play, { card, playerId: 'vos', position: PLAYER, trick: state.play.trick });
  let opponent = state.opponent;
  // The local opponent acts only from its own hand and the current public trick.
  // It can reply, then immediately lead once more if it wins that trick.
  while (play.turn === OPPONENT && play.winner === null && opponent.length > 0) {
    const shown = play.cards.find(item => item.trick === play.trick && item.position === PLAYER);
    const ranked = [...opponent].sort((a, b) => cardRank(a) - cardRank(b));
    const rankToBeat = shown ? cardRank(shown.card) : null;
    const response = (rankToBeat === null ? undefined : (ranked.find(item => cardRank(item) > rankToBeat) ?? ranked.find(item => cardRank(item) === rankToBeat))) ?? ranked[0];
    opponent = opponent.filter(item => item.id !== response.id);
    play = advancePlay(room, play, { card: response, playerId: 'mesa', position: OPPONENT, trick: play.trick });
  }
  return { hand, opponent, play, deal: state.deal };
}

function MiniCard({ card, small = false }: { card?: Card; small?: boolean }) {
  const size = small ? 'h-12 w-9 rounded-[5px] text-xs' : 'h-[76px] w-[50px] rounded-lg text-sm sm:h-[94px] sm:w-[62px]';
  if (!card) return <div aria-hidden="true" className={`grid place-items-center border border-[#b08a50] bg-[#261b15] p-1 text-[#e0b76c] shadow-lg ${size}`}>
    <div className="grid h-full w-full place-items-center rounded border border-[#b08a50]/65 font-serif text-xl">T</div>
  </div>;
  return <div aria-hidden="true" className={`relative flex items-center justify-center border border-[#bfa572] bg-[#f1dfb0] font-serif shadow-lg ${size} ${card.suit === 'oro' || card.suit === 'copa' ? 'text-[#92382c]' : 'text-[#214735]'}`}>
    <b className="absolute left-1 top-0.5 leading-none">{card.value}</b>
    <SuitIcon suit={card.suit} className={small ? 'h-[21px] w-4' : 'h-[35px] w-7 sm:h-10 sm:w-8'} />
    <b className="absolute bottom-0.5 right-1 rotate-180 leading-none">{card.value}</b>
  </div>;
}
const cardLabel = (card: Card) => `${card.value} de ${card.suit}`;
const outcome = (winner: number | null) => winner === PLAYER ? 'Ganaste la mano' : winner === OPPONENT ? 'La mesa ganó la mano' : '';

export default function PracticeHand() {
  const [game, setGame] = useState<PracticeState | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const version = game?.play.version;
  const deal = game?.deal;
  useEffect(() => { if (version !== undefined) statusRef.current?.focus(); }, [version, deal]);
  const begin = () => { setSelected(null); setGame(startPractice(game ? game.deal + 1 : 0)); };
  const submit = () => {
    if (!selected) return;
    setGame(current => current ? playPracticeCard(current, selected) : current);
    setSelected(null);
  };
  const finished = game !== null && game.play.winner !== null;
  const latest = game && game.play.results[game.play.results.length - 1];
  const viewTrick = game ? (finished ? game.play.results.length - 1 : game.play.trick) : 0;
  const shown = game?.play.cards.filter(item => item.trick === viewTrick) ?? [];
  const tip = game && !finished ? getBeginnerTip(game.hand, { ...room, play: game.play }, PLAYER) : null;
  const playerWins = game?.play.results.filter(result => result.winner === PLAYER).length ?? 0;
  const opponentWins = game?.play.results.filter(result => result.winner === OPPONENT).length ?? 0;
  const status = !game ? '' : finished ? outcome(game.play.winner) :
    latest ? `${latest.winner === null ? 'Parda en la última vuelta' : latest.winner === PLAYER ? 'Ganaste la última vuelta' : 'La mesa ganó la última vuelta'}. Tu turno.` : 'Sos mano. Tu turno.';

  return <section aria-label="Mano de prueba" className="relative isolate min-w-0 overflow-hidden rounded-[24px] border border-[#b99756]/40 bg-[#101c12] p-4 text-[#f8eac6] shadow-xl sm:p-5">
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_38%,#30452a_0%,#182819_58%,#101c12_100%)]" />
    <div className="flex items-center justify-between gap-2 border-b border-[#d7b774]/20 pb-3">
      <span className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#efd899]">Mano de prueba</span>
      <span className="rounded-full border border-[#d7b774]/35 px-2 py-1 text-[10px] font-semibold text-[#eddaa7]">Vos vs. la mesa</span>
    </div>

    {!game ? <>
      <div aria-hidden="true" className="relative grid h-[137px] place-items-center sm:h-[156px]">
        <div className="absolute left-[10%] right-[10%] top-[12%] h-[78%] rounded-[50%] border border-[#cfad6c]/25 bg-[#1a3824]/60 shadow-inner" />
        <div className="relative mt-2 flex items-center justify-center drop-shadow-lg">
          <div className="translate-x-2 rotate-[-17deg]"><MiniCard card={deals[0][0][0]} /></div>
          <div className="z-[2] -translate-y-2 rotate-[-2deg]"><MiniCard card={deals[0][0][1]} /></div>
          <div className="z-[1] -translate-x-2 rotate-[14deg]"><MiniCard card={deals[0][0][2]} /></div>
        </div>
      </div>
      <p className="mb-1 text-center font-serif text-[23px] font-bold leading-tight text-[#fff1ca]">Una mano, sin presión.</p>
      <p className="mx-auto max-w-[31ch] text-center text-xs leading-relaxed text-[#e2d7b7] sm:text-sm">Tirá tus cartas contra la mesa. Tenés una pista para elegir.</p>
      <button type="button" onClick={begin} className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#dfb66a] bg-[#e8c675] px-3 py-2 text-sm font-extrabold text-[#1d1c10] hover:bg-[#f5d688] focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-[#ffe6a4]">
        <Play aria-hidden="true" size={15} /> Jugar mano de prueba
      </button>
    </> : <>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] font-semibold text-[#e2d7b7]">
        <span>Vuelta {viewTrick + 1} de 3</span>
        <span>Vueltas ganadas: Vos {playerWins} · Mesa {opponentWins}</span>
      </div>
      <div className="mt-2 flex min-h-[74px] items-center justify-center gap-3 rounded-[14px] border border-[#d7b774]/25 bg-black/20 px-2 py-2 text-center">
        {shown.length ? shown.map(item => <div key={item.card.id} className="flex items-center gap-1.5 text-[11px]">
          <MiniCard card={item.card} small /><span className="text-left"><strong>{item.position === PLAYER ? 'Vos' : 'Mesa'}</strong><br />{cardLabel(item.card)}</span>
        </div>) : <span className="text-xs text-[#e2d7b7]">{latest ? 'Todavía no hay cartas en esta vuelta.' : 'La mesa está vacía.'}</span>}
      </div>
      <p ref={statusRef} tabIndex={-1} role="status" className="mt-2 text-center text-xs font-bold text-[#fff1ca] sm:text-sm">{status}</p>
      {!finished ? <>
        <div role="group" aria-label="Tus cartas" className="my-3 flex flex-wrap justify-center gap-2">
          {game.hand.map(card => <button type="button" aria-label={cardLabel(card)} aria-pressed={selected === card.id} key={card.id} onClick={() => setSelected(card.id)} className="rounded-lg outline-offset-2 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-[#f4d583] aria-[pressed=true]:outline aria-[pressed=true]:outline-2 aria-[pressed=true]:outline-[#f4d583] motion-safe:transition-transform">
            <MiniCard card={card} />
          </button>)}
        </div>
        {tip && <p className="flex items-start gap-2 rounded-lg border border-[#bfd3a2]/25 bg-[#1e3826] px-2.5 py-2 text-[11px] leading-relaxed text-[#e4efd0] sm:text-xs">
          <Lightbulb aria-hidden="true" size={15} className="mt-0.5 shrink-0 text-[#e9c77c]" />
          <span><strong>Pista: </strong>{tip.message}</span>
        </p>}
        <button type="button" disabled={!selected} onClick={submit} className="mt-3 min-h-11 w-full rounded-xl bg-[#e8c675] px-3 text-sm font-extrabold text-[#1d1c10] hover:bg-[#f5d688] focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-[#ffe6a4] disabled:bg-[#343629] disabled:text-[#e2d7b7]">
          {selected ? 'Tirar carta' : 'Elegí una carta'}
        </button>
      </> : <>
        <p className="mt-3 text-center text-xs text-[#e2d7b7]">Fin de la mano. En una partida también podés cantar truco o envido.</p>
        <button type="button" onClick={begin} className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#dfb66a] bg-[#e8c675] px-3 text-sm font-extrabold text-[#1d1c10] hover:bg-[#f5d688] focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-[#ffe6a4]"><RotateCcw aria-hidden="true" size={15} /> Jugar otra mano</button>
      </>}
    </>}
    <p className="mt-3 text-center text-[10px] font-medium text-[#d0c6a8]">Sin cuenta · Sin salas · Solo una mano</p>
  </section>;
}
