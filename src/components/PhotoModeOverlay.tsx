import { useEffect, useMemo, useState } from 'react';
import { Camera, Check, Download, X } from 'lucide-react';
import { ISLANDS } from '../data/catalog';
import { useGameStore } from '../store/useGameStore';
import type { HangoutEmote } from '../types/game';
import { playCozyChime } from '../utils/sound';

const POSE_OPTIONS: { id: HangoutEmote; emoji: string; label: string }[] = [
  { id: 'wave', emoji: '👋', label: 'Wave' },
  { id: 'heart', emoji: '❤️', label: 'Love' },
  { id: 'jump', emoji: '✨', label: 'Jump' },
  { id: 'chill', emoji: '☕', label: 'Chill' },
];

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function PhotoModeOverlay() {
  const photoMode = useGameStore((s) => s.photoMode);
  const activeIslandId = useGameStore((s) => s.activeIslandId);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const setPhotoMode = useGameStore((s) => s.setPhotoMode);
  const sendEmote = useGameStore((s) => s.sendEmote);

  const islandName = useMemo(
    () => ISLANDS.find((i) => i.id === activeIslandId)?.name ?? 'Cloudberry Cove',
    [activeIslandId]
  );

  const [caption, setCaption] = useState(islandName);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [activePose, setActivePose] = useState<HangoutEmote | null>(null);

  useEffect(() => {
    if (photoMode) {
      setCaption(islandName);
      setCaptureError(null);
    } else {
      setPreviewUrl(null);
      setActivePose(null);
    }
  }, [photoMode, islandName]);

  if (!photoMode) return null;

  const handlePose = (emote: HangoutEmote) => {
    setActivePose(emote);
    sendEmote(emote);
    playCozyChime(soundEnabled);
  };

  const handleSavePostcard = () => {
    setCaptureError(null);
    const sourceCanvas =
      document.querySelector<HTMLCanvasElement>('#cloudberry-canvas canvas') ||
      document.querySelector<HTMLCanvasElement>('canvas');

    if (!sourceCanvas || sourceCanvas.width === 0 || sourceCanvas.height === 0) {
      setCaptureError('Could not capture the 3D scene yet — try again in a moment!');
      return;
    }

    try {
      const frameW = 720;
      const frameH = 876;
      const pad = 36;
      const photoSize = frameW - pad * 2; // 648 x 648

      const out = document.createElement('canvas');
      out.width = frameW;
      out.height = frameH;
      const ctx = out.getContext('2d');
      if (!ctx) {
        setCaptureError('Canvas rendering is unavailable on this browser.');
        return;
      }

      // Polaroid paper base (#FFFDF9) with soft pastel border
      ctx.fillStyle = '#FFFDF9';
      ctx.fillRect(0, 0, frameW, frameH);

      ctx.strokeStyle = '#F2DAE5';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, frameW - 10, frameH - 10);

      // Clip rounded inner photo window
      ctx.save();
      drawRoundedRectPath(ctx, pad, pad, photoSize, photoSize, 22);
      ctx.clip();

      // Soft pastel sky fallback behind WebGL frame
      const skyGrad = ctx.createLinearGradient(0, pad, 0, pad + photoSize);
      skyGrad.addColorStop(0, '#D9EEFF');
      skyGrad.addColorStop(1, '#FFF3F7');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(pad, pad, photoSize, photoSize);

      // Center-crop source canvas to fill square photo window without distortion
      const srcW = sourceCanvas.width;
      const srcH = sourceCanvas.height;
      const srcAspect = srcW / srcH;
      let sx = 0;
      let sy = 0;
      let sw = srcW;
      let sh = srcH;
      if (srcAspect > 1) {
        sw = srcH;
        sx = (srcW - sw) / 2;
      } else if (srcAspect < 1) {
        sh = srcW;
        sy = (srcH - sh) / 2;
      }

      ctx.drawImage(sourceCanvas, sx, sy, sw, sh, pad, pad, photoSize, photoSize);
      ctx.restore();

      // Subtle inner frame outline
      ctx.save();
      drawRoundedRectPath(ctx, pad, pad, photoSize, photoSize, 22);
      ctx.strokeStyle = 'rgba(214, 90, 138, 0.22)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      // Polaroid footer text
      const trimmedCaption = caption.trim() || islandName;
      const dateStamp = new Date().toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

      ctx.textAlign = 'center';
      ctx.fillStyle = '#4A3846';
      ctx.font = '700 32px "Fredoka", "Nunito", sans-serif';
      ctx.fillText(trimmedCaption, frameW / 2, pad + photoSize + 72, photoSize);

      ctx.fillStyle = '#9C7A8D';
      ctx.font = '600 20px "Nunito", sans-serif';
      ctx.fillText(
        `✿ ${islandName}  ·  ${dateStamp}`,
        frameW / 2,
        pad + photoSize + 114,
        photoSize
      );

      // Tiny corner berry-heart stamp
      ctx.fillStyle = '#D65A8A';
      ctx.font = '700 18px "Fredoka", "Nunito", sans-serif';
      ctx.fillText('Cloudberry Cove Postcard ♥', frameW / 2, pad + photoSize + 152);

      const dataUrl = out.toDataURL('image/png');
      setPreviewUrl(dataUrl);
      playCozyChime(soundEnabled);

      // Trigger PNG download
      const isoDate = new Date().toISOString().slice(0, 10);
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `cloudberry-postcard-${isoDate}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      setCaptureError('Snapshot blocked by browser — try again after moving the camera.');
    }
  };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between"
      style={{
        paddingTop: 'calc(var(--safe-top) + 12px)',
        paddingBottom: 'calc(var(--safe-bottom) + 12px)',
        paddingLeft: 'calc(var(--safe-left) + 12px)',
        paddingRight: 'calc(var(--safe-right) + 12px)',
      }}
    >
      {/* Top Bar */}
      <div className="flex w-full items-center justify-between gap-2">
        <div className="pointer-events-auto cozy-pill font-display inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#4A3846]">
          <span aria-hidden="true">📸</span>
          <span>Postcard Mode</span>
        </div>

        <button
          type="button"
          onClick={() => setPhotoMode(false)}
          className="pointer-events-auto cozy-pill font-display inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#B84573] transition hover:bg-[#FFF5F8] active:scale-95"
        >
          <X className="h-3.5 w-3.5" />
          <span>Exit</span>
        </button>
      </div>

      {/* Bottom Stack: Optional Polaroid Thumbnail Preview + Controls Card */}
      <div className="flex w-full flex-col items-center gap-2.5">
        {previewUrl && (
          <div className="pointer-events-auto cozy-card animate-pop-in relative flex flex-col items-center gap-1.5 p-2 shadow-lg">
            <button
              type="button"
              onClick={() => setPreviewUrl(null)}
              aria-label="Dismiss preview"
              className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full border border-white bg-[#D65A8A] text-white shadow-sm transition hover:bg-[#C64D7C] active:scale-95"
            >
              <X className="h-3 w-3" />
            </button>
            <img
              src={previewUrl}
              alt="Polaroid postcard preview"
              className="h-[156px] w-[128px] rounded-xl border border-[#F2DCE6] object-cover shadow-xs"
            />
            <span className="inline-flex items-center gap-1 font-display text-[10.5px] font-bold text-[#357D5D]">
              <Check className="h-3 w-3" />
              Postcard Saved!
            </span>
          </div>
        )}

        <div className="pointer-events-auto cozy-card flex w-full max-w-[356px] flex-col gap-2.5 bg-gradient-to-b from-[#FFFDF9]/95 to-[#FFF5F7]/95 p-3.5">
          {/* Quick Poses */}
          <div className="grid grid-cols-4 gap-1.5">
            {POSE_OPTIONS.map((pose) => {
              const selected = activePose === pose.id;
              return (
                <button
                  key={pose.id}
                  type="button"
                  onClick={() => handlePose(pose.id)}
                  className={`font-display flex items-center justify-center gap-1 rounded-full border py-1.5 text-[11px] font-bold transition active:scale-95 ${
                    selected
                      ? 'border-white bg-[#D65A8A] text-white shadow-[0_4px_12px_rgba(214,90,138,0.3)]'
                      : 'border-[#F2DDE7] bg-white/90 text-[#4A3846] hover:bg-[#FFF3F8]'
                  }`}
                >
                  <span aria-hidden="true">{pose.emoji}</span>
                  <span>{pose.label}</span>
                </button>
              );
            })}
          </div>

          {/* Caption Input */}
          <input
            type="text"
            value={caption}
            maxLength={42}
            onChange={(e) => setCaption(e.target.value)}
            placeholder={islandName}
            aria-label="Postcard caption"
            className="w-full select-text rounded-full border border-[#F0DCE5] bg-white px-3.5 py-1.5 text-center text-xs font-bold text-[#4A3846] outline-none placeholder:text-[#B098A6] focus:border-[#D65A8A]"
          />

          {captureError && (
            <p className="text-center text-[11px] font-semibold text-[#C24A7A]">
              {captureError}
            </p>
          )}

          {/* Save Polaroid CTA */}
          <button
            type="button"
            onClick={handleSavePostcard}
            className="font-display flex w-full items-center justify-center gap-2 rounded-full bg-[#D65A8A] py-2.5 text-xs font-bold text-white shadow-[0_6px_16px_rgba(214,90,138,0.32)] transition hover:bg-[#C64D7C] active:scale-[0.98]"
          >
            <Camera className="h-4 w-4" />
            <span>Save Polaroid Postcard</span>
            <Download className="h-3.5 w-3.5 opacity-85" />
          </button>
        </div>
      </div>
    </div>
  );
}
