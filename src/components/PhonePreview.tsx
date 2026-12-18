import React, { useEffect, useRef, useState } from 'react';
import {
  BatteryCharging,
  Calendar,
  Camera,
  Clock,
  CloudSun,
  Flashlight,
  Image as ImageIcon,
  MessageSquare,
  Phone,
  Settings,
  Wifi,
} from 'lucide-react';
import {
  LightingProfile,
  PhonePreviewMode,
  PowerMetrics,
  PowerSaverLevel,
  Season,
} from '../types/theme';
import {
  POWER_LEVEL_META,
  SEASON_META,
  analyzeCanvasPower,
  drawWallpaperOnCanvas,
  formatMinutesToHHMM,
  formatUzbekDate,
  resolveWallpaperSource,
} from '../utils/themeEngine';

interface PhonePreviewProps {
  season: Season;
  lighting: LightingProfile;
  powerLevel: PowerSaverLevel;
  displayMinutes: number;
  currentDate: Date;
  previewMode: PhonePreviewMode;
  onPowerMetricsChange: (metrics: PowerMetrics) => void;
}

const PREVIEW_W = 360;
const PREVIEW_H = 640;

export const PhonePreview: React.FC<PhonePreviewProps> = ({
  season,
  lighting,
  powerLevel,
  displayMinutes,
  currentDate,
  previewMode,
  onPowerMetricsChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [loadError, setLoadError] = useState(false);

  const imageSrc = resolveWallpaperSource(season, lighting);
  const timeText = formatMinutesToHHMM(displayMinutes);
  const dateText = formatUzbekDate(currentDate);

  useEffect(() => {
    let cancelled = false;
    setLoadError(false);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';

    img.onload = () => {
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      drawWallpaperOnCanvas(ctx, img, PREVIEW_W, PREVIEW_H, lighting);
      const metrics = analyzeCanvasPower(ctx, PREVIEW_W, PREVIEW_H);
      onPowerMetricsChange(metrics);
    };

    img.onerror = () => {
      if (!cancelled) {
        setLoadError(true);
      }
    };

    img.src = imageSrc;

    return () => {
      cancelled = true;
    };
  }, [imageSrc, lighting, onPowerMetricsChange]);

  const apps = [
    { name: 'Telefon', icon: Phone, bg: 'bg-emerald-600/90' },
    { name: 'Xabarlar', icon: MessageSquare, bg: 'bg-sky-600/90' },
    { name: 'Ob-havo', icon: CloudSun, bg: 'bg-amber-600/90' },
    { name: 'Taqvim', icon: Calendar, bg: 'bg-rose-600/90' },
    { name: 'Soat', icon: Clock, bg: 'bg-slate-700/90' },
    { name: 'Galereya', icon: ImageIcon, bg: 'bg-indigo-600/90' },
    { name: 'Kamera', icon: Camera, bg: 'bg-zinc-700/90' },
    { name: 'Sozlama', icon: Settings, bg: 'bg-slate-600/90' },
  ];

  const isLowPower = powerLevel !== 'standard';

  return (
    <div className="relative mx-auto w-full max-w-[310px] sm:max-w-[330px]">
      {/* Clean hardware bezel */}
      <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[38px] border-[6px] border-[#1D232B] bg-black shadow-2xl">
        {/* Rendered Wallpaper Canvas */}
        {!loadError ? (
          <canvas
            ref={canvasRef}
            width={PREVIEW_W}
            height={PREVIEW_H}
            className="absolute inset-0 h-full w-full object-cover"
            aria-label={`${SEASON_META[season].label} fasli va ${lighting.phaseLabel} vaqti uchun telefon ekrani`}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-black via-slate-900 to-black p-6 text-center">
            <ImageIcon className="h-8 w-8 text-slate-500" />
            <p className="mt-2 text-xs text-slate-400">
              {SEASON_META[season].label} · {lighting.phaseLabel}
            </p>
          </div>
        )}

        {/* Phone Top Notch / Dynamic Capsule */}
        <div className="pointer-events-none relative z-20 flex items-center justify-between px-6 pt-3.5 text-[11px] font-medium text-white/95">
          <span className="font-mono tabular-nums">{timeText}</span>
          <div className="h-[18px] w-[72px] rounded-full bg-black/95 border border-white/10" />
          <div className="flex items-center gap-1.5">
            <Wifi className="h-3 w-3" />
            <BatteryCharging className="h-3.5 w-3.5 text-emerald-400" />
          </div>
        </div>

        {/* Lockscreen Overlay */}
        {previewMode === 'lockscreen' && (
          <div className="relative z-10 flex h-[calc(100%-36px)] flex-col justify-between px-6 pb-6 pt-8 text-center">
            <div className="flex flex-col items-center">
              <p className="text-xs font-medium tracking-wide text-white/85 drop-shadow-sm">
                {dateText}
              </p>
              <div className="mt-1 font-display text-[62px] font-semibold leading-none tracking-tight tabular-nums text-white drop-shadow-md">
                {timeText}
              </div>
              <p className="mt-2.5 text-[11px] font-medium text-white/80 drop-shadow-sm">
                {SEASON_META[season].label}
                <span className="mx-1.5" aria-hidden="true">·</span>
                {lighting.phaseLabel}
                {isLowPower && (
                  <>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{POWER_LEVEL_META[powerLevel].label}</span>
                  </>
                )}
              </p>
            </div>

            {/* Bottom Lockscreen Quick Actions */}
            <div className="flex items-center justify-between px-2">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/45 border border-white/15 text-white/90">
                <Flashlight className="h-4 w-4" />
              </div>
              <div className="h-1 w-24 rounded-full bg-white/60" />
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/45 border border-white/15 text-white/90">
                <Camera className="h-4 w-4" />
              </div>
            </div>
          </div>
        )}

        {/* Homescreen Overlay */}
        {previewMode === 'homescreen' && (
          <div className="relative z-10 flex h-[calc(100%-36px)] flex-col justify-between px-5 pb-5 pt-7">
            {/* Compact Clock/Season Widget */}
            <div className="rounded-2xl bg-black/45 px-4 py-3 border border-white/12 backdrop-blur-sm">
              <div className="flex items-baseline justify-between">
                <span className="font-display text-2xl font-semibold tabular-nums text-white">
                  {timeText}
                </span>
                <span className="text-[11px] font-medium text-emerald-300">
                  {SEASON_META[season].label} · {lighting.phaseLabel}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-white/75">{dateText}</p>
            </div>

            {/* App Grid */}
            <div className="grid grid-cols-4 gap-x-3 gap-y-4">
              {apps.map((app) => {
                const Icon = app.icon;
                return (
                  <div key={app.name} className="flex flex-col items-center gap-1">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${app.bg} text-white shadow-sm border border-white/15`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="max-w-full truncate text-[10px] font-medium text-white/90 drop-shadow-sm">
                      {app.name}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Dock */}
            <div className="space-y-3">
              <div className="grid grid-cols-4 gap-3 rounded-2xl bg-black/50 p-2.5 border border-white/12 backdrop-blur-sm">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600/90 text-white">
                  <Phone className="h-4 w-4" />
                </div>
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600/90 text-white">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600/90 text-white">
                  <ImageIcon className="h-4 w-4" />
                </div>
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-700/90 text-white">
                  <Camera className="h-4 w-4" />
                </div>
              </div>
              <div className="mx-auto h-1 w-24 rounded-full bg-white/60" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
