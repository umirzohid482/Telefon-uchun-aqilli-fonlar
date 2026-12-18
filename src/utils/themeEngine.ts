import {
  LightingProfile,
  PowerMetrics,
  PowerSaverLevel,
  SavedThemePrefs,
  Season,
  TimeOfDayPhase,
} from '../types/theme';

export const SEASON_IMAGES: Record<Season, string> = {
  bahor: '/src/assets/images/wallpaper_spring_day_1797596405080.jpg',
  yoz: '/src/assets/images/wallpaper_summer_day_1797596406596.jpg',
  kuz: '/src/assets/images/wallpaper_autumn_day_1797596406752.jpg',
  qish: '/src/assets/images/wallpaper_winter_day_1797596405426.jpg',
};

export const NIGHT_OLED_IMAGES = {
  general: '/src/assets/images/wallpaper_night_oled_1797596406786.jpg',
  winter: '/src/assets/images/wallpaper_winter_night_oled_1797596405912.jpg',
};

export const SEASON_META: Record<
  Season,
  { label: string; months: string; accent: string; note: string }
> = {
  bahor: {
    label: 'Bahor',
    months: 'Mart – May',
    accent: '#34D399',
    note: 'Gullagan bog‘lar va yangi yashil adirlar',
  },
  yoz: {
    label: 'Yoz',
    months: 'Iyun – Avgust',
    accent: '#38BDF8',
    note: 'Tiniq tog‘ ko‘li va quyoshli qarag‘ayzor',
  },
  kuz: {
    label: 'Kuz',
    months: 'Sentabr – Noyabr',
    accent: '#F59E0B',
    note: 'Oltin bargli vodiy va sokin tuman',
  },
  qish: {
    label: 'Qish',
    months: 'Dekabr – Fevral',
    accent: '#93C5FD',
    note: 'Qorli cho‘qqilar va tiniq qishki osmon',
  },
};

export const POWER_LEVEL_META: Record<
  PowerSaverLevel,
  { label: string; shortDesc: string }
> = {
  standard: {
    label: 'Standart',
    shortDesc: 'Tabiiy yorqinlik, kechasi yumshoq qoraytirish.',
  },
  oled: {
    label: 'OLED Tejamkor',
    shortDesc: 'Qora piksellarni chuqurlashtirib, ekran quvvatini tejaydi.',
  },
  max_eco: {
    label: 'Maksimal Ekonom',
    shortDesc: 'Tunda to‘liq qora OLED sahna va minimal yorqinlik.',
  },
};

const UZ_WEEKDAYS = [
  'Yakshanba',
  'Dushanba',
  'Seshanba',
  'Chorshanba',
  'Payshanba',
  'Juma',
  'Shanba',
];

const UZ_MONTHS = [
  'Yanvar',
  'Fevral',
  'Mart',
  'Aprel',
  'May',
  'Iyun',
  'Iyul',
  'Avgust',
  'Sentabr',
  'Oktabr',
  'Noyabr',
  'Dekabr',
];

const STORAGE_KEY = 'fasl_fon_prefs_v1';

export const DEFAULT_PREFS: SavedThemePrefs = {
  autoSeason: true,
  manualSeason: getSeasonFromDate(new Date()),
  autoClock: true,
  manualMinutes: new Date().getHours() * 60 + new Date().getMinutes(),
  powerLevel: 'oled',
  previewMode: 'lockscreen',
};

