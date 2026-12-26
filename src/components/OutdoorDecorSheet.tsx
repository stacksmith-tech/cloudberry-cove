import { useMemo } from 'react';
import { Check, Lock, PackageMinus, Sparkles, X } from 'lucide-react';
import { OUTDOOR_DECOR_CATALOG, OUTDOOR_SLOTS } from '../data/worldCatalog';
import { useGameStore } from '../store/useGameStore';
import type { OutdoorDecorItem, OutdoorSlotId } from '../types/game';
import { playCozyChime } from '../utils/sound';

function formatOutdoorCost(item: OutdoorDecorItem): string {
  const parts: string[] = [];
  if (item.costStars > 0) parts.push(`${item.costStars}★`);
  if (item.costPearls > 0) parts.push(`${item.costPearls}🦪`);
  return parts.length > 0 ? parts.join(' ') : 'Free';
}

export function OutdoorDecorSheet() {
  const worldState = useGameStore((s) => s.worldState);
  const selectedOutdoorSlot = useGameStore((s) => s.selectedOutdoorSlot);
  const stars = useGameStore((s) => s.stars);
  const pearls = useGameStore((s) => s.pearls);
  const soundEnabled = useGameStore((s) => s.soundEnabled);

  const setOutdoorDecorOpen = useGameStore((s) => s.setOutdoorDecorOpen);
  const setSelectedOutdoorSlot = useGameStore((s) => s.setSelectedOutdoorSlot);
  const buyOutdoorDecor = useGameStore((s) => s.buyOutdoorDecor);
  const placeOutdoorDecor = useGameStore((s) => s.placeOutdoorDecor);
  const removeOutdoorDecor = useGameStore((s) => s.removeOutdoorDecor);

  const activeSlot: OutdoorSlotId =
    selectedOutdoorSlot ?? OUTDOOR_SLOTS[0]?.id ?? 'yard-arch';

  const activeSlotMeta = useMemo(
    () => OUTDOOR_SLOTS.find((slot) => slot.id === activeSlot) ?? OUTDOOR_SLOTS[0],
    [activeSlot]
  );

  const placedDecor = worldState.placedOutdoorDecor ?? {};
  const placedItemId = placedDecor[activeSlot] ?? null;

  const unlockedSet = useMemo(
    () => new Set(worldState.unlockedOutdoorDecorIds ?? []),
    [worldState.unlockedOutdoorDecorIds]
  );

  const slotItems = useMemo(
    () => OUTDOOR_DECOR_CATALOG.filter((item) => item.slot === activeSlot),
    [activeSlot]
  );

  const handleBuy = (item: OutdoorDecorItem) => {
    const ok = buyOutdoorDecor(item.id);
    if (ok) {
      playCozyChime(soundEnabled);
    }
  };

  const handlePlace = (item: OutdoorDecorItem) => {
    placeOutdoorDecor(activeSlot, item.id);
    playCozyChime(soundEnabled);
  };

  const handleRemove = () => {
    removeOutdoorDecor(activeSlot);
    playCozyChime(soundEnabled);
  };

  return (
    <section
      aria-label="Outdoor Yard Decor"
      className="animate-pop-in flex max-h-[50dvh] w-full max-w-[366px] flex-col overflow-hidden rounded-[24px] border-2 border-white/95 bg-gradient-to-b from-[#FFFDF9] to-[#FFF5F7] shadow-[0_16px_38px_rgba(132,82,108,0.18)]"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#F4E3EC] px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <Sparkles className="h-4 w-4 shrink-0 text-[#D65A8A]" />
          <div className="min-w-0">
            <h2 className="font-display truncate text-[15px] leading-tight font-bold text-[#4A3846]">
              Outdoor Yard Decor
            </h2>
            <div className="flex items-center gap-2 text-[10.5px] font-bold text-[#7E6978]">
              <span className="text-[#9E6A14]">★ {stars}</span>
              <span className="text-[#C24A7A]">🦪 {pearls}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOutdoorDecorOpen(false)}
          aria-label="Close outdoor yard decor"
          className="font-display inline-flex shrink-0 items-center gap-1 rounded-full bg-[#D65A8A] px-3 py-1 text-[11px] font-bold text-white shadow-[0_4px_10px_rgba(214,90,138,0.28)] transition hover:bg-[#C64D7C] active:scale-95"
        >
          <X className="h-3.5 w-3.5" />
          <span>Close</span>
        </button>
      </div>

      {/* Horizontal Scrollable Slot Strip */}
      <div
        role="tablist"
        aria-label="Outdoor yard slots"
        className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-[#F5E6EE] bg-[#FFF9FB]/85 px-3 py-2"
        style={{
          touchAction: 'pan-x',
          WebkitOverflowScrolling: 'touch',
          scrollbarWidth: 'none',
        }}
      >
        {OUTDOOR_SLOTS.map((slot) => {
          const isSelected = slot.id === activeSlot;
          const hasPlaced = Boolean(placedDecor[slot.id]);
          return (
            <button
              key={slot.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedOutdoorSlot(slot.id)}
              className={`font-display inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition active:scale-95 ${
                isSelected
                  ? 'border-[#D65A8A] bg-[#D65A8A] text-white shadow-[0_4px_12px_rgba(214,90,138,0.28)]'
                  : 'border-[#F2DFE8] bg-white text-[#6A5564] hover:bg-[#FFF2F7]'
              }`}
            >
              <span aria-hidden="true">{slot.emoji}</span>
              <span>{slot.label}</span>
              {hasPlaced && (
                <span
                  aria-label="Placed"
                  className={`h-2 w-2 rounded-full ${
                    isSelected
                      ? 'bg-[#A6F0CE] ring-1 ring-white/80'
                      : 'bg-[#64C99A]'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Active Slot Items */}
      <div className="cozy-scroll flex min-h-0 flex-1 flex-col gap-2 px-3.5 py-2.5">
        <div className="flex items-center justify-between px-0.5 text-[10.5px] font-bold text-[#8A7383]">
          <span className="truncate">
            {activeSlotMeta?.emoji} {activeSlotMeta?.label ?? 'Yard Spot'}
          </span>
          <span className="shrink-0">
            {placedItemId ? 'Decorated ✨' : 'Empty Spot'}
          </span>
        </div>

        <div className="flex flex-col gap-2 pb-0.5">
          {slotItems.map((item) => {
            const isPlacedHere = placedItemId === item.id;
            const isUnlocked = unlockedSet.has(item.id);
            const canAfford =
              stars >= item.costStars && pearls >= item.costPearls;

            return (
              <div
                key={item.id}
                className={`flex min-w-0 flex-col gap-2 rounded-[20px] border p-2.5 transition ${
                  isPlacedHere
                    ? 'border-[#A7E4C8] bg-[#F5FCF8] shadow-2xs'
                    : 'border-[#F3E2EB] bg-[#FFFDF9] hover:border-[#E8C5D6]'
                }`}
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-white shadow-xs"
                    style={{
                      background: `linear-gradient(135deg, #FFFDF9, ${item.accentColor})`,
                    }}
                  >
                    <span
                      className="text-lg leading-none"
                      role="img"
                      aria-label={item.name}
                    >
                      {item.emoji}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="font-display truncate text-[12.5px] leading-snug font-bold text-[#4A3846]">
                        {item.name}
                      </div>
                      {isPlacedHere && (
                        <span className="font-display inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#DCF6EA] px-2 py-0.5 text-[10px] font-bold text-[#226B4B]">
                          <Check className="h-3 w-3 stroke-[3]" />
                          <span>Placed ✓</span>
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#7E6978]">
                      {item.description}
                    </p>
                  </div>
                </div>

                {/* Action Row */}
                <div className="flex items-center justify-end gap-1.5">
                  {isPlacedHere ? (
                    <button
                      type="button"
                      onClick={handleRemove}
                      className="font-display inline-flex items-center gap-1 rounded-full border border-[#F4DCE4] bg-[#FFF3F6] px-3 py-1 text-[11px] font-bold text-[#B84573] transition hover:bg-[#FFE6EE] active:scale-95"
                    >
                      <PackageMinus className="h-3 w-3" />
                      <span>Remove</span>
                    </button>
                  ) : isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => handlePlace(item)}
                      className="font-display rounded-full bg-[#D65A8A] px-3.5 py-1 text-[11px] font-bold text-white shadow-[0_4px_10px_rgba(214,90,138,0.24)] transition hover:bg-[#C64D7C] active:scale-95"
                    >
                      Place
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleBuy(item)}
                      disabled={!canAfford}
                      className={`font-display inline-flex items-center justify-center gap-1 rounded-full px-3.5 py-1 text-[11px] font-bold transition active:scale-95 ${
                        canAfford
                          ? 'bg-[#D65A8A] text-white shadow-[0_4px_10px_rgba(214,90,138,0.26)] hover:bg-[#C64D7C]'
                          : 'cursor-not-allowed bg-[#F2E6ED] text-[#9A8292]'
                      }`}
                    >
                      {!canAfford && <Lock className="h-2.5 w-2.5 shrink-0" />}
                      <span>Buy {formatOutdoorCost(item)}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
