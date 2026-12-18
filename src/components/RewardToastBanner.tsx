import { useEffect } from 'react';
import { Sparkles, Star } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function RewardToastBanner() {
  const toast = useGameStore((s) => s.toast);
  const dismissToast = useGameStore((s) => s.dismissToast);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(dismissToast, 2200);
    return () => window.clearTimeout(id);
  }, [toast, dismissToast]);

  if (!toast) return null;

  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className="animate-float-up pointer-events-none flex items-center gap-2 rounded-full border-2 border-white bg-[#FFFDF9]/95 px-3.5 py-1.5 text-xs font-bold text-[#4A3846] shadow-lg"
    >
      <span>{toast.message}</span>
      {toast.starsDelta ? (
        <span className="inline-flex items-center gap-0.5 text-[#D89420]">
          <Star className="h-3 w-3 fill-[#FFD166] text-[#E6A732]" />
          +{toast.starsDelta}
        </span>
      ) : null}
      {toast.pearlsDelta ? (
        <span className="inline-flex items-center gap-0.5 text-[#4E96CF]">
          <Sparkles className="h-3 w-3 text-[#7AC0EE]" />
          +{toast.pearlsDelta}
        </span>
      ) : null}
    </div>
  );
}
