import { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Eye,
  Gift,
  Heart,
  LogOut,
  Mail,
  Pencil,
  Send,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { ISLANDS } from '../data/catalog';
import { FURNITURE_CATALOG } from '../data/furnitureCatalog';
import { useGameStore } from '../store/useGameStore';
import {
  BOUNTY_PRESETS,
  type BountyPreset,
  type Quest,
  type QuestCategory,
  type QuestPace,
  type QuestPriority,
} from '../types/game';
import { playCozyChime } from '../utils/sound';
import { RewardToastBanner } from './RewardToastBanner';

const PARTNER_CATEGORIES: QuestCategory[] = ['Life', 'Health', 'Errands', 'Fun'];

const CATEGORY_STYLES: Record<QuestCategory, string> = {
  Life: 'bg-[#FFEAF2] text-[#B84573]',
  Health: 'bg-[#E3F7ED] text-[#357D5D]',
  Errands: 'bg-[#E4F2FF] text-[#3A6F99]',
  Fun: 'bg-[#FFF3DA] text-[#9A6A24]',
  Wellness: 'bg-[#E3F7ED] text-[#357D5D]',
  Home: 'bg-[#E4F2FF] text-[#3A6F99]',
  'Self-Care': 'bg-[#FFEAF2] text-[#B84573]',
  Focus: 'bg-[#F0E9FF] text-[#664A9E]',
  Kindness: 'bg-[#FFF3DA] text-[#9A6A24]',
};

const PRIORITIES: { value: QuestPriority; label: string; badgeClass: string }[] = [
  { value: 'low', label: 'Low', badgeClass: 'bg-[#EEF7FF] text-[#4A7AA3]' },
  { value: 'normal', label: 'Normal', badgeClass: 'bg-[#F5EEF3] text-[#735D6C]' },
  { value: 'high', label: 'High', badgeClass: 'bg-[#FFE5EC] text-[#C2406E]' },
];

const PACES: { value: QuestPace; label: string }[] = [
  { value: 'gentle', label: 'Gentle' },
  { value: 'today', label: 'Today' },
  { value: 'anytime', label: 'Anytime' },
];

function clampBounty(raw: string, fallback: number): number {
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.max(0, Math.min(999, parsed));
}

function getCompletedTimestamp(quest: Quest): number {
  return quest.completedAt ?? quest.createdAt ?? 0;
}

function formatFriendlyTime(timestamp: number): string {
  if (!timestamp) return 'Just now';
  const diffMs = Date.now() - timestamp;
  if (diffMs < 45_000) return 'Just now';
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 12) return `${diffHr}h ago`;
  return new Date(timestamp).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getPriorityMeta(priority?: QuestPriority) {
  return PRIORITIES.find((p) => p.value === (priority ?? 'normal')) ?? PRIORITIES[1];
}

function getPaceLabel(pace?: QuestPace): string {
  return PACES.find((p) => p.value === (pace ?? 'today'))?.label ?? 'Today';
}

interface EditDraft {
  title: string;
  category: QuestCategory;
  priority: QuestPriority;
  pace: QuestPace;
  starInput: string;
  pearlInput: string;
}

export function PartnerModeView() {
  const quests = useGameStore((s) => s.quests);
  const stars = useGameStore((s) => s.stars);
  const pearls = useGameStore((s) => s.pearls);
  const level = useGameStore((s) => s.level);
  const hearts = useGameStore((s) => s.hearts);
  const activeIslandId = useGameStore((s) => s.activeIslandId);
  const partnerName = useGameStore((s) => s.partnerName);
  const cottageState = useGameStore((s) => s.cottageState);
  const mailboxMessages = useGameStore((s) => s.mailboxMessages);
  const syncMode = useGameStore((s) => s.syncMode);
  const userRole = useGameStore((s) => s.userRole);
  const localPersonaRole = useGameStore((s) => s.localPersonaRole);
  const realtimeConnected = useGameStore((s) => s.realtimeConnected);
  const soundEnabled = useGameStore((s) => s.soundEnabled);

  const activeRole = syncMode === 'supabase' ? userRole : localPersonaRole;
  const recipientRole = activeRole === 'partner' ? 'player' : 'partner';
  const recipientLabel = recipientRole === 'partner' ? `🐻 ${partnerName}` : '🐶 Cloud-Pup';
  const senderDisplayName = activeRole === 'partner' ? partnerName || 'Mochi' : 'Cloud-Pup';

  const setViewMode = useGameStore((s) => s.setViewMode);
  const addPartnerQuest = useGameStore((s) => s.addPartnerQuest);
  const editQuest = useGameStore((s) => s.editQuest);
  const deleteQuest = useGameStore((s) => s.deleteQuest);
  const sendPartnerMail = useGameStore((s) => s.sendPartnerMail);
  const signOut = useGameStore((s) => s.signOut);

  // Cloud Post Gift & Note state
  const [mailNote, setMailNote] = useState('');
  const [selectedFurnitureGiftId, setSelectedFurnitureGiftId] = useState<string>('');

  // Quick-add form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<QuestCategory>('Life');
  const [priority, setPriority] = useState<QuestPriority>('normal');
  const [pace, setPace] = useState<QuestPace>('today');
  const [starInput, setStarInput] = useState('10');
  const [pearlInput, setPearlInput] = useState('5');

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EditDraft | null>(null);

  const currentIsland = ISLANDS.find((i) => i.id === activeIslandId) ?? ISLANDS[0];

  const activeQuests = useMemo(
    () =>
      quests.filter(
        (q) => !q.completed && q.assignedTo === recipientRole && q.createdBy === activeRole
      ),
    [quests, recipientRole, activeRole]
  );

  const completedQuests = useMemo(
    () =>
      quests
        .filter(
          (q) => q.completed && q.assignedTo === recipientRole && q.createdBy === activeRole
        )
        .sort((a, b) => getCompletedTimestamp(b) - getCompletedTimestamp(a)),
    [quests, recipientRole, activeRole]
  );

  const sentPostcards = useMemo(
    () =>
      mailboxMessages
        .filter((m) => m.fromRole === activeRole || m.toRole === recipientRole)
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 5),
    [mailboxMessages, activeRole, recipientRole]
  );

  const giftableFurniture = useMemo(
    () => FURNITURE_CATALOG.filter((f) => f.partnerGiftable),
    []
  );

  const unlockedFurnitureSet = useMemo(
    () => new Set(cottageState.unlockedFurnitureIds),
    [cottageState.unlockedFurnitureIds]
  );

  const starReward = clampBounty(starInput, 0);
  const pearlReward = clampBounty(pearlInput, 0);

  const handleSelectPreset = (preset: BountyPreset) => {
    setStarInput(String(preset.starReward));
    setPearlInput(String(preset.pearlReward));
  };

  const handleSendMailGift = (amount: number) => {
    playCozyChime(soundEnabled);
    void sendPartnerMail({
      note: mailNote.trim() || 'A little pearl surprise for your cozy day!',
      pearlsGift: amount,
      furnitureGiftId: selectedFurnitureGiftId || null,
      fromName: senderDisplayName,
      toRole: recipientRole,
    });
    setMailNote('');
    setSelectedFurnitureGiftId('');
  };

  const handleCreateQuest = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;

    void addPartnerQuest({
      title: clean.slice(0, 100),
      category,
      priority,
      pace,
      starReward: clampBounty(starInput, 10),
      pearlReward: clampBounty(pearlInput, 5),
      assignedTo: recipientRole,
    });
    playCozyChime(soundEnabled);
    setTitle('');
  };

  const startEditing = (quest: Quest) => {
    setEditingId(quest.id);
    setEditDraft({
      title: quest.title,
      category: quest.category,
      priority: quest.priority ?? 'normal',
      pace: quest.pace ?? 'today',
      starInput: String(quest.starReward),
      pearlInput: String(quest.pearlReward),
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditDraft(null);
  };

  const handleSaveEdit = (e: React.FormEvent, questId: string) => {
    e.preventDefault();
    if (!editDraft) return;
    const clean = editDraft.title.trim();
    if (!clean) return;

    void editQuest(questId, {
      title: clean.slice(0, 100),
      category: editDraft.category,
      priority: editDraft.priority,
      pace: editDraft.pace,
      starReward: clampBounty(editDraft.starInput, 0),
      pearlReward: clampBounty(editDraft.pearlInput, 0),
    });
    playCozyChime(soundEnabled);
    setEditingId(null);
    setEditDraft(null);
  };

  const handleDelete = (questId: string) => {
    if (editingId === questId) {
      cancelEditing();
    }
    void deleteQuest(questId);
  };

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-gradient-to-b from-[#D9EEFF] via-[#FFF5F7] to-[#FFFDF9] text-[#4A3846]">
      {/* Sticky Top Header Bar */}
      <header
        className="z-20 shrink-0 border-b border-white/80 bg-[#FFFDF9]/85 backdrop-blur-md"
        style={{
          paddingTop: 'calc(var(--safe-top) + 10px)',
          paddingBottom: '10px',
          paddingLeft: 'calc(var(--safe-left) + 12px)',
          paddingRight: 'calc(var(--safe-right) + 12px)',
        }}
      >
        <div className="mx-auto flex w-full max-w-[440px] flex-col gap-2">
          {/* Row 1: Title + Live Status + Preview Island + Sign Out */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFE4EE] text-[#D65A8A] shadow-2xs">
                <Heart className="h-4 w-4 fill-[#F06B9D] text-[#D65A8A]" />
              </span>
              <div className="min-w-0">
                <h1 className="font-display truncate text-[16px] leading-tight font-bold text-[#4A3846]">
                  Partner Mode
                </h1>
                <div className="mt-0.5 flex items-center gap-1.5">
                  {syncMode === 'supabase' ? (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        realtimeConnected
                          ? 'bg-[#E3F7ED] text-[#2D7A56]'
                          : 'bg-[#FFF3DA] text-[#9A6A24]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          realtimeConnected ? 'bg-[#2FC476]' : 'bg-[#E6A732]'
                        }`}
                      />
                      {realtimeConnected ? 'Realtime Live' : 'Syncing…'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F3EBF0] px-2 py-0.5 text-[10px] font-extrabold text-[#7E6978]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#B59EAD]" />
                      Local Dev
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setViewMode('island')}
                className="font-display inline-flex items-center gap-1.5 rounded-full border border-[#EBD6E2] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#4A3846] shadow-2xs transition hover:border-[#D65A8A]/50 hover:bg-[#FFF5F8] active:scale-95"
              >
                <Eye className="h-3.5 w-3.5 text-[#D65A8A]" />
                <span>Preview Island</span>
              </button>

              {syncMode === 'supabase' && (
                <button
                  type="button"
                  onClick={() => void signOut()}
                  aria-label="Sign out"
                  title="Sign out"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#EBD6E2] bg-white text-[#7E6978] shadow-2xs transition hover:bg-[#FFF5F8] hover:text-[#D65A8A] active:scale-95"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Her Live Currency & Level Pill */}
          <div className="flex items-center justify-between gap-2 rounded-full border border-[#F3E2EC] bg-[#FFF8FA] px-3 py-1.5">
            <div className="flex items-center gap-2 text-[11px] font-extrabold text-[#4A3846]">
              <span className="font-display rounded-full bg-[#D65A8A] px-2 py-0.5 text-[10px] font-bold text-white">
                Lv.{level}
              </span>
              <span
                className="inline-flex items-center gap-0.5"
                aria-label={`${stars} stars`}
              >
                <Star className="h-3.5 w-3.5 fill-[#FFD166] text-[#E6A732]" />
                <span>{stars}</span>
              </span>
              <span className="h-3 w-[1px] bg-[#EDD8E4]" />
              <span
                className="inline-flex items-center gap-0.5 text-[#467FA8]"
                aria-label={`${pearls} pearls`}
              >
                <span aria-hidden="true">🦪</span>
                <span>{pearls}</span>
              </span>
            </div>

            <div className="flex min-w-0 items-center gap-1.5 text-[10px] font-bold text-[#8A7383]">
              <span className="truncate">{currentIsland.name}</span>
              <span className="shrink-0 text-[#D65A8A]">· {hearts}/5 ♥</span>
            </div>
          </div>
        </div>
      </header>

      {/* Scrollable Main Content */}
      <div
        className="cozy-scroll min-h-0 flex-1 overflow-x-hidden pt-3"
        style={{
          paddingBottom: 'calc(var(--safe-bottom) + 72px)',
          paddingLeft: 'calc(var(--safe-left) + 12px)',
          paddingRight: 'calc(var(--safe-right) + 12px)',
        }}
      >
        <div className="mx-auto flex w-full max-w-[440px] flex-col gap-3">
          {/* Cloud Post Gift & Note Card */}
          <section
            aria-label="Cloud Post Gift & Note"
            className="rounded-[24px] border-2 border-white/95 bg-gradient-to-r from-[#FFF6FA] via-[#FFFDF9] to-[#EEF8FF] p-3.5 shadow-[0_10px_26px_rgba(154,102,128,0.12)]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFEAF2] text-[#D65A8A]">
                  <Mail className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-[14px] leading-tight font-bold text-[#4A3846]">
                    Cloud Post Gift &amp; Note
                  </h2>
                  <p className="truncate text-[11px] font-semibold text-[#7E6978]">
                    Arrives in {recipientLabel}&apos;s mailbox with a bobbing heart flag
                  </p>
                </div>
              </div>
              <Sparkles className="h-4 w-4 shrink-0 text-[#8ECBF8]" />
            </div>

            {/* Optional Sweet Note Input */}
            <div className="mt-2.5">
              <input
                type="text"
                value={mailNote}
                onChange={(e) => setMailNote(e.target.value)}
                placeholder={`Write a sweet note for ${recipientLabel}...`}
                aria-label="Sweet mailbox note"
                maxLength={140}
                className="w-full select-text rounded-2xl border border-[#F2DCE6] bg-white/90 px-3 py-2 text-[12.5px] font-semibold text-[#4A3846] placeholder-[#A890A0] outline-none transition focus:border-[#D65A8A] focus:bg-white focus:ring-2 focus:ring-[#D65A8A]/20"
              />
              {mailNote.length > 0 && (
                <div className="mt-1 pr-1 text-right text-[10px] font-bold text-[#9A8493]">
                  {mailNote.length}/140
                </div>
              )}
            </div>

            {/* Optional Surprise Cottage Furniture Gift */}
            {giftableFurniture.length > 0 && (
              <div className="mt-2.5">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1 text-[10px] font-extrabold tracking-wide text-[#9A8493] uppercase">
                    <Gift className="h-3 w-3 text-[#D65A8A]" />
                    Surprise Cottage Gift (Optional)
                  </span>
                  {selectedFurnitureGiftId && (
                    <button
                      type="button"
                      onClick={() => setSelectedFurnitureGiftId('')}
                      className="text-[10px] font-bold text-[#B84573] hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    aria-pressed={selectedFurnitureGiftId === ''}
                    onClick={() => setSelectedFurnitureGiftId('')}
                    className={`rounded-full border px-2.5 py-1 text-[10.5px] font-bold transition active:scale-95 ${
                      selectedFurnitureGiftId === ''
                        ? 'border-[#D65A8A] bg-[#D65A8A] text-white shadow-2xs'
                        : 'border-[#F1DFE8] bg-white/90 text-[#7A6474] hover:bg-[#FFF2F7]'
                    }`}
                  >
                    Pearls Only
                  </button>

                  {giftableFurniture.map((item) => {
                    const selected = selectedFurnitureGiftId === item.id;
                    const owned = unlockedFurnitureSet.has(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          setSelectedFurnitureGiftId(selected ? '' : item.id)
                        }
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-bold transition active:scale-95 ${
                          selected
                            ? 'border-[#D65A8A] bg-[#D65A8A] text-white shadow-2xs'
                            : 'border-[#F1DFE8] bg-white/90 text-[#5D4958] hover:bg-[#FFF2F7]'
                        }`}
                      >
                        <span aria-hidden="true">{item.emoji}</span>
                        <span>{item.name}</span>
                        {owned && (
                          <span
                            className={`rounded-full px-1 py-0 text-[9px] font-extrabold ${
                              selected
                                ? 'bg-white/25 text-white'
                                : 'bg-[#E5F7EE] text-[#2F7A58]'
                            }`}
                          >
                            Owned
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSendMailGift(5)}
                className="font-display flex items-center justify-center gap-1 rounded-2xl border border-[#CDE7FA] bg-[#EDF7FF] px-3 py-2 text-[12px] font-bold text-[#356F9C] shadow-2xs transition hover:bg-[#E1F2FF] active:scale-[0.97]"
              >
                <span>+5 🦪 Send</span>
              </button>
              <button
                type="button"
                onClick={() => handleSendMailGift(10)}
                className="font-display flex items-center justify-center gap-1 rounded-2xl border border-[#F6CFE0] bg-[#FFEAF2] px-3 py-2 text-[12px] font-bold text-[#B84371] shadow-2xs transition hover:bg-[#FFDFEC] active:scale-[0.97]"
              >
                <span>+10 🦪 Big Gift</span>
              </button>
            </div>

            {sentPostcards.length > 0 && (
              <div className="mt-3 border-t border-[#F2E0EA]/80 pt-2.5">
                <span className="mb-1.5 block text-[10px] font-extrabold tracking-wide text-[#9A8493] uppercase">
                  Sent to {recipientLabel}
                </span>
                <div className="flex flex-col gap-1.5">
                  {sentPostcards.map((msg) => (
                    <div
                      key={msg.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#F3E4EC] bg-white/85 px-2.5 py-1.5"
                    >
                      <p className="min-w-0 flex-1 truncate text-[11px] font-semibold text-[#5C4756]">
                        {msg.note}
                      </p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold ${
                          msg.claimed
                            ? 'bg-[#E3F7ED] text-[#2D7A56]'
                            : 'bg-[#FFF3DA] text-[#9A6A24]'
                        }`}
                      >
                        {msg.claimed ? '✓ Opened!' : 'Delivered'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Quick-Add Quest Form */}
          <section aria-label="Quick-Add Quest" className="cozy-card p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[15px] font-bold text-[#4A3846]">
                Give Quest to {recipientLabel}
              </h2>
              <span className="rounded-full bg-[#FFF0F5] px-2.5 py-0.5 text-[10px] font-bold text-[#C24B79]">
                Live sync
              </span>
            </div>

            <form onSubmit={handleCreateQuest} className="mt-3 flex flex-col gap-3">
              {/* Quest Title */}
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`What's a gentle quest for ${recipientLabel}?`}
                aria-label="Quest title"
                maxLength={100}
                className="w-full select-text rounded-2xl border border-[#F2DCE6] bg-[#FFF8FA] px-3.5 py-2.5 text-[13px] font-semibold text-[#4A3846] placeholder-[#A890A0] outline-none transition focus:border-[#D65A8A] focus:bg-white focus:ring-2 focus:ring-[#D65A8A]/20"
              />

              {/* Category Pills */}
              <div>
                <span className="mb-1.5 block text-[10px] font-extrabold tracking-wide text-[#9A8493] uppercase">
                  Category
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {PARTNER_CATEGORIES.map((cat) => {
                    const selected = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setCategory(cat)}
                        className={`rounded-full py-1.5 text-[11px] font-bold transition active:scale-95 ${
                          selected
                            ? 'bg-[#D65A8A] text-white shadow-[0_4px_10px_rgba(214,90,138,0.28)]'
                            : 'bg-[#FFF3F7] text-[#786171] hover:bg-[#FFE8F0]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Priority & Pace Pills */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="mb-1.5 block text-[10px] font-extrabold tracking-wide text-[#9A8493] uppercase">
                    Priority
                  </span>
                  <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[#FFF4F7] p-1">
                    {PRIORITIES.map((item) => {
                      const selected = priority === item.value;
                      return (
                        <button
                          key={item.value}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setPriority(item.value)}
                          className={`rounded-xl py-1 text-[10px] font-bold transition active:scale-95 ${
                            selected
                              ? 'bg-[#D65A8A] text-white shadow-2xs'
                              : 'text-[#7A6474] hover:bg-white/80'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-[10px] font-extrabold tracking-wide text-[#9A8493] uppercase">
                    Pace
                  </span>
                  <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[#F2FBF6] p-1">
                    {PACES.map((item) => {
                      const selected = pace === item.value;
                      return (
                        <button
                          key={item.value}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setPace(item.value)}
                          className={`rounded-xl py-1 text-[10px] font-bold transition active:scale-95 ${
                            selected
                              ? 'bg-[#56B88D] text-white shadow-2xs'
                              : 'text-[#557A67] hover:bg-white/80'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bounty Presets + Compact Custom Inputs */}
              <div>
                <span className="mb-1.5 block text-[10px] font-extrabold tracking-wide text-[#9A8493] uppercase">
                  Bounty Preset
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {BOUNTY_PRESETS.map((preset) => {
                    const selected =
                      starReward === preset.starReward &&
                      pearlReward === preset.pearlReward;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => handleSelectPreset(preset)}
                        className={`flex flex-col items-center rounded-2xl border px-2 py-2 text-center transition active:scale-95 ${
                          selected
                            ? 'border-[#D65A8A] bg-[#FFEAF2] text-[#B84371] shadow-2xs'
                            : 'border-[#F2E0E9] bg-[#FFFDF9] text-[#5F4B5A] hover:bg-[#FFF5F8]'
                        }`}
                      >
                        <span className="font-display text-[12px] font-bold">
                          {preset.label}
                        </span>
                        <span className="mt-0.5 text-[10px] font-extrabold opacity-90">
                          {preset.starReward}★ / {preset.pearlReward}🦪
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Synced Custom Star / Pearl Inputs */}
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <label className="flex items-center justify-between gap-2 rounded-2xl border border-[#F3E2EC] bg-[#FFFBF2] px-3 py-1.5">
                    <span className="text-[11px] font-bold text-[#9A6A24]">★ Stars</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={999}
                      aria-label="Star reward"
                      value={starInput}
                      onChange={(e) => setStarInput(e.target.value)}
                      onBlur={() => setStarInput(String(clampBounty(starInput, 0)))}
                      className="w-14 select-text rounded-lg bg-white px-2 py-0.5 text-right text-xs font-extrabold text-[#4A3846] ring-1 ring-[#F2DFB5] outline-none focus:ring-[#D65A8A]"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 rounded-2xl border border-[#DCEEFB] bg-[#F4FAFF] px-3 py-1.5">
                    <span className="text-[11px] font-bold text-[#3D74A1]">🦪 Pearls</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={999}
                      aria-label="Pearl reward"
                      value={pearlInput}
                      onChange={(e) => setPearlInput(e.target.value)}
                      onBlur={() => setPearlInput(String(clampBounty(pearlInput, 0)))}
                      className="w-14 select-text rounded-lg bg-white px-2 py-0.5 text-right text-xs font-extrabold text-[#4A3846] ring-1 ring-[#CBE5F8] outline-none focus:ring-[#D65A8A]"
                    />
                  </label>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={!title.trim()}
                className={`font-display flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-[13px] font-semibold transition active:scale-[0.98] ${
                  title.trim()
                    ? 'bg-[#D65A8A] text-white shadow-[0_6px_16px_rgba(214,90,138,0.32)] hover:bg-[#C64D7C]'
                    : 'cursor-not-allowed bg-[#F3E7ED] text-[#A58E9D]'
                }`}
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send Quest</span>
              </button>
            </form>
          </section>

          {/* Active Quests Section */}
          <section aria-label="Active Quests" className="cozy-card p-3.5">
            <div className="mb-2.5 flex items-center justify-between px-0.5">
              <h2 className="font-display text-[14px] font-bold text-[#4A3846]">
                Quests Given to {recipientLabel}
              </h2>
              <span className="rounded-full bg-[#FFEAF2] px-2.5 py-0.5 text-[10px] font-extrabold text-[#B84371]">
                {activeQuests.length}
              </span>
            </div>

            {activeQuests.length === 0 ? (
              <div className="rounded-2xl border border-[#F3E4EC] bg-[#FFF8FA] px-3 py-4 text-center">
                <p className="font-display text-xs font-bold text-[#4A3846]">
                  No active quests given yet 🌸
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-[#8A7383]">
                  Send a gentle quest above and it&apos;ll appear for {recipientLabel} (their private
                  tasks stay hidden)!
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {activeQuests.map((quest) => {
                  const isEditing = editingId === quest.id && editDraft !== null;

                  if (isEditing) {
                    const editStars = clampBounty(editDraft.starInput, 0);
                    const editPearls = clampBounty(editDraft.pearlInput, 0);
                    const editCategories = PARTNER_CATEGORIES.includes(editDraft.category)
                      ? PARTNER_CATEGORIES
                      : [...PARTNER_CATEGORIES, editDraft.category];

                    return (
                      <form
                        key={quest.id}
                        onSubmit={(e) => handleSaveEdit(e, quest.id)}
                        className="animate-pop-in flex flex-col gap-2.5 rounded-2xl border-2 border-[#F0C6D8] bg-[#FFF8FA] p-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-extrabold tracking-wide text-[#B84371] uppercase">
                            Editing Quest
                          </span>
                          <button
                            type="button"
                            onClick={cancelEditing}
                            aria-label="Cancel editing"
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#8A7383] hover:text-[#4A3846]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <input
                          type="text"
                          value={editDraft.title}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, title: e.target.value })
                          }
                          aria-label="Edit quest title"
                          maxLength={100}
                          className="w-full select-text rounded-xl border border-[#EED7E3] bg-white px-3 py-2 text-xs font-bold text-[#4A3846] outline-none focus:border-[#D65A8A]"
                        />

                        {/* Edit Category */}
                        <div className="flex flex-wrap gap-1">
                          {editCategories.map((cat) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setEditDraft({ ...editDraft, category: cat })}
                              className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                                editDraft.category === cat
                                  ? 'bg-[#D65A8A] text-white'
                                  : 'bg-white text-[#786171]'
                              }`}
                            >
                              {cat}
                            </button>
                          ))}
                        </div>

                        {/* Edit Priority & Pace */}
                        <div className="grid grid-cols-2 gap-1.5">
                          <div className="grid grid-cols-3 gap-0.5 rounded-xl bg-white p-0.5">
                            {PRIORITIES.map((item) => (
                              <button
                                key={item.value}
                                type="button"
                                onClick={() =>
                                  setEditDraft({ ...editDraft, priority: item.value })
                                }
                                className={`rounded-lg py-1 text-[10px] font-bold ${
                                  editDraft.priority === item.value
                                    ? 'bg-[#D65A8A] text-white'
                                    : 'text-[#7A6474]'
                                }`}
                              >
                                {item.label}
                              </button>
                            ))}
                          </div>
                          <div className="grid grid-cols-3 gap-0.5 rounded-xl bg-white p-0.5">
                            {PACES.map((item) => (
                              <button
                                key={item.value}
                                type="button"
                                onClick={() =>
                                  setEditDraft({ ...editDraft, pace: item.value })
                                }
                                className={`rounded-lg py-1 text-[10px] font-bold ${
                                  editDraft.pace === item.value
                                    ? 'bg-[#56B88D] text-white'
                                    : 'text-[#557A67]'
                                }`}
                              >
                                {item.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Edit Bounty Presets */}
                        <div className="grid grid-cols-3 gap-1">
                          {BOUNTY_PRESETS.map((preset) => {
                            const selected =
                              editStars === preset.starReward &&
                              editPearls === preset.pearlReward;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() =>
                                  setEditDraft({
                                    ...editDraft,
                                    starInput: String(preset.starReward),
                                    pearlInput: String(preset.pearlReward),
                                  })
                                }
                                className={`flex flex-col items-center rounded-xl border px-1 py-1 text-center transition ${
                                  selected
                                    ? 'border-[#D65A8A] bg-[#FFEAF2] text-[#B84371]'
                                    : 'border-[#F0DEE8] bg-white text-[#6D5867]'
                                }`}
                              >
                                <span className="text-[10px] font-bold">{preset.label}</span>
                                <span className="text-[9px] font-extrabold opacity-85">
                                  {preset.starReward}★/{preset.pearlReward}🦪
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Edit Custom Numeric Bounty */}
                        <div className="grid grid-cols-2 gap-1.5">
                          <label className="flex items-center justify-between gap-1.5 rounded-xl border border-[#F2E2BA] bg-white px-2.5 py-1">
                            <span className="text-[10px] font-bold text-[#9A6A24]">★</span>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={0}
                              max={999}
                              aria-label="Edit star reward"
                              value={editDraft.starInput}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, starInput: e.target.value })
                              }
                              className="w-12 select-text text-right text-xs font-extrabold text-[#4A3846] outline-none"
                            />
                          </label>
                          <label className="flex items-center justify-between gap-1.5 rounded-xl border border-[#CBE5F8] bg-white px-2.5 py-1">
                            <span className="text-[10px] font-bold text-[#3D74A1]">🦪</span>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={0}
                              max={999}
                              aria-label="Edit pearl reward"
                              value={editDraft.pearlInput}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, pearlInput: e.target.value })
                              }
                              className="w-12 select-text text-right text-xs font-extrabold text-[#4A3846] outline-none"
                            />
                          </label>
                        </div>

                        <div className="flex items-center gap-2 pt-0.5">
                          <button
                            type="submit"
                            disabled={!editDraft.title.trim()}
                            className="font-display flex-1 rounded-full bg-[#D65A8A] py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#C64D7C] active:scale-[0.98] disabled:opacity-50"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={cancelEditing}
                            className="font-display rounded-full border border-[#EED9E4] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#7E6978] transition hover:bg-[#FFF3F7]"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    );
                  }

                  const catStyle =
                    CATEGORY_STYLES[quest.category] ?? 'bg-[#FFEAF2] text-[#B84573]';
                  const priorityMeta = getPriorityMeta(quest.priority);
                  const paceLabel = getPaceLabel(quest.pace);

                  return (
                    <div
                      key={quest.id}
                      className="rounded-2xl border border-[#F4E4EC] bg-white/95 px-3 py-2.5 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 flex-1 break-words text-[13px] leading-snug font-bold text-[#4A3846]">
                          {quest.title}
                        </p>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEditing(quest)}
                            aria-label={`Edit ${quest.title}`}
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FFF3F7] text-[#B84371] transition hover:bg-[#FFE4EE] active:scale-90"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(quest.id)}
                            aria-label={`Delete ${quest.title}`}
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FFF2F3] text-[#C4566D] transition hover:bg-[#FFE1E5] active:scale-90"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${catStyle}`}
                        >
                          {quest.category}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${priorityMeta.badgeClass}`}
                        >
                          {priorityMeta.label}
                        </span>
                        <span className="rounded-full bg-[#E8F8F0] px-2 py-0.5 text-[10px] font-bold text-[#3B7C5E]">
                          {paceLabel}
                        </span>
                        <span className="ml-auto inline-flex items-center gap-1.5 text-[10px] font-extrabold">
                          <span className="inline-flex items-center gap-0.5 text-[#A56E18]">
                            <Star className="h-2.5 w-2.5 fill-[#FFD166] text-[#E6A732]" />
                            {quest.starReward}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[#3F7BA8]">
                            <span aria-hidden="true">🦪</span>
                            {quest.pearlReward}
                          </span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recently Completed Section */}
          <section aria-label="Recently Completed" className="cozy-card p-3.5">
            <div className="mb-2.5 flex items-center justify-between px-0.5">
              <h2 className="font-display text-[14px] font-bold text-[#4A3846]">
                Recently Completed
              </h2>
              <span className="rounded-full bg-[#E3F7ED] px-2.5 py-0.5 text-[10px] font-extrabold text-[#2D7A56]">
                {completedQuests.length}
              </span>
            </div>

            {completedQuests.length === 0 ? (
              <div className="rounded-2xl border border-[#E5F4EC] bg-[#F7FDF9] px-3 py-4 text-center">
                <p className="text-[11px] font-semibold text-[#5E8672]">
                  Quests you gave will pop in here live the moment {recipientLabel} taps{' '}
                  <span className="font-bold">✓ I did it!</span> ✨
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {completedQuests.map((quest) => {
                  const catStyle =
                    CATEGORY_STYLES[quest.category] ?? 'bg-[#FFEAF2] text-[#B84573]';
                  const completedTs = getCompletedTimestamp(quest);

                  return (
                    <div
                      key={quest.id}
                      className="flex items-start gap-2.5 rounded-2xl border border-[#E2F3EA] bg-[#F8FEFA] px-3 py-2.5"
                    >
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D7F4E5] text-[#2B7B55]">
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="min-w-0 flex-1 break-words text-[12px] leading-snug font-bold text-[#3D5E4D]">
                            {quest.title}
                          </p>
                          <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-bold text-[#6F9582]">
                            <Clock className="h-2.5 w-2.5" />
                            {formatFriendlyTime(completedTs)}
                          </span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${catStyle}`}
                          >
                            {quest.category}
                          </span>
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FFF7DF] px-2 py-0.5 text-[10px] font-extrabold text-[#9A6A24]">
                            +{quest.starReward} ★
                          </span>
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#EAF5FF] px-2 py-0.5 text-[10px] font-extrabold text-[#3D74A1]">
                            +{quest.pearlReward} 🦪
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Floating Toast Confirmation */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-3"
        style={{
          paddingBottom: 'calc(var(--safe-bottom) + 14px)',
          paddingLeft: 'calc(var(--safe-left) + 12px)',
          paddingRight: 'calc(var(--safe-right) + 12px)',
        }}
      >
        <RewardToastBanner />
      </div>
    </div>
  );
}
