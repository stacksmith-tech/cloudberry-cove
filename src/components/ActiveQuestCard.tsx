import { Check, ChevronDown, ChevronUp, RefreshCw, Sparkles, Star, Users } from 'lucide-react';
import { getActiveQuest, useGameStore } from '../store/useGameStore';
import { playCozyChime } from '../utils/sound';

const CATEGORY_STYLES: Record<string, string> = {
  Wellness: 'bg-[#E3F7ED] text-[#357D5D]',
  Home: 'bg-[#E4F2FF] text-[#3A6F99]',
  'Self-Care': 'bg-[#FFEAF2] text-[#B84573]',
  Focus: 'bg-[#F0E9FF] text-[#664A9E]',
  Kindness: 'bg-[#FFF3DA] text-[#9A6A24]',
  Life: 'bg-[#FFF0E3] text-[#A85A2B]',
  Health: 'bg-[#E2F7EE] text-[#2F7D5B]',
  Errands: 'bg-[#E6F3FF] text-[#336B99]',
  Fun: 'bg-[#FFEAF4] text-[#C04478]',
};

const PRIORITY_STYLES: Record<string, { style: string; label: string }> = {
  high: { style: 'bg-[#FFE6EA] text-[#C2405B]', label: 'High' },
  normal: { style: 'bg-[#F3EEFF] text-[#6A509E]', label: 'Normal' },
  low: { style: 'bg-[#EEF6FB] text-[#4E7B99]', label: 'Low' },
};

const PACE_STYLES: Record<string, { style: string; label: string }> = {
  gentle: { style: 'bg-[#EDF9F3] text-[#397A5C]', label: 'Gentle' },
  today: { style: 'bg-[#FFF4DF] text-[#9A6820]', label: 'Today' },
  anytime: { style: 'bg-[#F7EFF4] text-[#7D6576]', label: 'Anytime' },
};

