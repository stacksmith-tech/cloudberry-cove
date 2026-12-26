import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Gift,
  Mail,
  MailOpen,
  Sparkles,
  X,
} from 'lucide-react';
import { FURNITURE_CATALOG } from '../data/furnitureCatalog';
import { isMailboxMessageForRole, useGameStore } from '../store/useGameStore';
import type { CottageSlotId, FurnitureItem, MailboxMessage } from '../types/game';
import { playCozyChime } from '../utils/sound';

function formatMailTime(timestamp: number): string {
  if (!timestamp || timestamp < 1_000_000_000_000) return 'Today';
  const diffMs = Date.now() - timestamp;
  if (diffMs < 60_000) return 'Just now';
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(timestamp).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
  });
}

function resolveSlotForFurniture(item: FurnitureItem | undefined): CottageSlotId | null {
  if (!item) return null;
  return item.slot === 'plant' ? 'plant-left' : item.slot;
}

export function MailboxModal() {
  const mailboxOpen = useGameStore((s) => s.mailboxOpen);
  const mailboxMessages = useGameStore((s) => s.mailboxMessages);
  const sceneLocation = useGameStore((s) => s.sceneLocation);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const syncMode = useGameStore((s) => s.syncMode);
  const userRole = useGameStore((s) => s.userRole);
  const localPersonaRole = useGameStore((s) => s.localPersonaRole);

  const activeRole = syncMode === 'supabase' ? userRole : localPersonaRole;

  const setMailboxOpen = useGameStore((s) => s.setMailboxOpen);
  const claimMailboxMessage = useGameStore((s) => s.claimMailboxMessage);
  const enterCottage = useGameStore((s) => s.enterCottage);
  const setDecorateMode = useGameStore((s) => s.setDecorateMode);
  const setSelectedCottageSlot = useGameStore((s) => s.setSelectedCottageSlot);

  const [justClaimedFurnitureId, setJustClaimedFurnitureId] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (!mailboxOpen) {
      setJustClaimedFurnitureId(null);
    }
  }, [mailboxOpen]);

  const furnitureById = useMemo(() => {
    const map = new Map<string, FurnitureItem>();
    for (const item of FURNITURE_CATALOG) {
      map.set(item.id, item);
    }
    return map;
  }, []);

  const unreadMessages = useMemo(
    () =>
      mailboxMessages
        .filter((m) => !m.claimed && isMailboxMessageForRole(m, activeRole))
        .sort((a, b) => b.createdAt - a.createdAt),
    [mailboxMessages, activeRole]
  );

  const claimedMessages = useMemo(
    () =>
      mailboxMessages
        .filter((m) => m.claimed && isMailboxMessageForRole(m, activeRole))
        .sort((a, b) => b.createdAt - a.createdAt),
    [mailboxMessages, activeRole]
  );

  if (!mailboxOpen) return null;

  const justClaimedItem = justClaimedFurnitureId
    ? furnitureById.get(justClaimedFurnitureId)
    : undefined;

  const handleClaim = (msg: MailboxMessage) => {
    claimMailboxMessage(msg.id);
    playCozyChime(soundEnabled);
    if (msg.furnitureGiftId) {
      setJustClaimedFurnitureId(msg.furnitureGiftId);
    }
  };

  const handleDecorateInCottage = (furnitureId?: string | null) => {
    const item = furnitureId ? furnitureById.get(furnitureId) : undefined;
    const targetSlot = resolveSlotForFurniture(item);
    setMailboxOpen(false);
    enterCottage();
    setDecorateMode(true);
    if (targetSlot) {
      setSelectedCottageSlot(targetSlot);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#4A3846]/25 p-4 backdrop-blur-[3px]"
      onClick={() => setMailboxOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Cloud Post Mailbox"
        className="cozy-card animate-pop-in flex max-h-[78dvh] w-full max-w-[356px] flex-col overflow-hidden bg-gradient-to-b from-[#FFFDF9] to-[#FFF5F7] p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 pb-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFEAF2] text-[#D65A8A] shadow-2xs">
              <Mail className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="font-display truncate text-base font-bold text-[#4A3846]">
                  Cloud Post
                </h2>
                {unreadMessages.length > 0 && (
                  <span className="rounded-full bg-[#D65A8A] px-2 py-0.5 text-[10px] leading-none font-extrabold text-white">
                    {unreadMessages.length} new
                  </span>
                )}
              </div>
              <p className="text-[11px] font-semibold text-[#7E6978]">
                Pastel postcards &amp; cozy surprises
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMailboxOpen(false)}
            aria-label="Close mailbox"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFF0F5] text-[#8E6C80] transition hover:bg-[#FFE4EE] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Postcards Body */}
        <div className="cozy-scroll flex min-h-0 flex-1 flex-col gap-3.5 pr-0.5">
          {/* Celebratory 1-tap Cottage CTA after claiming furniture on the island */}
          {justClaimedItem && sceneLocation === 'island' && (
            <div className="animate-pop-in rounded-[20px] border-2 border-[#BFEBD6] bg-gradient-to-r from-[#F1FCF6] to-[#FFF8FB] p-3 shadow-2xs">
              <div className="flex items-center gap-2">
                <span className="text-xl leading-none" aria-hidden="true">
                  {justClaimedItem.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-xs font-bold text-[#256C4B]">
                    {justClaimedItem.name} unlocked!
                  </div>
                  <p className="text-[11px] font-semibold text-[#5E7C6D]">
                    Ready to place inside your cozy cottage.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDecorateInCottage(justClaimedItem.id)}
                className="font-display mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#D65A8A] py-2 text-xs font-bold text-white shadow-[0_5px_14px_rgba(214,90,138,0.28)] transition hover:bg-[#C64D7C] active:scale-[0.98]"
              >
                <span>Decorate in Cottage →</span>
              </button>
            </div>
          )}

          {/* New Mail Section */}
          <section aria-label="New Mail" className="flex flex-col gap-2">
            <div className="flex items-center justify-between px-0.5">
              <h3 className="font-display text-[13px] font-bold text-[#4A3846]">
                New Mail
              </h3>
              <span className="rounded-full bg-[#FFEAF2] px-2 py-0.5 text-[10px] font-extrabold text-[#B84573]">
                {unreadMessages.length}
              </span>
            </div>

            {unreadMessages.length === 0 ? (
              <div className="rounded-[20px] border border-[#F3E3EC] bg-white/85 px-3.5 py-4 text-center">
                <p className="font-display text-xs font-bold text-[#4A3846]">
                  All postcards opened 💌
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-[#8A7383]">
                  New notes &amp; surprise gifts from your partner will pop up here!
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {unreadMessages.map((msg) => {
                  const giftItem = msg.furnitureGiftId
                    ? furnitureById.get(msg.furnitureGiftId)
                    : undefined;

                  return (
                    <article
                      key={msg.id}
                      className="rounded-[22px] border-2 border-[#F6D5E4] bg-gradient-to-br from-[#FFFDF9] via-[#FFF6FA] to-[#EFF8FF] p-3.5 shadow-[0_6px_18px_rgba(164,104,132,0.1)]"
                    >
                      {/* Postcard Header + Decorative Stamp */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFEAF2] px-2 py-0.5 text-[10px] font-extrabold text-[#B84573]">
                              <Sparkles className="h-2.5 w-2.5" />
                              From {msg.fromName}
                            </span>
                            <span className="text-[10px] font-bold text-[#957F8E]">
                              {formatMailTime(msg.createdAt)}
                            </span>
                          </div>
                        </div>

                        <span
                          aria-hidden="true"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-dashed border-[#EAB8CE] bg-white/90 text-base shadow-2xs"
                        >
                          💌
                        </span>
                      </div>

                      {/* Note Body */}
                      <p className="mt-2 break-words whitespace-pre-wrap text-[13px] leading-relaxed font-semibold text-[#4A3846]">
                        {msg.note}
                      </p>

                      {/* Reward Pills */}
                      {(msg.pearlsGift > 0 || giftItem) && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          {msg.pearlsGift > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#D4EAFB] bg-[#EEF7FF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#366F9D]">
                              <span>+{msg.pearlsGift} 🦪</span>
                            </span>
                          )}
                          {giftItem && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#C6EEDB] bg-[#ECFAF3] px-2.5 py-0.5 text-[11px] font-extrabold text-[#297452]">
                              <span>
                                🎁 {giftItem.emoji} {giftItem.name}
                              </span>
                            </span>
                          )}
                        </div>
                      )}

                      {/* Claim Button */}
                      <button
                        type="button"
                        onClick={() => handleClaim(msg)}
                        className="font-display mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#D65A8A] py-2 text-[13px] font-semibold text-white shadow-[0_6px_16px_rgba(214,90,138,0.3)] transition hover:bg-[#C64D7C] active:scale-[0.98]"
                      >
                        <Gift className="h-3.5 w-3.5" />
                        <span>Open &amp; Claim</span>
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Past Postcards Section */}
          {claimedMessages.length > 0 && (
            <section aria-label="Past Postcards" className="flex flex-col gap-2 pb-1">
              <div className="flex items-center justify-between px-0.5">
                <h3 className="font-display flex items-center gap-1.5 text-[13px] font-bold text-[#6E5968]">
                  <MailOpen className="h-3.5 w-3.5 text-[#A5899B]" />
                  <span>Past Postcards</span>
                </h3>
                <span className="rounded-full bg-[#F3EBF0] px-2 py-0.5 text-[10px] font-extrabold text-[#7E6978]">
                  {claimedMessages.length}
                </span>
              </div>

              <div className="flex flex-col gap-2">
                {claimedMessages.map((msg) => {
                  const giftItem = msg.furnitureGiftId
                    ? furnitureById.get(msg.furnitureGiftId)
                    : undefined;

                  return (
                    <article
                      key={msg.id}
                      className="rounded-[18px] border border-[#F2E3EB] bg-white/80 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display truncate text-[12px] font-bold text-[#5E4A58]">
                          From {msg.fromName}
                        </span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#E3F7ED] px-2 py-0.5 text-[9.5px] font-extrabold text-[#2D7A56]">
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                            Claimed
                          </span>
                          <span className="text-[10px] font-bold text-[#9A8493]">
                            {formatMailTime(msg.createdAt)}
                          </span>
                        </div>
                      </div>

                      <p className="mt-1.5 break-words whitespace-pre-wrap text-[12px] leading-snug font-semibold text-[#6F5B69]">
                        {msg.note}
                      </p>

                      {(msg.pearlsGift > 0 || giftItem) && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {msg.pearlsGift > 0 && (
                            <span className="rounded-full bg-[#F2F8FE] px-2 py-0.5 text-[10px] font-bold text-[#4B7DA6]">
                              +{msg.pearlsGift} 🦪
                            </span>
                          )}
                          {giftItem && (
                            <span className="rounded-full bg-[#EFFAF4] px-2 py-0.5 text-[10px] font-bold text-[#357B5A]">
                              🎁 {giftItem.name}
                            </span>
                          )}
                        </div>
                      )}

                      {giftItem && sceneLocation === 'island' && (
                        <button
                          type="button"
                          onClick={() => handleDecorateInCottage(giftItem.id)}
                          className="font-display mt-2 inline-flex items-center gap-1 rounded-full border border-[#F2D5E2] bg-[#FFF4F8] px-3 py-1 text-[11px] font-bold text-[#B84573] transition hover:bg-[#FFE8F1] active:scale-95"
                        >
                          <span>Decorate in Cottage</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
