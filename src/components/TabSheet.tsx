import { X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { BagSheet } from './BagSheet';
import { BoxesSheet } from './BoxesSheet';
import { FlySheet } from './FlySheet';
import { OutfitsSheet } from './OutfitsSheet';
import { QuestsSheet } from './QuestsSheet';

export function TabSheet() {
  const activeTab = useGameStore((s) => s.activeTab);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  if (activeTab === 'explore') return null;

  const titles: Record<Exclude<typeof activeTab, 'explore'>, string> = {
    quests: 'Cozy Quests',
    boxes: 'Mystery Boxes',
    bag: 'Keepsake Bag',
    outfits: '4-Piece Outfits',
    fly: 'Fly to Pastel Islands',
  };

  const maxHeightClass =
    activeTab === 'outfits' ? 'max-h-[75dvh]' : 'max-h-[60dvh]';

  return (
    <section
      aria-label={titles[activeTab]}
      className={`cozy-sheet animate-pop-in flex ${maxHeightClass} w-full max-w-[366px] flex-col overflow-hidden`}
    >
      <div className="flex shrink-0 items-center justify-between border-b border-[#F4E3EC] px-4 py-3">
        <h2 className="font-display text-[15px] font-bold text-[#4A3846]">
          {titles[activeTab]}
        </h2>
        <button
          type="button"
          onClick={() => setActiveTab('explore')}
          aria-label="Close panel"
          className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FFF0F5] text-[#8E6C80] transition active:scale-90"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="cozy-scroll flex-1 p-3.5">
        {activeTab === 'quests' && <QuestsSheet />}
        {activeTab === 'boxes' && <BoxesSheet />}
        {activeTab === 'bag' && <BagSheet />}
        {activeTab === 'outfits' && <OutfitsSheet />}
        {activeTab === 'fly' && <FlySheet />}
      </div>
    </section>
  );
}
