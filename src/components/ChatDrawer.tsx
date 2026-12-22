import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Send, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import type { HangoutEmote, RoomRole } from '../types/game';
import { playCozyChime } from '../utils/sound';

const HANGOUT_EMOTES: readonly {
  id: HangoutEmote;
  emoji: string;
  label: string;
}[] = [
  { id: 'wave', emoji: '👋', label: 'Wave' },
  { id: 'heart', emoji: '❤️', label: 'Love' },
  { id: 'jump', emoji: '✨', label: 'Yay' },
  { id: 'chill', emoji: '☕', label: 'Chill' },
];

function formatMessageTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function ChatDrawer() {
  const syncMode = useGameStore((s) => s.syncMode);
  const userRole = useGameStore((s) => s.userRole);
  const localPersonaRole = useGameStore((s) => s.localPersonaRole);
  const partnerName = useGameStore((s) => s.partnerName);
  const chatMessages = useGameStore((s) => s.chatMessages);
  const peerPresence = useGameStore((s) => s.peerPresence);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const setChatOpen = useGameStore((s) => s.setChatOpen);
  const sendChatMessage = useGameStore((s) => s.sendChatMessage);
  const sendEmote = useGameStore((s) => s.sendEmote);

  const [draft, setDraft] = useState('');
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const hasMountedRef = useRef(false);

  const activeRole: RoomRole =
    syncMode === 'supabase' ? userRole : localPersonaRole;

  const peerName =
    peerPresence.name?.trim() ||
    (peerPresence.role === 'partner' ? partnerName || 'Boy Bear' : 'Cloud-Pup');

  const presenceText = peerPresence.online
    ? `🟢 ${peerName} · ${peerPresence.sceneLocation === 'cottage' ? 'In Cottage' : 'On Island'}`
    : `💤 ${peerName} · Resting`;

  useEffect(() => {
    const behavior: ScrollBehavior = hasMountedRef.current ? 'smooth' : 'auto';
    hasMountedRef.current = true;
    feedEndRef.current?.scrollIntoView({ behavior, block: 'end' });
  }, [chatMessages.length]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    sendChatMessage(trimmed);
    playCozyChime(soundEnabled);
    setDraft('');
  };

  const handleEmote = (emote: HangoutEmote) => {
    sendEmote(emote);
    playCozyChime(soundEnabled);
  };

  return (
    <section
      aria-label="Cozy Chat"
      className="cozy-sheet animate-pop-in flex max-h-[54dvh] w-full max-w-[366px] flex-col overflow-hidden"
    >
      {/* Header Bar */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#F4E3EC] px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="font-display shrink-0 text-[15px] font-bold text-[#4A3846]">
            Cozy Chat
          </h2>
          <span
            className={`min-w-0 truncate rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
              peerPresence.online
                ? 'border border-[#CBEEDB] bg-[#E6F8EE] text-[#2F7A56]'
                : 'border border-[#EFE2EA] bg-[#F7EEF3] text-[#7E6978]'
            }`}
            title={presenceText}
          >
            {presenceText}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setChatOpen(false)}
          aria-label="Close chat"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FFF0F5] text-[#8E6C80] transition hover:bg-[#FFE4EE] active:scale-90"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Quick Hangout Emotes Bar */}
      <div
        role="group"
        aria-label="Quick Hangout Emotes"
        className="grid shrink-0 grid-cols-4 gap-1.5 border-b border-[#F4E3EC] bg-[#FFF8FA]/80 px-3 py-2"
      >
        {HANGOUT_EMOTES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleEmote(item.id)}
            className="font-display inline-flex items-center justify-center gap-1 rounded-full border border-[#F2DFE9] bg-white px-2 py-1 text-[11px] font-bold text-[#5A4455] shadow-2xs transition hover:border-[#EAB6CC] hover:bg-[#FFF2F7] active:scale-95"
          >
            <span aria-hidden="true">{item.emoji}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {/* Scrollable Message Feed */}
      <div className="cozy-scroll flex min-h-[124px] flex-1 flex-col gap-2.5 px-3.5 py-3">
        {chatMessages.length === 0 ? (
          <div className="my-auto py-4 text-center text-xs font-semibold text-[#9A8292]">
            Say hi or tap an emote to hang out together ✨
          </div>
        ) : (
          chatMessages.map((msg) => {
            const isOwn = msg.senderRole === activeRole;
            const timeLabel = formatMessageTime(msg.createdAt);

            if (isOwn) {
              return (
                <div key={msg.id} className="flex flex-col items-end">
                  <div className="max-w-[82%] select-text break-words rounded-2xl rounded-br-md bg-[#FFEAF2] px-3 py-2 text-[13px] leading-snug font-medium text-[#4A3846] shadow-2xs">
                    {msg.text}
                  </div>
                  {timeLabel && (
                    <span className="mt-0.5 px-1 text-[10px] font-semibold text-[#9A8292]">
                      {timeLabel}
                    </span>
                  )}
                </div>
              );
            }

            return (
              <div key={msg.id} className="flex items-end gap-2">
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#F2E1EA] bg-[#FFF5F7] text-xs shadow-2xs"
                >
                  {msg.senderRole === 'partner' ? '🐻' : '🐶'}
                </span>
                <div className="flex min-w-0 max-w-[82%] flex-col items-start">
                  <div className="mb-0.5 flex items-center gap-1.5 px-1">
                    <span className="truncate text-[10.5px] font-bold text-[#7E6978]">
                      {msg.senderName}
                    </span>
                    {timeLabel && (
                      <span className="shrink-0 text-[10px] font-semibold text-[#A68F9E]">
                        {timeLabel}
                      </span>
                    )}
                  </div>
                  <div className="select-text break-words rounded-2xl rounded-bl-md border border-[#F2E1EA] bg-white px-3 py-2 text-[13px] leading-snug font-medium text-[#4A3846] shadow-2xs">
                    {msg.text}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={feedEndRef} />
      </div>

      {/* Message Input Form */}
      <form
        onSubmit={handleSubmit}
        className="flex shrink-0 items-center gap-2 border-t border-[#F4E3EC] bg-[#FFFDF9]/95 px-3 py-2.5"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Say hi on the island..."
          maxLength={160}
          aria-label="Chat message"
          className="min-w-0 flex-1 select-text rounded-full border border-[#F0DCE5] bg-white px-3.5 py-2 text-[13px] font-medium text-[#4A3846] placeholder:text-[#A892A1] outline-none transition focus:border-[#D65A8A] focus:ring-2 focus:ring-[#D65A8A]/20"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          aria-label="Send message"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D65A8A] text-white shadow-[0_4px_12px_rgba(214,90,138,0.34)] transition hover:bg-[#C64D7C] active:scale-95 disabled:opacity-45 disabled:shadow-none"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
