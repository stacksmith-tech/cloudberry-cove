import { useMemo, useState } from 'react';
import {
  Check,
  Lightbulb,
  Lock,
  PackageMinus,
  RotateCw,
  Sparkles,
} from 'lucide-react';
import {
  COTTAGE_SLOTS,
  FURNITURE_CATALOG,
  canPlaceInSlot,
} from '../data/furnitureCatalog';
import { useGameStore } from '../store/useGameStore';
import type { CottageSlotId, FurnitureItem, FurnitureTheme } from '../types/game';
import { playCozyChime } from '../utils/sound';

const THEME_FILTERS: { id: 'all' | FurnitureTheme; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'cloudberry', label: 'Cloudberry' },
  { id: 'starlight', label: 'Starlight' },
  { id: 'matcha', label: 'Matcha' },
];

const THEME_BADGE_STYLES: Record<FurnitureTheme, { label: string; className: string }> = {
  cloudberry: {
    label: 'Cloudberry',
    className: 'bg-[#FFEAF2] text-[#B84573]',
  },
  starlight: {
    label: 'Starlight',
    className: 'bg-[#EEF0FF] text-[#5C53A8]',
  },
  matcha: {
    label: 'Matcha',
    className: 'bg-[#E3F7ED] text-[#2F7A58]',
  },
};

function formatFurnitureCost(item: FurnitureItem): string {
  const parts: string[] = [];
  if (item.costStars > 0) parts.push(`${item.costStars}★`);
  if (item.costPearls > 0) parts.push(`${item.costPearls}🦪`);
  return parts.length > 0 ? parts.join(' ') : 'Free';
}

