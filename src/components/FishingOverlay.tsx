import { useEffect, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import type { ItemRarity } from '../types/game';
import { playCozyChime } from '../utils/sound';

const RARITY_BADGE_STYLES: Record<ItemRarity, string> = {
  Cozy: 'bg-[#E9F8F0] text-[#357D5D] border-[#C9EEDB]',
  Sweet: 'bg-[#FFF0F6] text-[#C24A7A] border-[#F7D1E2]',
  Rare: 'bg-[#FFF6DC] text-[#A26B18] border-[#F6DF9C]',
};

export function FishingOverlay() {
  const fishing = useGameStore((s) => s.fishing);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const startFishing = useGameStore((s) => s.startFishing);
  const setFishingPhase = useGameStore((s) => s.setFishingPhase);
  const reelFish = useGameStore((s) => s.reelFish);
  const cancelFishing = useGameStore((s) => s.cancelFishing);

  const [missedTip, setMissedTip] = useState<string | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  useEffect(() => {
    if (fishing.phase === 'idle') {
      setMissedTip(null);
      return;
    }

    if (fishing.phase === 'casting') {
      setMissedTip(null);
      const timer = window.setTimeout(() => {
        setFishingPhase('waiting');
      }, 700);
      return () => window.clearTimeout(timer);
    }

    if (fishing.phase === 'waiting') {
      const waitMs = 1600 + Math.floor(Math.random() * 1200);
      const timer = window.setTimeout(() => {
        setFishingPhase('biting');
      }, waitMs);
      return () => window.clearTimeout(timer);
    }

    if (fishing.phase === 'biting') {
      setMissedTip(null);
      playCozyChime(soundEnabledRef.current);
      const timer = window.setTimeout(() => {
        setMissedTip('The ripples settled — stay cozy for the next nibble!');
        setFishingPhase('waiting');
      }, 3200);
      return () => window.clearTimeout(timer);
    }

    if (fishing.phase === 'caught') {
      setMissedTip(null);
    }
  }, [fishing.phase, setFishingPhase]);

  if (fishing.phase === 'idle') return null;

  const handleReelIn = () => {
    reelFish();
    playCozyChime(soundEnabled);
  };

  const handleCastAgain = () => {
    setMissedTip(null);
    startFishing();
    playCozyChime(soundEnabled);
  };

  const caughtFish = fishing.lastCatch;

  return (
    <div
      role="region"
      aria-label="Pier Fishing"
      className="cozy-card animate-pop-in w-full max-w-[356px] overflow-hidden bg-gradient-to-b from-[#FFFDF9] to-[#FFF5F7] p-3.5"
    >
      {fishing.phase === 'caught' && caughtFish ? (
        <div className="flex flex-col items-center gap-2.5 text-center">
          <div className="flex w-full items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF0F6] px-2.5 py-0.5 font-display text-[11px] font-bold text-[#C24A7A]">
              <Sparkles className="h-3 w-3" />
              <span>Fresh Catch!</span>
            </span>
            <button
              type="button"
              onClick={cancelFishing}
              aria-label="Close fishing"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FFF0F5] text-[#8E6C80] transition hover:bg-[#FFE4EE] active:scale-95"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#E6F6FF] via-[#FFF6FA] to-[#FFF8E4] text-4xl shadow-sm">
            <span aria-hidden="true">{caughtFish.emoji}</span>
          </div>

          <div className="flex flex-col items-center gap-1">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <h3 className="font-display text-base font-bold text-[#4A3846]">
                {caughtFish.name}
              </h3>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                  RARITY_BADGE_STYLES[caughtFish.rarity]
                }`}
              >
                {caughtFish.rarity}
              </span>
            </div>
            <p className="max-w-[290px] text-[11.5px] leading-snug text-[#7E6978]">
              {caughtFish.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {caughtFish.starReward > 0 && (
              <span className="rounded-full bg-[#FFF6DC] px-2.5 py-0.5 font-display text-xs font-bold text-[#9E6A14]">
                +{caughtFish.starReward} ★ Stars
              </span>
            )}
            <span className="rounded-full bg-[#FFEAF3] px-2.5 py-0.5 font-display text-xs font-bold text-[#B84573]">
              +{caughtFish.pearlReward + (fishing.coopBonus ? 2 : 0)} 🦪 Pearls
            </span>
            {fishing.coopBonus && (
              <span className="rounded-full border border-[#F5CBE0] bg-[#FFF2F8] px-2.5 py-0.5 font-display text-[11px] font-bold text-[#D65A8A]">
                💞 Co-op Luck (+2 🦪)
              </span>
            )}
          </div>

          <div className="mt-0.5 grid w-full grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCastAgain}
              className="font-display rounded-full bg-[#D65A8A] px-3 py-2 text-xs font-bold text-white shadow-[0_6px_16px_rgba(214,90,138,0.3)] transition hover:bg-[#C64D7C] active:scale-95"
            >
              🎣 Cast Again
            </button>
            <button
              type="button"
              onClick={cancelFishing}
              className="font-display rounded-full border border-[#F0DCE5] bg-white px-3 py-2 text-xs font-bold text-[#6E5968] transition hover:bg-[#FFF5F8] active:scale-95"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E5F4FF] text-base shadow-2xs">
                🎣
              </span>
              <div className="min-w-0">
                <div className="font-display text-sm font-bold text-[#4A3846]">
                  {fishing.phase === 'casting'
                    ? 'Casting line...'
                    : fishing.phase === 'biting'
                      ? 'Ooh, a bite!'
                      : 'Watching the bobber...'}
                </div>
                <p className="truncate text-[11px] font-semibold text-[#7E6978]">
                  {fishing.phase === 'casting'
                    ? 'Tossing your pastel float into the cove'
                    : fishing.phase === 'biting'
                      ? 'Tap now before the fish swims away!'
                      : missedTip ?? 'Listen for the splash & chime'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={cancelFishing}
              aria-label="Stop fishing"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FFF0F5] text-[#8E6C80] transition hover:bg-[#FFE4EE] active:scale-95"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {fishing.phase === 'biting' ? (
            <button
              type="button"
              onClick={handleReelIn}
              className="font-display w-full animate-pulse rounded-full bg-[#D65A8A] py-2.5 text-sm font-extrabold text-white shadow-[0_8px_22px_rgba(214,90,138,0.44)] ring-4 ring-[#F9C6DB]/70 transition hover:bg-[#C64D7C] active:scale-95"
            >
              🎣 Reel In!
            </button>
          ) : (
            <div className="flex items-center justify-between rounded-2xl border border-[#F3E2EB] bg-white/85 px-3 py-2 text-[11.5px] font-semibold text-[#7E6978]">
              <span className="flex items-center gap-1.5">
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    fishing.phase === 'casting'
                      ? 'animate-ping bg-[#79BFEF]'
                      : 'animate-pulse bg-[#8ED9B8]'
                  }`}
                />
                <span>
                  {fishing.phase === 'casting'
                    ? 'Plop! Settling on the waves...'
                    : 'Bobbing gently on the lagoon...'}
                </span>
              </span>
              <span className="font-display text-[11px] font-bold text-[#9C7F91]">
                Wait...
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
