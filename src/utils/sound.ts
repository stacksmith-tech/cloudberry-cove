let sharedAudioCtx: AudioContext | null = null;

export function getSharedAudioContext(allowCreate = true): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx && allowCreate) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      sharedAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/** Soft pastel chime chord played on quest completion or unlock */
export function playCozyChime(enabled: boolean) {
  if (!enabled) return;
  const ctx = getSharedAudioContext(true);
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.065);

    gain.gain.setValueAtTime(0.0001, now + idx * 0.065);
    gain.gain.exponentialRampToValueAtTime(0.085, now + idx * 0.065 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.065 + 0.38);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.065);
    osc.stop(now + idx * 0.065 + 0.4);
  });
}