export function loadSavedPrefs(): SavedThemePrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<SavedThemePrefs>;
    return {
      autoSeason: parsed.autoSeason ?? true,
      manualSeason:
        parsed.manualSeason === 'bahor' ||
        parsed.manualSeason === 'yoz' ||
        parsed.manualSeason === 'kuz' ||
        parsed.manualSeason === 'qish'
          ? parsed.manualSeason
          : getSeasonFromDate(new Date()),
      autoClock: parsed.autoClock ?? true,
      manualMinutes:
        typeof parsed.manualMinutes === 'number' &&
        parsed.manualMinutes >= 0 &&
        parsed.manualMinutes < 1440
          ? parsed.manualMinutes
          : DEFAULT_PREFS.manualMinutes,
      powerLevel:
        parsed.powerLevel === 'standard' ||
        parsed.powerLevel === 'oled' ||
        parsed.powerLevel === 'max_eco'
          ? parsed.powerLevel
          : 'oled',
      previewMode:
        parsed.previewMode === 'lockscreen' || parsed.previewMode === 'homescreen'
          ? parsed.previewMode
          : 'lockscreen',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(prefs: SavedThemePrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function getSeasonFromDate(date: Date): Season {
  const m = date.getMonth(); // 0-11
  if (m >= 2 && m <= 4) return 'bahor';
  if (m >= 5 && m <= 7) return 'yoz';
  if (m >= 8 && m <= 10) return 'kuz';
  return 'qish';
}

export function formatUzbekDate(date: Date): string {
  const weekday = UZ_WEEKDAYS[date.getDay()];
  const day = date.getDate();
  const month = UZ_MONTHS[date.getMonth()];
  return `${weekday}, ${day}-${month}`;
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const clamped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function computeLightingProfile(
  totalMinutes: number,
  powerLevel: PowerSaverLevel
): LightingProfile {
  const hourFloat = (((totalMinutes % 1440) + 1440) % 1440) / 60;

  let phase: TimeOfDayPhase = 'kunduz';
  let phaseLabel = 'Kunduz';
  let darknessFactor = 0;

  // Smooth natural daylight curve:
  // 00:00 - 05:00 -> deep night (1.0)
  // 05:00 - 07:30 -> dawn transition (1.0 -> 0.0)
  // 07:30 - 16:30 -> full daylight (0.0)
  // 16:30 - 20:00 -> dusk/twilight transition (0.0 -> 1.0)
  // 20:00 - 24:00 -> deep night (1.0)
  if (hourFloat < 5.0 || hourFloat >= 20.0) {
    phase = 'tun';
    phaseLabel = 'Tun';
    darknessFactor = 1;
  } else if (hourFloat >= 5.0 && hourFloat < 7.5) {
    phase = 'tong';
    phaseLabel = 'Tong';
    darknessFactor = 1 - (hourFloat - 5.0) / 2.5;
  } else if (hourFloat >= 7.5 && hourFloat < 16.5) {
    phase = 'kunduz';
    phaseLabel = 'Kunduz';
    darknessFactor = 0;
  } else {
    phase = 'shom';
    phaseLabel = 'Oqshom';
    darknessFactor = (hourFloat - 16.5) / 3.5;
  }

  const isDarkPhase = phase === 'tun' || darknessFactor >= 0.55;

  // Power saver adjustments
  const ecoDim = powerLevel === 'max_eco' ? 0.16 : powerLevel === 'oled' ? 0.08 : 0;
  const oledScrimBoost = powerLevel === 'max_eco' ? 0.28 : powerLevel === 'oled' ? 0.16 : 0;

  // When using dedicated pitch-black OLED night art, keep brightness crisp enough to see moon/ridges cleanly
  const useUltraOledNightArt = powerLevel === 'max_eco' && phase === 'tun';

  const brightness = useUltraOledNightArt
    ? 0.92
    : Math.max(0.2, 1 - darknessFactor * 0.72 - ecoDim);

  const saturation = useUltraOledNightArt
    ? 0.95
    : Math.max(0.42, 1 - darknessFactor * 0.45 - (powerLevel === 'max_eco' ? 0.1 : 0));

  const topOledScrim = useUltraOledNightArt
    ? 0.25
    : Math.min(0.95, 0.18 + darknessFactor * 0.62 + oledScrimBoost);

  const bottomOledScrim = useUltraOledNightArt
    ? 0.3
    : Math.min(0.92, 0.12 + darknessFactor * 0.55 + oledScrimBoost * 0.85);

  let tintColor = 'rgba(2, 6, 23, 0)';
  let tintOpacity = 0;

  if (phase === 'shom') {
    tintColor = 'rgba(30, 27, 75, 1)';
    tintOpacity = darknessFactor * 0.48;
  } else if (phase === 'tong') {
    tintColor = 'rgba(15, 23, 42, 1)';
    tintOpacity = darknessFactor * 0.42;
  } else if (phase === 'tun' && !useUltraOledNightArt) {
    tintColor = 'rgba(2, 6, 20, 1)';
    tintOpacity = powerLevel === 'oled' ? 0.52 : 0.42;
  }

  const starOpacity = useUltraOledNightArt
    ? 0
    : darknessFactor > 0.65
      ? (darknessFactor - 0.65) / 0.35
      : 0;

  return {
    phase,
    phaseLabel,
    isDarkPhase,
    darknessFactor,
    brightness,
    saturation,
    topOledScrim,
    bottomOledScrim,
    tintColor,
    tintOpacity,
    starOpacity,
    useUltraOledNightArt,
  };
}

export function resolveWallpaperSource(
  season: Season,
  lighting: LightingProfile
): string {
  if (lighting.useUltraOledNightArt) {
    return season === 'qish' ? NIGHT_OLED_IMAGES.winter : NIGHT_OLED_IMAGES.general;
  }
  return SEASON_IMAGES[season];
}

// Deterministic pseudo-random stars so they don't flicker between renders
const STAR_POSITIONS = Array.from({ length: 42 }, (_, i) => {
  const seed1 = Math.sin(i * 12.9898) * 43758.5453;
  const seed2 = Math.sin(i * 78.233) * 43758.5453;
  const seed3 = Math.sin(i * 39.425) * 43758.5453;
  return {
    x: seed1 - Math.floor(seed1),
    y: (seed2 - Math.floor(seed2)) * 0.44, // Upper sky only
    r: 0.6 + (seed3 - Math.floor(seed3)) * 1.1,
    alpha: 0.35 + (seed3 - Math.floor(seed3)) * 0.55,
  };
});

export function drawWallpaperOnCanvas(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  lighting: LightingProfile
): void {
  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // Fill pure OLED black base
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  // Cover-fit source image
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const targetRatio = width / Math.max(1, height);
  let drawW = width;
  let drawH = height;
  let offsetX = 0;
  let offsetY = 0;

  if (imgRatio > targetRatio) {
    drawH = height;
    drawW = height * imgRatio;
    offsetX = (width - drawW) / 2;
  } else {
    drawW = width;
    drawH = width / imgRatio;
    offsetY = (height - drawH) / 2;
  }

  const supportsCanvasFilter = typeof ctx.filter === 'string';
  if (supportsCanvasFilter) {
    ctx.filter = `brightness(${lighting.brightness.toFixed(2)}) saturate(${lighting.saturation.toFixed(2)}) contrast(${lighting.useUltraOledNightArt ? '1.08' : '1.03'})`;
  }
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  if (supportsCanvasFilter) {
    ctx.filter = 'none';
  } else if (lighting.brightness < 0.98) {
    ctx.fillStyle = `rgba(0, 0, 0, ${(1 - lighting.brightness).toFixed(2)})`;
    ctx.fillRect(0, 0, width, height);
  }

  // Night / twilight color tint
  if (lighting.tintOpacity > 0.01) {
    ctx.save();
    ctx.globalAlpha = lighting.tintOpacity;
    ctx.fillStyle = lighting.tintColor;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Top OLED pitch-black gradient for clock legibility + AMOLED power savings
  if (lighting.topOledScrim > 0.01) {
    const topGrad = ctx.createLinearGradient(0, 0, 0, height * 0.48);
    topGrad.addColorStop(0, `rgba(0, 0, 0, ${lighting.topOledScrim.toFixed(2)})`);
    topGrad.addColorStop(
      0.55,
      `rgba(0, 0, 0, ${(lighting.topOledScrim * 0.55).toFixed(2)})`
    );
    topGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, width, height * 0.48);
  }

  // Bottom OLED pitch-black gradient for dock/icons + AMOLED power savings
  if (lighting.bottomOledScrim > 0.01) {
    const botGrad = ctx.createLinearGradient(0, height * 0.58, 0, height);
    botGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    botGrad.addColorStop(1, `rgba(0, 0, 0, ${lighting.bottomOledScrim.toFixed(2)})`);
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, height * 0.58, width, height * 0.42);
  }

  // Crisp subtle stars in upper night sky when transforming a daytime seasonal scene to night
  if (lighting.starOpacity > 0.05) {
    const scale = width / 360;
    for (const star of STAR_POSITIONS) {
      ctx.fillStyle = `rgba(241, 245, 249, ${(star.alpha * lighting.starOpacity).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.r * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function analyzeCanvasPower(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): PowerMetrics {
  try {
    const data = ctx.getImageData(0, 0, width, height).data;
    const totalPixels = width * height;
    let darkCount = 0;
    let lumSum = 0;

    // Sample every 2nd pixel for instant performance
    let sampled = 0;
    for (let i = 0; i < data.length; i += 8) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      lumSum += lum;
      if (lum < 22) {
        darkCount++;
      }
      sampled++;
    }

    if (sampled === 0 || totalPixels === 0) {
      return { darkPixelPercent: 0, avgLuminancePercent: 50, estimatedBatterySavePercent: 20 };
    }

    const darkPixelPercent = Math.round((darkCount / sampled) * 100);
    const avgLuminancePercent = Math.round((lumSum / sampled / 255) * 100);
    // AMOLED power draw correlates roughly linearly with average subpixel luminance
    const estimatedBatterySavePercent = Math.max(
      8,
      Math.min(82, Math.round(100 - avgLuminancePercent * 0.92))
    );

    return {
      darkPixelPercent,
      avgLuminancePercent,
      estimatedBatterySavePercent,
    };
  } catch {
    return {
      darkPixelPercent: 45,
      avgLuminancePercent: 28,
      estimatedBatterySavePercent: 64,
    };
  }
}
