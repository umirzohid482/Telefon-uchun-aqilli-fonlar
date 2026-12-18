import { SavedThemePrefs } from '../types/theme';
import { NIGHT_OLED_IMAGES, SEASON_IMAGES } from './themeEngine';

async function imageUrlToDataUrl(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Rasmni yuklab bo‘lmadi: ${url}`);
  }
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Base64 o‘girishda xatolik'));
      }
    };
    reader.onerror = () => reject(new Error('Faylni o‘qishda xatolik'));
    reader.readAsDataURL(blob);
  });
}

export async function buildStandaloneHtmlFile(
  initialPrefs: SavedThemePrefs
): Promise<string> {
  const [bahor, yoz, kuz, qish, nightGeneral, nightWinter] = await Promise.all([
    imageUrlToDataUrl(SEASON_IMAGES.bahor),
    imageUrlToDataUrl(SEASON_IMAGES.yoz),
    imageUrlToDataUrl(SEASON_IMAGES.kuz),
    imageUrlToDataUrl(SEASON_IMAGES.qish),
    imageUrlToDataUrl(NIGHT_OLED_IMAGES.general),
    imageUrlToDataUrl(NIGHT_OLED_IMAGES.winter),
  ]);

  const embeddedAssets = {
    seasons: { bahor, yoz, kuz, qish },
    nightOled: { general: nightGeneral, winter: nightWinter },
  };

  const safeAssetsJson = JSON.stringify(embeddedAssets).replace(/<\/script/gi, '<\\/script');
  const safePrefsJson = JSON.stringify(initialPrefs).replace(/<\/script/gi, '<\\/script');

  return `<!doctype html>
<html lang="uz">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#000000" />
  <title>Fasl Fon — Offline Telefon Mavzusi</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #000000;
      color: #F1F5F9;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .wrap {
      max-width: 1080px;
      margin: 0 auto;
      padding: 16px;
    }
    header {
      border-bottom: 1px solid rgba(255,255,255,0.1);
      padding: 12px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      max-width: 1080px;
      margin: 0 auto;
    }
    .brand {
      font-size: 18px;
      font-weight: 700;
      color: #FFFFFF;
      letter-spacing: -0.02em;
    }
    .meta-line {
      font-size: 12px;
      color: #94A3B8;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 24px;
      margin-top: 20px;
    }
    @media (min-width: 960px) {
      .grid { grid-template-columns: 380px 1fr; gap: 36px; align-items: start; }
    }
    .phone-col {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
    }
    .phone-frame {
      position: relative;
      width: 100%;
      max-width: 320px;
      aspect-ratio: 9 / 16;
      border-radius: 36px;
      border: 6px solid #1D232B;
      background: #000;
      overflow: hidden;
      box-shadow: 0 24px 50px rgba(0,0,0,0.8);
    }
    .phone-frame canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }
    .status-bar {
      position: relative;
      z-index: 2;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 14px 22px 0;
      font-size: 11px;
      font-weight: 600;
      color: rgba(255,255,255,0.92);
    }
    .notch {
      width: 68px;
      height: 16px;
      border-radius: 999px;
      background: #000;
      border: 1px solid rgba(255,255,255,0.12);
    }
    .lock-overlay {
      position: relative;
      z-index: 2;
      text-align: center;
      padding-top: 34px;
    }
    .lock-date {
      font-size: 12px;
      color: rgba(255,255,255,0.85);
      margin: 0;
    }
    .lock-clock {
      font-size: 58px;
      font-weight: 600;
      line-height: 1;
      margin: 6px 0 8px;
      color: #FFFFFF;
      font-variant-numeric: tabular-nums;
      text-shadow: 0 2px 12px rgba(0,0,0,0.45);
    }
    .lock-sub {
      font-size: 11px;
      color: rgba(255,255,255,0.8);
      margin: 0;
    }
    .card {
      background: #0A0E13;
      border: 1px solid rgba(255,255,255,0.1);
      border-radius: 16px;
      padding: 18px;
      margin-bottom: 16px;
    }
    .card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 12px;
    }
    .card-title {
      font-size: 16px;
      font-weight: 600;
      margin: 0;
      color: #FFFFFF;
    }
    .card-desc {
      font-size: 12px;
      color: #94A3B8;
      margin: 4px 0 0;
    }
    .btn-row {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
    }
    @media (min-width: 540px) {
      .btn-row-4 { grid-template-columns: repeat(4, 1fr); }
      .btn-row-3 { grid-template-columns: repeat(3, 1fr); }
    }
    button {
      font-family: inherit;
      cursor: pointer;
      border: 1px solid rgba(255,255,255,0.12);
      background: #0F151D;
      color: #CBD5E1;
      border-radius: 12px;
      min-height: 44px;
      padding: 10px 12px;
      font-size: 12px;
      font-weight: 600;
      transition: background 0.15s, border-color 0.15s, color 0.15s;
    }
    button:hover { background: #161F2A; color: #FFFFFF; }
    button.active {
      border-color: rgba(16,185,129,0.65);
      background: #131E1B;
      color: #6EE7B7;
    }
    button.primary {
      background: #10B981;
      border-color: #10B981;
      color: #020617;
      font-size: 13px;
    }
    button.primary:hover { background: #34D399; }
    input[type="range"] {
      width: 100%;
      margin-top: 10px;
      accent-color: #10B981;
      cursor: pointer;
    }
    .metrics {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      border-top: 1px solid rgba(255,255,255,0.08);
      padding-top: 14px;
      margin-top: 14px;
    }
    .metric-label { font-size: 11px; color: #94A3B8; margin: 0; }
    .metric-val {
      font-size: 18px;
      font-weight: 600;
      margin: 4px 0 0;
      font-variant-numeric: tabular-nums;
      color: #FFFFFF;
    }
    .metric-val.green { color: #34D399; }
    .fullscreen-overlay {
      position: fixed;
      inset: 0;
      z-index: 50;
      background: #000;
      display: none;
      align-items: center;
      justify-content: center;
    }
    .fullscreen-overlay.open { display: flex; }
    .fullscreen-overlay canvas {
      width: 100%;
      max-width: 480px;
      height: 100%;
      object-fit: cover;
    }
    .fs-clock {
      position: absolute;
      top: 52px;
      inset-x: 0;
      text-align: center;
      pointer-events: none;
    }
    .fs-actions {
      position: absolute;
      bottom: 24px;
      display: flex;
      gap: 10px;
    }
  </style>
</head>
<body>
  <header>
    <div>
      <div class="brand">Fasl Fon</div>
      <div class="meta-line" id="headerMeta">Offline fayl versiyasi</div>
    </div>
    <button type="button" class="primary" id="btnTopDownload">Rasmni Yuklash</button>
  </header>

  <main class="wrap">
    <div class="grid">
      <div class="phone-col">
        <div class="phone-frame">
          <canvas id="previewCanvas" width="360" height="640"></canvas>
          <div class="status-bar">
            <span id="statusClock">12:00</span>
            <div class="notch"></div>
            <span>OLED</span>
          </div>
          <div class="lock-overlay">
            <p class="lock-date" id="lockDate"></p>
            <div class="lock-clock" id="lockClock">12:00</div>
            <p class="lock-sub" id="lockSub"></p>
          </div>
        </div>
        <button type="button" id="btnFullscreen" style="width:100%; max-width:320px;">To‘liq ekranda ko‘rish</button>
      </div>

      <div>
        <div class="card">
          <div class="card-head">
            <div>
              <h2 class="card-title">1. Fasl bo‘yicha surat</h2>
              <p class="card-desc" id="seasonDesc"></p>
            </div>
            <button type="button" id="btnAutoSeason">Avtomatik</button>
          </div>
          <div class="btn-row btn-row-4" id="seasonButtons">
            <button type="button" data-season="bahor">Bahor</button>
            <button type="button" data-season="yoz">Yoz</button>
            <button type="button" data-season="kuz">Kuz</button>
            <button type="button" data-season="qish">Qish</button>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div>
              <h2 class="card-title">2. Telefon soati va yorug‘lik</h2>
              <p class="card-desc">Kunduzi yorug‘, kech kirganda qorong‘i tungi ko‘rinish.</p>
            </div>
            <button type="button" id="btnAutoClock">Telefon soati</button>
          </div>
          <div class="btn-row btn-row-4" id="timePresets">
            <button type="button" data-min="375">Tong</button>
            <button type="button" data-min="750">Kunduz</button>
            <button type="button" data-min="1110">Oqshom</button>
            <button type="button" data-min="1380">Tun</button>
          </div>
          <div style="margin-top:12px;">
            <div style="display:flex; justify-content:space-between; font-size:12px; color:#CBD5E1;">
              <span>Soatni sinash</span>
              <span id="sliderLabel">12:00</span>
            </div>
            <input type="range" id="clockSlider" min="0" max="1435" step="15" value="720" />
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div>
              <h2 class="card-title">3. Zaryadni tejash rejimi</h2>
              <p class="card-desc">Qora piksellar AMOLED ekran quvvatini tejaydi.</p>
            </div>
          </div>
          <div class="btn-row btn-row-3" id="powerButtons">
            <button type="button" data-power="standard">Standart</button>
            <button type="button" data-power="oled">OLED Tejamkor</button>
            <button type="button" data-power="max_eco">Maksimal Ekonom</button>
          </div>
          <div class="metrics">
            <div>
              <p class="metric-label">Qora piksellar</p>
              <p class="metric-val" id="mDark">--%</p>
            </div>
            <div>
              <p class="metric-label">Yorqinlik</p>
              <p class="metric-val" id="mLum">--%</p>
            </div>
            <div>
              <p class="metric-label">Tejash</p>
              <p class="metric-val green" id="mSave">--%</p>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="btn-row" style="grid-template-columns: 1fr 1fr;">
            <button type="button" class="primary" id="btnDownloadMain">Joriy rasmni yuklash</button>
            <button type="button" id="btnDownloadPair">Kun + Tun juftligini yuklash</button>
          </div>
        </div>
      </div>
    </div>
  </main>

  <div class="fullscreen-overlay" id="fsModal">
    <canvas id="fsCanvas" width="720" height="1280"></canvas>
    <div class="fs-clock">
      <p class="lock-date" id="fsDate"></p>
      <div class="lock-clock" id="fsClock">12:00</div>
    </div>
    <div class="fs-actions">
      <button type="button" class="primary" id="btnFsDownload">Yuklab olish</button>
      <button type="button" id="btnFsClose">Yopish</button>
    </div>
  </div>

  <script>
    const ASSETS = ${safeAssetsJson};
    const PREFS = ${safePrefsJson};

    const SEASON_META = {
      bahor: { label: 'Bahor', note: 'Mart – May · Gullagan bog‘lar' },
      yoz: { label: 'Yoz', note: 'Iyun – Avgust · Tiniq tog‘ ko‘li' },
      kuz: { label: 'Kuz', note: 'Sentabr – Noyabr · Oltin bargli vodiy' },
      qish: { label: 'Qish', note: 'Dekabr – Fevral · Qorli cho‘qqilar' }
    };
    const POWER_LABELS = { standard: 'Standart', oled: 'OLED Tejamkor', max_eco: 'Maksimal Ekonom' };
    const UZ_DAYS = ['Yakshanba','Dushanba','Seshanba','Chorshanba','Payshanba','Juma','Shanba'];
    const UZ_MONTHS = ['Yanvar','Fevral','Mart','Aprel','May','Iyun','Iyul','Avgust','Sentabr','Oktabr','Noyabr','Dekabr'];

    const STARS = Array.from({ length: 40 }, (_, i) => {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 39.425) * 43758.5453;
      return {
        x: s1 - Math.floor(s1),
        y: (s2 - Math.floor(s2)) * 0.44,
        r: 0.6 + (s3 - Math.floor(s3)) * 1.1,
        a: 0.35 + (s3 - Math.floor(s3)) * 0.55
      };
    });

    function getSeasonFromDate(d) {
      const m = d.getMonth();
      if (m >= 2 && m <= 4) return 'bahor';
      if (m >= 5 && m <= 7) return 'yoz';
      if (m >= 8 && m <= 10) return 'kuz';
      return 'qish';
    }

    function fmtTime(mins) {
      const c = ((Math.round(mins) % 1440) + 1440) % 1440;
      return String(Math.floor(c / 60)).padStart(2, '0') + ':' + String(c % 60).padStart(2, '0');
    }

    function computeLighting(mins, powerLevel) {
      const h = (((mins % 1440) + 1440) % 1440) / 60;
      let phase = 'kunduz', phaseLabel = 'Kunduz', darkness = 0;
      if (h < 5 || h >= 20) { phase = 'tun'; phaseLabel = 'Tun'; darkness = 1; }
      else if (h < 7.5) { phase = 'tong'; phaseLabel = 'Tong'; darkness = 1 - (h - 5) / 2.5; }
      else if (h < 16.5) { phase = 'kunduz'; phaseLabel = 'Kunduz'; darkness = 0; }
      else { phase = 'shom'; phaseLabel = 'Oqshom'; darkness = (h - 16.5) / 3.5; }

      const ecoDim = powerLevel === 'max_eco' ? 0.16 : powerLevel === 'oled' ? 0.08 : 0;
      const oledBoost = powerLevel === 'max_eco' ? 0.28 : powerLevel === 'oled' ? 0.16 : 0;
      const useUltra = powerLevel === 'max_eco' && phase === 'tun';

      return {
        phase, phaseLabel, useUltra,
        brightness: useUltra ? 0.92 : Math.max(0.2, 1 - darkness * 0.72 - ecoDim),
        saturation: useUltra ? 0.95 : Math.max(0.42, 1 - darkness * 0.45 - (powerLevel === 'max_eco' ? 0.1 : 0)),
        topScrim: useUltra ? 0.25 : Math.min(0.95, 0.18 + darkness * 0.62 + oledBoost),
        botScrim: useUltra ? 0.30 : Math.min(0.92, 0.12 + darkness * 0.55 + oledBoost * 0.85),
        tintOpacity: phase === 'shom' ? darkness * 0.48 : phase === 'tong' ? darkness * 0.42 : (phase === 'tun' && !useUltra ? (powerLevel === 'oled' ? 0.52 : 0.42) : 0),
        tintColor: phase === 'shom' ? 'rgba(30,27,75,1)' : 'rgba(2,6,20,1)',
        starOpacity: useUltra ? 0 : (darkness > 0.65 ? (darkness - 0.65) / 0.35 : 0)
      };
    }

    function drawOnCanvas(ctx, img, w, h, light) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);

      const ir = img.naturalWidth / Math.max(1, img.naturalHeight);
      const tr = w / Math.max(1, h);
      let dw = w, dh = h, ox = 0, oy = 0;
      if (ir > tr) { dh = h; dw = h * ir; ox = (w - dw) / 2; }
      else { dw = w; dh = w / ir; oy = (h - dh) / 2; }

      const hasFilter = typeof ctx.filter === 'string';
      if (hasFilter) ctx.filter = 'brightness(' + light.brightness.toFixed(2) + ') saturate(' + light.saturation.toFixed(2) + ')';
      ctx.drawImage(img, ox, oy, dw, dh);
      if (hasFilter) ctx.filter = 'none';
      else if (light.brightness < 0.98) {
        ctx.fillStyle = 'rgba(0,0,0,' + (1 - light.brightness).toFixed(2) + ')';
        ctx.fillRect(0, 0, w, h);
      }

      if (light.tintOpacity > 0.01) {
        ctx.save();
        ctx.globalAlpha = light.tintOpacity;
        ctx.fillStyle = light.tintColor;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
      if (light.topScrim > 0.01) {
        const g = ctx.createLinearGradient(0, 0, 0, h * 0.48);
        g.addColorStop(0, 'rgba(0,0,0,' + light.topScrim.toFixed(2) + ')');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h * 0.48);
      }
      if (light.botScrim > 0.01) {
        const g2 = ctx.createLinearGradient(0, h * 0.58, 0, h);
        g2.addColorStop(0, 'rgba(0,0,0,0)');
        g2.addColorStop(1, 'rgba(0,0,0,' + light.botScrim.toFixed(2) + ')');
        ctx.fillStyle = g2;
        ctx.fillRect(0, h * 0.58, w, h * 0.42);
      }
      if (light.starOpacity > 0.05) {
        const sc = w / 360;
        for (const s of STARS) {
          ctx.fillStyle = 'rgba(241,245,249,' + (s.a * light.starOpacity).toFixed(2) + ')';
          ctx.beginPath();
          ctx.arc(s.x * w, s.y * h, s.r * sc, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function getSrc(season, light) {
      if (light.useUltra) return season === 'qish' ? ASSETS.nightOled.winter : ASSETS.nightOled.general;
      return ASSETS.seasons[season];
    }

    function renderAll() {
      const now = new Date();
      const season = PREFS.autoSeason ? getSeasonFromDate(now) : PREFS.manualSeason;
      const mins = PREFS.autoClock ? (now.getHours() * 60 + now.getMinutes()) : PREFS.manualMinutes;
      const light = computeLighting(mins, PREFS.powerLevel);
      const timeStr = fmtTime(mins);
      const dateStr = UZ_DAYS[now.getDay()] + ', ' + now.getDate() + '-' + UZ_MONTHS[now.getMonth()];

      document.getElementById('statusClock').textContent = timeStr;
      document.getElementById('lockClock').textContent = timeStr;
      document.getElementById('lockDate').textContent = dateStr;
      document.getElementById('lockSub').textContent = SEASON_META[season].label + ' · ' + light.phaseLabel + ' · ' + POWER_LABELS[PREFS.powerLevel];
      document.getElementById('headerMeta').textContent = SEASON_META[season].label + ' · ' + light.phaseLabel + ' · ' + timeStr;
      document.getElementById('seasonDesc').textContent = SEASON_META[season].note;
      document.getElementById('sliderLabel').textContent = timeStr + ' · ' + light.phaseLabel;
      document.getElementById('clockSlider').value = String(mins);

      document.getElementById('btnAutoSeason').classList.toggle('active', PREFS.autoSeason);
      document.getElementById('btnAutoClock').classList.toggle('active', PREFS.autoClock);
      document.querySelectorAll('#seasonButtons button').forEach(b => b.classList.toggle('active', b.dataset.season === season));
      document.querySelectorAll('#powerButtons button').forEach(b => b.classList.toggle('active', b.dataset.power === PREFS.powerLevel));

      const img = new Image();
      img.onload = () => {
        const c = document.getElementById('previewCanvas');
        const ctx = c.getContext('2d', { willReadFrequently: true });
        drawOnCanvas(ctx, img, 360, 640, light);

        const data = ctx.getImageData(0, 0, 360, 640).data;
        let dark = 0, lumSum = 0, cnt = 0;
        for (let i = 0; i < data.length; i += 8) {
          const lum = 0.2126 * data[i] + 0.7152 * data[i+1] + 0.0722 * data[i+2];
          lumSum += lum;
          if (lum < 22) dark++;
          cnt++;
        }
        const darkPct = Math.round((dark / cnt) * 100);
        const lumPct = Math.round((lumSum / cnt / 255) * 100);
        const savePct = Math.max(8, Math.min(82, Math.round(100 - lumPct * 0.92)));
        document.getElementById('mDark').textContent = darkPct + '%';
        document.getElementById('mLum').textContent = lumPct + '%';
        document.getElementById('mSave').textContent = '~' + savePct + '%';

        const fs = document.getElementById('fsModal');
        if (fs.classList.contains('open')) {
          const fc = document.getElementById('fsCanvas');
          drawOnCanvas(fc.getContext('2d'), img, 720, 1280, light);
          document.getElementById('fsClock').textContent = timeStr;
          document.getElementById('fsDate').textContent = dateStr;
        }
      };
      img.src = getSrc(season, light);
    }

    function downloadPng(targetMins, suffix) {
      const now = new Date();
      const season = PREFS.autoSeason ? getSeasonFromDate(now) : PREFS.manualSeason;
      const light = computeLighting(targetMins, PREFS.powerLevel);
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = 1080;
        c.height = 1920;
        drawOnCanvas(c.getContext('2d'), img, 1080, 1920, light);
        const a = document.createElement('a');
        a.href = c.toDataURL('image/png');
        a.download = 'fasl-fon-' + season + '-' + suffix + '.png';
        a.click();
      };
      img.src = getSrc(season, light);
    }

    document.getElementById('btnAutoSeason').onclick = () => { PREFS.autoSeason = !PREFS.autoSeason; renderAll(); };
    document.getElementById('btnAutoClock').onclick = () => { PREFS.autoClock = !PREFS.autoClock; renderAll(); };
    document.querySelectorAll('#seasonButtons button').forEach(b => {
      b.onclick = () => { PREFS.autoSeason = false; PREFS.manualSeason = b.dataset.season; renderAll(); };
    });
    document.querySelectorAll('#timePresets button').forEach(b => {
      b.onclick = () => { PREFS.autoClock = false; PREFS.manualMinutes = Number(b.dataset.min); renderAll(); };
    });
    document.getElementById('clockSlider').oninput = (e) => {
      PREFS.autoClock = false;
      PREFS.manualMinutes = Number(e.target.value);
      renderAll();
    };
    document.querySelectorAll('#powerButtons button').forEach(b => {
      b.onclick = () => { PREFS.powerLevel = b.dataset.power; renderAll(); };
    });

    function getCurMins() {
      const now = new Date();
      return PREFS.autoClock ? (now.getHours() * 60 + now.getMinutes()) : PREFS.manualMinutes;
    }

    document.getElementById('btnTopDownload').onclick = () => downloadPng(getCurMins(), 'mavzu');
    document.getElementById('btnDownloadMain').onclick = () => downloadPng(getCurMins(), 'mavzu');
    document.getElementById('btnDownloadPair').onclick = () => {
      downloadPng(720, 'kunduz');
      setTimeout(() => downloadPng(1380, 'tun-oled'), 300);
    };
    document.getElementById('btnFullscreen').onclick = () => {
      document.getElementById('fsModal').classList.add('open');
      renderAll();
    };
    document.getElementById('btnFsClose').onclick = () => document.getElementById('fsModal').classList.remove('open');
    document.getElementById('btnFsDownload').onclick = () => downloadPng(getCurMins(), 'mavzu');

    renderAll();
    setInterval(renderAll, 60000);
  </script>
</body>
</html>`;
}
