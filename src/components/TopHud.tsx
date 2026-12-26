import { useEffect, useState } from 'react';
import {
  ChevronDown,
  EyeOff,
  Heart,
  LocateFixed,
  Music,
  Settings,
  Sparkles,
  Star,
  Users,
  VolumeX,
} from 'lucide-react';
import { ISLANDS } from '../data/catalog';
import { useGameStore } from '../store/useGameStore';
import { cozyAudioEngine } from '../utils/ambientAudio';

function formatLocalTime(date: Date): string {
  return date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function TopHud() {
  const activeIslandId = useGameStore((s) => s.activeIslandId);
  const unlockedIslandIds = useGameStore((s) => s.unlockedIslandIds);
  const level = useGameStore((s) => s.level);
  const hearts = useGameStore((s) => s.hearts);
  const stars = useGameStore((s) => s.stars);
  const pearls = useGameStore((s) => s.pearls);
  const partnerMode = useGameStore((s) => s.partnerMode);
  const partnerName = useGameStore((s) => s.partnerName);
  const syncMode = useGameStore((s) => s.syncMode);
  const userRole = useGameStore((s) => s.userRole);
  const localPersonaRole = useGameStore((s) => s.localPersonaRole);
  const peerPresence = useGameStore((s) => s.peerPresence);
  const islandPickerOpen = useGameStore((s) => s.islandPickerOpen);
  const setIslandPickerOpen = useGameStore((s) => s.setIslandPickerOpen);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const selectIsland = useGameStore((s) => s.selectIsland);
  const setActiveTab = useGameStore((s) => s.setActiveTab);
  const musicEnabled = useGameStore((s) => s.musicEnabled);
  const ambientEnabled = useGameStore((s) => s.ambientEnabled);
  const toggleAudioQuick = useGameStore((s) => s.toggleAudioQuick);
  const resetCamera = useGameStore((s) => s.resetCamera);
  const setUiHidden = useGameStore((s) => s.setUiHidden);

  const audioActive = musicEnabled || ambientEnabled;

  const [timeStr, setTimeStr] = useState(() => formatLocalTime(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => setTimeStr(formatLocalTime(new Date())), 15_000);
    return () => window.clearInterval(id);
  }, []);

  const currentIsland = ISLANDS.find((i) => i.id === activeIslandId) ?? ISLANDS[0];
  const activeRole = syncMode === 'supabase' ? userRole : localPersonaRole;
  const isPlayingBear = activeRole === 'partner';
  const peerName =
    peerPresence.name?.trim() ||
    (peerPresence.role === 'partner' ? partnerName || 'Boy Bear' : 'Cloud-Pup');

  return (
    <header
      className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-2 px-3"
      style={{
        paddingTop: 'calc(var(--safe-top) + 10px)',
        paddingLeft: 'calc(var(--safe-left) + 12px)',
        paddingRight: 'calc(var(--safe-right) + 12px)',
      }}
    >
      {/* Top-Left: Island Selector Pill + Level & 5-Heart Meter */}
      <div className="pointer-events-auto relative flex flex-col items-start gap-1.5">
        <button
          type="button"
          onClick={() => setIslandPickerOpen(!islandPickerOpen)}
          aria-expanded={islandPickerOpen}
          className="cozy-pill flex max-w-[194px] items-center gap-2 px-3 py-1.5 text-left transition active:scale-95"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFE4EE] text-xs">
            🏝️
          </span>
          <div className="min-w-0 leading-tight">
            <div className="font-display flex items-center gap-1 text-[13px] font-semibold text-[#4A3846]">
              <span className="max-w-[112px] truncate">{currentIsland.name}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 text-[#D65A8A] transition-transform ${
                  islandPickerOpen ? 'rotate-180' : ''
                }`}
              />
            </div>
            <div className="flex max-w-[132px] items-center gap-1 text-[10px] font-bold text-[#8A7383]">
              <span className="shrink-0">{timeStr}</span>
              {isPlayingBear && (
                <span
                  title="Playing as Boy Bear"
                  aria-label="Playing as Boy Bear"
                  className="inline-flex shrink-0 items-center rounded-full bg-[#FFF0E2] px-1 text-[9px] leading-tight font-extrabold text-[#9A5B2A]"
                >
                  🐻
                </span>
              )}
              {peerPresence.online ? (
                <span
                  title={`${peerName} here`}
                  className={`inline-flex min-w-0 items-center gap-1 rounded-full bg-[#E6F8EE] px-1.5 py-0.2 text-[9px] font-extrabold text-[#2E7A56] ${
                    isPlayingBear ? 'max-w-[60px]' : 'max-w-[82px]'
                  }`}
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#38C27D]" />
                  <span className="truncate">{peerName} here</span>
                </span>
              ) : (
                partnerMode &&
                !isPlayingBear && (
                  <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#FFE6F0] px-1.5 py-0.2 text-[9px] font-extrabold text-[#C24B79]">
                    <Users className="h-2.5 w-2.5" />
                    Co-op
                  </span>
                )
              )}
            </div>
          </div>
        </button>

        {/* Level Badge + 5-Heart Meter */}
        <div className="cozy-pill flex items-center gap-1.5 px-2.5 py-1">
          <span className="font-display rounded-full bg-[#D65A8A] px-2 py-0.5 text-[11px] font-bold text-white shadow-xs">
            Lv.{level}
          </span>
          <div className="flex items-center gap-0.5" aria-label={`${hearts} of 5 hearts`}>
            {[0, 1, 2, 3, 4].map((idx) => {
              const filled = idx < hearts;
              return (
                <Heart
                  key={idx}
                  className={`h-3.5 w-3.5 transition-transform ${
                    filled
                      ? 'scale-105 fill-[#F06B9D] text-[#D65A8A]'
                      : 'fill-[#F5E7EE] text-[#E4CDD8]'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Island Quick-Switcher Popover */}
        {islandPickerOpen && (
          <div className="cozy-card animate-pop-in absolute top-[54px] left-0 z-40 w-[228px] p-2.5">
            <div className="mb-1.5 flex items-center justify-between px-1">
              <span className="font-display text-xs font-semibold text-[#7E6978]">
                Pastel Islands
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('fly')}
                className="text-[11px] font-bold text-[#D65A8A]"
              >
                Map →
              </button>
            </div>
            <div className="flex flex-col gap-1">
              {ISLANDS.map((island) => {
                const unlocked = unlockedIslandIds.includes(island.id);
                const active = island.id === activeIslandId;
                return (
                  <button
                    key={island.id}
                    type="button"
                    onClick={() => {
                      if (unlocked) {
                        selectIsland(island.id);
                      } else {
                        setActiveTab('fly');
                      }
                    }}
                    className={`flex items-center justify-between rounded-2xl px-2.5 py-2 text-left text-xs transition ${
                      active
                        ? 'bg-[#FFEAF2] font-bold text-[#B84371]'
                        : 'hover:bg-[#FFF5F7] text-[#4A3846]'
                    }`}
                  >
                    <span className="truncate font-semibold">{island.name}</span>
                    <span className="shrink-0 text-[10px] font-bold text-[#8A7383]">
                      {active ? 'Here' : unlocked ? 'Fly' : '🔒'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Top-Right: Stars & Pearls Pill Counter + Settings & Quick Audio Button */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5">
        <div className="flex items-center gap-1.5">
          <div
            className="cozy-pill flex items-center gap-2.5 px-3 py-1.5"
            aria-label={`${stars} stars and ${pearls} pearls`}
          >
            <div className="flex items-center gap-1">
              <Star className="h-4 w-4 fill-[#FFD166] text-[#E6A732]" />
              <span className="font-display text-[13px] font-bold text-[#4A3846]">{stars}</span>
            </div>
            <span className="h-3.5 w-[1.5px] rounded-full bg-[#EFE0E8]" />
            <div className="flex items-center gap-1">
              <span
                className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#CBE7FA] bg-gradient-to-br from-white via-[#F5FBFF] to-[#D6EEFF] shadow-2xs"
                aria-hidden="true"
              >
                <Sparkles className="h-2.5 w-2.5 text-[#7BBCEB]" />
              </span>
              <span className="font-display text-[13px] font-bold text-[#4A3846]">{pearls}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open Settings"
            className="cozy-pill flex h-10 w-10 items-center justify-center text-[#6D5566] transition hover:text-[#D65A8A] active:scale-95"
          >
            <Settings className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setUiHidden(true)}
            aria-label="Hide UI"
            title="Hide UI"
            className="cozy-pill flex h-8 w-8 items-center justify-center text-[#7E6676] transition hover:text-[#D65A8A] active:scale-95"
          >
            <EyeOff className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={resetCamera}
            aria-label="Center camera"
            title="Center camera"
            className="cozy-pill flex h-8 w-8 items-center justify-center text-[#7E6676] transition hover:text-[#D65A8A] active:scale-95"
          >
            <LocateFixed className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              cozyAudioEngine.unlock();
              toggleAudioQuick();
            }}
            aria-label={audioActive ? 'Mute music and ambience' : 'Play chill music and ambience'}
            aria-pressed={audioActive}
            className={`cozy-pill flex h-8 items-center gap-1.5 px-2.5 text-[11px] font-bold transition active:scale-95 ${
              audioActive ? 'text-[#B84573]' : 'text-[#9A8593]'
            }`}
          >
            {audioActive ? (
              <>
                <Music className="h-3.5 w-3.5 text-[#D65A8A]" />
                <span className="font-display">Chill</span>
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5" />
                <span className="font-display">Muted</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
