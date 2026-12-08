import React, { useState, useEffect } from 'react';
import { Card as CardType } from '../../types';
import { getBeginnerTip } from '../../utils/beginnerTip';
import { Card } from '../Card/Card';
import { CardsIcon } from '../Icons';
import { Eye, EyeOff, Lightbulb, Shield, Zap } from 'lucide-react';

const quickPlayKey = 'trucardo:quick-play';
const beginnerKey = 'trucardo:beginner';
const readPreference = (key: string) => {
  try { return localStorage.getItem(key) === '1'; }
  catch { return false; }
};

interface HandProps {
  cards: CardType[];
  playerName: string;
  isCurrentUser?: boolean;
  canPlay?: boolean;
  busy?: boolean;
  onPlay?: (card: CardType) => Promise<void>;
  tableMode?: boolean;
  tip?: () => ReturnType<typeof getBeginnerTip>;
}

export const Hand: React.FC<HandProps> = ({
  cards,
  playerName,
  isCurrentUser = true,
  canPlay = false, busy = false, onPlay, tableMode = false, tip,
}) => {
  const [revealed, setRevealed] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [quickPlay, setQuickPlay] = useState(() => readPreference(quickPlayKey));
  const [beginner, setBeginner] = useState(() => readPreference(beginnerKey));
  const advice = beginner && choosing && canPlay && !busy ? tip?.() : null;
  const [selected, setSelected] = useState<CardType | null>(null);
  const handKey = cards.map((card) => card.id).join(',');
  useEffect(() => { setRevealed(false); setChoosing(false); setSelected(null); }, [handKey, tableMode]);
  useEffect(() => { setSelected(null); }, [canPlay]);
  useEffect(() => {
    const hide = () => { setRevealed(false); setChoosing(false); setSelected(null); };
    window.addEventListener('blur', hide);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('blur', hide);
      document.removeEventListener('visibilitychange', hide);
    };
  }, []);

  const toggleQuickPlay = () => {
    const next = !quickPlay;
    setQuickPlay(next);
    setSelected(null);
    try { localStorage.setItem(quickPlayKey, next ? '1' : '0'); }
    catch { /* Preference remains usable for this hand. */ }
  };
  const toggleBeginner = () => {
    const next = !beginner;
    setBeginner(next);
    try { localStorage.setItem(beginnerKey, next ? '1' : '0'); }
    catch { /* The preference still works without storage. */ }
  };
  const play = async (card: CardType) => {
    if (!onPlay || !canPlay || busy) return;
    setChoosing(false);
    setRevealed(false);
    setSelected(null);
    await onPlay(card);
  };

  // Handlers for hold-to-reveal (touch & mouse)
  const startReveal = (e: React.SyntheticEvent) => {
    e.preventDefault();
    setRevealed(true);
  };

  const endReveal = () => {
    setRevealed(false);
  };

  return (
    <div className={`player-hand flex flex-col items-center w-full max-w-md mx-auto ${tableMode ? 'player-hand-table-mode' : ''}`}>
      {/* Hand header / privacy alert */}
      <div className="flex items-center justify-between w-full px-4 mb-3">
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${canPlay ? "bg-amber-300 motion-safe:animate-pulse" : "bg-emerald-500/60"}`} />
          <h2 className="text-lg font-bold text-amber-100 tracking-wide">
            {onPlay ? (canPlay ? 'Tu turno' : 'Tus cartas') : playerName}
          </h2>
        </div>
        <div className="flex items-center gap-1.5 text-xs bg-black/40 px-3 py-1 rounded-full text-amber-200/80 border border-amber-500/20 backdrop-blur-sm">
          <Shield className="w-3.5 h-3.5 text-amber-400" />
          <span>Solo vos las ves</span>
        </div>
      </div>

      {/* Cards Display */}
      <div className="flex justify-center items-center gap-2.5 sm:gap-4 py-4 w-full">
        {cards.length === 0 ? (
          <div className="h-44 flex flex-col items-center justify-center text-stone-400 border border-dashed border-stone-600/50 rounded-2xl w-full p-6 text-center">
            <CardsIcon className="w-9 h-9 mb-3 text-amber-200/60" />
            <p className="text-sm">{onPlay ? 'Ya tiraste tus cartas de esta mano.' : 'Esperando que el repartidor entregue las cartas...'}</p>
          </div>
        ) : (
          cards.map((card, idx) => (
            <div
              key={card.id || idx}
              className="transition-transform duration-200"
              style={{
                transform: revealed
                  ? `translateY(${idx === 1 ? '-6px' : '0px'}) rotate(${(idx - 1) * 3}deg)`
                  : `rotate(${(idx - 1) * 2}deg)`,
              }}
            >
              {choosing && canPlay ? <button type="button" disabled={busy} onClick={() => quickPlay ? void play(card) : setSelected(card)}
                aria-label={`${quickPlay ? 'Tirar' : 'Elegir'} ${card.value} de ${card.suit}`} aria-pressed={quickPlay ? undefined : selected?.id === card.id}
                aria-describedby={advice?.cardId === card.id ? 'beginner-tip' : undefined}
                className={`rounded-xl transition-transform hover:-translate-y-2 focus-visible:outline focus-visible:outline-amber-300 ${selected?.id === card.id ? 'ring-4 ring-amber-400 -translate-y-2' : advice?.cardId === card.id ? 'outline outline-2 outline-offset-2 outline-emerald-300' : ''}`}>
                <Card card={card} />
              </button> : <Card card={card} faceDown={!revealed && !choosing} />}
            </div>
          ))
        )}
      </div>

      {/* Privacy Hold-to-Reveal trigger */}
      {cards.length > 0 && isCurrentUser && !choosing && !tableMode && !canPlay && (
        <div className="w-full px-4 mt-2">
          <button
            type="button"
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              startReveal(e);
            }}
            onPointerUp={endReveal}
            onPointerLeave={endReveal}
            onPointerCancel={endReveal}
            onLostPointerCapture={endReveal}
            onBlur={endReveal}
            onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') startReveal(e); }}
            onKeyUp={endReveal}
            style={{ touchAction: 'none' }}
            className={`w-full py-3.5 px-6 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all duration-150 shadow-lg active:scale-95 select-none ${
              revealed
                ? 'bg-amber-500 text-stone-950 shadow-amber-500/30'
                : 'bg-emerald-800/80 hover:bg-emerald-700/80 text-amber-100 border border-emerald-500/30'
            }`}
          >
            {revealed ? (
              <>
                <EyeOff className="w-5 h-5 animate-pulse text-stone-900" />
                <span className="text-base tracking-wide font-black">SOLTÁ PARA OCULTAR</span>
              </>
            ) : (
              <>
                <Eye className="w-5 h-5 text-amber-300" />
                <span className="text-base tracking-wide">MANTENÉ APRETADO PARA MIRAR</span>
              </>
            )}
          </button>
          <p className="text-center text-[11px] text-stone-400 mt-2">
            Las cartas se ocultan al soltar o cambiar de pestaña.
          </p>
        </div>
      )}
      {advice && <p id="beginner-tip" role="status" className="mx-4 flex gap-2 rounded-xl border border-emerald-300/25 bg-emerald-950/80 px-3 py-2 text-sm text-emerald-50">
        <Lightbulb aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-200" />
        <span><strong>Pista: </strong>{advice.message}</span>
      </p>}
      {cards.length > 0 && onPlay && (choosing || canPlay || tableMode || busy) && <div className="w-full px-4 mt-3 space-y-2">
        {!choosing ? <button type="button" disabled={busy} onClick={() => { setChoosing(true); setRevealed(false); }}
          className={`w-full min-h-12 px-3 rounded-xl font-bold disabled:opacity-60 ${canPlay ? 'bg-amber-500 text-stone-950 hover:bg-amber-400' : 'border border-emerald-500/30 bg-emerald-950/60 text-amber-100'}`}>
          {busy ? 'Tirando…' : 'Ver mis cartas'}
        </button> : <>
          <p className="text-center text-sm text-amber-100">{!canPlay ? 'Podés mirar tus cartas mientras esperás.' : quickPlay ? 'Tocá una carta para tirarla.' : 'Elegí una carta y tocá «Tirar carta».'}</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => { setChoosing(false); setSelected(null); }}
              className="flex-1 min-h-11 rounded-xl border border-stone-600 hover:bg-stone-800">Ocultar cartas</button>
            {!quickPlay && canPlay && <button type="button" disabled={!selected || busy}
              onClick={() => { if (selected) void play(selected); }}
              className="flex-1 min-h-11 rounded-xl bg-amber-500 text-stone-950 font-bold hover:bg-amber-400 disabled:opacity-40">Tirar carta</button>}
          </div>
          <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 text-sm text-amber-100">
            <Zap aria-hidden="true" className="h-4 w-4" />
            <input type="checkbox" checked={quickPlay} onChange={toggleQuickPlay} disabled={busy} className="h-5 w-5 accent-amber-500" />
            Tirar con un toque
          </label>
        </>}
      </div>}
      {onPlay && tip && cards.length > 0 && <label className="mt-1 flex min-h-11 cursor-pointer items-center justify-center gap-2 text-xs text-stone-200">
        <input type="checkbox" checked={beginner} onChange={toggleBeginner} className="h-4 w-4 accent-emerald-400" />
        Modo principiante
      </label>}
    </div>
  );
};
