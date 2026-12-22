import { useEffect, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { ActiveQuestCard } from './components/ActiveQuestCard';
import { AmbientAudioController } from './components/AmbientAudioController';
import { BottomDock } from './components/BottomDock';
import { ChatDrawer } from './components/ChatDrawer';
import { ConfettiBurst } from './components/ConfettiBurst';
import { CottageDecorSheet } from './components/CottageDecorSheet';
import { LoginScreen } from './components/LoginScreen';
import { MailboxModal } from './components/MailboxModal';
import { PartnerModeView } from './components/PartnerModeView';
import { RewardToastBanner } from './components/RewardToastBanner';
import { SettingsModal } from './components/SettingsModal';
import { TabSheet } from './components/TabSheet';
import { TopHud } from './components/TopHud';
import { IslandCanvas } from './scene/IslandCanvas';
import { getViewModeFromUrl, useGameStore } from './store/useGameStore';

export function App() {
  const hydrate = useGameStore((s) => s.hydrate);
  const authStatus = useGameStore((s) => s.authStatus);
  const viewMode = useGameStore((s) => s.viewMode);
  const userRole = useGameStore((s) => s.userRole);
  const localPersonaRole = useGameStore((s) => s.localPersonaRole);
  const partnerMode = useGameStore((s) => s.partnerMode);
  const activeTab = useGameStore((s) => s.activeTab);
  const sceneLocation = useGameStore((s) => s.sceneLocation);
  const cottageState = useGameStore((s) => s.cottageState);
  const decorateMode = useGameStore((s) => s.decorateMode);
  const mailboxMessages = useGameStore((s) => s.mailboxMessages);
  const chatOpen = useGameStore((s) => s.chatOpen);
  const unreadChatCount = useGameStore((s) => s.unreadChatCount);
  const setViewMode = useGameStore((s) => s.setViewMode);
  const enterCottage = useGameStore((s) => s.enterCottage);
  const exitCottage = useGameStore((s) => s.exitCottage);
  const setDecorateMode = useGameStore((s) => s.setDecorateMode);
  const toggleLamp = useGameStore((s) => s.toggleLamp);
  const setMailboxOpen = useGameStore((s) => s.setMailboxOpen);
  const setChatOpen = useGameStore((s) => s.setChatOpen);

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

  const unreadMailCount = mailboxMessages.filter((m) => !m.claimed).length;

  const handleToggleChat = () => {
    if (!chatOpen && decorateMode) {
      setDecorateMode(false);
    }
    setChatOpen(!chatOpen);
  };

  const handleToggleDecorate = () => {
    if (!decorateMode && chatOpen) {
      setChatOpen(false);
    }
    setDecorateMode(!decorateMode);
  };

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden">
      {/* Procedural Chill Music & Ambient Soundscape Engine */}
      <AmbientAudioController />

      {/* 3D Interactive Pastel Island World or Cottage Interior */}
      <IslandCanvas />

      {/* Top Floating HUD */}
      <TopHud />

      {/* Confetti & Sparkle Overlay */}
      <ConfettiBurst />

      {/* Bottom Floating Stack (Toast, Context Quick Pills, Active Quest / Tab / Cottage Decor, Bottom Dock) */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2 px-3"
        style={{
          paddingBottom: 'calc(var(--safe-bottom) + 12px)',
          paddingLeft: 'calc(var(--safe-left) + 12px)',
          paddingRight: 'calc(var(--safe-right) + 12px)',
        }}
      >
        <RewardToastBanner />

        {showReturnToPartner &&
          sceneLocation === 'island' &&
          activeTab === 'explore' &&
          !chatOpen && (
            <button
              type="button"
              onClick={() => setViewMode('partner')}
              className="pointer-events-auto cozy-pill font-display inline-flex items-center gap-1 px-3 py-1 text-[11.5px] font-semibold text-[#B84573] transition hover:bg-[#FFF5F8] active:scale-95"
            >
              ← Partner Manager
            </button>
          )}

        {/* Island Quick-Action Pill Row (Cottage + Mailbox + Chat) */}
        {sceneLocation === 'island' && activeTab === 'explore' && (
          <div className="pointer-events-auto flex max-w-[366px] flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={enterCottage}
              className="cozy-pill font-display inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#4A3846] transition hover:bg-[#FFF5F8] active:scale-95"
            >
              <span aria-hidden="true">🏠</span>
              <span>Cottage</span>
            </button>

            <button
              type="button"
              onClick={() => setMailboxOpen(true)}
              className="cozy-pill font-display inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#4A3846] transition hover:bg-[#FFF5F8] active:scale-95"
            >
              <span aria-hidden="true">💌</span>
              <span>Mailbox</span>
              {unreadMailCount > 0 && (
                <span
                  aria-label={`${unreadMailCount} unread`}
                  className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#D65A8A] px-1 text-[10px] leading-none font-extrabold text-white shadow-2xs"
                >
                  {unreadMailCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleChat}
              aria-pressed={chatOpen}
              className={`font-display inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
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
                  className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#D65A8A] px-1 text-[10px] leading-none font-extrabold text-white shadow-2xs"
                >
                  {unreadChatCount}
                </span>
              )}
            </button>
          </div>
        )}

        {/* Cottage Action Row (Outside, Decorate Toggle, Lamp Toggle, Chat) */}
        {sceneLocation === 'cottage' && (
          <div className="pointer-events-auto flex max-w-[366px] flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={exitCottage}
              className="cozy-pill font-display inline-flex items-center gap-1 px-2.5 py-1.5 text-[11.5px] font-bold text-[#4A3846] transition hover:bg-[#FFF5F8] active:scale-95"
            >
              <span>← Outside</span>
            </button>

            <button
              type="button"
              onClick={handleToggleDecorate}
              aria-pressed={decorateMode}
              className={`font-display inline-flex items-center gap-1 rounded-full border-2 px-3 py-1.5 text-[11.5px] font-bold transition active:scale-95 ${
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
              className={`font-display inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-1.5 text-[11.5px] font-bold transition active:scale-95 ${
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
              className={`font-display inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-1.5 text-[11.5px] font-bold transition active:scale-95 ${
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
                  className="inline-flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#D65A8A] px-1 text-[10px] leading-none font-extrabold text-white shadow-2xs"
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
          ) : (
            <>
              {activeTab === 'explore' ? <ActiveQuestCard /> : <TabSheet />}
              <BottomDock />
            </>
          )}
        </div>
      </div>

      {/* Modals */}
      <MailboxModal />
      <SettingsModal />
    </main>
  );
}

export default App;
