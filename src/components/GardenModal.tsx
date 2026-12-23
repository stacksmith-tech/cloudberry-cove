import { useMemo } from 'react';
import { Droplets, Sparkles, Sprout, X } from 'lucide-react';
import { GARDEN_SEEDS } from '../data/worldCatalog';
import { useGameStore } from '../store/useGameStore';
import type { GardenSeedId } from '../types/game';
import { playCozyChime } from '../utils/sound';

const STAGE_LABELS: Record<1 | 2 | 3, string> = {
  1: 'Sprout',
  2: 'Budding',
  3: 'Full Bloom',
};

export function GardenModal() {
  const gardenOpen = useGameStore((s) => s.gardenOpen);
  const worldState = useGameStore((s) => s.worldState);
  const stars = useGameStore((s) => s.stars);
  const pearls = useGameStore((s) => s.pearls);
  const soundEnabled = useGameStore((s) => s.soundEnabled);

  const setGardenOpen = useGameStore((s) => s.setGardenOpen);
  const plantGardenSeed = useGameStore((s) => s.plantGardenSeed);
  const waterGardenPlot = useGameStore((s) => s.waterGardenPlot);
  const harvestGardenPlot = useGameStore((s) => s.harvestGardenPlot);

  const seedById = useMemo(() => {
    const map = new Map(GARDEN_SEEDS.map((seed) => [seed.id, seed]));
    return map;
  }, []);

  if (!gardenOpen) return null;

  const plots =
    worldState.gardenPlots.length >= 3
      ? worldState.gardenPlots
      : [0, 1, 2].map(
          (idx) =>
            worldState.gardenPlots[idx] ?? {
              plotIndex: idx,
              seedId: null,
              stage: 0 as const,
              lastWateredAt: 0,
            }
        );

  const handlePlant = (plotIndex: number, seedId: GardenSeedId) => {
    const ok = plantGardenSeed(plotIndex, seedId);
    if (ok) {
      playCozyChime(soundEnabled);
    }
  };

  const handleWater = (plotIndex: number) => {
    const ok = waterGardenPlot(plotIndex);
    if (ok) {
      playCozyChime(soundEnabled);
    }
  };

  const handleHarvest = (plotIndex: number) => {
    const ok = harvestGardenPlot(plotIndex);
    if (ok) {
      playCozyChime(soundEnabled);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#4A3846]/25 p-4 backdrop-blur-[3px]"
      onClick={() => setGardenOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Shared Flower Garden"
        className="cozy-card animate-pop-in flex max-h-[78dvh] w-full max-w-[356px] flex-col overflow-hidden bg-gradient-to-b from-[#FFFDF9] to-[#FFF5F7] p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 pb-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8F8EE] text-[#439970] shadow-2xs">
              <Sprout className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display truncate text-base font-bold text-[#4A3846]">
                Shared Flower Garden
              </h2>
              <div className="flex items-center gap-2 text-[11px] font-bold text-[#7E6978]">
                <span className="text-[#9E6A14]">★ {stars}</span>
                <span className="text-[#C24A7A]">🦪 {pearls}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setGardenOpen(false)}
            aria-label="Close garden"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFF0F5] text-[#8E6C80] transition hover:bg-[#FFE4EE] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Plots List */}
        <div className="cozy-scroll flex flex-col gap-2.5 pr-0.5">
          {plots.map((plot) => {
            const seed = plot.seedId ? seedById.get(plot.seedId) : undefined;
            const isEmpty = !seed || plot.stage === 0;
            const isFullBloom = Boolean(seed && plot.stage === 3);

            if (isEmpty) {
              return (
                <div
                  key={plot.plotIndex}
                  className="rounded-2xl border border-[#F2E2EA] bg-white/90 p-3 shadow-2xs"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-display text-xs font-bold text-[#4A3846]">
                      Soil Plot {plot.plotIndex + 1}
                    </span>
                    <span className="rounded-full bg-[#F5EDF1] px-2 py-0.5 text-[10px] font-extrabold text-[#8A7383]">
                      Empty · Pick a Seed
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {GARDEN_SEEDS.map((option) => {
                      const canAfford = stars >= option.costStars;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => handlePlant(plot.plotIndex, option.id)}
                          disabled={!canAfford}
                          className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-center transition active:scale-95 ${
                            canAfford
                              ? 'border-[#F2DCE6] bg-[#FFF8FA] hover:border-[#E7B5CB] hover:bg-[#FFF0F6]'
                              : 'cursor-not-allowed border-[#EFE6EB] bg-[#FAF7F9] opacity-55'
                          }`}
                        >
                          <span className="text-xl leading-none" aria-hidden="true">
                            {option.emoji}
                          </span>
                          <span className="font-display line-clamp-2 text-[10.5px] leading-tight font-bold text-[#4A3846]">
                            {option.name}
                          </span>
                          <span className="rounded-full bg-[#FFF4D8] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#9A6814]">
                            {option.costStars} ★
                          </span>
                          <span className="text-[9.5px] font-bold text-[#C24A7A]">
                            +{option.harvestPearls} 🦪
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            }

            if (isFullBloom && seed) {
              return (
                <div
                  key={plot.plotIndex}
                  className="rounded-2xl border-2 border-[#F5C0D6] bg-gradient-to-br from-[#FFF9ED] via-[#FFF3F8] to-[#F1FBF5] p-3 shadow-[0_6px_18px_rgba(214,90,138,0.16)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white text-2xl shadow-xs"
                        style={{ backgroundColor: `${seed.petalColor}38` }}
                      >
                        <span aria-hidden="true">{seed.emoji}</span>
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display truncate text-sm font-bold text-[#4A3846]">
                            {seed.name}
                          </span>
                          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#D65A8A]" />
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <div className="flex items-center gap-1" aria-label="Stage 3 of 3">
                            {[1, 2, 3].map((dot) => (
                              <span
                                key={dot}
                                className="h-2 w-2 rounded-full bg-[#D65A8A]"
                              />
                            ))}
                          </div>
                          <span className="text-[10.5px] font-extrabold text-[#B84573]">
                            Plot {plot.plotIndex + 1} · Full Bloom!
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleHarvest(plot.plotIndex)}
                    className="font-display mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#D65A8A] py-2 text-xs font-bold text-white shadow-[0_6px_16px_rgba(214,90,138,0.32)] transition hover:bg-[#C64D7C] active:scale-[0.98]"
                  >
                    <span>💐 Harvest (+{seed.harvestPearls} Pearls)</span>
                  </button>
                </div>
              );
            }

            const stageNum = plot.stage as 1 | 2;
            return (
              <div
                key={plot.plotIndex}
                className="rounded-2xl border border-[#E5EFE9] bg-white/95 p-3 shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#ECF9F1] text-xl">
                      <span aria-hidden="true">
                        {stageNum === 1 ? '🌱' : seed?.emoji ?? '🌷'}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <div className="font-display truncate text-sm font-bold text-[#4A3846]">
                        {seed?.name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <div
                          className="flex items-center gap-1"
                          aria-label={`Stage ${stageNum} of 3`}
                        >
                          {[1, 2, 3].map((dot) => (
                            <span
                              key={dot}
                              className={`h-2 w-2 rounded-full transition ${
                                dot <= stageNum ? 'bg-[#6CC99A]' : 'bg-[#E9DCE3]'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[10.5px] font-bold text-[#6E8B7B]">
                          Plot {plot.plotIndex + 1} · {STAGE_LABELS[stageNum]} ({stageNum}/3)
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleWater(plot.plotIndex)}
                    className="font-display inline-flex shrink-0 items-center gap-1 rounded-full bg-[#68B9EE] px-3 py-1.5 text-xs font-bold text-white shadow-[0_5px_14px_rgba(104,185,238,0.34)] transition hover:bg-[#53A9E1] active:scale-95"
                  >
                    <Droplets className="h-3.5 w-3.5" />
                    <span>💧 Water</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
