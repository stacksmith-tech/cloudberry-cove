import { useState } from 'react';
import { Gift, Sparkles, Star, X } from 'lucide-react';
import { MYSTERY_BOXES } from '../data/catalog';
import { useGameStore } from '../store/useGameStore';
import { playCozyChime } from '../utils/sound';

interface RevealResult {
  nonce: number;
  boxName: string;
  rewardTitle: string;
  rewardEmoji: string;
  rarity: 'Cozy' | 'Sweet' | 'Rare';
  bonusPearls: number;
  bonusStars: number;
}

const RARITY_STYLES: Record<'Cozy' | 'Sweet' | 'Rare', string> = {
  Cozy: 'bg-[#E3F7ED] text-[#2F7556]',
  Sweet: 'bg-[#FFEAF2] text-[#B84371]',
  Rare: 'bg-[#EFE7FF] text-[#6645A8]',
};

const CHEST_ODDS_LABEL: Record<string, string> = {
  'box-berry-pouch': '14% Rare · +2–3 Pearls',
  'box-shell-capsule': '30% Rare · +4 Pearls',
  'box-starlight-chest': '55% Rare · +7 Pearls',
};

export function BoxesSheet() {
  const stars = useGameStore((s) => s.stars);
  const pearls = useGameStore((s) => s.pearls);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const openMysteryBox = useGameStore((s) => s.openMysteryBox);

  const [reveal, setReveal] = useState<RevealResult | null>(null);

  const handleOpen = (boxId: string, fallbackBoxName: string) => {
    const res = openMysteryBox(boxId);
    if (!res.ok) return;

    playCozyChime(soundEnabled);
    setReveal({
      nonce: Date.now(),
      boxName: res.boxName ?? fallbackBoxName,
      rewardTitle: res.rewardTitle ?? 'Island Keepsake',
      rewardEmoji: res.rewardEmoji ?? '✨',
      rarity: res.rarity ?? 'Cozy',
      bonusPearls: res.bonusPearls ?? 0,
      bonusStars: res.bonusStars ?? 0,
    });
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Celebratory Reward Reveal Banner */}
      {reveal && (
        <div
          key={reveal.nonce}
          role="status"
          aria-live="polite"
          className="animate-pop-in relative overflow-hidden rounded-2xl border-2 border-[#F8CCE0] bg-gradient-to-br from-[#FFF9FC] via-[#FFF0F6] to-[#F3ECFF] p-3.5 shadow-[0_8px_22px_rgba(214,90,138,0.16)]"
        >
          <button
            type="button"
            onClick={() => setReveal(null)}
            aria-label="Dismiss reward banner"
            className="absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/85 text-[#8E6C80] transition active:scale-90"
          >
            <X className="h-3.5 w-3.5" />
          </button>

          <div className="flex items-center gap-3 pr-5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-white bg-gradient-to-br from-[#FFE5F0] via-white to-[#DFF2FF] text-3xl shadow-sm">
              {reveal.rewardEmoji}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-extrabold tracking-wide text-[#C24B79] uppercase">
                  {reveal.boxName}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${RARITY_STYLES[reveal.rarity]}`}
                >
                  {reveal.rarity}
                </span>
              </div>

              <div className="font-display mt-0.5 truncate text-[15px] font-bold text-[#4A3846]">
                {reveal.rewardTitle}
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {reveal.bonusPearls > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#CBE7FA] bg-white/95 px-2.5 py-0.5 text-[11px] font-extrabold text-[#4687B8] shadow-2xs">
                    <Sparkles className="h-3 w-3 text-[#79BCEB]" />+{reveal.bonusPearls} Pearls
                  </span>
                )}
                {reveal.bonusStars > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#FBE3A5] bg-white/95 px-2.5 py-0.5 text-[11px] font-extrabold text-[#B57B1B] shadow-2xs">
                    <Star className="h-3 w-3 fill-[#FFD166] text-[#E6A732]" />+{reveal.bonusStars} Stars
                  </span>
                )}
                <span className="text-[10px] font-bold text-[#8A7383]">
                  Added to Bag!
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cozy Mystery Chests List */}
      <div className="flex flex-col gap-2.5">
        {MYSTERY_BOXES.map((box) => {
          const canAfford = stars >= box.costStars && pearls >= box.costPearls;
          const oddsHint =
            CHEST_ODDS_LABEL[box.id] ?? 'Bonus Pearls + Cozy/Sweet/Rare keepsakes';

          return (
            <div
              key={box.id}
              className="flex items-center gap-3 rounded-2xl border border-[#F5E6EE] bg-white/95 p-3 shadow-2xs"
            >
              {/* Chest Emblem */}
              <div
                className="relative flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border-2 border-white text-2xl shadow-xs"
                style={{ backgroundColor: box.accent }}
              >
                <span>{box.emoji}</span>
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-white text-[9px] shadow-2xs"
                >
                  ✨
                </span>
              </div>

              {/* Chest Info & Odds */}
              <div className="min-w-0 flex-1">
                <div className="font-display truncate text-sm font-bold text-[#4A3846]">
                  {box.name}
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-[#7E6978]">
                  {box.subtitle}
                </p>
                <div className="mt-1 inline-flex max-w-full items-center gap-1 rounded-full bg-[#FFF5F8] px-2 py-0.5 text-[9.5px] font-bold text-[#A56280]">
                  <Sparkles className="h-2.5 w-2.5 shrink-0 text-[#79BCEB]" />
                  <span className="truncate">{oddsHint}</span>
                </div>
              </div>

              {/* Open CTA */}
              <button
                type="button"
                onClick={() => handleOpen(box.id, box.name)}
                className={`font-display flex shrink-0 flex-col items-center justify-center rounded-2xl px-3 py-2 text-xs font-bold transition active:scale-95 ${
                  canAfford
                    ? 'bg-[#D65A8A] text-white shadow-[0_5px_12px_rgba(214,90,138,0.28)] hover:bg-[#C64D7C]'
                    : 'bg-[#F5EBF0] text-[#9E8796]'
                }`}
              >
                <span className="flex items-center gap-1">
                  <Gift className="h-3.5 w-3.5" />
                  Open
                </span>
                <span className="mt-0.5 flex items-center gap-1 text-[10px] font-extrabold opacity-95">
                  {box.costStars > 0 && (
                    <span className="inline-flex items-center gap-0.5">
                      <Star className="h-2.5 w-2.5 fill-current" />
                      {box.costStars}
                    </span>
                  )}
                  {box.costPearls > 0 && (
                    <span className="inline-flex items-center gap-0.5">
                      <Sparkles className="h-2.5 w-2.5" />
                      {box.costPearls}
                    </span>
                  )}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
