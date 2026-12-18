import { Check, Lock, Plane, Sparkles, Star } from 'lucide-react';
import { ISLANDS } from '../data/catalog';
import { useGameStore } from '../store/useGameStore';
import type { IslandPalette } from '../types/game';
import { playCozyChime } from '../utils/sound';

function IslandPreviewBadge({ palette }: { palette: IslandPalette }) {
  return (
    <div
      aria-hidden="true"
      className="relative h-14 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-white shadow-xs"
      style={{
        background: `linear-gradient(180deg, ${palette.skyTop} 0%, ${palette.skyBottom} 68%, ${palette.water} 100%)`,
      }}
    >
      {/* Soft clouds / sparkle dots */}
      <span className="absolute top-1.5 left-2 h-1.5 w-3.5 rounded-full bg-white/80" />
      <span className="absolute top-2.5 right-2 h-1.5 w-2.5 rounded-full bg-white/70" />

      {/* Water horizon band */}
      <div
        className="absolute inset-x-0 bottom-0 h-4"
        style={{ backgroundColor: palette.water }}
      />

      {/* Pastel rolling hill */}
      <div
        className="absolute -bottom-2 left-1/2 h-8 w-14 -translate-x-1/2 rounded-t-full"
        style={{ backgroundColor: palette.hill }}
      />
      <div
        className="absolute -bottom-2.5 left-1/2 h-6 w-12 -translate-x-1/2 rounded-t-full"
        style={{ backgroundColor: palette.grass }}
      />

      {/* Miniature pastel trees */}
      <span
        className="absolute bottom-3.5 left-2.5 h-3.5 w-3.5 rounded-full border border-white/60 shadow-2xs"
        style={{ backgroundColor: palette.treeA }}
      />
      <span
        className="absolute bottom-4.5 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full border border-white/60 shadow-2xs"
        style={{ backgroundColor: palette.treeB }}
      />
      <span
        className="absolute right-2.5 bottom-3.5 h-3.5 w-3.5 rounded-full border border-white/60 shadow-2xs"
        style={{ backgroundColor: palette.treeC }}
      />

      {/* Tiny cottage roof hint */}
      <span
        className="absolute bottom-2 left-1/2 h-2 w-3 -translate-x-1/2 rounded-t-sm"
        style={{ backgroundColor: palette.roof }}
      />
    </div>
  );
}

export function FlySheet() {
  const activeIslandId = useGameStore((s) => s.activeIslandId);
  const unlockedIslandIds = useGameStore((s) => s.unlockedIslandIds);
  const stars = useGameStore((s) => s.stars);
  const pearls = useGameStore((s) => s.pearls);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const selectIsland = useGameStore((s) => s.selectIsland);
  const unlockIsland = useGameStore((s) => s.unlockIsland);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  return (
    <div className="flex flex-col gap-2.5">
      {ISLANDS.map((island) => {
        const unlocked = unlockedIslandIds.includes(island.id);
        const isCurrent = island.id === activeIslandId;
        const canAfford = stars >= island.costStars && pearls >= island.costPearls;

        return (
          <div
            key={island.id}
            className={`flex items-center gap-3 rounded-2xl border p-3 transition ${
              isCurrent
                ? 'border-[#F2BED3] bg-gradient-to-r from-[#FFFDF9] to-[#FFF4F8] shadow-xs'
                : 'border-[#F4E3EC] bg-white/95 shadow-2xs'
            }`}
          >
            <IslandPreviewBadge palette={island.palette} />

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-display text-sm leading-tight font-bold text-[#4A3846]">
                  {island.name}
                </span>
                {unlocked && !isCurrent && (
                  <span className="rounded-full bg-[#EEF7FF] px-1.5 py-0.5 text-[9px] font-extrabold text-[#4B84B3]">
                    Unlocked
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-[#7E6978]">
                {island.subtitle}
              </p>
            </div>

            {isCurrent ? (
              <span className="font-display inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E3F7ED] px-3 py-1.5 text-xs font-bold text-[#2F7556]">
                <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                Current
              </span>
            ) : unlocked ? (
              <button
                type="button"
                onClick={() => {
                  playCozyChime(soundEnabled);
                  selectIsland(island.id);
                  setActiveTab('explore');
                }}
                className="font-display inline-flex shrink-0 items-center gap-1 rounded-full bg-[#7EC4F7] px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#6CB7EE] active:scale-95"
              >
                <Plane className="h-3.5 w-3.5" />
                Fly here
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (unlockIsland(island.id)) {
                    playCozyChime(soundEnabled);
                    setActiveTab('explore');
                  }
                }}
                className={`font-display flex shrink-0 flex-col items-center rounded-2xl px-3 py-1.5 text-[11px] font-bold transition active:scale-95 ${
                  canAfford
                    ? 'bg-[#D65A8A] text-white shadow-[0_5px_12px_rgba(214,90,138,0.28)] hover:bg-[#C64D7C]'
                    : 'bg-[#F5EBF0] text-[#9E8796]'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Lock className="h-3 w-3" />
                  Unlock
                </span>
                <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-extrabold opacity-95">
                  <span className="inline-flex items-center gap-0.5">
                    <Star className="h-2.5 w-2.5 fill-current" />
                    {island.costStars}
                  </span>
                  <span className="inline-flex items-center gap-0.5">
                    <Sparkles className="h-2.5 w-2.5" />
                    {island.costPearls}
                  </span>
                </span>
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
