import { Check, Compass, Sparkles, X } from 'lucide-react';
import { MYSTERY_BIOMES } from '../data/mysteryIslandGen';
import { getLocalDateKey } from '../data/worldCatalog';
import { useGameStore } from '../store/useGameStore';
import { playCozyChime } from '../utils/sound';

const REROLL_COST_STARS = 25;

export function MysteryBoatModal() {
  const mysteryModalOpen = useGameStore((s) => s.mysteryModalOpen);
  const sceneLocation = useGameStore((s) => s.sceneLocation);
  const worldState = useGameStore((s) => s.worldState);
  const stars = useGameStore((s) => s.stars);
  const soundEnabled = useGameStore((s) => s.soundEnabled);

  const setMysteryModalOpen = useGameStore((s) => s.setMysteryModalOpen);
  const sailToMysteryIsland = useGameStore((s) => s.sailToMysteryIsland);
  const returnHomeFromMystery = useGameStore((s) => s.returnHomeFromMystery);

  if (!mysteryModalOpen) return null;

  const mysteryIsland = worldState.mysteryIsland;
  const biome =
    MYSTERY_BIOMES[mysteryIsland.biome] ?? MYSTERY_BIOMES['berry-atoll'];

  const todayKey = getLocalDateKey();
  const isFreeToday =
    mysteryIsland.voyagesDate !== todayKey || !mysteryIsland.freeVoyageUsed;
  const canAffordReroll = isFreeToday || stars >= REROLL_COST_STARS;
  const rerollCostLabel = isFreeToday ? 'Free Today!' : `${REROLL_COST_STARS} ★`;
  const foragedCount = mysteryIsland.foragedIndices.length;
  const onMystery = sceneLocation === 'mystery';

  const handleSailCurrent = () => {
    const ok = sailToMysteryIsland(false);
    if (ok) {
      playCozyChime(soundEnabled);
    }
  };

  const handleSailReroll = () => {
    const ok = sailToMysteryIsland(true);
    if (ok) {
      playCozyChime(soundEnabled);
    }
  };

  const handleReturnHome = () => {
    returnHomeFromMystery();
    playCozyChime(soundEnabled);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#4A3846]/25 p-4 backdrop-blur-[3px]"
      onClick={() => setMysteryModalOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mystery Island Voyages"
        className="cozy-card animate-pop-in flex max-h-[84dvh] w-full max-w-[356px] flex-col overflow-hidden bg-gradient-to-b from-[#FFFDF9] to-[#FFF5F7] p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 pb-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E5F4FF] text-[#3B82B8] shadow-2xs">
              <Compass className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display truncate text-base font-bold text-[#4A3846]">
                Mystery Island Voyages
              </h2>
              <div className="flex items-center gap-2 text-[11px] font-bold text-[#7E6978]">
                <span className="text-[#9E6A14]">★ {stars}</span>
                {mysteryIsland.totalVoyages > 0 && (
                  <span className="text-[#5C89AD]">
                    ⛵ {mysteryIsland.totalVoyages}{' '}
                    {mysteryIsland.totalVoyages === 1 ? 'voyage' : 'voyages'}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMysteryModalOpen(false)}
            aria-label="Close mystery island voyages"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFF0F5] text-[#8E6C80] transition hover:bg-[#FFE4EE] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="cozy-scroll flex min-h-0 flex-1 flex-col gap-3 pr-0.5">
          {/* Current Mystery Island Card */}
          <div
            className="rounded-2xl border-2 border-white/90 p-3.5 shadow-[0_6px_18px_rgba(132,82,108,0.1)]"
            style={{
              background: `linear-gradient(155deg, ${biome.palette.skyTop}55 0%, #FFFDF9 55%, ${biome.palette.skyBottom}66 100%)`,
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-white bg-white/90 text-2xl shadow-xs">
                  <span aria-hidden="true">{biome.emoji}</span>
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="font-display truncate text-sm font-bold text-[#4A3846]">
                      {biome.name}
                    </h3>
                    <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-extrabold text-[#6E5C6B] shadow-2xs">
                      #{mysteryIsland.seed}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#6E5C6B]">
                    {biome.subtitle}
                  </p>
                </div>
              </div>
            </div>

            {/* Live Progress Chips */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-extrabold ${
                  mysteryIsland.chestOpened
                    ? 'bg-[#DCF5E7] text-[#2D7B57]'
                    : 'bg-[#FFF3D8] text-[#9A6814]'
                }`}
              >
                {mysteryIsland.chestOpened ? (
                  <>
                    <Check className="h-3 w-3 stroke-[3]" />
                    <span>Treasure Chest: Found ✓</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3 w-3" />
                    <span>Treasure Chest: Hidden ✨</span>
                  </>
                )}
              </span>

              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFEAF2] px-2.5 py-1 text-[10.5px] font-extrabold text-[#B84573]">
                🌿 Foraged: {foragedCount}/3
              </span>

              <span className="inline-flex items-center gap-1 rounded-full bg-[#E5F4FF] px-2.5 py-1 text-[10.5px] font-extrabold text-[#3675A8]">
                Rare Fish Boost 🎣
              </span>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-col gap-2">
            {onMystery ? (
              <>
                <button
                  type="button"
                  onClick={handleSailReroll}
                  disabled={!canAffordReroll}
                  className={`font-display flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold transition active:scale-[0.98] ${
                    canAffordReroll
                      ? 'bg-[#D65A8A] text-white shadow-[0_6px_16px_rgba(214,90,138,0.32)] hover:bg-[#C64D7C]'
                      : 'cursor-not-allowed bg-[#EFE4EA] text-[#9A8593]'
                  }`}
                >
                  <span>🎲 Sail to New Random Island ({rerollCostLabel})</span>
                </button>

                <button
                  type="button"
                  onClick={handleReturnHome}
                  className="font-display flex w-full items-center justify-center gap-1.5 rounded-full border-2 border-[#F2E0E9] bg-[#FFFDF9] px-4 py-2.5 text-xs font-bold text-[#4A3846] shadow-2xs transition hover:bg-[#FFF3F7] active:scale-[0.98]"
                >
                  <span>🏠 Sail Home to Cloudberry Cove</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleSailCurrent}
                  className="font-display flex w-full items-center justify-center gap-1.5 rounded-full bg-[#D65A8A] px-4 py-2.5 text-xs font-bold text-white shadow-[0_6px_16px_rgba(214,90,138,0.32)] transition hover:bg-[#C64D7C] active:scale-[0.98]"
                >
                  <span>⛵ Sail to Mystery Island</span>
                </button>

                <button
                  type="button"
                  onClick={handleSailReroll}
                  disabled={!canAffordReroll}
                  className={`font-display flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold transition active:scale-[0.98] ${
                    canAffordReroll
                      ? 'bg-[#73BEFA] text-white shadow-[0_6px_16px_rgba(115,190,250,0.34)] hover:bg-[#5DB0F2]'
                      : 'cursor-not-allowed bg-[#EFE4EA] text-[#9A8593]'
                  }`}
                >
                  <span>🎲 Roll New Random Island ({rerollCostLabel})</span>
                </button>
              </>
            )}
          </div>

          {/* Shared Seed Footer Note */}
          <p className="rounded-2xl border border-[#F2E2EA] bg-white/80 px-3 py-2 text-center text-[11px] leading-snug font-semibold text-[#7E6978]">
            Shared room seed — both players explore the exact same random island
            together!
          </p>
        </div>
      </div>
    </div>
  );
}
