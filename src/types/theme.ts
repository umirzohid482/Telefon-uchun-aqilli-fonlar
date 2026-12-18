export type Season = 'bahor' | 'yoz' | 'kuz' | 'qish';

export type PowerSaverLevel = 'standard' | 'oled' | 'max_eco';

export type TimeOfDayPhase = 'tong' | 'kunduz' | 'shom' | 'tun';

export type PhonePreviewMode = 'lockscreen' | 'homescreen';

export interface LightingProfile {
  phase: TimeOfDayPhase;
  phaseLabel: string;
  isDarkPhase: boolean;
  /** 0 (bright noon) to 1 (deep midnight) */
  darknessFactor: number;
  /** CSS/Canvas brightness multiplier */
  brightness: number;
  /** Canvas saturation multiplier */
  saturation: number;
  /** Top OLED true-black gradient opacity (0..1) */
  topOledScrim: number;
  /** Bottom OLED true-black gradient opacity (0..1) */
  bottomOledScrim: number;
  /** Overall night tint color */
  tintColor: string;
  /** Night tint opacity */
  tintOpacity: number;
  /** Whether subtle stars should appear in upper sky */
  starOpacity: number;
  /** Whether ultra-black OLED dedicated night art should replace seasonal art */
  useUltraOledNightArt: boolean;
}

export interface PowerMetrics {
  darkPixelPercent: number;
  avgLuminancePercent: number;
  estimatedBatterySavePercent: number;
}

export interface SavedThemePrefs {
  autoSeason: boolean;
  manualSeason: Season;
  autoClock: boolean;
  manualMinutes: number;
  powerLevel: PowerSaverLevel;
  previewMode: PhonePreviewMode;
}
