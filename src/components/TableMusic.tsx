import { useEffect, useRef, useState } from 'react';
import { Music2, VolumeX } from 'lucide-react';

export function TableMusic() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const attempt = useRef(0);
  const [status, setStatus] = useState<'off' | 'loading' | 'playing'>('off');
  const [error, setError] = useState(false);

  useEffect(() => {
    const player = audioRef.current;
    const stopWhenHidden = () => {
      if (!document.hidden || !player) return;
      attempt.current += 1;
      player.pause();
      setStatus('off');
    };
    document.addEventListener('visibilitychange', stopWhenHidden);
    return () => {
      attempt.current += 1;
      player?.pause();
      document.removeEventListener('visibilitychange', stopWhenHidden);
    };
  }, []);

  const toggle = async () => {
    const player = audioRef.current;
    if (!player) return;
    const thisAttempt = ++attempt.current;
    if (status !== 'off') {
      player.pause();
      setStatus('off');
      return;
    }
    setError(false);
    setStatus('loading');
    if (!player.getAttribute('src')) {
      player.src = '/audio/milonga-del-reparto.mp3';
    } else if (player.error) {
      player.load();
    }
    try {
      await player.play();
      if (attempt.current === thisAttempt) setStatus('playing');
    } catch {
      if (attempt.current !== thisAttempt) return;
      setStatus('off');
      setError(true);
    }
  };

  return <div className="relative shrink-0">
    <audio ref={audioRef} loop preload="none" />
    <button
      type="button"
      aria-label="Música de mesa"
      aria-pressed={status !== 'off'}
      title={status !== 'off' ? 'Silenciar la música' : 'Activar la milonga'}
      onClick={() => void toggle()}
      className={`grid min-h-11 min-w-11 place-items-center rounded-xl border focus-visible:outline focus-visible:outline-amber-300 ${status !== 'off' ? 'border-amber-400/50 bg-amber-500/20 text-amber-200' : 'border-stone-600 bg-black/30 text-stone-300 hover:text-amber-100'}`}
    >
      {status !== 'off' ? <Music2 aria-hidden="true" className="h-4 w-4" /> : <VolumeX aria-hidden="true" className="h-4 w-4" />}
    </button>
    {error && <span role="status" className="absolute right-0 top-full z-10 mt-1 w-40 rounded-lg border border-stone-700 bg-stone-950 p-2 text-xs text-amber-100 shadow-lg">No se pudo cargar la música. Tocá de nuevo para reintentar.</span>}
  </div>;
}
