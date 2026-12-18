import { useEffect, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { ActiveQuestCard } from './components/ActiveQuestCard';
import { BottomDock } from './components/BottomDock';
import { ConfettiBurst } from './components/ConfettiBurst';
import { LoginScreen } from './components/LoginScreen';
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
  const partnerMode = useGameStore((s) => s.partnerMode);
  const activeTab = useGameStore((s) => s.activeTab);
  const walkMarker = useGameStore((s) => s.walkMarker);
  const setViewMode = useGameStore((s) => s.setViewMode);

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
        <PartnerModeView />
        <ConfettiBurst />
      </div>
    );
  }

  const showReturnToPartner =
    viewMode === 'island' &&
    (userRole === 'partner' || partnerMode || visitedPartnerView);

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden">
      {/* 3D Interactive Pastel Island World */}
      <IslandCanvas />

      {/* Top Floating HUD */}
      <TopHud />

      {/* Confetti & Sparkle Overlay */}
      <ConfettiBurst />

      {/* Bottom Floating Stack (Toast, Return to Partner Pill, Active Quest or Tab Sheet, 6-Tab Dock) */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2 px-3"
        style={{
          paddingBottom: 'calc(var(--safe-bottom) + 12px)',
          paddingLeft: 'calc(var(--safe-left) + 12px)',
          paddingRight: 'calc(var(--safe-right) + 12px)',
        }}
      >
        <RewardToastBanner />

        {showReturnToPartner && (
          <button
            type="button"
            onClick={() => setViewMode('partner')}
            className="pointer-events-auto cozy-pill font-display inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold text-[#B84573] transition hover:bg-[#FFF5F8] active:scale-95"
          >
            ← Partner Manager
          </button>
        )}

        {activeTab === 'explore' && !walkMarker && !showReturnToPartner && (
          <div className="pointer-events-none rounded-full bg-[#FFFDF9]/80 px-3 py-1 text-[11px] font-bold text-[#7A6474] shadow-xs backdrop-blur-xs">
            Tap the grass to walk · Drag to look around
          </div>
        )}

        <div className="pointer-events-auto flex w-full flex-col items-center gap-2">
          {activeTab === 'explore' ? <ActiveQuestCard /> : <TabSheet />}
          <BottomDock />
        </div>
      </div>

      {/* Settings & Partner Mode Modal */}
      <SettingsModal />
    </main>
  );
}

export default App;