export function ActiveQuestCard() {
  const quests = useGameStore((s) => s.quests);
  const partnerMode = useGameStore((s) => s.partnerMode);
  const partnerName = useGameStore((s) => s.partnerName);
  const syncMode = useGameStore((s) => s.syncMode);
  const userRole = useGameStore((s) => s.userRole);
  const localPersonaRole = useGameStore((s) => s.localPersonaRole);
  const dailyCycleProgress = useGameStore((s) => s.dailyCycleProgress);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const questCardCollapsed = useGameStore((s) => s.questCardCollapsed);
  const toggleQuestCardCollapsed = useGameStore((s) => s.toggleQuestCardCollapsed);
  const completeQuest = useGameStore((s) => s.completeQuest);
  const passQuest = useGameStore((s) => s.passQuest);
  const restorePassedQuests = useGameStore((s) => s.restorePassedQuests);

  const activeRole = syncMode === 'supabase' ? userRole : localPersonaRole;
  const activeQuest = getActiveQuest(quests, partnerMode, activeRole);

  if (questCardCollapsed) {
    return (
      <button
        type="button"
        onClick={toggleQuestCardCollapsed}
        aria-expanded={false}
        aria-label="Expand active quest card"
        className="cozy-pill animate-pop-in flex w-full max-w-[366px] items-center justify-between gap-2 px-3.5 py-2 text-left transition hover:bg-[#FFF7FA] active:scale-[0.985]"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="font-display shrink-0 rounded-full bg-[#FFF0F5] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#C24B79]">
            {activeQuest ? `Quest ${dailyCycleProgress}/3` : '3/3 Done 🌸'}
          </span>
          <span className="font-display truncate text-[12.5px] font-semibold text-[#4A3846]">
            {activeQuest ? activeQuest.title : 'All cozy quests complete!'}
          </span>
        </div>
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFF0F5] text-[#C24B79]">
          <ChevronUp className="h-3.5 w-3.5 stroke-[2.6]" />
        </span>
      </button>
    );
  }

  if (!activeQuest) {
    return (
      <section className="cozy-card animate-pop-in w-full max-w-[366px] p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-display text-sm font-bold text-[#4A3846]">
            All cozy quests complete! 🌸
          </span>
          <div className="flex items-center gap-1.5">
            <span className="rounded-full bg-[#E3F7ED] px-2.5 py-0.5 text-[11px] font-bold text-[#357D5D]">
              3/3 Done
            </span>
            <button
              type="button"
              onClick={toggleQuestCardCollapsed}
              aria-expanded={true}
              aria-label="Minimize quest card"
              title="Minimize quest card"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFF0F5] text-[#9E788E] transition hover:bg-[#FFE4EE] hover:text-[#D65A8A] active:scale-90"
            >
              <ChevronDown className="h-3.5 w-3.5 stroke-[2.6]" />
            </button>
          </div>
        </div>
        <p className="mt-1 text-xs text-[#7E6978]">
          {activeRole === 'partner' ? 'Your cozy bear' : 'Your cloud-pup'} is beaming! Ready for
          another gentle set of tasks?
        </p>
        <button
          type="button"
          onClick={restorePassedQuests}
          className="font-display mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#D65A8A] py-2.5 text-sm font-semibold text-white shadow-sm transition active:scale-[0.98]"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh Daily Quests
        </button>
      </section>
    );
  }

  const badgeStyle =
    CATEGORY_STYLES[activeQuest.category] ?? 'bg-[#FFEAF2] text-[#B84573]';
  const priorityChip = activeQuest.priority ? PRIORITY_STYLES[activeQuest.priority] : undefined;
  const paceChip = activeQuest.pace ? PACE_STYLES[activeQuest.pace] : undefined;

  return (
    <section
      className="cozy-card animate-pop-in w-full max-w-[366px] px-4 py-3.5"
      aria-label="Active Quest"
    >
      {/* Header Row: Next quest X/3 + Category + Rewards + Minimize */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-display rounded-full bg-[#FFF0F5] px-2.5 py-0.5 text-[11px] font-semibold text-[#C24B79]">
            Next quest {dailyCycleProgress}/3
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badgeStyle}`}
          >
            {activeQuest.category}
          </span>
          {activeQuest.createdBy && activeQuest.createdBy !== activeRole && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#EEF7FF] px-2 py-0.5 text-[10px] font-bold text-[#3D729E]">
              From {activeQuest.createdBy === 'partner' ? `🐻 ${partnerName}` : '🐶 Cloud-Pup'}
            </span>
          )}
          {activeQuest.partnerOnly && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FFE4EE] px-2 py-0.5 text-[10px] font-bold text-[#C24B79]">
              <Users className="h-2.5 w-2.5" />
              Co-op
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5 text-[11px] font-extrabold text-[#6E5968]">
          <span className="inline-flex items-center gap-0.5">
            <Star className="h-3 w-3 fill-[#FFD166] text-[#E6A732]" />
            +{activeQuest.starReward}
          </span>
          <span className="inline-flex items-center gap-0.5">
            <Sparkles className="h-3 w-3 text-[#79BCEB]" />
            +{activeQuest.pearlReward}
          </span>
          <button
            type="button"
            onClick={toggleQuestCardCollapsed}
            aria-expanded={true}
            aria-label="Minimize quest card"
            title="Minimize quest card"
            className="ml-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#FFF0F5] text-[#9E788E] transition hover:bg-[#FFE4EE] hover:text-[#D65A8A] active:scale-90"
          >
            <ChevronDown className="h-3.5 w-3.5 stroke-[2.6]" />
          </button>
        </div>
      </div>

      {/* Quest Title */}
      <h2 className="font-display mt-2 text-[16px] leading-snug font-semibold text-[#4A3846]">
        {activeQuest.title}
      </h2>

      {/* Optional Subtle Priority / Pace Chips */}
      {(priorityChip || paceChip) && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {priorityChip && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${priorityChip.style}`}
            >
              {priorityChip.label} priority
            </span>
          )}
          {paceChip && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${paceChip.style}`}
            >
              {paceChip.label}
            </span>
          )}
        </div>
      )}

      {/* Primary & Secondary Buttons */}
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            playCozyChime(soundEnabled);
            completeQuest(activeQuest.id);
          }}
          className="font-display flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#D65A8A] px-4 py-2.5 text-[14px] font-semibold text-white shadow-[0_6px_16px_rgba(214,90,138,0.34)] transition hover:bg-[#C64D7C] active:scale-[0.97]"
        >
          <Check className="h-4 w-4 stroke-[2.8]" />
          <span>I did it!</span>
        </button>

        <button
          type="button"
          onClick={() => passQuest(activeQuest.id)}
          className="font-display rounded-full border border-[#F0DCE5] bg-[#FFF5F7] px-4 py-2.5 text-[13px] font-semibold text-[#7E6676] transition hover:bg-[#FFEAF1] active:scale-[0.97]"
        >
          Pass
        </button>
      </div>
    </section>
  );
}
