import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  PenLine,
  Plus,
  RefreshCw,
  Sparkles,
  Star,
  Sun,
  Users,
} from 'lucide-react';
import { getVisibleQuests, useGameStore } from '../store/useGameStore';
import type { QuestAssignee, QuestCategory } from '../types/game';
import { playCozyChime } from '../utils/sound';

const CATEGORIES: QuestCategory[] = [
  'Wellness',
  'Self-Care',
  'Home',
  'Focus',
  'Kindness',
];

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

interface RoutineChip {
  title: string;
  emoji: string;
  category: QuestCategory;
}

const ROUTINE_CHIPS: RoutineChip[] = [
  { title: 'Morning water', emoji: '💧', category: 'Wellness' },
  { title: 'Tidy 5 mins', emoji: '🧺', category: 'Home' },
  { title: '25m focus block', emoji: '⏱️', category: 'Focus' },
  { title: 'Walk outside', emoji: '🌿', category: 'Wellness' },
  { title: 'Evening wind-down', emoji: '🌙', category: 'Self-Care' },
  { title: 'Kind check-in', emoji: '💌', category: 'Kindness' },
];

const ROUTINE_CATEGORY_MAP = new Map<string, QuestCategory>(
  ROUTINE_CHIPS.map((chip) => [chip.title.toLowerCase(), chip.category])
);

function inferCategory(title: string): QuestCategory {
  const lower = title.toLowerCase();
  const exact = ROUTINE_CATEGORY_MAP.get(lower);
  if (exact) return exact;
  if (/(water|walk|stretch|breath|workout|run|gym|sleep|meditat)/.test(lower)) {
    return 'Wellness';
  }
  if (/(tidy|clean|dish|laundry|desk|room|kitchen|bed|plant)/.test(lower)) {
    return 'Home';
  }
  if (/(focus|study|write|code|email|work|read|plan|finish|sprint)/.test(lower)) {
    return 'Focus';
  }
  if (/(text|call|check-in|thank|note|friend|partner|hug|gift)/.test(lower)) {
    return 'Kindness';
  }
  return 'Self-Care';
}

type ComposerMode = 'list' | 'day' | 'one';

