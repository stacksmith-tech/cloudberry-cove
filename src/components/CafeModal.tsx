import { Check, Coffee, Sparkles, X } from 'lucide-react';
import { CAFE_RECIPES, ISLET_CONFIGS } from '../data/worldCatalog';
import { useGameStore } from '../store/useGameStore';
import { playCozyChime } from '../utils/sound';

export function CafeModal() {
  const cafeOpen = useGameStore((s) => s.cafeOpen);
  const worldState = useGameStore((s) => s.worldState);
  const stars = useGameStore((s) => s.stars);
  const pearls = useGameStore((s) => s.pearls);
  const soundEnabled = useGameStore((s) => s.soundEnabled);

  const setCafeOpen = useGameStore((s) => s.setCafeOpen);
  const craftCafeTreat = useGameStore((s) => s.craftCafeTreat);
  const unlockIslet = useGameStore((s) => s.unlockIslet);

  if (!cafeOpen) return null;

  const handleCraft = (recipeId: string) => {
    const ok = craftCafeTreat(recipeId);
    if (ok) {
      playCozyChime(soundEnabled);
    }
  };

  const handleUnlockIslet = (isletId: (typeof ISLET_CONFIGS)[number]['id']) => {
    const ok = unlockIslet(isletId);
    if (ok) {
      playCozyChime(soundEnabled);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#4A3846]/25 p-4 backdrop-blur-[3px]"
      onClick={() => setCafeOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mini Café Stall and Island Bridges"
        className="cozy-card animate-pop-in flex max-h-[78dvh] w-full max-w-[356px] flex-col overflow-hidden bg-gradient-to-b from-[#FFFDF9] to-[#FFF5F7] p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 pb-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFEAF2] text-[#D65A8A] shadow-2xs">
              <Coffee className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display truncate text-base font-bold text-[#4A3846]">
                Café &amp; Island Bridges
              </h2>
              <div className="flex items-center gap-2 text-[11px] font-bold text-[#7E6978]">
                <span className="text-[#9E6A14]">★ {stars}</span>
                <span className="text-[#C24A7A]">🦪 {pearls}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCafeOpen(false)}
            aria-label="Close café and bridges"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFF0F5] text-[#8E6C80] transition hover:bg-[#FFE4EE] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="cozy-scroll flex flex-col gap-3.5 pr-0.5">
          {/* Mini Café Stall Section */}
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between px-0.5">
              <h3 className="font-display text-xs font-bold tracking-wide text-[#B84573] uppercase">
                ☕ Mini Café Stall
              </h3>
              <span className="text-[10.5px] font-semibold text-[#8A7383]">
                Stars → Pearls &amp; Bag Treats
              </span>
            </div>

            {CAFE_RECIPES.map((recipe) => {
              const canAfford = stars >= recipe.costStars;
              return (
                <div
                  key={recipe.id}
                  className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#F2E2EA] bg-white/95 p-2.5 shadow-2xs"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FFF4F8] text-xl">
                      <span aria-hidden="true">{recipe.emoji}</span>
                    </span>
                    <div className="min-w-0">
                      <div className="font-display truncate text-xs font-bold text-[#4A3846]">
                        {recipe.name}
                      </div>
                      <p className="line-clamp-1 text-[10.5px] text-[#7E6978]">
                        {recipe.description}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold">
                        <span className="rounded-full bg-[#FFF5DA] px-1.5 py-0.5 text-[#9A6814]">
                          {recipe.costStars} ★
                        </span>
                        <span className="rounded-full bg-[#FFEBF3] px-1.5 py-0.5 text-[#C24A7A]">
                          +{recipe.pearlReward} 🦪 &amp; Treat
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCraft(recipe.id)}
                    disabled={!canAfford}
                    className={`font-display shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                      canAfford
                        ? 'bg-[#D65A8A] text-white shadow-[0_5px_14px_rgba(214,90,138,0.28)] hover:bg-[#C64D7C]'
                        : 'cursor-not-allowed bg-[#EFE4EA] text-[#9A8593]'
                    }`}
                  >
                    Craft
                  </button>
                </div>
              );
            })}
          </section>

          {/* Island Bridges Section */}
          <section className="flex flex-col gap-2 border-t border-[#F3E2EB] pt-3">
            <div className="flex items-center justify-between px-0.5">
              <h3 className="font-display text-xs font-bold tracking-wide text-[#458B6D] uppercase">
                🌉 Island Bridges
              </h3>
              <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#8A7383]">
                <Sparkles className="h-3 w-3 text-[#D65A8A]" />
                Expand the Cove
              </span>
            </div>

            {ISLET_CONFIGS.map((islet) => {
              const unlocked = worldState.unlockedIslets.includes(islet.id);
              const canAfford =
                stars >= islet.costStars && pearls >= islet.costPearls;

              return (
                <div
                  key={islet.id}
                  className={`rounded-2xl border p-3 transition ${
                    unlocked
                      ? 'border-[#CEEBD9] bg-[#F4FBF7]'
                      : 'border-[#F2E2EA] bg-white/95'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FFF6FA] text-xl shadow-2xs">
                        <span aria-hidden="true">{islet.emoji}</span>
                      </span>
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-[#4A3846]">
                          {islet.name}
                        </div>
                        <p className="text-[11px] leading-snug text-[#7E6978]">
                          {islet.subtitle}
                        </p>
                      </div>
                    </div>

                    {unlocked && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#DCF5E7] px-2 py-0.5 text-[10px] font-extrabold text-[#2D7B57]">
                        <Check className="h-3 w-3" />
                        Unlocked
                      </span>
                    )}
                  </div>

                  {!unlocked && (
                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#F5E8EF] pt-2">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold">
                        <span className="rounded-full bg-[#FFF5DA] px-2 py-0.5 text-[#9A6814]">
                          {islet.costStars} ★
                        </span>
                        <span className="rounded-full bg-[#FFEBF3] px-2 py-0.5 text-[#C24A7A]">
                          {islet.costPearls} 🦪
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleUnlockIslet(islet.id)}
                        disabled={!canAfford}
                        className={`font-display rounded-full px-3.5 py-1.5 text-xs font-bold transition active:scale-95 ${
                          canAfford
                            ? 'bg-[#D65A8A] text-white shadow-[0_5px_14px_rgba(214,90,138,0.28)] hover:bg-[#C64D7C]'
                            : 'cursor-not-allowed bg-[#EFE4EA] text-[#9A8593]'
                        }`}
                      >
                        Unlock Bridge
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        </div>
      </div>
    </div>
  );
}