export function CottageDecorSheet() {
  const cottageState = useGameStore((s) => s.cottageState);
  const selectedCottageSlot = useGameStore((s) => s.selectedCottageSlot);
  const stars = useGameStore((s) => s.stars);
  const pearls = useGameStore((s) => s.pearls);
  const soundEnabled = useGameStore((s) => s.soundEnabled);

  const setDecorateMode = useGameStore((s) => s.setDecorateMode);
  const setSelectedCottageSlot = useGameStore((s) => s.setSelectedCottageSlot);
  const buyFurniture = useGameStore((s) => s.buyFurniture);
  const placeFurniture = useGameStore((s) => s.placeFurniture);
  const rotateFurniture = useGameStore((s) => s.rotateFurniture);
  const removeFurniture = useGameStore((s) => s.removeFurniture);
  const toggleLamp = useGameStore((s) => s.toggleLamp);

  const [themeFilter, setThemeFilter] = useState<'all' | FurnitureTheme>('all');

  const activeSlot: CottageSlotId =
    selectedCottageSlot ?? COTTAGE_SLOTS[0]?.id ?? 'rug';

  const activeSlotMeta = useMemo(
    () => COTTAGE_SLOTS.find((slot) => slot.id === activeSlot) ?? COTTAGE_SLOTS[0],
    [activeSlot]
  );

  const itemById = useMemo(() => {
    const map = new Map<string, FurnitureItem>();
    for (const item of FURNITURE_CATALOG) {
      map.set(item.id, item);
    }
    return map;
  }, []);

  const unlockedSet = useMemo(
    () => new Set(cottageState.unlockedFurnitureIds),
    [cottageState.unlockedFurnitureIds]
  );

  const placedEntry = cottageState.placed[activeSlot];
  const placedItem = placedEntry ? itemById.get(placedEntry.itemId) ?? null : null;

  const compatibleItems = useMemo(
    () =>
      FURNITURE_CATALOG.filter(
        (item) =>
          canPlaceInSlot(item, activeSlot) &&
          (themeFilter === 'all' || item.theme === themeFilter)
      ),
    [activeSlot, themeFilter]
  );

  const handleBuy = (item: FurnitureItem) => {
    const ok = buyFurniture(item.id);
    if (ok) {
      playCozyChime(soundEnabled);
    }
  };

  const handlePlace = (item: FurnitureItem) => {
    placeFurniture(activeSlot, item.id);
    playCozyChime(soundEnabled);
  };

  const handleRotate = () => {
    rotateFurniture(activeSlot);
    playCozyChime(soundEnabled);
  };

  const handleRemove = () => {
    removeFurniture(activeSlot);
  };

  return (
    <section
      aria-label="Decorate Cottage"
      className="animate-pop-in flex max-h-[52dvh] w-full max-w-[366px] flex-col overflow-hidden rounded-[24px] border-2 border-white/95 bg-gradient-to-b from-[#FFFDF9] to-[#FFF5F7] shadow-[0_16px_38px_rgba(132,82,108,0.18)]"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#F4E3EC] px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <Sparkles className="h-4 w-4 shrink-0 text-[#D65A8A]" />
          <h2 className="font-display truncate text-[15px] font-bold text-[#4A3846]">
            Decorate Cottage
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={toggleLamp}
            aria-pressed={cottageState.lampOn}
            className={`font-display inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition active:scale-95 ${
              cottageState.lampOn
                ? 'border-[#F4D99A] bg-[#FFF6DF] text-[#9A6A1E]'
                : 'border-[#EAE0E7] bg-[#F8F3F6] text-[#7E6978]'
            }`}
          >
            <Lightbulb className="h-3 w-3" />
            <span>{cottageState.lampOn ? 'Lamp On' : 'Lamp Off'}</span>
          </button>

          <button
            type="button"
            onClick={() => setDecorateMode(false)}
            className="font-display rounded-full bg-[#D65A8A] px-3 py-1 text-[11px] font-bold text-white shadow-[0_4px_10px_rgba(214,90,138,0.28)] transition hover:bg-[#C64D7C] active:scale-95"
          >
            Done
          </button>
        </div>
      </div>

      {/* Horizontal Scrollable Slot Selector Strip */}
      <div
        role="tablist"
        aria-label="Cottage furniture slots"
        className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-[#F5E6EE] bg-[#FFF9FB]/85 px-3 py-2"
        style={{
          touchAction: 'pan-x',
          WebkitOverflowScrolling: 'touch',
          scrollbarWidth: 'none',
        }}
      >
        {COTTAGE_SLOTS.map((slot) => {
          const isSelected = slot.id === activeSlot;
          const hasPlaced = Boolean(cottageState.placed[slot.id]);
          return (
            <button
              key={slot.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedCottageSlot(slot.id)}
              className={`font-display inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold whitespace-nowrap transition active:scale-95 ${
                isSelected
                  ? 'border-[#D65A8A] bg-[#D65A8A] text-white shadow-[0_4px_12px_rgba(214,90,138,0.28)]'
                  : 'border-[#F2DFE8] bg-white text-[#6A5564] hover:bg-[#FFF2F7]'
              }`}
            >
              <span>{slot.label}</span>
              {hasPlaced && (
                <span
                  aria-label="Occupied"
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

      {/* Scrollable Content */}
      <div className="cozy-scroll flex min-h-0 flex-1 flex-col gap-2.5 px-3.5 py-2.5">
        {/* Selected Slot Controls Bar (when placed) */}
        {placedItem && placedEntry && (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#F1DCE7] bg-white/95 px-2.5 py-2 shadow-2xs">
            <div className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white text-base shadow-2xs"
                style={{
                  background: `linear-gradient(135deg, ${placedItem.color}, ${placedItem.accentColor})`,
                }}
              >
                {placedItem.emoji}
              </span>
              <div className="min-w-0">
                <div className="text-[9.5px] font-extrabold tracking-wide text-[#9A8493] uppercase">
                  {activeSlotMeta?.label ?? 'Slot'} · {placedEntry.rotation}°
                </div>
                <div className="font-display truncate text-[12px] font-bold text-[#4A3846]">
                  {placedItem.name}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleRotate}
                className="font-display inline-flex items-center gap-1 rounded-full border border-[#DCEEFB] bg-[#F2F9FF] px-2.5 py-1 text-[10.5px] font-bold text-[#376F9C] transition hover:bg-[#E5F4FF] active:scale-95"
              >
                <RotateCw className="h-3 w-3" />
                <span>Rotate 90°</span>
              </button>

              <button
                type="button"
                onClick={handleRemove}
                aria-label={`Remove ${placedItem.name}`}
                className="font-display inline-flex items-center gap-1 rounded-full border border-[#F4DCE4] bg-[#FFF3F6] px-2.5 py-1 text-[10.5px] font-bold text-[#B84573] transition hover:bg-[#FFE6EE] active:scale-95"
              >
                <PackageMinus className="h-3 w-3" />
                <span>Store</span>
              </button>
            </div>
          </div>
        )}

        {/* Theme Filter Pills */}
        <div className="flex items-center gap-1.5">
          {THEME_FILTERS.map((filter) => {
            const active = themeFilter === filter.id;
            return (
              <button
                key={filter.id}
                type="button"
                aria-pressed={active}
                onClick={() => setThemeFilter(filter.id)}
                className={`font-display flex-1 rounded-full py-1 text-[11px] font-bold transition active:scale-95 ${
                  active
                    ? 'bg-[#D65A8A] text-white shadow-[0_3px_10px_rgba(214,90,138,0.24)]'
                    : 'border border-[#F2E0E9] bg-white/90 text-[#786171] hover:bg-[#FFF2F7]'
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        {/* 2-Column Compatible Furniture Grid */}
        {compatibleItems.length === 0 ? (
          <div className="rounded-2xl border border-[#F3E2EB] bg-white/85 px-3 py-4 text-center">
            <p className="font-display text-xs font-bold text-[#4A3846]">
              No {themeFilter} items for {activeSlotMeta?.label ?? 'this slot'} yet
            </p>
            <button
              type="button"
              onClick={() => setThemeFilter('all')}
              className="font-display mt-2 rounded-full bg-[#FFEAF2] px-3 py-1 text-[11px] font-bold text-[#BD4675] transition hover:bg-[#FFDFEC] active:scale-95"
            >
              Show All Themes
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 pb-1">
            {compatibleItems.map((item) => {
              const isPlacedHere = placedEntry?.itemId === item.id;
              const isUnlocked = unlockedSet.has(item.id);
              const canAfford =
                stars >= item.costStars && pearls >= item.costPearls;
              const themeMeta = THEME_BADGE_STYLES[item.theme];

              return (
                <div
                  key={item.id}
                  className={`flex min-w-0 flex-col justify-between rounded-[20px] border p-2.5 transition ${
                    isPlacedHere
                      ? 'border-[#A7E4C8] bg-[#F5FCF8] shadow-2xs'
                      : 'border-[#F3E2EB] bg-[#FFFDF9] hover:border-[#E8C5D6]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-1.5">
                      {/* Swatch Emblem + Emoji */}
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-white shadow-xs"
                        style={{
                          background: `linear-gradient(135deg, ${item.color}, ${item.accentColor})`,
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

                      {/* Theme Tag */}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] leading-tight font-extrabold ${themeMeta.className}`}
                      >
                        {themeMeta.label}
                      </span>
                    </div>

                    <div className="font-display mt-2 truncate text-[12px] leading-snug font-bold text-[#4A3846]">
                      {item.name}
                    </div>
                  </div>

                  {/* Action Button / Status Badge */}
                  <div className="mt-2">
                    {isPlacedHere ? (
                      <div className="font-display flex w-full items-center justify-center gap-1 rounded-full bg-[#DCF6EA] py-1.5 text-[11px] font-bold text-[#226B4B]">
                        <Check className="h-3 w-3 stroke-[3]" />
                        <span>Placed</span>
                      </div>
                    ) : isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => handlePlace(item)}
                        className="font-display w-full rounded-full bg-[#FFEAF2] py-1.5 text-[11px] font-bold text-[#BD4675] transition hover:bg-[#FFDFEC] active:scale-95"
                      >
                        Place
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleBuy(item)}
                        className={`font-display inline-flex w-full items-center justify-center gap-1 rounded-full px-2 py-1.5 text-[11px] font-bold transition active:scale-95 ${
                          canAfford
                            ? 'bg-[#D65A8A] text-white shadow-[0_4px_10px_rgba(214,90,138,0.26)] hover:bg-[#C64D7C]'
                            : 'bg-[#F2E6ED] text-[#9A8292]'
                        }`}
                      >
                        {!canAfford && <Lock className="h-2.5 w-2.5 shrink-0" />}
                        <span className="truncate">
                          Buy · {formatFurnitureCost(item)}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