export function QuestsSheet() {
  const quests = useGameStore((s) => s.quests);
  const partnerMode = useGameStore((s) => s.partnerMode);
  const partnerName = useGameStore((s) => s.partnerName);
  const syncMode = useGameStore((s) => s.syncMode);
  const userRole = useGameStore((s) => s.userRole);
  const localPersonaRole = useGameStore((s) => s.localPersonaRole);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const completeQuest = useGameStore((s) => s.completeQuest);
  const addQuest = useGameStore((s) => s.addQuest);
  const addQuests = useGameStore((s) => s.addQuests);
  const restorePassedQuests = useGameStore((s) => s.restorePassedQuests);

  const activeRole = syncMode === 'supabase' ? userRole : localPersonaRole;
  const otherRole = activeRole === 'partner' ? 'player' : 'partner';
  const otherLabel = otherRole === 'partner' ? `🐻 ${partnerName}` : '🐶 Cloud-Pup';

  const [mode, setMode] = useState<ComposerMode>('list');
  const [dayText, setDayText] = useState('');
  const [dayCoop, setDayCoop] = useState(false);

  const [oneTitle, setOneTitle] = useState('');
  const [oneCategory, setOneCategory] = useState<QuestCategory>('Self-Care');
  const [oneCoop, setOneCoop] = useState(false);
  const [oneAssignee, setOneAssignee] = useState<QuestAssignee>(activeRole);

  useEffect(() => {
    setOneAssignee(activeRole);
  }, [activeRole]);

  const [showCompleted, setShowCompleted] = useState(false);

  const visible = getVisibleQuests(quests, partnerMode, activeRole);
  const pending = visible.filter((q) => !q.completed);
  const done = visible.filter((q) => q.completed);

  const parsedDayLines = useMemo(() => {
    return dayText
      .split('\n')
      .map((line) => line.replace(/^[-•*\s]+/, '').trim())
      .filter((line) => line.length > 0);
  }, [dayText]);

  const parsedDaySet = useMemo(
    () => new Set(parsedDayLines.map((line) => line.toLowerCase())),
    [parsedDayLines]
  );

  const toggleRoutineChip = (chip: RoutineChip) => {
    const key = chip.title.toLowerCase();
    const lines = dayText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const existsIdx = lines.findIndex((line) => line.toLowerCase() === key);
    if (existsIdx >= 0) {
      lines.splice(existsIdx, 1);
    } else {
      lines.push(chip.title);
    }
    setDayText(lines.join('\n'));
  };

  const handleAddMyDay = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedDayLines.length === 0) return;

    addQuests(
      parsedDayLines.map((title) => ({
        title: title.slice(0, 80),
        category: inferCategory(title),
        partnerOnly: partnerMode && dayCoop,
      }))
    );
    playCozyChime(soundEnabled);
    setDayText('');
    setDayCoop(false);
    setMode('list');
  };

  const handleAddOne = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = oneTitle.trim();
    if (!clean) return;

    addQuest(clean.slice(0, 80), oneCategory, partnerMode && oneCoop, oneAssignee);
    playCozyChime(soundEnabled);
    setOneTitle('');
    setOneCoop(false);
    setOneAssignee(activeRole);
    setMode('list');
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Top Segmented Mode Bar */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#F3E1EA] bg-[#FFF5F7] p-1">
        <button
          type="button"
          onClick={() => setMode((m) => (m === 'day' ? 'list' : 'day'))}
          aria-pressed={mode === 'day'}
          className={`font-display flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition active:scale-[0.98] ${
            mode === 'day'
              ? 'bg-[#D65A8A] text-white shadow-[0_4px_12px_rgba(214,90,138,0.28)]'
              : 'bg-white text-[#4A3846] shadow-2xs hover:bg-[#FFF9FB]'
          }`}
        >
          <Sun className="h-3.5 w-3.5" />
          <span>Add my day</span>
        </button>

        <button
          type="button"
          onClick={() => setMode((m) => (m === 'one' ? 'list' : 'one'))}
          aria-pressed={mode === 'one'}
          className={`font-display flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition active:scale-[0.98] ${
            mode === 'one'
              ? 'bg-[#D65A8A] text-white shadow-[0_4px_12px_rgba(214,90,138,0.28)]'
              : 'bg-white text-[#4A3846] shadow-2xs hover:bg-[#FFF9FB]'
          }`}
        >
          <PenLine className="h-3.5 w-3.5" />
          <span>+ One quest</span>
        </button>
      </div>

      {/* "Add my day" Multi-Task Planner Composer */}
      {mode === 'day' && (
        <form
          onSubmit={handleAddMyDay}
          className="animate-pop-in flex flex-col gap-2.5 rounded-2xl border border-[#F3DCE7] bg-white/95 p-3 shadow-2xs"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-xs font-bold text-[#4A3846]">
              Plan your cozy day
            </span>
            {partnerMode && (
              <button
                type="button"
                onClick={() => setDayCoop((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                  dayCoop
                    ? 'bg-[#8ECBF8] text-white'
                    : 'bg-[#EEF7FF] text-[#4C7EA6]'
                }`}
              >
                <Users className="h-2.5 w-2.5" />
                Co-op
              </button>
            )}
          </div>

          {/* 1-Tap Cozy Routine Chips */}
          <div className="flex flex-wrap gap-1.5">
            {ROUTINE_CHIPS.map((chip) => {
              const selected = parsedDaySet.has(chip.title.toLowerCase());
              return (
                <button
                  key={chip.title}
                  type="button"
                  onClick={() => toggleRoutineChip(chip)}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition active:scale-95 ${
                    selected
                      ? 'border-[#D65A8A] bg-[#FFEAF2] text-[#B84371]'
                      : 'border-[#F2E0E9] bg-[#FFF8FA] text-[#6E5968] hover:bg-[#FFF0F5]'
                  }`}
                >
                  <span>{chip.emoji}</span>
                  <span>{chip.title}</span>
                  {selected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                </button>
              );
            })}
          </div>

          {/* Multi-Line Textarea (One Task Per Line) */}
          <textarea
            value={dayText}
            onChange={(e) => setDayText(e.target.value)}
            rows={3}
            placeholder={'One task per line...\nMorning water\nTidy 5 mins'}
            aria-label="Tasks for your day, one per line"
            className="w-full resize-none rounded-2xl border border-[#F3E1EA] bg-[#FFF8FA] px-3 py-2 text-xs leading-relaxed font-semibold text-[#4A3846] placeholder-[#A890A0] outline-none focus:border-[#D65A8A]/60 focus:ring-2 focus:ring-[#D65A8A]/20"
          />

          <button
            type="submit"
            disabled={parsedDayLines.length === 0}
            className={`font-display flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold transition active:scale-[0.98] ${
              parsedDayLines.length > 0
                ? 'bg-[#D65A8A] text-white shadow-[0_6px_14px_rgba(214,90,138,0.3)] hover:bg-[#C64D7C]'
                : 'cursor-not-allowed bg-[#F4E8EE] text-[#A28B9A]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {parsedDayLines.length === 0
                ? 'Add quests to my day'
                : parsedDayLines.length === 1
                  ? 'Add 1 quest to my day'
                  : `Add ${parsedDayLines.length} quests to my day`}
            </span>
          </button>
        </form>
      )}

      {/* "+ One quest" Single-Task Composer */}
      {mode === 'one' && (
        <form
          onSubmit={handleAddOne}
          className="animate-pop-in flex flex-col gap-2.5 rounded-2xl border border-[#F3DCE7] bg-white/95 p-3 shadow-2xs"
        >
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={oneTitle}
              onChange={(e) => setOneTitle(e.target.value)}
              placeholder="Add a real-life task..."
              aria-label="Quest title"
              maxLength={80}
              className="w-full rounded-full border border-[#F3E1EA] bg-[#FFF8FA] px-3 py-2 text-xs font-semibold text-[#4A3846] placeholder-[#A890A0] outline-none focus:border-[#D65A8A]/60 focus:ring-2 focus:ring-[#D65A8A]/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setOneCategory(cat)}
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition active:scale-95 ${
                  oneCategory === cat
                    ? 'bg-[#D65A8A] text-white shadow-2xs'
                    : 'bg-[#FFF2F6] text-[#7E6978] hover:bg-[#FFE8F0]'
                }`}
              >
                {cat}
              </button>
            ))}
            {partnerMode && (
              <button
                type="button"
                onClick={() => setOneCoop((v) => !v)}
                className={`ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                  oneCoop
                    ? 'bg-[#8ECBF8] text-white'
                    : 'bg-[#EEF7FF] text-[#4C7EA6]'
                }`}
              >
                <Users className="h-2.5 w-2.5" />
                Co-op
              </button>
            )}
          </div>

          {/* Two-Way Recipient Selector: For Me / Give to Other / Both */}
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-0.5 text-[10px] font-extrabold text-[#9A8493] uppercase">
              For:
            </span>
            {(
              [
                { id: activeRole as QuestAssignee, label: 'Me' },
                { id: otherRole as QuestAssignee, label: otherLabel },
                { id: 'both' as QuestAssignee, label: 'Both' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOneAssignee(opt.id)}
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition active:scale-95 ${
                  oneAssignee === opt.id
                    ? 'bg-[#8ECBF8] text-white shadow-2xs'
                    : 'bg-[#EEF7FF] text-[#4C7EA6] hover:bg-[#E1F1FF]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={!oneTitle.trim()}
            className={`font-display flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition active:scale-[0.98] ${
              oneTitle.trim()
                ? 'bg-[#D65A8A] text-white shadow-[0_6px_14px_rgba(214,90,138,0.28)] hover:bg-[#C64D7C]'
                : 'cursor-not-allowed bg-[#F4E8EE] text-[#A28B9A]'
            }`}
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.6]" />
            <span>
              {oneAssignee === otherRole ? `Give quest to ${otherLabel}` : 'Add quest'}
            </span>
          </button>
        </form>
      )}

      {/* Pending Quests List */}
      {pending.length === 0 ? (
        <div className="rounded-2xl border border-[#E6F5EC] bg-[#F7FDF9] p-4 text-center">
          <p className="font-display text-sm font-bold text-[#4A3846]">
            All daily quests complete! 🌸
          </p>
          <p className="mt-1 text-[11px] font-semibold text-[#7E6978]">
            Add your own plan above or refresh your cozy daily set.
          </p>
          <button
            type="button"
            onClick={() => {
              playCozyChime(soundEnabled);
              restorePassedQuests();
            }}
            className="font-display mt-3 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#D65A8A] px-4 py-2 text-xs font-semibold text-white shadow-xs transition active:scale-95"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh Daily Quests</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[10px] font-extrabold tracking-wide text-[#9A8493] uppercase">
              Today&apos;s Quests ({pending.length})
            </span>
          </div>

          {pending.map((quest) => {
            const catStyle =
              CATEGORY_STYLES[quest.category] ?? 'bg-[#FFEAF2] text-[#B84573]';
            return (
              <div
                key={quest.id}
                className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#F5E6EE] bg-white/95 px-3 py-2.5 shadow-2xs"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-[#4A3846]">
                    {quest.title}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${catStyle}`}
                    >
                      {quest.category}
                    </span>
                    {quest.createdBy && quest.createdBy !== activeRole && (
                      <span className="rounded-full bg-[#EEF7FF] px-2 py-0.5 text-[10px] font-bold text-[#3D729E]">
                        From {quest.createdBy === 'partner' ? `🐻 ${partnerName}` : '🐶 Cloud-Pup'}
                      </span>
                    )}
                    {quest.partnerOnly && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#EEF7FF] px-1.5 py-0.5 text-[9px] font-bold text-[#4C7EA6]">
                        <Users className="h-2.5 w-2.5" />
                        Co-op
                      </span>
                    )}
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#7E6978]">
                      <Star className="h-2.5 w-2.5 fill-[#FFD166] text-[#E6A732]" />
                      +{quest.starReward}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#5D9BC9]">
                      <Sparkles className="h-2.5 w-2.5 text-[#79BCEB]" />
                      +{quest.pearlReward}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playCozyChime(soundEnabled);
                    completeQuest(quest.id);
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#D65A8A] text-white shadow-[0_4px_10px_rgba(214,90,138,0.28)] transition hover:bg-[#C64D7C] active:scale-90"
                  aria-label={`Complete ${quest.title}`}
                >
                  <Check className="h-4 w-4 stroke-[2.8]" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Collapsible Completed Section */}
      {done.length > 0 && (
        <div className="rounded-2xl border border-[#E7F3EC] bg-[#F7FDF9]/90 px-3 py-2">
          <button
            type="button"
            onClick={() => setShowCompleted((v) => !v)}
            aria-expanded={showCompleted}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="text-[10px] font-extrabold tracking-wide text-[#4D8569] uppercase">
              Completed ({done.length})
            </span>
            {showCompleted ? (
              <ChevronDown className="h-3.5 w-3.5 text-[#4D8569]" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-[#4D8569]" />
            )}
          </button>

          {showCompleted && (
            <div className="mt-2 flex flex-col gap-1">
              {done.map((quest) => (
                <div
                  key={quest.id}
                  className="flex items-center gap-2 rounded-xl bg-white/80 px-2.5 py-1.5 text-[11px] font-semibold text-[#5C8A72] line-through"
                >
                  <Check className="h-3 w-3 shrink-0" />
                  <span className="truncate">{quest.title}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
