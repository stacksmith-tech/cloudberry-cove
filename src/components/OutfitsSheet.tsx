import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Eye,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import { OUTFIT_CATALOG, OUTFIT_SETS } from '../data/catalog';
import { useGameStore } from '../store/useGameStore';
import type {
  AvatarSpecies,
  EquippedOutfit,
  OutfitPiece,
  OutfitSetId,
  OutfitSlot,
} from '../types/game';
import { playCozyChime } from '../utils/sound';
import { WardrobeStage } from './WardrobeStage';

const SLOT_ORDER: OutfitSlot[] = ['hat', 'top', 'bottom', 'accessory'];

const SLOT_LABELS: Record<OutfitSlot, string> = {
  hat: 'Hat',
  top: 'Top',
  bottom: 'Bottom',
  accessory: 'Accessory',
};

export function OutfitsSheet() {
  const pearls = useGameStore((s) => s.pearls);
  const unlockedOutfitIds = useGameStore((s) => s.unlockedOutfitIds);
  const syncMode = useGameStore((s) => s.syncMode);
  const userRole = useGameStore((s) => s.userRole);
  const localPersonaRole = useGameStore((s) => s.localPersonaRole);
  const equippedOutfit = useGameStore((s) => s.equippedOutfit);
  const partnerEquippedOutfit = useGameStore((s) => s.partnerEquippedOutfit);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const unlockOutfitPiece = useGameStore((s) => s.unlockOutfitPiece);
  const toggleEquipOutfitPiece = useGameStore((s) => s.toggleEquipOutfitPiece);
  const equipOutfitSet = useGameStore((s) => s.equipOutfitSet);

  const activeRole = syncMode === 'supabase' ? userRole : localPersonaRole;
  const activeSpecies: AvatarSpecies = activeRole === 'partner' ? 'bear' : 'cloud-pup';
  const activeEquipped = activeRole === 'partner' ? partnerEquippedOutfit : equippedOutfit;

  const [activeSlot, setActiveSlot] = useState<OutfitSlot | null>(null);
  const [collectionFilter, setCollectionFilter] = useState<'all' | OutfitSetId>('all');
  const [selectedSetId, setSelectedSetId] = useState<OutfitSetId>(
    OUTFIT_SETS[0]?.id ?? 'cloud-post'
  );
  const [previewOutfit, setPreviewOutfit] = useState<EquippedOutfit | null>(null);
  const [previewLabel, setPreviewLabel] = useState<string | null>(null);

  useEffect(() => {
    setPreviewOutfit(null);
    setPreviewLabel(null);
  }, [activeRole]);

  const pieceById = useMemo(() => {
    const map = new Map<string, OutfitPiece>();
    for (const piece of OUTFIT_CATALOG) {
      map.set(piece.id, piece);
    }
    return map;
  }, []);

  const unlockedSet = useMemo(
    () => new Set(unlockedOutfitIds),
    [unlockedOutfitIds]
  );

  const visibleSets = useMemo(
    () =>
      collectionFilter === 'all'
        ? OUTFIT_SETS
        : OUTFIT_SETS.filter((set) => set.id === collectionFilter),
    [collectionFilter]
  );

  const selectedSet = useMemo(
    () => OUTFIT_SETS.find((s) => s.id === selectedSetId) ?? OUTFIT_SETS[0],
    [selectedSetId]
  );

  const clearPreview = () => {
    setPreviewOutfit(null);
    setPreviewLabel(null);
  };

  const previewFullSet = (setId: OutfitSetId) => {
    const setObj = OUTFIT_SETS.find((s) => s.id === setId);
    if (!setObj) return;
    setPreviewOutfit({
      hat: setObj.pieceIds.hat,
      top: setObj.pieceIds.top,
      bottom: setObj.pieceIds.bottom,
      accessory: setObj.pieceIds.accessory,
    });
    setPreviewLabel(setObj.name);
  };

  const previewSinglePiece = (piece: OutfitPiece) => {
    const base = previewOutfit ?? activeEquipped;
    setPreviewOutfit({
      ...base,
      [piece.slot]: piece.id,
    });
    setPreviewLabel(piece.name);
  };

  const handleCollectionChange = (val: 'all' | OutfitSetId) => {
    setCollectionFilter(val);
    if (val !== 'all') {
      setSelectedSetId(val);
    }
  };

  const handleSelectSetCard = (setId: OutfitSetId) => {
    setSelectedSetId(setId);
    const setObj = OUTFIT_SETS.find((s) => s.id === setId);
    if (!setObj) return;

    if (activeSlot) {
      const piece = pieceById.get(setObj.pieceIds[activeSlot]);
      if (piece) {
        previewSinglePiece(piece);
        return;
      }
    }
    previewFullSet(setId);
  };

  const handleBuyPiece = (piece: OutfitPiece) => {
    const ok = unlockOutfitPiece(piece.id);
    if (ok) {
      playCozyChime(soundEnabled);
      clearPreview();
    }
  };

  const handleToggleWearPiece = (piece: OutfitPiece) => {
    toggleEquipOutfitPiece(piece.id);
    playCozyChime(soundEnabled);
    clearPreview();
  };

  const handleEquipFullSet = (setId: OutfitSetId) => {
    equipOutfitSet(setId);
    playCozyChime(soundEnabled);
    clearPreview();
  };

  const selectedSetPieces = useMemo(() => {
    if (!selectedSet) return [];
    return SLOT_ORDER.map((slot) => ({
      slot,
      piece: pieceById.get(selectedSet.pieceIds[slot]) ?? null,
    })).filter(
      (entry): entry is { slot: OutfitSlot; piece: OutfitPiece } =>
        entry.piece !== null
    );
  }, [pieceById, selectedSet]);

  const selectedSetOwnedCount = selectedSetPieces.filter(({ piece }) =>
    unlockedSet.has(piece.id)
  ).length;

  const isSelectedSetFullyWorn =
    selectedSet !== undefined &&
    SLOT_ORDER.every(
      (slot) => activeEquipped[slot] === selectedSet.pieceIds[slot]
    );

  return (
    <div className="flex w-full min-w-0 flex-col gap-2.5 overflow-x-hidden">
      {/* Live 3D Turntable Stage with Left Slot Toggles */}
      <WardrobeStage
        species={activeSpecies}
        activeSlot={activeSlot}
        onSelectSlot={setActiveSlot}
        equippedOutfit={activeEquipped}
        previewOutfit={previewOutfit}
        previewLabel={previewLabel}
        onClearPreview={clearPreview}
        pearls={pearls}
      />

      {/* Filter Bar: Collection Dropdown + Slot Quick-Toggle */}
      <div className="flex items-center justify-between gap-2">
        <div className="relative min-w-0 flex-1">
          <select
            aria-label="Filter outfit collections"
            value={collectionFilter}
            onChange={(e) =>
              handleCollectionChange(e.target.value as 'all' | OutfitSetId)
            }
            className="font-display w-full appearance-none truncate rounded-full border border-[#F0DDE7] bg-[#FFFDF9] py-1.5 pr-7 pl-3 text-[11px] font-semibold text-[#4A3846] shadow-2xs outline-none focus:border-[#D65A8A]"
          >
            <option value="all">All collections (6)</option>
            {OUTFIT_SETS.map((set) => (
              <option key={set.id} value={set.id}>
                {set.emoji} {set.name}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#B8688C]"
          />
        </div>

        <button
          type="button"
          onClick={() => setActiveSlot(null)}
          className={`font-display inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition active:scale-95 ${
            activeSlot
              ? 'border-[#D65A8A] bg-[#FFEBF3] text-[#BA4573]'
              : 'border-[#F0DDE7] bg-[#FFF5F7] text-[#7E6978]'
          }`}
        >
          <span>{activeSlot ? SLOT_LABELS[activeSlot] : 'All slots'}</span>
          {activeSlot && <X className="h-3 w-3" />}
        </button>
      </div>

      {/* 3-Column Grid of the 6 Procedural 4-Piece Outfit Sets */}
      <div className="grid w-full grid-cols-3 gap-2">
        {visibleSets.map((set) => {
          const setPieces = SLOT_ORDER.map((slot) =>
            pieceById.get(set.pieceIds[slot])
          ).filter((p): p is OutfitPiece => Boolean(p));

          const ownedCount = setPieces.filter((p) => unlockedSet.has(p.id)).length;
          const allOwned = ownedCount === 4;
          const remainingPearls = setPieces
            .filter((p) => !unlockedSet.has(p.id))
            .reduce((sum, p) => sum + p.costPearls, 0);

          const isSelected = selectedSet?.id === set.id;
          const activeSlotPiece = activeSlot
            ? pieceById.get(set.pieceIds[activeSlot]) ?? null
            : null;
          const slotOwned = activeSlotPiece
            ? unlockedSet.has(activeSlotPiece.id)
            : false;
          const slotEquipped = activeSlotPiece
            ? activeEquipped[activeSlotPiece.slot] === activeSlotPiece.id
            : false;
          const canAffordSlot = activeSlotPiece
            ? pearls >= activeSlotPiece.costPearls
            : false;

          return (
            <div
              key={set.id}
              className={`flex min-w-0 flex-col rounded-[20px] border p-2 transition ${
                isSelected
                  ? 'border-[#D65A8A] bg-[#FFF4F8] shadow-[0_4px_14px_rgba(214,90,138,0.14)]'
                  : 'border-[#F3E2EB] bg-[#FFFDF9] hover:border-[#E8C5D6]'
              }`}
            >
              {/* Select & Preview Area */}
              <button
                type="button"
                onClick={() => handleSelectSetCard(set.id)}
                className="flex w-full min-w-0 flex-col items-center text-center focus:outline-none"
              >
                {/* Top Progress Pill */}
                <div className="mb-1 flex w-full items-center justify-end">
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9px] leading-none font-extrabold ${
                      allOwned
                        ? 'bg-[#DCF6EA] text-[#226B4B]'
                        : 'bg-[#FFF0F6] text-[#B84976]'
                    }`}
                  >
                    {allOwned ? '✓ Mine' : `${ownedCount}/4`}
                  </span>
                </div>

                {/* Styled Pastel Emblem Swatch */}
                <div
                  className="relative flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-white shadow-xs"
                  style={{
                    background: `linear-gradient(135deg, ${set.accent}, ${set.badgeColor})`,
                  }}
                >
                  <span className="text-xl leading-none" role="img" aria-label={set.name}>
                    {set.emoji}
                  </span>
                </div>

                {/* 4-Piece Mini Palette Dots */}
                <div className="mt-1.5 flex items-center justify-center gap-1">
                  {setPieces.map((p) => (
                    <span
                      key={p.id}
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full border border-white shadow-2xs"
                      style={{ backgroundColor: p.color }}
                    />
                  ))}
                </div>

                {/* Set Name */}
                <div className="font-display mt-1 w-full truncate text-[11px] font-bold text-[#4A3846]">
                  {set.name}
                </div>

                {/* Cost line when browsing All slots */}
                {!activeSlot && (
                  <div className="mt-0.5 flex items-center justify-center gap-0.5 text-[10px] font-bold text-[#7E6978]">
                    {allOwned ? (
                      <span className="text-[#358563]">Full set</span>
                    ) : (
                      <>
                        <Sparkles className="h-2.5 w-2.5 text-[#6DB4E8]" />
                        <span>{remainingPearls}</span>
                      </>
                    )}
                  </div>
                )}
              </button>

              {/* 1-Tap Action Button when a Left Slot Toggle is Active */}
              {activeSlot && activeSlotPiece && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSetId(set.id);
                    if (slotOwned) {
                      handleToggleWearPiece(activeSlotPiece);
                    } else {
                      handleBuyPiece(activeSlotPiece);
                    }
                  }}
                  className={`font-display mt-1.5 flex w-full items-center justify-center gap-0.5 rounded-full py-1 text-[10px] font-bold transition active:scale-95 ${
                    slotEquipped
                      ? 'bg-[#8ED9B8] text-[#1F563E]'
                      : slotOwned
                        ? 'bg-[#FFEAF2] text-[#BD4675]'
                        : canAffordSlot
                          ? 'bg-[#D65A8A] text-white'
                          : 'bg-[#F3E7EE] text-[#9A8292]'
                  }`}
                >
                  {slotEquipped ? (
                    <>
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                      <span>Wearing</span>
                    </>
                  ) : slotOwned ? (
                    <span>Wear</span>
                  ) : (
                    <>
                      <Sparkles className="h-2.5 w-2.5" />
                      <span>{activeSlotPiece.costPearls}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Inline 4-Piece Detail Strip for Selected Set */}
      {selectedSet && (
        <div className="rounded-[22px] border border-[#F2DFE8] bg-[#FFFDF9] p-3 shadow-2xs">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-base leading-none">{selectedSet.emoji}</span>
                <h3 className="font-display truncate text-[13px] font-bold text-[#4A3846]">
                  {selectedSet.name}
                </h3>
                <span
                  className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold ${
                    selectedSetOwnedCount === 4
                      ? 'bg-[#DCF6EA] text-[#226B4B]'
                      : 'bg-[#FFF0F6] text-[#B84976]'
                  }`}
                >
                  {selectedSetOwnedCount === 4
                    ? '✓ Mine'
                    : `${selectedSetOwnedCount}/4`}
                </span>
              </div>
              <p className="mt-0.5 text-[10px] leading-snug text-[#7E6978]">
                {selectedSet.description}
              </p>
            </div>

            {selectedSetOwnedCount === 4 ? (
              <button
                type="button"
                onClick={() => handleEquipFullSet(selectedSet.id)}
                className={`font-display shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold transition active:scale-95 ${
                  isSelectedSetFullyWorn
                    ? 'bg-[#8ED9B8] text-[#1F563E]'
                    : 'bg-[#D65A8A] text-white'
                }`}
              >
                {isSelectedSetFullyWorn ? 'Wearing Set' : 'Wear Set'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => previewFullSet(selectedSet.id)}
                className="font-display inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EDF6FF] px-2.5 py-1 text-[10px] font-bold text-[#3D74A3] transition active:scale-95"
              >
                <Eye className="h-3 w-3" />
                <span>Try Set</span>
              </button>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            {selectedSetPieces.map(({ slot, piece }) => {
              const owned = unlockedSet.has(piece.id);
              const equipped = activeEquipped[slot] === piece.id;
              const isPreviewed = previewOutfit?.[slot] === piece.id;
              const isHighlightedSlot = activeSlot === slot;
              const canAfford = pearls >= piece.costPearls;

              return (
                <div
                  key={piece.id}
                  className={`flex items-center justify-between gap-2 rounded-2xl border px-2.5 py-2 transition ${
                    isHighlightedSlot
                      ? 'border-[#D65A8A]/70 bg-[#FFF3F8]'
                      : equipped
                        ? 'border-[#BCEAD5] bg-[#F5FCF8]'
                        : 'border-[#F4E4ED] bg-[#FFF9FB]'
                  }`}
                >
                  {/* Tap piece info to live-preview on turntable */}
                  <button
                    type="button"
                    onClick={() => previewSinglePiece(piece)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left focus:outline-none"
                  >
                    <span
                      aria-hidden="true"
                      className="h-7 w-7 shrink-0 rounded-xl border-2 border-white shadow-2xs"
                      style={{
                        background: `linear-gradient(135deg, ${piece.color}, ${piece.accentColor})`,
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <span className="rounded-full bg-white px-1.5 py-0.2 text-[9px] font-extrabold text-[#8A7383] shadow-2xs">
                          {SLOT_LABELS[slot]}
                        </span>
                        {isPreviewed && !equipped && (
                          <span className="rounded-full bg-[#E8F4FF] px-1.5 py-0.2 text-[9px] font-bold text-[#3D74A3]">
                            Preview
                          </span>
                        )}
                      </div>
                      <div className="font-display mt-0.5 truncate text-[11px] font-bold text-[#4A3846]">
                        {piece.name}
                      </div>
                    </div>
                  </button>

                  {/* Buy / Wear / Wearing Action Button */}
                  {owned ? (
                    <button
                      type="button"
                      onClick={() => handleToggleWearPiece(piece)}
                      className={`font-display shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition active:scale-95 ${
                        equipped
                          ? 'bg-[#8ED9B8] text-[#1F563E]'
                          : 'bg-[#FFEAF2] text-[#BD4675]'
                      }`}
                    >
                      {equipped ? 'Wearing' : 'Wear'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleBuyPiece(piece)}
                      className={`font-display inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-bold transition active:scale-95 ${
                        canAfford
                          ? 'bg-[#D65A8A] text-white shadow-2xs'
                          : 'bg-[#F2E6ED] text-[#9A8292]'
                      }`}
                    >
                      {!canAfford && <Lock className="h-2.5 w-2.5 shrink-0" />}
                      <span>Buy · {piece.costPearls} Pearls</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
