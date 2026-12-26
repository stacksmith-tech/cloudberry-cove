import {
  ArrowRight,
  Camera,
  Cloud,
  CloudOff,
  CloudSun,
  HeartHandshake,
  LogOut,
  Music,
  RotateCcw,
  Users,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import type { TimeOfDayMode, WeatherMode } from '../types/game';
import { cozyAudioEngine, ISLAND_MUSIC_THEMES } from '../utils/ambientAudio';

const TIME_OF_DAY_OPTIONS: { id: TimeOfDayMode; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'dawn', label: 'Dawn' },
  { id: 'day', label: 'Day' },
  { id: 'sunset', label: 'Sunset' },
  { id: 'night', label: 'Night' },
];

const WEATHER_OPTIONS: { id: WeatherMode; label: string }[] = [
  { id: 'sunny', label: '☀️ Sunny' },
  { id: 'petals', label: '🌸 Petals' },
  { id: 'rain', label: '🌧️ Rain' },
];

export function SettingsModal() {
  const open = useGameStore((s) => s.settingsOpen);
  const setOpen = useGameStore((s) => s.setSettingsOpen);
  const partnerMode = useGameStore((s) => s.partnerMode);
  const partnerName = useGameStore((s) => s.partnerName);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const musicEnabled = useGameStore((s) => s.musicEnabled);
  const ambientEnabled = useGameStore((s) => s.ambientEnabled);
  const musicVolume = useGameStore((s) => s.musicVolume);
  const ambientVolume = useGameStore((s) => s.ambientVolume);
  const activeIslandId = useGameStore((s) => s.activeIslandId);
  const sceneLocation = useGameStore((s) => s.sceneLocation);
  const worldState = useGameStore((s) => s.worldState);
  const timeOfDayMode = useGameStore((s) => s.timeOfDayMode);
  const syncMode = useGameStore((s) => s.syncMode);
  const realtimeConnected = useGameStore((s) => s.realtimeConnected);
  const userRole = useGameStore((s) => s.userRole);
  const localPersonaRole = useGameStore((s) => s.localPersonaRole);
  const userEmail = useGameStore((s) => s.userEmail);
  const setLocalPersonaRole = useGameStore((s) => s.setLocalPersonaRole);
  const togglePartnerMode = useGameStore((s) => s.togglePartnerMode);
  const setPartnerName = useGameStore((s) => s.setPartnerName);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const toggleMusic = useGameStore((s) => s.toggleMusic);
  const toggleAmbient = useGameStore((s) => s.toggleAmbient);
  const setMusicVolume = useGameStore((s) => s.setMusicVolume);
  const setAmbientVolume = useGameStore((s) => s.setAmbientVolume);
  const setTimeOfDayMode = useGameStore((s) => s.setTimeOfDayMode);
  const setWeatherMode = useGameStore((s) => s.setWeatherMode);
  const setPhotoMode = useGameStore((s) => s.setPhotoMode);
  const setOutdoorDecorOpen = useGameStore((s) => s.setOutdoorDecorOpen);
  const setViewMode = useGameStore((s) => s.setViewMode);
  const signOut = useGameStore((s) => s.signOut);
  const resetAllProgress = useGameStore((s) => s.resetAllProgress);

  if (!open) return null;

  const musicTheme = ISLAND_MUSIC_THEMES[activeIslandId];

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

          {/* Postcard Photo Mode Shortcut */}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setPhotoMode(true);
            }}
            className="font-display flex w-full items-center justify-between rounded-full border border-[#F2D2DF] bg-[#FFF5F8] px-4 py-2 text-xs font-bold text-[#B84573] transition hover:bg-[#FFE9F2] active:scale-[0.98]"
          >
            <span className="flex items-center gap-2">
              <Camera className="h-3.5 w-3.5" />
              <span>📸 Postcard Photo Mode</span>
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </button>

          {/* Outdoor Yard Decorating Shortcut (on Home Island) */}
          {sceneLocation === 'island' && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setOutdoorDecorOpen(true);
              }}
              className="font-display flex w-full items-center justify-between rounded-full border border-[#D4EFE2] bg-[#F2FBF6] px-4 py-2 text-xs font-bold text-[#2F7556] transition hover:bg-[#E4F7ED] active:scale-[0.98]"
            >
              <span className="flex items-center gap-2">
                <span aria-hidden="true">🌳</span>
                <span>Decorate Island Yard</span>
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </button>
          )}

          {/* Sky & Weather Card */}
          <div className="flex flex-col gap-2 rounded-2xl border border-[#F4E3EC] bg-[#FFF8FA] p-2.5">
            <div className="flex items-center gap-1.5 px-0.5">
              <CloudSun className="h-3.5 w-3.5 text-[#D65A8A]" />
              <span className="font-display text-xs font-semibold text-[#4A3846]">
                Sky &amp; Weather
              </span>
            </div>

            <div
              role="group"
              aria-label="Time of Day"
              className="grid grid-cols-5 gap-1 rounded-full bg-[#F7EBF1] p-1"
            >
              {TIME_OF_DAY_OPTIONS.map((opt) => {
                const active = timeOfDayMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTimeOfDayMode(opt.id)}
                    className={`font-display rounded-full py-1 text-[10.5px] font-bold transition active:scale-95 ${
                      active
                        ? 'bg-[#D65A8A] text-white shadow-[0_3px_10px_rgba(214,90,138,0.28)]'
                        : 'text-[#6E5968] hover:bg-white/70'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Island Weather"
              className="grid grid-cols-3 gap-1 rounded-full bg-[#F7EBF1] p-1"
            >
              {WEATHER_OPTIONS.map((opt) => {
                const active = worldState.weather === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setWeatherMode(opt.id)}
                    className={`font-display rounded-full py-1 text-[10.5px] font-bold transition active:scale-95 ${
                      active
                        ? 'bg-[#D65A8A] text-white shadow-[0_3px_10px_rgba(214,90,138,0.28)]'
                        : 'text-[#6E5968] hover:bg-white/70'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Local Offline Dev Character Switcher */}
          {syncMode === 'local' && (
            <div className="rounded-2xl border border-[#F4E3EC] bg-[#FFF8FA] p-2.5">
              <div className="mb-1.5 flex items-center justify-between px-0.5">
                <span className="font-display text-xs font-semibold text-[#4A3846]">
                  Play as Character
                </span>
                <span className="rounded-full bg-[#F5EAF0] px-2 py-0.5 text-[9.5px] font-extrabold text-[#8A7383]">
                  Local Dev
                </span>
              </div>
              <div
                role="group"
                aria-label="Play as Character"
                className="grid grid-cols-2 gap-1.5 rounded-full bg-[#F7EBF1] p-1"
              >
                <button
                  type="button"
                  onClick={() => setLocalPersonaRole('player')}
                  aria-pressed={localPersonaRole === 'player'}
                  className={`font-display flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-bold transition active:scale-[0.98] ${
                    localPersonaRole === 'player'
                      ? 'bg-[#D65A8A] text-white shadow-[0_4px_12px_rgba(214,90,138,0.28)]'
                      : 'text-[#6E5968] hover:bg-white/70'
                  }`}
                >
                  <span aria-hidden="true">🐶</span>
                  <span>Cloud-Pup</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLocalPersonaRole('partner')}
                  aria-pressed={localPersonaRole === 'partner'}
                  className={`font-display flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-bold transition active:scale-[0.98] ${
                    localPersonaRole === 'partner'
                      ? 'bg-[#D65A8A] text-white shadow-[0_4px_12px_rgba(214,90,138,0.28)]'
                      : 'text-[#6E5968] hover:bg-white/70'
                  }`}
                >
                  <span aria-hidden="true">🐻</span>
                  <span>Boy Bear</span>
                </button>
              </div>
            </div>
          )}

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

          {/* Cozy Audio & Soundscape Mixer */}
          <div className="flex flex-col gap-2.5 rounded-2xl border border-[#F4E3EC] bg-white/90 p-3">
            {/* Chill Island Music */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFEAF2] text-[#D65A8A]">
                    <Music className="h-4 w-4" />
                  </span>
                  <div className="leading-tight">
                    <div className="font-display text-sm font-semibold text-[#4A3846]">
                      Chill Music
                    </div>
                    <div className="text-[10.5px] font-semibold text-[#8A7383]">
                      {musicTheme.label}
                      {sceneLocation === 'cottage' ? ' · Cottage Soft' : ''}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={musicEnabled}
                  aria-label="Toggle Chill Music"
                  onClick={() => {
                    cozyAudioEngine.unlock();
                    toggleMusic();
                  }}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                    musicEnabled ? 'bg-[#D65A8A]' : 'bg-[#E5D6DF]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                      musicEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
              {musicEnabled && (
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={musicVolume}
                  aria-label="Chill Music Volume"
                  onChange={(e) => {
                    cozyAudioEngine.unlock();
                    setMusicVolume(parseFloat(e.target.value));
                  }}
                  className="h-1.5 w-full cursor-pointer accent-[#D65A8A]"
                />
              )}
            </div>

            {/* Island / Cottage Ambience */}
            <div className="flex flex-col gap-1.5 border-t border-[#F4E6EE] pt-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E6F6FF] text-[#4C9AD6]">
                    <Waves className="h-4 w-4" />
                  </span>
                  <div className="leading-tight">
                    <div className="font-display text-sm font-semibold text-[#4A3846]">
                      Island Ambience
                    </div>
                    <div className="text-[10.5px] font-semibold text-[#8A7383]">
                      {sceneLocation === 'cottage'
                        ? 'Cozy cottage warmth'
                        : musicTheme.accent === 'chimes'
                          ? 'Waves, breeze & starlight chimes'
                          : 'Waves, breeze & distant birds'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={ambientEnabled}
                  aria-label="Toggle Island Ambience"
                  onClick={() => {
                    cozyAudioEngine.unlock();
                    toggleAmbient();
                  }}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                    ambientEnabled ? 'bg-[#7AC4F2]' : 'bg-[#E5D6DF]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                      ambientEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
              {ambientEnabled && (
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={ambientVolume}
                  aria-label="Island Ambience Volume"
                  onChange={(e) => {
                    cozyAudioEngine.unlock();
                    setAmbientVolume(parseFloat(e.target.value));
                  }}
                  className="h-1.5 w-full cursor-pointer accent-[#63B5E8]"
                />
              )}
            </div>

            {/* Cozy Chime SFX Toggle */}
            <div className="flex items-center justify-between border-t border-[#F4E6EE] pt-2.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E5F8EE] text-[#429A73]">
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
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${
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
