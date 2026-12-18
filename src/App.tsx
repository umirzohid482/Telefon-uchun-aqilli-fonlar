import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BatteryCharging,
  Check,
  Clock,
  Download,
  FileCode2,
  Maximize2,
  Moon,
  Smartphone,
  Sun,
  Sunrise,
  Sunset,
  Upload,
} from 'lucide-react';
import { buildStandaloneHtmlFile } from './utils/exportStandaloneHtml';
import { FullscreenWallpaperModal } from './components/FullscreenWallpaperModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PhonePreview } from './components/PhonePreview';
import { PWAInstallButton } from './components/PWAInstallButton';
import {
  PhonePreviewMode,
  PowerMetrics,
  PowerSaverLevel,
  SavedThemePrefs,
  Season,
} from './types/theme';
import {
  POWER_LEVEL_META,
  SEASON_META,
  computeLightingProfile,
  drawWallpaperOnCanvas,
  formatMinutesToHHMM,
  getSeasonFromDate,
  loadSavedPrefs,
  resolveWallpaperSource,
  savePrefs,
} from './utils/themeEngine';

export default function App() {
  const [prefs, setPrefs] = useState<SavedThemePrefs>(() => loadSavedPrefs());
  const [now, setNow] = useState<Date>(() => new Date());
  const [powerMetrics, setPowerMetrics] = useState<PowerMetrics>({
    darkPixelPercent: 52,
    avgLuminancePercent: 24,
    estimatedBatterySavePercent: 68,
  });
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [apkGuideOpen, setApkGuideOpen] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);
  const [exportingHtml, setExportingHtml] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync real phone clock at minute boundaries (low CPU / battery-friendly timer)
  useEffect(() => {
    const updateClock = () => setNow(new Date());
    const msUntilNextMinute = (60 - new Date().getSeconds()) * 1000 + 50;
    let intervalId = 0;

    const timeoutId = window.setTimeout(() => {
      updateClock();
      intervalId = window.setInterval(updateClock, 60_000);
    }, msUntilNextMinute);

    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId) window.clearInterval(intervalId);
    };
  }, []);

  const updatePrefs = useCallback((patch: Partial<SavedThemePrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePrefs(next);
      return next;
    });
  }, []);

  const activeSeason: Season = prefs.autoSeason
    ? getSeasonFromDate(now)
    : prefs.manualSeason;

  const liveMinutes = now.getHours() * 60 + now.getMinutes();
  const displayMinutes = prefs.autoClock ? liveMinutes : prefs.manualMinutes;

  const lighting = useMemo(
    () => computeLightingProfile(displayMinutes, prefs.powerLevel),
    [displayMinutes, prefs.powerLevel]
  );

  const exportWallpaperPng = useCallback(
    async (targetMinutes: number, suffix: string) => {
      const targetLighting = computeLightingProfile(targetMinutes, prefs.powerLevel);
      const src = resolveWallpaperSource(activeSeason, targetLighting);

      return new Promise<void>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.referrerPolicy = 'no-referrer';
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = 1080;
          canvas.height = 1920;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            drawWallpaperOnCanvas(ctx, img, 1080, 1920, targetLighting);
            const dataUrl = canvas.toDataURL('image/png');
            const link = document.createElement('a');
            link.href = dataUrl;
            link.download = `fasl-fon-${activeSeason}-${suffix}.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          }
          resolve();
        };
        img.onerror = () => resolve();
        img.src = src;
      });
    },
    [activeSeason, prefs.powerLevel]
  );

  const handleDownloadCurrent = useCallback(async () => {
    const suffix = `${lighting.phase}-${prefs.powerLevel}`;
    await exportWallpaperPng(displayMinutes, suffix);
    setDownloadStatus('Ekran rasmi saqlandi');
    window.setTimeout(() => setDownloadStatus(null), 2600);
  }, [displayMinutes, exportWallpaperPng, lighting.phase, prefs.powerLevel]);

  const handleDownloadDayNightPair = useCallback(async () => {
    await exportWallpaperPng(12 * 60, 'kunduz');
    window.setTimeout(async () => {
      await exportWallpaperPng(23 * 60, 'tun-oled');
      setDownloadStatus('Kun va Tun juftligi yuklandi');
      window.setTimeout(() => setDownloadStatus(null), 2800);
    }, 300);
  }, [exportWallpaperPng]);

  const handleDownloadStandaloneHtml = useCallback(async () => {
    if (exportingHtml) return;
    setExportingHtml(true);
    try {
      const html = await buildStandaloneHtmlFile(prefs);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'fasl-fon-ilovasi.html';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setDownloadStatus('Tayyor offline fayl (fasl-fon-ilovasi.html) yuklandi');
      window.setTimeout(() => setDownloadStatus(null), 3500);
    } catch {
      setDownloadStatus('Faylni tayyorlashda xatolik yuz berdi');
      window.setTimeout(() => setDownloadStatus(null), 3200);
    } finally {
      setExportingHtml(false);
    }
  }, [exportingHtml, prefs]);

  const handleExportJson = useCallback(() => {
    const payload = {
      app: 'Fasl Fon',
      version: 1,
      exportedAt: new Date().toISOString(),
      season: activeSeason,
      phase: lighting.phase,
      prefs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fasl-fon-sozlama-${activeSeason}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloadStatus('Sozlamalar fayli (.json) saqlandi');
    window.setTimeout(() => setDownloadStatus(null), 2600);
  }, [activeSeason, lighting.phase, prefs]);

  const handleImportJson = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (parsed && parsed.prefs) {
            updatePrefs(parsed.prefs);
            setDownloadStatus('Fayldan sozlamalar yuklandi');
            window.setTimeout(() => setDownloadStatus(null), 2600);
          }
        } catch {
          setDownloadStatus('Noto‘g‘ri sozlama fayli tanlandi');
          window.setTimeout(() => setDownloadStatus(null), 2600);
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    },
    [updatePrefs]
  );

  const timePresets = [
    { label: 'Tong', minutes: 6 * 60 + 15, icon: Sunrise },
    { label: 'Kunduz', minutes: 12 * 60 + 30, icon: Sun },
    { label: 'Oqshom', minutes: 18 * 60 + 30, icon: Sunset },
    { label: 'Tun', minutes: 23 * 60, icon: Moon },
  ];

  return (
    <div className="min-h-screen bg-black text-slate-100">
      {/* Top Bar Contract: 3 clean zones */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-black/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-8 px-4 py-3 sm:px-6">
          <a
            href="#mavzu"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Fasl Fon
          </a>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-400 md:flex">
            <a
              href="#mavzu"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Ekran ko‘rinishi
            </a>
            <a
              href="#fasl"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Fasllar
            </a>
            <a
              href="#soat"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Soat va yorug‘lik
            </a>
            <a
              href="#quvvat"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Quvvat tejash
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={handleDownloadCurrent}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Rasmni Yuklash</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1120px] px-4 py-6 sm:px-6 sm:py-10">
        {/* Intro Strip */}
        <div className="mb-8 flex flex-col gap-2 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Fasl va soatga mos telefon mavzusi
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-400">
              Suratlar yil fasliga qarab almashadi, telefon soati kech kirganida esa AMOLED ekran quvvatini tejash uchun qorong‘i OLED ko‘rinishiga o‘tadi.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400 whitespace-nowrap shrink-0">
            <span>{SEASON_META[activeSeason].label}</span>
            <span aria-hidden="true">·</span>
            <span>{lighting.phaseLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-emerald-400">
              {formatMinutesToHHMM(displayMinutes)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Phone Screen Anchor */}
          <section id="mavzu" className="flex flex-col items-center gap-5 lg:col-span-5">
            {/* Preview Switcher */}
            <div className="flex w-full max-w-[330px] items-center gap-1 rounded-xl border border-white/10 bg-[#0B0F14] p-1">
              {(
                [
                  { id: 'lockscreen', label: 'Qulflangan ekran' },
                  { id: 'homescreen', label: 'Asosiy ekran' },
                ] as { id: PhonePreviewMode; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => updatePrefs({ previewMode: tab.id })}
                  className={`min-h-[44px] flex-1 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    prefs.previewMode === tab.id
                      ? 'bg-[#19222C] text-emerald-400'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <PhonePreview
              season={activeSeason}
              lighting={lighting}
              powerLevel={prefs.powerLevel}
              displayMinutes={displayMinutes}
              currentDate={now}
              previewMode={prefs.previewMode}
              onPowerMetricsChange={setPowerMetrics}
            />

            <button
              type="button"
              onClick={() => setFullscreenOpen(true)}
              className="inline-flex min-h-[44px] w-full max-w-[330px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0D1218] px-4 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-[#161F29] cursor-pointer whitespace-nowrap"
            >
              <Maximize2 className="h-4 w-4 text-emerald-400" />
              <span>To‘liq ekranda ko‘rish</span>
            </button>
          </section>

          {/* Right Column: Season, Clock & Battery-Saving Controls */}
          <section className="space-y-6 lg:col-span-7">
            {/* 1. Season Control */}
            <div id="fasl" className="rounded-2xl border border-white/10 bg-[#0A0E13] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">
                    1. Fasl bo‘yicha surat
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {SEASON_META[activeSeason].months} — {SEASON_META[activeSeason].note}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => updatePrefs({ autoSeason: !prefs.autoSeason })}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    prefs.autoSeason
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                      : 'border-white/12 bg-[#121922] text-slate-300 hover:bg-[#18212C]'
                  }`}
                >
                  <Check
                    className={`h-3.5 w-3.5 ${prefs.autoSeason ? 'opacity-100' : 'opacity-30'}`}
                  />
                  <span>Avtomatik ({SEASON_META[getSeasonFromDate(now)].label})</span>
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {(['bahor', 'yoz', 'kuz', 'qish'] as Season[]).map((s) => {
                  const selected = activeSeason === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() =>
                        updatePrefs({ autoSeason: false, manualSeason: s })
                      }
                      className={`min-h-[52px] rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-emerald-500/60 bg-[#131E1B] text-white'
                          : 'border-white/10 bg-[#0F151D] text-slate-400 hover:border-white/20 hover:text-slate-200'
                      }`}
                    >
                      <div className="text-sm font-semibold">{SEASON_META[s].label}</div>
                      <div className="mt-0.5 text-[11px] text-slate-400 truncate">
                        {SEASON_META[s].months}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Clock & Day/Night Brightness Control */}
            <div id="soat" className="rounded-2xl border border-white/10 bg-[#0A0E13] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">
                    2. Telefon soati va yorug‘lik
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Kunduzi yorug‘ va tiniq, kech kirganda ko‘zni asraydigan qorong‘i tusga kiradi.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => updatePrefs({ autoClock: !prefs.autoClock })}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    prefs.autoClock
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                      : 'border-white/12 bg-[#121922] text-slate-300 hover:bg-[#18212C]'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>
                    {prefs.autoClock
                      ? `Telefon soati (${formatMinutesToHHMM(liveMinutes)})`
                      : 'Qo‘lda tekshirish'}
                  </span>
                </button>
              </div>

              {/* Quick Time-of-Day Test Buttons */}
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {timePresets.map((preset) => {
                  const Icon = preset.icon;
                  const isActive =
                    !prefs.autoClock &&
                    Math.abs(prefs.manualMinutes - preset.minutes) < 35;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        updatePrefs({
                          autoClock: false,
                          manualMinutes: preset.minutes,
                        })
                      }
                      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'border-emerald-500/60 bg-[#131E1B] text-emerald-300'
                          : 'border-white/10 bg-[#0F151D] text-slate-300 hover:bg-[#161F2A]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* 24-hour interactive scrub slider */}
              <div className="mt-5 border-t border-white/8 pt-4">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="clock-slider" className="text-slate-300">
                    Soatni sinab ko‘rish
                  </label>
                  <span className="font-mono font-semibold tabular-nums text-emerald-400">
                    {formatMinutesToHHMM(displayMinutes)} · {lighting.phaseLabel}
                  </span>
                </div>
                <input
                  id="clock-slider"
                  type="range"
                  min={0}
                  max={1435}
                  step={15}
                  value={displayMinutes}
                  onChange={(e) =>
                    updatePrefs({
                      autoClock: false,
                      manualMinutes: Number(e.target.value),
                    })
                  }
                  className="mt-2.5 h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#1A2430] accent-emerald-500"
                />
                <div className="mt-1.5 flex justify-between font-mono text-[11px] tabular-nums text-slate-500">
                  <span>00:00</span>
                  <span>06:00</span>
                  <span>12:00</span>
                  <span>18:00</span>
                  <span>23:45</span>
                </div>
              </div>
            </div>

            {/* 3. Battery Saving Engine */}
            <div id="quvvat" className="rounded-2xl border border-white/10 bg-[#0A0E13] p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">
                    3. Zaryadni tejash rejimi
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    AMOLED/OLED ekranlarda qora piksellar o‘chiriladi, animatsiyasiz statik rasm esa protsessorni ishlatmaydi.
                  </p>
                </div>
                <BatteryCharging className="h-5 w-5 shrink-0 text-emerald-400" />
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(['standard', 'oled', 'max_eco'] as PowerSaverLevel[]).map((lvl) => {
                  const selected = prefs.powerLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => updatePrefs({ powerLevel: lvl })}
                      className={`min-h-[60px] rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-emerald-500/60 bg-[#131E1B] text-white'
                          : 'border-white/10 bg-[#0F151D] text-slate-300 hover:bg-[#161F2A]'
                      }`}
                    >
                      <div className="text-xs font-semibold">
                        {POWER_LEVEL_META[lvl].label}
                      </div>
                      <div className="mt-1 text-[11px] leading-snug text-slate-400">
                        {POWER_LEVEL_META[lvl].shortDesc}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Real Computed OLED Power Telemetry */}
              <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/8 pt-4">
                <div>
                  <p className="text-[11px] text-slate-400">Qora piksellar</p>
                  <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-white">
                    {powerMetrics.darkPixelPercent}%
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Ekran yorqinligi</p>
                  <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-slate-200">
                    {powerMetrics.avgLuminancePercent}%
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Taxminiy tejash</p>
                  <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-emerald-400">
                    ~{powerMetrics.estimatedBatterySavePercent}%
                  </p>
                </div>
              </div>
            </div>

            {/* 4. Save / Apply Actions */}
            <div className="rounded-2xl border border-white/10 bg-[#0A0E13] p-5 sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={handleDownloadCurrent}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 cursor-pointer whitespace-nowrap"
                >
                  <Download className="h-4 w-4" />
                  <span>Joriy ekran rasmini yuklash (1080×1920)</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadDayNightPair}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#121922] px-4 py-3 text-xs font-semibold text-slate-100 transition-colors hover:bg-[#19232F] cursor-pointer whitespace-nowrap"
                >
                  <Smartphone className="h-4 w-4 text-emerald-400" />
                  <span>Kun + Tun juftligini yuklash</span>
                </button>
              </div>

              {downloadStatus && (
                <p className="mt-3 text-xs font-medium text-emerald-400">
                  {downloadStatus}
                </p>
              )}

              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                Maslahat: Telefoningizda zaryadni eng kam sarflash uchun «Kun + Tun juftligini yuklash» tugmasi orqali ikkala rasmni saqlab, telefon sozlamalaridan (yoki Samsung Modes / iOS Focus orqali) kechki vaqtda avtomatik almashishni yoqib qo‘ying — fon jarayoni ishlamaydi va 0% qo‘shimcha batareya sarflaydi.
              </p>

              {/* 5. Export as Offline File */}
              <div className="mt-5 border-t border-white/10 pt-5">
                <div className="flex flex-col gap-1">
                  <h3 className="font-display text-sm font-semibold text-white">
                    Ilovani fayl ko‘rinishiga o‘tkazish
                  </h3>
                  <p className="text-xs text-slate-400">
                    Barcha 4 fasl va OLED tungi rasmlar joylangan mustaqil offline fayl (.html) yoki sozlamalar fayli (.json) sifatida saqlang.
                  </p>
                </div>

                <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                  <button
                    type="button"
                    disabled={exportingHtml}
                    onClick={handleDownloadStandaloneHtml}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <FileCode2 className="h-4 w-4 shrink-0" />
                    <span>
                      {exportingHtml
                        ? 'Fayl tayyorlanmoqda...'
                        : 'Offline ilova faylini yuklash (.html)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setApkGuideOpen(true)}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#121922] px-4 py-2.5 text-xs font-semibold text-slate-100 transition-colors hover:bg-[#19232F] cursor-pointer whitespace-nowrap"
                  >
                    <Smartphone className="h-4 w-4 text-emerald-400" />
                    <span>APK qilish yo‘riqnomasi</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#121922] px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-[#19232F] cursor-pointer whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Sozlama (.json)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#121922] px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-[#19232F] cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Fayldan ochish</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportJson}
                    className="hidden"
                  />
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      <OfflineIndicator />

      {apkGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Android APK tayyorlash"
        >
          <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0A0E13] p-6">
            <h3 className="font-display text-lg font-semibold text-white">
              Android APK yaratish uchun tayyor
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Loyiha ham PWA (WebAPK / PWABuilder), ham Capacitor Android (`uz.faslfon.app`) standartiga to‘liq moslab sozlandi.
            </p>

            <div className="mt-4 space-y-3 border-t border-white/10 pt-4 text-xs leading-relaxed text-slate-300">
              <div>
                <p className="font-semibold text-emerald-400">
                  1-usul: Kompyutersiz tez APK (PWABuilder)
                </p>
                <p className="mt-1 text-slate-400">
                  Ilovani Publish qilib, olingan manzilni{' '}
                  <span className="font-mono text-slate-200">pwabuilder.com</span>{' '}
                  saytiga kiriting — barcha ikonlar va manifest tayyor bo‘lgani uchun darhol Android `.apk` paketini yuklab olishingiz mumkin.
                </p>
              </div>

              <div className="border-t border-white/8 pt-3">
                <p className="font-semibold text-emerald-400">
                  2-usul: Android Studio orqali APK yig‘ish
                </p>
                <p className="mt-1 text-slate-400">
                  Loyiha papkasida{' '}
                  <span className="font-mono text-slate-200">npm run apk:sync</span>{' '}
                  buyrug‘ini ishga tushiring va{' '}
                  <span className="font-mono text-slate-200">android/</span>{' '}
                  loyihasini Android Studio’da ochib <strong>Build APK(s)</strong> tugmasini bosing.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setApkGuideOpen(false)}
              className="mt-5 min-h-[44px] w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
            >
              Yopish
            </button>
          </div>
        </div>
      )}

      <FullscreenWallpaperModal
        open={fullscreenOpen}
        season={activeSeason}
        lighting={lighting}
        displayMinutes={displayMinutes}
        currentDate={now}
        onClose={() => setFullscreenOpen(false)}
        onDownload={handleDownloadCurrent}
      />
    </div>
  );
}
