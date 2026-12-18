import React, { useEffect, useRef } from 'react';
import { Download, X } from 'lucide-react';
import { LightingProfile, Season } from '../types/theme';
import {
  SEASON_META,
  drawWallpaperOnCanvas,
  formatMinutesToHHMM,
  formatUzbekDate,
  resolveWallpaperSource,
} from '../utils/themeEngine';

interface FullscreenWallpaperModalProps {
  open: boolean;
  season: Season;
  lighting: LightingProfile;
  displayMinutes: number;
  currentDate: Date;
  onClose: () => void;
  onDownload: () => void;
}

export const FullscreenWallpaperModal: React.FC<FullscreenWallpaperModalProps> = ({
  open,
  season,
  lighting,
  displayMinutes,
  currentDate,
  onClose,
  onDownload,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      drawWallpaperOnCanvas(ctx, img, 720, 1280, lighting);
    };
    img.src = resolveWallpaperSource(season, lighting);

    return () => {
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, season, lighting, onClose]);

  if (!open) return null;

  const timeText = formatMinutesToHHMM(displayMinutes);
  const dateText = formatUzbekDate(currentDate);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black"
      role="dialog"
      aria-modal="true"
      aria-label="To'liq ekranli mavzu ko'rinishi"
    >
      <canvas
        ref={canvasRef}
        width={720}
        height={1280}
        className="h-full w-full max-w-[480px] object-cover"
      />

      {/* Simulated Lockscreen Clock */}
      <div className="pointer-events-none absolute inset-x-0 top-14 flex flex-col items-center text-center">
        <p className="text-sm font-medium text-white/85 drop-shadow">{dateText}</p>
        <p className="mt-1 font-display text-7xl font-semibold tracking-tight tabular-nums text-white drop-shadow-md">
          {timeText}
        </p>
        <p className="mt-2 text-xs font-medium text-white/80 drop-shadow">
          {SEASON_META[season].label} · {lighting.phaseLabel}
        </p>
      </div>

      {/* Bottom Thumb-Zone Controls */}
      <div className="absolute inset-x-0 bottom-6 flex items-center justify-center gap-3 px-6">
        <button
          type="button"
          onClick={onDownload}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          <span>Yuklab olish</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-xl border border-white/20 bg-black/75 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-md transition-colors hover:bg-black cursor-pointer whitespace-nowrap shrink-0"
          aria-label="Yopish"
        >
          <X className="h-4 w-4" />
          <span>Yopish</span>
        </button>
      </div>
    </div>
  );
};
