import { useEffect } from 'react';
import { useGameStore } from '../store/useGameStore';
import { cozyAudioEngine } from '../utils/ambientAudio';

/**
 * Syncs Zustand audio preferences & current island/cottage location to the Web Audio
 * chill music + ambient soundscape engine. Automatically unlocks on first mobile tap
 * and pauses cleanly when the PWA is backgrounded.
 */
export function AmbientAudioController() {
  const musicEnabled = useGameStore((s) => s.musicEnabled);
  const ambientEnabled = useGameStore((s) => s.ambientEnabled);
  const musicVolume = useGameStore((s) => s.musicVolume);
  const ambientVolume = useGameStore((s) => s.ambientVolume);
  const activeIslandId = useGameStore((s) => s.activeIslandId);
  const sceneLocation = useGameStore((s) => s.sceneLocation);
  const authStatus = useGameStore((s) => s.authStatus);

  // Unlock Web Audio on first user interaction (required on iPhone Safari & Android Chrome)
  useEffect(() => {
    const handleUnlock = () => {
      cozyAudioEngine.unlock();
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };

    window.addEventListener('pointerdown', handleUnlock, { passive: true });
    window.addEventListener('keydown', handleUnlock, { passive: true });

    const handleVisibility = () => {
      cozyAudioEngine.setVisibility(document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Push live state changes into the audio engine
  useEffect(() => {
    const canPlay = authStatus === 'authenticated' || authStatus === 'offline';
    cozyAudioEngine.updateConfig({
      musicEnabled: canPlay && musicEnabled,
      ambientEnabled: canPlay && ambientEnabled,
      musicVolume,
      ambientVolume,
      islandId: activeIslandId,
      sceneLocation,
    });
  }, [
    authStatus,
    musicEnabled,
    ambientEnabled,
    musicVolume,
    ambientVolume,
    activeIslandId,
    sceneLocation,
  ]);

  return null;
}
