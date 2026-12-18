import { Gift } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import type { BagItem } from '../types/game';

const RARITY_STYLES: Record<BagItem['rarity'], string> = {
  Cozy: 'bg-[#E3F7ED] text-[#2F7556]',
  Sweet: 'bg-[#FFEAF2] text-[#B84371]',
  Rare: 'bg-[#EFE7FF] text-[#6645A8]',
};

const RARITY_BG: Record<BagItem['rarity'], string> = {
  Cozy: 'bg-[#F3FCF7]',
  Sweet: 'bg-[#FFF3F8]',
  Rare: 'bg-[#F6F1FF]',
};

export function BagSheet() {
  const bagItems = useGameStore((s) => s.bagItems);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  if (bagItems.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-[#F4E3EC] bg-white/90 px-4 py-6 text-center">
        <span className="text-3xl">🎒</span>
        <p className="font-display mt-2 text-sm font-bold text-[#4A3846]">
          Your keepsake bag is ready!
        </p>
        <p className="mt-1 text-xs font-semibold text-[#8A7383]">
          Open Mystery Boxes to collect cozy island keepsakes.
        </p>
        <button
          type="button"
          onClick={() => setActiveTab('boxes')}
          className="font-display mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#D65A8A] px-4 py-2 text-xs font-semibold text-white shadow-xs transition active:scale-95"
        >
          <Gift className="h-3.5 w-3.5" />
          Visit Mystery Boxes
        </button>
      </div>
    );
  }

  const totalCount = bagItems.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between px-0.5 text-[11px] font-bold text-[#8A7383]">
        <span>{bagItems.length} unique keepsakes</span>
        <span>{totalCount} collected</span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {bagItems.map((item) => (
          <div
            key={item.id}
            className="flex flex-col rounded-2xl border border-[#F4E3EC] bg-white/95 p-2.5 shadow-2xs"
          >
            <div className="flex items-start justify-between gap-1.5">
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-2xl text-2xl ${RARITY_BG[item.rarity]}`}
              >
                {item.emoji}
              </span>
              <div className="flex flex-col items-end gap-1">
                <span className="rounded-full bg-[#FFF0F5] px-2 py-0.5 text-[10px] font-extrabold text-[#C24B79]">
                  ×{item.count}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${RARITY_STYLES[item.rarity]}`}
                >
                  {item.rarity}
                </span>
              </div>
            </div>

            <div className="font-display mt-2 truncate text-xs font-bold text-[#4A3846]">
              {item.name}
            </div>
            <p className="mt-0.5 text-[10px] leading-snug text-[#8A7383]">
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
