import {
  ArrowRight,
  Cloud,
  CloudOff,
  HeartHandshake,
  LogOut,
  RotateCcw,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function SettingsModal() {
  const open = useGameStore((s) => s.settingsOpen);
  const setOpen = useGameStore((s) => s.setSettingsOpen);
  const partnerMode = useGameStore((s) => s.partnerMode);
  const partnerName = useGameStore((s) => s.partnerName);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const syncMode = useGameStore((s) => s.syncMode);
  const realtimeConnected = useGameStore((s) => s.realtimeConnected);
  const userRole = useGameStore((s) => s.userRole);
  const userEmail = useGameStore((s) => s.userEmail);
  const togglePartnerMode = useGameStore((s) => s.togglePartnerMode);
  const setPartnerName = useGameStore((s) => s.setPartnerName);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const setViewMode = useGameStore((s) => s.setViewMode);
  const signOut = useGameStore((s) => s.signOut);
  const resetAllProgress = useGameStore((s) => s.resetAllProgress);

  if (!open) return null;

  const handleOpenPartnerManager = () => {
    setOpen(false);
    setViewMode('partner');
  };

  const handleSignOut = () => {
    setOpen(false);
    void signOut();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#4A3846]/25 p-4 backdrop-blur-[3px]"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Island Settings"
        className="cozy-card animate-pop-in flex max-h-[88dvh] w-full max-w-[350px] flex-col overflow-hidden p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between pb-3">
          <h2 className="font-display text-base font-bold text-[#4A3846]">
            Cozy Settings
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close settings"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFF0F5] text-[#8E6C80] transition hover:bg-[#FFE4EE] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="cozy-scroll flex flex-col gap-3 pr-0.5">
          {/* Open Partner Quest Manager Button */}
          <button
            type="button"
            onClick={handleOpenPartnerManager}
            className="font-display flex w-full items-center justify-between rounded-full bg-[#D65A8A] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(214,90,138,0.3)] transition hover:bg-[#C64D7C] active:scale-[0.98]"
          >
            <span className="flex items-center gap-2">
              <HeartHandshake className="h-4 w-4" />
              <span>Open Partner Quest Manager</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </button>

          {/* Partner Mode Toggle */}
          <div className="rounded-2xl border border-[#F4E3EC] bg-[#FFF8FA] p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFE4EE] text-[#D65A8A]">
                  <Users className="h-4.5 w-4.5" />
                </span>
                <div>
                  <div className="font-display text-sm font-semibold text-[#4A3846]">
                    Partner Mode
                  </div>
                  <p className="text-[11px] text-[#7E6978]">
                    Invite a buddy cloud-pup &amp; co-op quests
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={partnerMode}
                aria-label="Toggle Partner Mode"
                onClick={togglePartnerMode}
                className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                  partnerMode ? 'bg-[#D65A8A]' : 'bg-[#E5D6DF]'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                    partnerMode ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {partnerMode && (
              <div className="mt-2.5 flex items-center gap-2 border-t border-[#F3E2EB] pt-2.5">
                <label
                  htmlFor="partner-name-input"
                  className="text-[11px] font-bold text-[#7E6978]"
                >
                  Partner Pup:
                </label>
                <input
                  id="partner-name-input"
                  type="text"
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  className="flex-1 select-text rounded-full bg-white px-2.5 py-1 text-xs font-bold text-[#4A3846] ring-1 ring-[#F0DCE5] outline-none focus:ring-[#D65A8A]"
                />
              </div>
            )}
          </div>

          {/* Cozy Chime Sound Toggle */}
          <div className="flex items-center justify-between rounded-2xl border border-[#F4E3EC] bg-white/85 px-3 py-2.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8F6FF] text-[#5B9ED9]">
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
              </span>
              <span className="font-display text-sm font-semibold text-[#4A3846]">
                Cozy Chimes
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={soundEnabled}
              aria-label="Toggle Cozy Chimes"
              onClick={toggleSound}
              className={`relative h-6 w-11 rounded-full transition ${
                soundEnabled ? 'bg-[#8ED9B8]' : 'bg-[#E5D6DF]'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  soundEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* SyncAdapter Status */}
          {syncMode === 'supabase' ? (
            <div className="rounded-2xl border border-[#D8EFE4] bg-[#F4FBF7] p-3 text-[11px] text-[#35664F]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold">
                  <Cloud className="h-4 w-4 shrink-0 text-[#45A476]" />
                  <span>Supabase Realtime</span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-extrabold text-[#35664F] shadow-2xs">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      realtimeConnected ? 'bg-[#3CC481]' : 'bg-[#E6A732]'
                    }`}
                  />
                  {realtimeConnected ? 'Live' : 'Syncing'}
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#DFEFE7] pt-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-[#E1F5EB] px-2 py-0.5 text-[10px] font-extrabold capitalize text-[#2D7354]">
                      {userRole}
                    </span>
                    {userEmail && (
                      <span className="truncate text-[11px] font-semibold text-[#547B68]">
                        {userEmail}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#F2D2DF] bg-[#FFF5F8] px-2.5 py-1 text-[11px] font-bold text-[#B84573] transition hover:bg-[#FFE6F0] active:scale-95"
                >
                  <LogOut className="h-3 w-3" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#DFEFE7] bg-[#F4FBF7] px-3 py-2.5 text-[11px] leading-snug text-[#45735C]">
              <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-[#5B9477]" />
              <div>
                <div className="font-bold text-[#35664F]">
                  LocalAdapter (Offline Dev)
                </div>
                <p className="mt-0.5 text-[10.5px] text-[#557D69]">
                  Set <code className="font-mono font-bold">VITE_SUPABASE_URL</code> &amp;{' '}
                  <code className="font-mono font-bold">VITE_SUPABASE_ANON_KEY</code> in{' '}
                  <code className="font-mono font-bold">.env.local</code> to enable Supabase Realtime.
                </p>
              </div>
            </div>
          )}

          {/* Reset Demo Progress (Local Offline Dev Mode only) */}
          {syncMode === 'local' && (
            <button
              type="button"
              onClick={() => void resetAllProgress()}
              className="flex items-center justify-center gap-1.5 rounded-full border border-[#F2DDE7] bg-[#FFF5F7] py-2 text-xs font-bold text-[#8E6A7D] transition hover:bg-[#FFE9F1] active:scale-95"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Local Island Progress
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
