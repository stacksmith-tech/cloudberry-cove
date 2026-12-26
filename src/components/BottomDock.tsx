import {
  Backpack,
  Compass,
  Gift,
  Plane,
  ScrollText,
  Shirt,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import type { TabId } from '../types/game';

const TABS: { id: TabId; label: string; Icon: typeof Compass }[] = [
  { id: 'explore', label: 'Explore', Icon: Compass },
  { id: 'quests', label: 'Quests', Icon: ScrollText },
  { id: 'boxes', label: 'Boxes', Icon: Gift },
  { id: 'bag', label: 'Bag', Icon: Backpack },
  { id: 'outfits', label: 'Outfits', Icon: Shirt },
  { id: 'fly', label: 'Fly', Icon: Plane },
];

export function BottomDock() {
  const activeTab = useGameStore((s) => s.activeTab);
  const exploreMinimized = useGameStore((s) => s.exploreMinimized);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  return (
    <nav
      aria-label="Primary Island Navigation"
      className="cozy-pill grid w-full max-w-[366px] grid-cols-6 items-center gap-0.5 p-1.5"
    >
      {TABS.map(({ id, label, Icon }) => {
        const active = activeTab === id;
        const title =
          id === 'explore' && active
            ? exploreMinimized
              ? 'Tap Explore to show quest card'
              : 'Tap Explore again to minimize'
            : undefined;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            aria-current={active ? 'page' : undefined}
            title={title}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 transition active:scale-95 ${
              active
                ? 'bg-[#D65A8A] text-white shadow-[0_4px_12px_rgba(214,90,138,0.32)]'
                : 'text-[#7A6474] hover:bg-[#FFF0F5]'
            }`}
          >
            <Icon className="h-4 w-4 stroke-[2.2]" />
            <span className="text-[10px] leading-none font-bold tracking-tight">
              {label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
