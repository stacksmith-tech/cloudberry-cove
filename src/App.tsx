import { useEffect, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { ActiveQuestCard } from './components/ActiveQuestCard';
import { AmbientAudioController } from './components/AmbientAudioController';
import { BottomDock } from './components/BottomDock';
import { CafeModal } from './components/CafeModal';
import { ChatDrawer } from './components/ChatDrawer';
import { ConfettiBurst } from './components/ConfettiBurst';
import { CottageDecorSheet } from './components/CottageDecorSheet';
import { FishingOverlay } from './components/FishingOverlay';
import { GardenModal } from './components/GardenModal';
import { LoginScreen } from './components/LoginScreen';
import { MailboxModal } from './components/MailboxModal';
import { MysteryBoatModal } from './components/MysteryBoatModal';
import { OutdoorDecorSheet } from './components/OutdoorDecorSheet';
import { PartnerModeView } from './components/PartnerModeView';
import { PhotoModeOverlay } from './components/PhotoModeOverlay';
import { RewardToastBanner } from './components/RewardToastBanner';
import { SettingsModal } from './components/SettingsModal';
import { TabSheet } from './components/TabSheet';
import { TopHud } from './components/TopHud';
import { MYSTERY_BIOMES } from './data/mysteryIslandGen';
import { SIT_SPOTS } from './data/worldCatalog';
import { IslandCanvas } from './scene/IslandCanvas';
import { getViewModeFromUrl, isMailboxMessageForRole, useGameStore } from './store/useGameStore';
import type { CoupleInteractionType } from './types/game';
import { playCozyChime } from './utils/sound';

const COUPLE_ACTIONS: { id: CoupleInteractionType; emoji: string; label: string }[] = [
  { id: 'hug', emoji: '🤗', label: 'Hug' },
  { id: 'high-five', emoji: '🐾', label: 'High-Five' },
  { id: 'share-tea', emoji: '☕', label: 'Tea' },
];

export function App() {
  const hydrate = useGameStore((s) => s.hydrate);
  const authStatus = useGameStore((s) => s.authStatus);
  const syncMode = useGameStore((s) => s.syncMode);
  const viewMode = useGameStore((s) => s.viewMode);
  const userRole = useGameStore((s) => s.userRole);
  const localPersonaRole = useGameStore((s) => s.localPersonaRole);
  const partnerMode = useGameStore((s) => s.partnerMode);
  const activeTab = useGameStore((s) => s.activeTab);
  const sceneLocation = useGameStore((s) => s.sceneLocation);
  const cottageState = useGameStore((s) => s.cottageState);
  const worldState = useGameStore((s) => s.worldState);
  const decorateMode = useGameStore((s) => s.decorateMode);
  const outdoorDecorOpen = useGameStore((s) => s.outdoorDecorOpen);
  const mailboxMessages = useGameStore((s) => s.mailboxMessages);
  const chatOpen = useGameStore((s) => s.chatOpen);
  const unreadChatCount = useGameStore((s) => s.unreadChatCount);
  const photoMode = useGameStore((s) => s.photoMode);
  const localSitSpot = useGameStore((s) => s.localSitSpot);
  const fishing = useGameStore((s) => s.fishing);
  const peerPresence = useGameStore((s) => s.peerPresence);
  const avatarTarget = useGameStore((s) => s.avatarTarget);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const setViewMode = useGameStore((s) => s.setViewMode);
  const enterCottage = useGameStore((s) => s.enterCottage);
  const exitCottage = useGameStore((s) => s.exitCottage);
  const setDecorateMode = useGameStore((s) => s.setDecorateMode);
  const setOutdoorDecorOpen = useGameStore((s) => s.setOutdoorDecorOpen);
  const setMysteryModalOpen = useGameStore((s) => s.setMysteryModalOpen);
  const returnHomeFromMystery = useGameStore((s) => s.returnHomeFromMystery);
  const toggleLamp = useGameStore((s) => s.toggleLamp);
  const setMailboxOpen = useGameStore((s) => s.setMailboxOpen);
  const setChatOpen = useGameStore((s) => s.setChatOpen);
  const standUp = useGameStore((s) => s.standUp);
  const startFishing = useGameStore((s) => s.startFishing);
  const setGardenOpen = useGameStore((s) => s.setGardenOpen);
  const setCafeOpen = useGameStore((s) => s.setCafeOpen);
  const setPhotoMode = useGameStore((s) => s.setPhotoMode);
  const triggerCoupleInteraction = useGameStore((s) => s.triggerCoupleInteraction);

  const [visitedPartnerView, setVisitedPartnerView] = useState(
    () => getViewModeFromUrl() === 'partner'
  );

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    const handlePopState = () => {
      setViewMode(getViewModeFromUrl());
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, [setViewMode]);

  useEffect(() => {
    if (viewMode === 'partner') {
      setVisitedPartnerView(true);
    }
  }, [viewMode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const s = useGameStore.getState();
      if (s.photoMode) {
        s.setPhotoMode(false);
      } else if (s.settingsOpen) {
        s.setSettingsOpen(false);
      } else if (s.mailboxOpen) {
        s.setMailboxOpen(false);
      } else if (s.gardenOpen) {
        s.setGardenOpen(false);
      } else if (s.cafeOpen) {
        s.setCafeOpen(false);
      } else if (s.mysteryModalOpen) {
        s.setMysteryModalOpen(false);
      } else if (s.chatOpen) {
        s.setChatOpen(false);
      } else if (s.islandPickerOpen) {
        s.setIslandPickerOpen(false);
      } else if (s.outdoorDecorOpen) {
        s.setOutdoorDecorOpen(false);
      } else if (s.decorateMode) {
        s.setDecorateMode(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (authStatus === 'loading') {
    return (
      <main
        className="flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#D9EEFF] via-[#FFF3F7] to-[#FFFDF9] px-5"
        style={{
          paddingTop: 'calc(var(--safe-top) + 16px)',
          paddingBottom: 'calc(var(--safe-bottom) + 16px)',
        }}
      >
        <div
          role="status"
          aria-live="polite"
          className="cozy-card animate-pop-in flex w-full max-w-[320px] flex-col items-center gap-3 px-6 py-7 text-center"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#FFE7F0] to-[#E5F4FF] text-[#D65A8A] shadow-sm">
            <Sparkles className="h-6 w-6 animate-pulse" />
          </span>
          <h1 className="font-display text-lg font-bold text-[#4A3846]">
            Waking up Cloudberry Cove...
          </h1>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#7E6978]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D65A8A]" />
            <span>Fluffing the clouds &amp; tuning cozy chimes</span>
          </div>
        </div>
      </main>
    );
  }

  if (authStatus === 'unauthenticated') {
    return <LoginScreen />;
  }

  if (viewMode === 'partner') {
    return (
      <div className="relative h-[100dvh] w-full overflow-hidden">
        <AmbientAudioController />
        <PartnerModeView />
        <ConfettiBurst />
      </div>
    );
  }

  const showReturnToPartner =
    viewMode === 'island' &&
    (userRole === 'partner' ||
      localPersonaRole === 'partner' ||
      partnerMode ||
      visitedPartnerView);

  const activeRole = syncMode === 'supabase' ? userRole : localPersonaRole;
  const unreadMailCount = mailboxMessages.filter(
    (m) => !m.claimed && isMailboxMessageForRole(m, activeRole)
  ).length;

  const showCoupleBar =
    !photoMode &&
    peerPresence.online &&
    peerPresence.sceneLocation === sceneLocation &&
    Math.hypot(
      avatarTarget[0] - peerPresence.position[0],
      avatarTarget[2] - peerPresence.position[2]
    ) < 2.8;

  const activeSitLabel = localSitSpot ? SIT_SPOTS[localSitSpot]?.label : null;
  const mysteryIsland = worldState.mysteryIsland;
  const mysteryBiome =
    MYSTERY_BIOMES[mysteryIsland.biome] ?? MYSTERY_BIOMES['berry-atoll'];

  const handleToggleChat = () => {
    if (!chatOpen && decorateMode) {
      setDecorateMode(false);
    }
    if (!chatOpen && outdoorDecorOpen) {
      setOutdoorDecorOpen(false);
    }
    setChatOpen(!chatOpen);
  };

  const handleToggleDecorate = () => {
    if (!decorateMode && chatOpen) {
      setChatOpen(false);
    }
    setDecorateMode(!decorateMode);
  };

  const handleToggleOutdoorDecor = () => {
    if (!outdoorDecorOpen && chatOpen) {
      setChatOpen(false);
    }
    setOutdoorDecorOpen(!outdoorDecorOpen);
  };

  const handleStartFishing = () => {
    if (chatOpen) {
      setChatOpen(false);
    }
    if (outdoorDecorOpen) {
      setOutdoorDecorOpen(false);
    }
    startFishing();
  };

  const handleCoupleAction = (kind: CoupleInteractionType) => {
    triggerCoupleInteraction(kind);
    playCozyChime(soundEnabled);
  };

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden">
      {/* Procedural Chill Music & Ambient Soundscape Engine */}
      <AmbientAudioController />

      {/* 3D Interactive Pastel Island World or Cottage Interior */}
      <IslandCanvas />

      {/* Confetti & Sparkle Overlay */}
      <ConfettiBurst />

      {photoMode ? (
        <PhotoModeOverlay />
      ) : (
        <>
          {/* Top Floating HUD */}
          <TopHud />

          {/* Bottom Floating Stack (Toast, Proximity Couple Bar, Context Quick Pills, Active Quest / Tab / Cottage Decor / Fishing, Bottom Dock) */}
          <div
            className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2 px-3"
            style={{
              paddingBottom: 'calc(var(--safe-bottom) + 12px)',
              paddingLeft: 'calc(var(--safe-left) + 12px)',
              paddingRight: 'calc(var(--safe-right) + 12px)',
            }}
          >
            <RewardToastBanner />

            {/* 2-Player Proximity Couple Bar */}
            {showCoupleBar && (
              <div
                role="group"
                aria-label="Couple Interactions"
                className="pointer-events-auto cozy-pill animate-pop-in flex max-w-[366px] items-center gap-1 px-2 py-1"
              >
                {COUPLE_ACTIONS.map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => handleCoupleAction(action.id)}
                    className="font-display inline-flex items-center gap-1 rounded-full bg-[#FFF2F7] px-2.5 py-1 text-[11px] font-bold text-[#B84573] transition hover:bg-[#FFE3EE] active:scale-95"
                  >
                    <span aria-hidden="true">{action.emoji}</span>
                    <span>{action.label}</span>
                  </button>
                ))}
              </div>
            )}

            {showReturnToPartner &&
              sceneLocation === 'island' &&
              activeTab === 'explore' &&
              fishing.phase === 'idle' &&
              !chatOpen && (
                <button
                  type="button"
                  onClick={() => setViewMode('partner')}
                  className="pointer-events-auto cozy-pill font-display inline-flex items-center gap-1 px-3 py-1 text-[11px] font-semibold text-[#B84573] transition hover:bg-[#FFF5F8] active:scale-95"
                >
                  ← Partner Manager
                </button>
              )}

            {/* Island Quick-Action Pill Row */}
            {sceneLocation === 'island' &&
              activeTab === 'explore' &&
              fishing.phase === 'idle' && (
                <div className="pointer-events-auto flex max-w-[366px] flex-wrap items-center justify-center gap-1.5">
                  {localSitSpot && (
                    <button
                      type="button"
                      onClick={standUp}
                      title={activeSitLabel ? `Stand up from ${activeSitLabel}` : 'Stand Up'}
                      className="font-display inline-flex items-center gap-1 rounded-full border-2 border-white/95 bg-[#D65A8A] px-2.5 py-1 text-[11px] font-bold text-white shadow-[0_5px_14px_rgba(214,90,138,0.34)] transition hover:bg-[#C64D7C] active:scale-95"
                    >
                      <span aria-hidden="true">🪑</span>
                      <span>Stand Up</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={enterCottage}
                    className="cozy-pill font-display inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#4A3846] transition hover:bg-[#FFF5F8] active:scale-95"
                  >
                    <span aria-hidden="true">🏠</span>
                    <span>Cottage</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleOutdoorDecor}
                    aria-pressed={outdoorDecorOpen}
                    className={`font-display inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[11px] font-bold transition active:scale-95 ${
                      outdoorDecorOpen
                        ? 'border-white/90 bg-[#D65A8A] text-white shadow-[0_6px_16px_rgba(214,90,138,0.34)]'
                        : 'cozy-pill text-[#4A3846] hover:bg-[#FFF5F8]'
                    }`}
                  >
                    <span aria-hidden="true">🌳</span>
                    <span>Yard</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMysteryModalOpen(true)}
                    className="cozy-pill font-display inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#4A3846] transition hover:bg-[#FFF5F8] active:scale-95"
                  >
                    <span aria-hidden="true">⛵</span>
                    <span>Boat</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMailboxOpen(true)}
                    className="cozy-pill font-display inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#4A3846] transition hover:bg-[#FFF5F8] active:scale-95"
                  >
                    <span aria-hidden="true">💌</span>
                    <span>Mailbox</span>
                    {unreadMailCount > 0 && (
                      <span
                        aria-label={`${unreadMailCount} unread`}
                        className="inline-flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#D65A8A] px-1 text-[9.5px] leading-none font-extrabold text-white shadow-2xs"
                      >
                        {unreadMailCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleChat}
                    aria-pressed={chatOpen}
                    className={`font-display inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[11px] font-bold transition active:scale-95 ${
                      chatOpen
                        ? 'border-white/90 bg-[#D65A8A] text-white shadow-[0_6px_16px_rgba(214,90,138,0.34)]'
                        : 'cozy-pill text-[#4A3846] hover:bg-[#FFF5F8]'
                    }`}
                  >
                    <span aria-hidden="true">💬</span>
                    <span>Chat</span>
                    {unreadChatCount > 0 && !chatOpen && (
                      <span
                        aria-label={`${unreadChatCount} unread messages`}
                        className="inline-flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#D65A8A] px-1 text-[9.5px] leading-none font-extrabold text-white shadow-2xs"
                      >
                        {unreadChatCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleStartFishing}
                    className="cozy-pill font-display inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#4A3846] transition hover:bg-[#FFF5F8] active:scale-95"
                  >
                    <span aria-hidden="true">🎣</span>
                    <span>Fish</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGardenOpen(true)}
                    className="cozy-pill font-display inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#4A3846] transition hover:bg-[#FFF5F8] active:scale-95"
                  >
                    <span aria-hidden="true">🌱</span>
                    <span>Garden</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCafeOpen(true)}
                    className="cozy-pill font-display inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#4A3846] transition hover:bg-[#FFF5F8] active:scale-95"
                  >
                    <span aria-hidden="true">☕</span>
                    <span>Bridges</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPhotoMode(true)}
                    className="cozy-pill font-display inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#4A3846] transition hover:bg-[#FFF5F8] active:scale-95"
                  >
                    <span aria-hidden="true">📸</span>
                    <span>Photo</span>
                  </button>
                </div>
              )}

            {/* Mystery Island Quick-Action Pill Row & Biome Badge */}
            {sceneLocation === 'mystery' &&
              activeTab === 'explore' &&
              fishing.phase === 'idle' && (
                <div className="pointer-events-auto flex max-w-[366px] flex-col items-center gap-1.5">
                  <div className="cozy-pill font-display inline-flex max-w-full items-center gap-1.5 px-3 py-0.5 text-[11px] font-bold text-[#5E4A59]">
                    <span aria-hidden="true">{mysteryBiome.emoji}</span>
                    <span className="truncate">{mysteryBiome.name}</span>
                    <span className="text-[#9A8493]">·</span>
                    <span className="shrink-0 text-[#B84573]">
                      #{mysteryIsland.seed}
                    </span>
                  </div>

                  <div className="flex max-w-[366px] flex-wrap items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={returnHomeFromMystery}
                      className="cozy-pill font-display inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#4A3846] transition hover:bg-[#FFF5F8] active:scale-95"
                    >
                      <span>← Sail Home</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMysteryModalOpen(true)}
                      className="cozy-pill font-display inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#B84573] transition hover:bg-[#FFF5F8] active:scale-95"
                    >
                      <span aria-hidden="true">⛵</span>
                      <span>New Island</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleStartFishing}
                      className="cozy-pill font-display inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#4A3846] transition hover:bg-[#FFF5F8] active:scale-95"
                    >
                      <span aria-hidden="true">🎣</span>
                      <span>Fish</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleChat}
                      aria-pressed={chatOpen}
                      className={`font-display inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[11px] font-bold transition active:scale-95 ${
                        chatOpen
                          ? 'border-white/90 bg-[#D65A8A] text-white shadow-[0_6px_16px_rgba(214,90,138,0.34)]'
                          : 'cozy-pill text-[#4A3846] hover:bg-[#FFF5F8]'
                      }`}
                    >
                      <span aria-hidden="true">💬</span>
                      <span>Chat</span>
                      {unreadChatCount > 0 && !chatOpen && (
                        <span
                          aria-label={`${unreadChatCount} unread messages`}
                          className="inline-flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#D65A8A] px-1 text-[9.5px] leading-none font-extrabold text-white shadow-2xs"
                        >
                          {unreadChatCount}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setPhotoMode(true)}
                      className="cozy-pill font-display inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#4A3846] transition hover:bg-[#FFF5F8] active:scale-95"
                    >
                      <span aria-hidden="true">📸</span>
                      <span>Photo</span>
                    </button>
                  </div>
                </div>
              )}

            {/* Cottage Action Row (Stand Up, Outside, Decorate Toggle, Lamp Toggle, Chat) */}
            {sceneLocation === 'cottage' && (
              <div className="pointer-events-auto flex max-w-[366px] flex-wrap items-center justify-center gap-1.5">
                {localSitSpot && (
                  <button
                    type="button"
                    onClick={standUp}
                    title={activeSitLabel ? `Stand up from ${activeSitLabel}` : 'Stand Up'}
                    className="font-display inline-flex items-center gap-1 rounded-full border-2 border-white/95 bg-[#D65A8A] px-2.5 py-1 text-[11px] font-bold text-white shadow-[0_5px_14px_rgba(214,90,138,0.34)] transition hover:bg-[#C64D7C] active:scale-95"
                  >
                    <span aria-hidden="true">🪑</span>
                    <span>Stand Up</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={exitCottage}
                  className="cozy-pill font-display inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#4A3846] transition hover:bg-[#FFF5F8] active:scale-95"
                >
                  <span>← Outside</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleDecorate}
                  aria-pressed={decorateMode}
                  className={`font-display inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[11px] font-bold transition active:scale-95 ${
                    decorateMode
                      ? 'border-white/90 bg-[#D65A8A] text-white shadow-[0_6px_16px_rgba(214,90,138,0.34)]'
                      : 'cozy-pill text-[#B84573] hover:bg-[#FFF5F8]'
                  }`}
                >
                  <span aria-hidden="true">✨</span>
                  <span>Decorate</span>
                </button>

                <button
                  type="button"
                  onClick={toggleLamp}
                  aria-pressed={cottageState.lampOn}
                  className={`font-display inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[11px] font-bold transition active:scale-95 ${
                    cottageState.lampOn
                      ? 'border-white/95 bg-[#FFF6DF]/95 text-[#9A6A1E] shadow-[0_6px_16px_rgba(196,154,68,0.18)]'
                      : 'cozy-pill text-[#7E6978]'
                  }`}
                >
                  <span aria-hidden="true">💡</span>
                  <span>Lamp</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleChat}
                  aria-pressed={chatOpen}
                  className={`font-display inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[11px] font-bold transition active:scale-95 ${
                    chatOpen
                      ? 'border-white/90 bg-[#D65A8A] text-white shadow-[0_6px_16px_rgba(214,90,138,0.34)]'
                      : 'cozy-pill text-[#4A3846] hover:bg-[#FFF5F8]'
                  }`}
                >
                  <span aria-hidden="true">💬</span>
                  <span>Chat</span>
                  {unreadChatCount > 0 && !chatOpen && (
                    <span
                      aria-label={`${unreadChatCount} unread messages`}
                      className="inline-flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#D65A8A] px-1 text-[9.5px] leading-none font-extrabold text-white shadow-2xs"
                    >
                      {unreadChatCount}
                    </span>
                  )}
                </button>
              </div>
            )}

            <div className="pointer-events-auto flex w-full flex-col items-center gap-2">
              {chatOpen ? (
                <ChatDrawer />
              ) : sceneLocation === 'cottage' && decorateMode ? (
                <CottageDecorSheet />
              ) : sceneLocation === 'island' && outdoorDecorOpen ? (
                <OutdoorDecorSheet />
              ) : (
                <>
                  <FishingOverlay />
                  {fishing.phase === 'idle' &&
                    (activeTab === 'explore' ? <ActiveQuestCard /> : <TabSheet />)}
                  <BottomDock />
                </>
              )}
            </div>
          </div>

          {/* Modals */}
          <MailboxModal />
          <GardenModal />
          <CafeModal />
          <MysteryBoatModal />
          <SettingsModal />
        </>
      )}
    </main>
  );
}

export default App;
