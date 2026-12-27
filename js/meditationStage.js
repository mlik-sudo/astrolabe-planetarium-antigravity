// ============================================================================
// MEDITATION STAGE V15.0 — AUDIO-CLOCK CHOREOGRAPHED WEBGL + 2D CINEMA ENGINE
// - Real-time WebGL atmospheric shader layer (js/meditationShader.js) driven
//   directly by Tova's recorded voice clock (`audioProgress` in 0..1)
// - Scrubbing the Tova audio bar live-scrubs Mars's blue sunset, Pluto's backlit
//   eclipse, Earth's polar auroras, Sun's total eclipse & Mercury's terminator!
// - Graceful 2D backdrop fallback if WebGL is unavailable on an older device
// - Bespoke audio-synced 2D physics per step: 38% Martian gravity levitation,
//   dampening acoustic ripples, Pluto heart pulse, rising Earthrise, falling
//   Neptune diamond rain, Mercure quicksilver droplets & Laplace 4:2:1 moons
// - Single unified 60/120Hz rAF loop with zero per-frame allocations
// ============================================================================

import { getPlanetImageUrl } from './celestial.js?v=16.1';
import { createMeditationShader } from './meditationShader.js?v=16.1';
import { evaluateChoreography, smoothstep } from './meditationChoreo.js?v=16.1';

const PLANET_PALETTES = {
  mars: { nebulaA: [190, 88, 52], nebulaB: [42, 26, 62], halo: [232, 122, 78] },
  pluton: { nebulaA: [78, 128, 198], nebulaB: [22, 30, 68], halo: [152, 198, 245] },
  terre: { nebulaA: [56, 136, 218], nebulaB: [24, 62, 86], halo: [92, 178, 255] },
  lune: { nebulaA: [148, 166, 198], nebulaB: [24, 30, 54], halo: [198, 212, 236] },
  mercure: { nebulaA: [176, 164, 152], nebulaB: [34, 32, 48], halo: [216, 198, 172] },
  venus: { nebulaA: [224, 178, 114], nebulaB: [56, 36, 64], halo: [244, 206, 146] },
  saturne: { nebulaA: [212, 174, 108], nebulaB: [44, 36, 64], halo: [238, 204, 134] },
  jupiter: { nebulaA: [204, 146, 98], nebulaB: [38, 34, 66], halo: [224, 168, 118] },
  neptune: { nebulaA: [48, 110, 224], nebulaB: [14, 26, 68], halo: [96, 168, 255] },
  soleil: { nebulaA: [245, 178, 68], nebulaB: [74, 38, 22], halo: [255, 204, 102] }
};

// Palette helper: gently blend RGB toward warm gold or cool sapphire based on spoken choreography cues
const TMP_COLA = [0, 0, 0];
const TMP_HALO = [0, 0, 0];
function tintRgb(out, base, warm, cool) {
  let r = base[0];
  let g = base[1];
  let b = base[2];
  if (warm > 0.005) {
    r += (245 - r) * warm;
    g += (186 - g) * warm;
    b += (104 - b) * warm;
  }
  if (cool > 0.005) {
    r += (88 - r) * cool;
    g += (174 - g) * cool;
    b += (248 - b) * cool;
  }
  out[0] = r;
  out[1] = g;
  out[2] = b;
  return out;
}

export function createMeditationStage(canvas, { shaderCanvas = null, onFrame } = {}) {
  const shader = shaderCanvas ? createMeditationShader(shaderCanvas) : null;
  const ctx = canvas.getContext('2d', { alpha: Boolean(shader) });
  const reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

  const imgCache = new Map();
  let rafId = null;
  let startTs = performance.now();
  let prevNowTs = startTs;
  let moteClock = 0;
  let waterClock = 0.01;
  let photonClock = 0.01;
  let retroClock = 0;
  let neptuneWindClock = 0.01;
  let saturnWaterClock = 0.01;
  let jupiterBandClock = 0.01;

  let w = Math.max(320, window.innerWidth);
  let h = Math.max(240, window.innerHeight);
  let dpr = Math.min(2, window.devicePixelRatio || 1);

  let astreId = 'mars';
  let stepIdx = 0;
  let vueMode = 'commandes';
  let playing = true;
  let breathProgress = 0.5;
  let audioProgress = 0.0;
  let smoothProg = 0.0;
  let skyLeft = 0;
  let skyRight = w;
  let skyTop = 112;
  let skyBottom = 340;
  let hasSkyRect = false;

  let smoothCx = w * 0.5;
  let smoothCy = h * 0.28;
  let smoothDia = 240;
  let smoothSpecial = 0.0;
  let lastAstreId = 'mars';
  let lastStepIdx = 0;

  function getImg(url) {
    if (!url) return null;
    if (imgCache.has(url)) return imgCache.get(url);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (reducedMotion) renderFrame(performance.now());
    };
    img.src = url;
    imgCache.set(url, img);
    return img;
  }

  const MARS_VALLEY_URL = './assets/planets/mars_valley_blue_sunset.jpg';
  const PLUTO_HAZE_URL = './assets/planets/pluto_backlit_haze.jpg';
  getImg(MARS_VALLEY_URL);
  getImg(PLUTO_HAZE_URL);
  getImg(getPlanetImageUrl('terre'));
  getImg(getPlanetImageUrl('lune'));
  getImg(getPlanetImageUrl('mars'));

  const stars = Array.from({ length: 210 }, (_, i) => {
    const h1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const h2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const h3 = Math.sin(i * 419.2 + 71.9) * 43758.5453;
    return {
      x: h1 - Math.floor(h1),
      y: h2 - Math.floor(h2),
      depth: 0.25 + (h3 - Math.floor(h3)) * 0.75,
      r: i % 19 === 0 ? 1.85 : i % 5 === 0 ? 1.15 : 0.65,
      phase: i * 0.73,
      speed: 0.45 + (i % 7) * 0.16,
      tint: i % 11 === 0 ? '#ffe7bd' : i % 7 === 0 ? '#b9dcff' : '#eef5ff'
    };
  });

  const motes = Array.from({ length: 32 }, (_, i) => ({
    x: ((i * 73.13) % 100) / 100,
    y: ((i * 41.79) % 100) / 100,
    r: 0.95 + (i % 4) * 0.5,
    vx: ((i % 5) - 2) * 0.002,
    vy: -(0.004 + (i % 4) * 0.0018),
    phase: i * 1.17
  }));

  const saturnDust = Array.from({ length: 28 }, (_, i) => ({
    ang: (i / 28) * Math.PI * 2,
    radRatio: 0.42 + (i % 5) * 0.032,
    speed: 0.08 + (i % 4) * 0.02,
    phase: i * 1.37,
    size: 0.9 + (i % 3) * 0.45
  }));

  // Neptune Step 4 slow falling prismatic diamond crystals
  const diamondRain = Array.from({ length: 26 }, (_, i) => ({
    x: ((i * 37.7 + 11) % 100) / 100,
    y: ((i * 53.3 + 7) % 100) / 100,
    spd: 0.018 + (i % 5) * 0.006,
    sz: 1.8 + (i % 3) * 0.9,
    phase: i * 1.9
  }));

  // Mercure Step 3 smooth gliding quicksilver droplets
  const mercuryDrops = Array.from({ length: 14 }, (_, i) => ({
    yOff: ((i % 7) - 3) * 0.16,
    spd: 0.045 + (i % 4) * 0.015,
    phase: i * 0.41,
    r: 2.0 + (i % 3) * 0.9
  }));

  // Jupiter Step 4 Galilean moons (4:2:1 Laplace resonance, hoisted for ZERO per-frame GC allocations!)
  const JUPITER_MOONS = [
    { rRatio: 0.62, spd: 0.40, ph: 0.4, sz: 3.0, col: '#ffe18c' },
    { rRatio: 0.72, spd: 0.20, ph: 2.1, sz: 2.6, col: '#d8ecff' },
    { rRatio: 0.84, spd: 0.10, ph: 4.0, sz: 3.3, col: '#e8d8c4' },
    { rRatio: 0.96, spd: 0.06, ph: 5.5, sz: 2.4, col: '#b8c4d8' }
  ];

  const resize = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = Math.max(280, window.innerWidth);
    h = Math.max(240, window.innerHeight);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    shader?.resize(w, h);
    if (!hasSkyRect) smoothCx = w * 0.5;
    if (reducedMotion) renderFrame(performance.now());
  };
  resize();
  window.addEventListener('resize', resize);
  const onOrient = () => {
    resize();
    setTimeout(resize, 150);
    setTimeout(resize, 380);
  };
  window.addEventListener('orientationchange', onOrient);
  window.visualViewport?.addEventListener('resize', resize);

  function setState(next) {
    let changed = false;
    if (next.astreId !== undefined && next.astreId !== astreId) {
      astreId = next.astreId;
      if (astreId !== lastAstreId) {
        smoothSpecial = 0.0;
        smoothProg = 0.0;
        lastAstreId = astreId;
        getImg(getPlanetImageUrl(astreId));
      }
      changed = true;
    }
    if (next.stepIdx !== undefined && next.stepIdx !== stepIdx) {
      stepIdx = next.stepIdx;
      if (stepIdx !== lastStepIdx) {
        smoothProg = 0.0;
        lastStepIdx = stepIdx;
      }
      changed = true;
    }
    if (next.vueMode !== undefined && next.vueMode !== vueMode) {
      vueMode = next.vueMode;
      changed = true;
    }
    if (next.playing !== undefined) playing = next.playing;
    if (next.breathProgress !== undefined) breathProgress = next.breathProgress;
    if (next.audioProgress !== undefined) audioProgress = next.audioProgress;
    if (next.skyTop !== undefined && next.skyBottom !== undefined && next.skyBottom > next.skyTop + 40) {
      skyTop = next.skyTop;
      skyBottom = next.skyBottom;
      if (next.skyLeft !== undefined && next.skyRight !== undefined && next.skyRight > next.skyLeft + 40) {
        skyLeft = next.skyLeft;
        skyRight = next.skyRight;
      } else {
        skyLeft = 0;
        skyRight = w;
      }
      hasSkyRect = true;
      changed = true;
    }
    if (reducedMotion && changed) renderFrame(performance.now());
  }

  function computeTargets() {
    const isPortrait = w < 640;
    const isSaturn = astreId === 'saturne';
    if (vueMode === 'image') {
      const targetCy = h * 0.48;
      const base = Math.min(w * (isPortrait ? 0.72 : 0.48), h * 0.56, 420);
      return { cx: w * 0.5, cy: targetCy, dia: isSaturn ? Math.min(w * 0.88, base * 1.24) : base };
    }
    if (vueMode === 'phrase') {
      const targetCy = h * (isPortrait ? 0.37 : 0.39);
      const base = Math.min(w * (isPortrait ? 0.64 : 0.40), h * 0.44, 345);
      return { cx: w * 0.5, cy: targetCy, dia: isSaturn ? Math.min(w * 0.84, base * 1.22) : base };
    }
    const left = hasSkyRect && skyRight > skyLeft + 40 ? skyLeft : 0;
    const right = hasSkyRect && skyRight > skyLeft + 40 ? skyRight : w;
    const top = hasSkyRect ? skyTop : h * 0.16;
    const bot = hasSkyRect ? skyBottom : h * 0.50;
    const skyW = Math.max(120, right - left);
    const skyH = Math.max(100, bot - top);
    const usableH = Math.max(80, skyH - 32);
    const targetCx = (left + right) * 0.5;
    const targetCy = top + usableH * 0.5 + 2;
    const maxBySky = usableH * (isSaturn ? 1.10 : 0.86);
    const maxByW = skyW * (isSaturn ? 0.90 : 0.78);
    const targetDia = Math.max(92, Math.min(maxBySky, maxByW, isSaturn ? 340 : 270));
    return { cx: targetCx, cy: targetCy, dia: targetDia };
  }

  let plutoSoftCanvas = null;
  function getPlutoSoftSprite(img) {
    if (plutoSoftCanvas) return plutoSoftCanvas;
    if (!img || !img.complete || !img.naturalWidth) return null;
    const dim = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement('canvas');
    c.width = dim;
    c.height = dim;
    const g = c.getContext('2d');
    const sx = (img.naturalWidth - dim) * 0.5;
    const sy = (img.naturalHeight - dim) * 0.5;
    g.drawImage(img, sx, sy, dim, dim, 0, 0, dim, dim);
    g.globalCompositeOperation = 'destination-in';
    const mask = g.createRadialGradient(dim * 0.5, dim * 0.5, dim * 0.28, dim * 0.5, dim * 0.5, dim * 0.50);
    mask.addColorStop(0, 'rgba(255,255,255,1)');
    mask.addColorStop(0.68, 'rgba(255,255,255,0.92)');
    mask.addColorStop(0.88, 'rgba(255,255,255,0.32)');
    mask.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = mask;
    g.fillRect(0, 0, dim, dim);
    plutoSoftCanvas = c;
    return c;
  }

  function renderFrame(nowTs) {
    if (onFrame) {
      const frameInfo = onFrame(nowTs);
      if (typeof frameInfo === 'number') {
        breathProgress = frameInfo;
      } else if (frameInfo && typeof frameInfo === 'object') {
        if (typeof frameInfo.breath === 'number') breathProgress = frameInfo.breath;
        if (typeof frameInfo.audioProgress === 'number') audioProgress = frameInfo.audioProgress;
      }
    }

    const t = reducedMotion ? 0 : (nowTs - startTs) * 0.001;
    const dtSec = Math.min(0.05, Math.max(0, (nowTs - prevNowTs) * 0.001));
    prevNowTs = nowTs;
    const pal = PLANET_PALETTES[astreId] || PLANET_PALETTES.mars;
    const isPortrait = w < 640;

    // Scene flags (Lot 1: Mars, Terre, Lune fully cue-driven!)
    const isMarsGravity = astreId === 'mars' && stepIdx === 0;
    const isMarsSilence = astreId === 'mars' && stepIdx === 1;
    const isMarsSunset = astreId === 'mars' && stepIdx === 3;
    const isMarsReturn = astreId === 'mars' && stepIdx === 4;
    const isPlutoFar = astreId === 'pluton' && stepIdx === 0;
    const isPlutoTwilight = astreId === 'pluton' && stepIdx === 1;
    const isPlutoHeart = astreId === 'pluton' && stepIdx === 2;
    const isPlutoHaze = astreId === 'pluton' && stepIdx === 3;
    const isPlutoCharon = astreId === 'pluton' && stepIdx === 4;
    const isEarthOverview = astreId === 'terre' && stepIdx === 0;
    const isEarthAir = astreId === 'terre' && stepIdx === 1;
    const isEarthAurora = astreId === 'terre' && stepIdx === 2;
    const isEarthReturn = astreId === 'terre' && stepIdx === 4;
    const isMoonPhases = astreId === 'lune' && stepIdx === 0;
    const isMoonFloat = astreId === 'lune' && stepIdx === 1;
    const isMoonEarthrise = astreId === 'lune' && stepIdx === 3;
    const isMoonReturn = astreId === 'lune' && stepIdx === 4;
    const isMercuryThreshold = astreId === 'mercure' && stepIdx === 0;
    const isMercuryDawn = astreId === 'mercure' && stepIdx === 1;
    const isMercuryDrops = astreId === 'mercure' && stepIdx === 2;
    const isMercuryInkSky = astreId === 'mercure' && stepIdx === 3;
    const isMercuryReturn = astreId === 'mercure' && stepIdx === 4;
    const isVenusDual = astreId === 'venus' && stepIdx === 0;
    const isVenusClouds = astreId === 'venus' && stepIdx === 1;
    const isVenusRetro = astreId === 'venus' && stepIdx === 2;
    const isVenusAlbedo = astreId === 'venus' && stepIdx === 3;
    const isVenusReturn = astreId === 'venus' && stepIdx === 4;
    const isSaturnThin = astreId === 'saturne' && stepIdx === 0;
    const isSaturnCassini = astreId === 'saturne' && stepIdx === 1;
    const isSaturnBuoyant = astreId === 'saturne' && stepIdx === 2;
    const isSaturnChampagne = astreId === 'saturne' && stepIdx === 3;
    const isSaturnReturn = astreId === 'saturne' && stepIdx === 4;
    const isJupiterBands = astreId === 'jupiter' && stepIdx === 0;
    const isJupiterStorm = astreId === 'jupiter' && stepIdx === 1;
    const isJupiterShield = astreId === 'jupiter' && stepIdx === 2;
    const isJupiterMoons = astreId === 'jupiter' && stepIdx === 3;
    const isJupiterReturn = astreId === 'jupiter' && stepIdx === 4;
    const isNeptuneCalc = astreId === 'neptune' && stepIdx === 0;
    const isNeptuneFar = astreId === 'neptune' && stepIdx === 1;
    const isNeptuneWinds = astreId === 'neptune' && stepIdx === 2;
    const isNeptuneDiamonds = astreId === 'neptune' && stepIdx === 3;
    const isNeptuneReturn = astreId === 'neptune' && stepIdx === 4;
    const isSunCore = astreId === 'soleil' && stepIdx === 0;
    const isSunPhoton = astreId === 'soleil' && stepIdx === 1;
    const isSunRadiate = astreId === 'soleil' && stepIdx === 2;
    const isSunEclipse = astreId === 'soleil' && stepIdx === 3;
    const isSunReturn = astreId === 'soleil' && stepIdx === 4;

    const { cx: targetCx, cy: targetCy, dia: targetDia } = computeTargets();
    const targetSpecial = (isMarsSunset || isPlutoHaze) ? 1.0 : 0.0;
    const lerp = reducedMotion ? 1.0 : 0.12;
    smoothCx += (targetCx - smoothCx) * lerp;
    smoothCy += (targetCy - smoothCy) * lerp;
    smoothDia += (targetDia - smoothDia) * lerp;
    smoothSpecial += (targetSpecial - smoothSpecial) * lerp;

    const targetProg = reducedMotion ? 0.68 : audioProgress;
    smoothProg += (targetProg - smoothProg) * (reducedMotion ? 1.0 : 0.14);
    const prog = Math.max(0, Math.min(1, smoothProg));

    // Evaluate exact Tova spoken-cue choreography (zero per-frame allocations!)
    const choreo = evaluateChoreography(astreId, stepIdx, prog);
    const colA = tintRgb(TMP_COLA, pal.nebulaA, choreo.warmShift, choreo.coolShift);
    const haloCol = tintRgb(TMP_HALO, pal.halo, choreo.warmShift, choreo.coolShift);

    const cx = smoothCx;
    const cy = smoothCy;
    const breath = breathProgress;

    // Exact shared WebGL/2D horizon coordinates (prevents any star/landscape leak or Earthrise desync!)
    const pCentNormY = 1.0 - cy / Math.max(1, h);
    const marsHorizNormY = Math.max(0.24, Math.min(0.52, pCentNormY - 0.11));
    const marsHoriz2D = 1.0 - marsHorizNormY;
    const moonRidgeNormY = Math.max(0.20, Math.min(0.44, pCentNormY - 0.14));
    const moonHoriz2D = 1.0 - moonRidgeNormY;
    const mercHorizNormY = Math.max(0.22, Math.min(0.46, pCentNormY - 0.13));
    const mercHoriz2D = 1.0 - mercHorizNormY;
    const saturnSeaNormY = Math.max(0.18, Math.min(0.42, pCentNormY - 0.14))
      + (isSaturnBuoyant ? (breath - 0.5) * 0.035 * choreo.c1 : 0);
    const saturnSea2D = 1.0 - saturnSeaNormY;

    // Monotonic integrated physics clocks (ZERO backwards inversion when decelerating + Pause-aware!)
    const gravBoost = isMarsGravity
      ? (1.0 + choreo.c1 * 1.95 * (1.0 - choreo.c2 * 0.72))
      : isMoonFloat
        ? (1.0 + choreo.c0 * 1.65)
        : isPlutoTwilight
          ? (1.0 + choreo.c2 * 1.85)
          : 1.0;
    if (playing && !reducedMotion) {
      moteClock += dtSec * gravBoost;
      waterClock += dtSec * (0.18 - 0.115 * choreo.c1);
      photonClock += dtSec * (0.18 - 0.11 * choreo.c2);
      retroClock += dtSec * (0.28 - 0.18 * (isVenusRetro ? choreo.c1 : 0));
      neptuneWindClock += dtSec * (0.44 - 0.34 * (isNeptuneWinds ? choreo.c1 : 0.7));
      saturnWaterClock += dtSec * (0.55 - 0.15 * (isSaturnBuoyant ? choreo.c1 : 0));
      jupiterBandClock += dtSec * (0.16 - 0.05 * (isJupiterBands ? choreo.c2 : 0));
    }

    // Shared normalized Apollo-8 Earthrise position passed to BOTH WebGL Mode 11 and 2D `terre.png`!
    const earthNormX = Math.max(0.18, Math.min(0.82, (cx / Math.max(1, w)) + (isPortrait ? 0.10 : 0.08)));
    const earthNormY = Math.min(
      0.86,
      moonRidgeNormY + 0.075 + 0.185 * choreo.c0 + (reducedMotion ? 0 : Math.sin(t * 0.4) * 0.004)
    );
    const shaderC0 = isNeptuneDiamonds ? 0.12 : choreo.c0;
    const shaderC1 = isNeptuneDiamonds ? (0.85 + 0.15 * choreo.c0) : choreo.c1;
    const shaderC2 = isMoonEarthrise
      ? earthNormX
      : isNeptuneDiamonds
        ? (0.30 + 0.70 * choreo.c1)
        : choreo.c2;
    const shaderC3 = isMoonEarthrise
      ? earthNormY
      : choreo.shaderMode === 9
        ? waterClock
        : choreo.shaderMode === 12
          ? photonClock
          : choreo.shaderMode === 6
            ? neptuneWindClock
            : choreo.shaderMode === 15
              ? saturnWaterClock
              : choreo.shaderMode === 16
                ? jupiterBandClock
                : choreo.c3;

    const shaderAlive = Boolean(shader && shader.isAlive());

    // 1. REAL-TIME WEBGL GPU ATMOSPHERIC SHADER (driven by exact Tova cues!)
    if (shaderAlive) {
      shader.render({
        time: t,
        cssW: w,
        cssH: h,
        cx,
        cy,
        dia: smoothDia,
        breath,
        audioProgress: prog,
        c0: shaderC0,
        c1: shaderC1,
        c2: shaderC2,
        c3: shaderC3,
        mode: choreo.shaderMode,
        colA,
        colB: pal.nebulaB,
        halo: haloCol
      });
      ctx.clearRect(0, 0, w, h);
    } else {
      const bgGrad = ctx.createRadialGradient(cx, cy, 12, cx, h * 0.5, Math.max(w, h) * 0.88);
      const [rB, gB, bB] = pal.nebulaB;
      bgGrad.addColorStop(0, `rgb(${Math.round(rB * 0.42)}, ${Math.round(gB * 0.44)}, ${Math.round(bB * 0.54)})`);
      bgGrad.addColorStop(0.52, '#040712');
      bgGrad.addColorStop(1, '#020308');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);
    }

    // 2. Multi-depth twinkling starfield (dynamically horizon-clipped for Mars 4 & Lune 4!)
    // - Mars Step 4: zenith stars emerge gently as blue dusk deepens (`choreo.c1`)
    // - Lune Step 1: star twinkling stills into hushed mineral silence (`choreo.c1`)
    // - Mercure Step 4: crisp daylight stars lock into crystal-clear stillness (`choreo.c0`)
    // - Soleil Step 4: eclipse twilight stars emerge gently during totality (`choreo.c0` + `choreo.c1`)
    const marsStarVis = isMarsSunset
      ? (0.12 + 0.78 * choreo.c1)
      : isSunEclipse
        ? (0.28 + 0.72 * Math.max(choreo.c0, choreo.c1))
        : isMercuryInkSky
          ? (0.72 + 0.28 * choreo.c0)
          : 1.0;
    const twinkleAmp = isMoonPhases
      ? (0.58 * (1.0 - choreo.c1 * 0.72))
      : isMercuryInkSky
        ? (0.58 * (1.0 - choreo.c0 * 0.88))
        : 0.58;
    const baseStarAlpha = isMercuryInkSky ? (0.24 + 0.42 * choreo.c0) : 0.24;
    for (const s of stars) {
      if (isMarsSunset && s.y > marsHoriz2D - 0.035) continue;
      if (isMoonEarthrise && s.y > moonHoriz2D - 0.025) continue;
      if (isMercuryThreshold && s.y > mercHoriz2D - 0.015) continue;
      if (isSaturnBuoyant && s.y > saturnSea2D - 0.015) continue;
      const sx = ((s.x + t * 0.0005 * s.depth) % 1) * w;
      const sy = s.y * h;
      const tw = reducedMotion ? 0.55 : baseStarAlpha + twinkleAmp * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      const marsFade = isMarsSunset ? Math.max(0, 1 - s.y / Math.max(0.22, marsHoriz2D)) : 1;
      ctx.globalAlpha = Math.min(1, tw * marsStarVis * marsFade);
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. Choreographed stardust motes (monotonic `moteClock` -> silky lift & deceleration, zero reversal!)
    for (const m of motes) {
      const mx = (((m.x + t * m.vx) % 1) + 1) % 1 * w;
      const my = (((m.y + moteClock * m.vy) % 1) + 1) % 1 * h;
      if (isMoonEarthrise && my > moonHoriz2D * h - 4) continue;
      if (isMarsSunset && my > marsHoriz2D * h - 6) continue;
      if (isMercuryThreshold && my > mercHoriz2D * h - 4) continue;
      if (isSaturnBuoyant && my > saturnSea2D * h - 4) continue;
      const ma = reducedMotion ? 0.12 : 0.07 + 0.14 * (0.5 + 0.5 * Math.sin(t * 0.85 + m.phase));
      ctx.fillStyle = `rgba(245, 224, 178, ${(ma * ((isMarsSunset || isMoonEarthrise) ? 0.35 : 1)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3B. Mars Step 2: High-pitched acoustic ripples smoothing & dissolving into thin-atmosphere silence (`c0`),
    // followed by a serene wide stillness aura (`c1`, "un silence vaste")!
    if (isMarsSilence) {
      const calm = choreo.c0;
      const vast = choreo.c1;
      const jitterAmp = (1.0 - calm) * 3.5;
      for (let k = 0; k < 4; k++) {
        const phase = (t * 0.22 + k * 0.25) % 1;
        const rWave = smoothDia * (1.85 - phase * 1.15);
        const fade = Math.sin(phase * Math.PI) * (1.0 - calm * 0.88) * (1.0 - phase * 0.55);
        if (fade > 0.015) {
          ctx.strokeStyle = `rgba(236, 152, 108, ${(fade * 0.30).toFixed(3)})`;
          ctx.lineWidth = 1.15 + (1.0 - calm) * 0.45;
          ctx.beginPath();
          if (jitterAmp > 0.35 && !reducedMotion) {
            const segs = 48;
            for (let s = 0; s <= segs; s++) {
              const a = (s / segs) * Math.PI * 2;
              const rr = rWave + Math.sin(a * 12 + t * 4.5 + k) * jitterAmp;
              const px = cx + Math.cos(a) * rr;
              const py = cy + Math.sin(a) * rr;
              if (s === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
          } else {
            ctx.arc(cx, cy, rWave, 0, Math.PI * 2);
          }
          ctx.stroke();
        }
      }
      if (vast > 0.02) {
        const sRad = smoothDia * (0.86 + breath * 0.10);
        ctx.strokeStyle = `rgba(176, 206, 240, ${(0.20 * vast * (0.75 + 0.25 * breath)).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, sRad, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 3C. Neptune Step 4: Slow descending prismatic diamond rain (`choreo.c0`, monotonic `moteClock`)!
    if (isNeptuneDiamonds) {
      const rainVis = choreo.c0;
      if (rainVis > 0.02) {
        ctx.save();
        for (const d of diamondRain) {
          const dx = (d.x * w) + Math.sin(moteClock * 0.7 + d.phase) * 8;
          const dy = (((d.y + moteClock * d.spd) % 1) * h);
          const glint = (0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(moteClock * 2.4 + d.phase), 2)) * rainVis;
          ctx.fillStyle = `rgba(186, 232, 255, ${(glint * 0.78).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(dx, dy - d.sz * 1.4);
          ctx.lineTo(dx + d.sz * 0.85, dy);
          ctx.lineTo(dx, dy + d.sz * 1.4);
          ctx.lineTo(dx - d.sz * 0.85, dy);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 3C-bis. Neptune Step 2 & Pluton Step 1: Tiny distant pinpoint Star-Sun far in upper-left sky!
    if ((isNeptuneFar && choreo.c0 > 0.02) || (isPlutoFar && choreo.c0 > 0.02)) {
      const sunVis = choreo.c0;
      const sx = w * 0.14;
      const sy = h * 0.22;
      const starSz = isPlutoFar ? (3.2 - choreo.c1 * 1.2) : 3.4;
      ctx.save();
      const sg = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, 18);
      sg.addColorStop(0, `rgba(255, 250, 232, ${(0.92 * sunVis).toFixed(3)})`);
      sg.addColorStop(0.35, `rgba(198, 224, 255, ${(0.34 * sunVis).toFixed(3)})`);
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, 18, 0, Math.PI * 2);
      ctx.fill();
      // Fine 4-point diffraction star
      ctx.strokeStyle = `rgba(255, 250, 234, ${(0.72 * sunVis).toFixed(3)})`;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(sx - starSz * 3, sy);
      ctx.lineTo(sx + starSz * 3, sy);
      ctx.moveTo(sx, sy - starSz * 3);
      ctx.lineTo(sx, sy + starSz * 3);
      ctx.stroke();
      // Ultra-delicate 4-hour starlight beam on Neptune II
      if (isNeptuneFar) {
        const bGrad = ctx.createLinearGradient(sx, sy, cx, cy);
        bGrad.addColorStop(0, `rgba(190, 224, 255, ${(0.22 * sunVis).toFixed(3)})`);
        bGrad.addColorStop(1, 'rgba(130, 188, 255, 0)');
        ctx.strokeStyle = bGrad;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(cx, cy);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3C-ter. Jupiter Step 3: Distant comets gracefully deflected around Jupiter's gravity shield (`c0`)!
    if (isJupiterShield && choreo.c0 > 0.02) {
      ctx.save();
      for (let k = 0; k < 3; k++) {
        const u = (moteClock * (0.14 + k * 0.025) + k * 0.34) % 1;
        const dirY = k === 1 ? -1 : 1;
        // Smooth quadratic Bezier curving cleanly AROUND Jupiter's protective gravity radius!
        const x0 = cx - smoothDia * 1.45;
        const y0 = cy + dirY * smoothDia * (0.28 + k * 0.14);
        const xc = cx - smoothDia * 0.12;
        const yc = cy + dirY * smoothDia * (0.92 + k * 0.12);
        const x1 = cx + smoothDia * 1.35;
        const y1 = cy + dirY * smoothDia * (1.28 + k * 0.14);
        const inv = 1 - u;
        const px = inv * inv * x0 + 2 * inv * u * xc + u * u * x1;
        const py = inv * inv * y0 + 2 * inv * u * yc + u * u * y1;
        const uPrev = Math.max(0, u - 0.06);
        const ip = 1 - uPrev;
        const tx = ip * ip * x0 + 2 * ip * uPrev * xc + uPrev * uPrev * x1;
        const ty = ip * ip * y0 + 2 * ip * uPrev * yc + uPrev * uPrev * y1;
        const fade = Math.sin(u * Math.PI) * choreo.c0;
        const cg = ctx.createLinearGradient(px, py, tx, ty);
        cg.addColorStop(0, `rgba(255, 238, 198, ${(0.78 * fade).toFixed(3)})`);
        cg.addColorStop(1, 'rgba(255, 212, 148, 0)');
        ctx.strokeStyle = cg;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.fillStyle = `rgba(255, 248, 224, ${(0.88 * fade).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3D. Mercure Step 3: Silky quicksilver droplets gliding smoothly past (`c0`), catching brief
    // specular thought-glints (`c1`), then clearing away (`c2`) into a mirror-still silver ring!
    if (isMercuryDrops) {
      const dropVis = choreo.c0 * (1.0 - choreo.c2 * 0.85);
      if (dropVis > 0.02) {
        ctx.save();
        for (const d of mercuryDrops) {
          const px = (((moteClock * d.spd + d.phase) % 1.2) - 0.1) * w;
          const py = cy + d.yOff * smoothDia + Math.sin(moteClock * 0.9 + d.phase * 6) * 6;
          const edgeFade = Math.sin(Math.max(0, Math.min(1, px / w)) * Math.PI);
          const centerProximity = Math.exp(-Math.abs(px - cx) / Math.max(40, smoothDia * 0.55));
          const glintBoost = 1.0 + choreo.c1 * centerProximity * 0.85;
          const grad = ctx.createRadialGradient(px - d.r * 0.3, py - d.r * 0.3, 0.3, px, py, d.r * glintBoost);
          grad.addColorStop(0, `rgba(252, 254, 255, ${(Math.min(1, 0.82 * glintBoost) * edgeFade * dropVis).toFixed(3)})`);
          grad.addColorStop(1, `rgba(168, 184, 212, ${(0.22 * edgeFade * dropVis).toFixed(3)})`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, d.r * glintBoost, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      if (choreo.c2 > 0.02) {
        ctx.strokeStyle = `rgba(218, 232, 252, ${(0.24 * choreo.c2 * (0.8 + 0.2 * breath)).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, smoothDia * (0.64 + breath * 0.03), 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    let skipStandardOrb = false;

    // 4A. Mars Step 4: Live WebGL Ochre->Blue Sunset Shader drives 100% of the sky transition!
    // We also layer subtle photographic Martian valley silhouette texture at deep dusk if WebGL fell back.
    if (isMarsSunset) {
      if (!shaderAlive) {
        const valleyImg = getImg(MARS_VALLEY_URL);
        if (valleyImg && valleyImg.complete && valleyImg.naturalWidth) {
          const scale = Math.max(w / valleyImg.naturalWidth, h / valleyImg.naturalHeight) * 1.05;
          const dw = valleyImg.naturalWidth * scale;
          const dh = valleyImg.naturalHeight * scale;
          ctx.save();
          ctx.globalAlpha = smoothSpecial * (0.35 + 0.60 * smoothstep(0.25, 0.72, prog));
          ctx.drawImage(valleyImg, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
          ctx.restore();
        }
      }
      skipStandardOrb = true;
    }

    // 4B. Pluton Step 4: Live Audio-Synced Eclipse (`choreo.c0` -> obsidian disc, `choreo.c1` -> blue Rayleigh ring)!
    if (isPlutoHaze) {
      const eclipseAmt = choreo.c0;
      if (!shaderAlive) {
        const hazeImg = getImg(PLUTO_HAZE_URL);
        const softPluto = getPlutoSoftSprite(hazeImg);
        if (softPluto) {
          const targetRingDia = vueMode === 'commandes' ? Math.min(smoothDia * 1.18, w * 0.78) : Math.min(w * (isPortrait ? 0.74 : 0.44), h * 0.52);
          const softDia = targetRingDia / 0.54;
          ctx.save();
          ctx.globalAlpha = Math.max(eclipseAmt, choreo.c1);
          ctx.globalCompositeOperation = 'screen';
          ctx.drawImage(softPluto, cx - softDia * 0.5, cy - softDia * 0.5, softDia, softDia);
          ctx.restore();
        }
      }
    }

    // 4C. Lune Step 4: Iconic Apollo-8 Earthrise!
    // The WebGL lunar horizon ridge IS the Moon we stand on -> skip floating Moon orb (ZERO double Moon!),
    // and render luminous blue `terre.png` at the EXACT shared WebGL coordinates (earthNormX, earthNormY)!
    if (isMoonEarthrise) {
      const riseAmt = choreo.c0;
      const sereneAmt = choreo.c1;
      const earthImg = getImg(getPlanetImageUrl('terre'));
      const ex = earthNormX * w;
      const ey = (1.0 - earthNormY) * h;
      const er = Math.max(28, smoothDia * 0.34) * (1.0 + (reducedMotion ? 0 : (breath - 0.5) * 0.032));
      const horizonPx = moonHoriz2D * h + 6;

      ctx.save();
      // Clip cleanly above the lunar horizon so Earth physically emerges from behind the Moon!
      ctx.beginPath();
      ctx.rect(0, 0, w, horizonPx);
      ctx.clip();

      const eg = ctx.createRadialGradient(ex, ey, er * 0.25, ex, ey, er * 2.35);
      eg.addColorStop(0, `rgba(116, 204, 255, ${(0.20 + 0.26 * riseAmt + 0.14 * sereneAmt).toFixed(3)})`);
      eg.addColorStop(0.55, `rgba(74, 152, 238, ${(0.08 + 0.10 * sereneAmt).toFixed(3)})`);
      eg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(ex, ey, er * 2.35, 0, Math.PI * 2);
      ctx.fill();

      // Subtle breathing sapphire orbital halo around rising Earth
      ctx.strokeStyle = `rgba(142, 214, 255, ${(0.14 + 0.16 * sereneAmt + breath * 0.12).toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(ex, ey, er * (1.10 + breath * 0.045), 0, Math.PI * 2);
      ctx.stroke();

      if (earthImg && earthImg.complete && earthImg.naturalWidth) {
        ctx.globalAlpha = 0.38 + 0.62 * riseAmt;
        ctx.drawImage(earthImg, ex - er, ey - er, er * 2, er * 2);
      }
      ctx.restore();
      skipStandardOrb = true;
    }

    // 5. Monumental Living Celestial Orb (with audio-synced choreography!)
    const plutoFade = isPlutoHaze ? Math.max(0, 1 - choreo.c0) : 1.0;
    const orbAlpha = (isMarsSunset || isMoonEarthrise) ? 0 : plutoFade;

    if (!skipStandardOrb && orbAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = orbAlpha;

      const isSaturn = astreId === 'saturne';
      const isSun = astreId === 'soleil';
      // Lock vertical bob during total eclipses so 2D sprites stay pixel-flush with WebGL rings/coronas!
      const floatY = (reducedMotion || isSunEclipse || isPlutoHaze) ? 0 : Math.sin(t * 0.55) * 4.5;
      // Audio-synced gentle camera & buoyancy moves across ALL 50 scenes!
      const levitationY = isMarsGravity
        ? -choreo.c1 * 14.0
        : isMoonFloat
          ? -choreo.c0 * 13.0
          : isVenusClouds
            ? -choreo.c2 * 12.0
            : isSaturnThin
              ? -choreo.c2 * 9.0
              : isSaturnBuoyant
                ? (-choreo.c0 * 6.0 - (breath - 0.5) * 12.0 * choreo.c1)
                : isPlutoTwilight
                  ? -choreo.c2 * 14.0
                  : isNeptuneReturn
                    ? -choreo.c0 * 8.0
                    : isSunReturn
                      ? -choreo.c0 * 6.5
                      : isMarsReturn
                        ? -(1.0 - choreo.c1) * 7.0
                        : isJupiterReturn
                          ? -(1.0 - choreo.c0) * 6.0
                          : 0;
      const overviewZoom = isEarthOverview
        ? (1.08 - choreo.c1 * 0.13)
        : isEarthReturn
          ? (0.96 + choreo.c0 * 0.08)
          : isJupiterStorm
            ? (1.06 - choreo.c1 * 0.14)
            : isNeptuneFar
              ? (1.04 - choreo.c0 * 0.10)
              : isPlutoFar
                ? (1.07 - choreo.c1 * 0.14)
                : isPlutoHeart
                  ? (0.96 + choreo.c0 * 0.10)
                  : 1.0;
      const breathAmp = isJupiterBands ? (0.044 + 0.024 * choreo.c2) : 0.044;
      const breathScale = (1.0 + (reducedMotion ? 0 : (breath - 0.5) * breathAmp)) * overviewZoom;
      const drawDia = smoothDia * breathScale;
      const oy = cy + floatY + levitationY;

      const hr = Math.round(haloCol[0]);
      const hg = Math.round(haloCol[1]);
      const hb = Math.round(haloCol[2]);
      const outerR = drawDia * (isSun ? 1.08 : isSaturn ? 0.72 : 0.92) * (0.94 + breath * 0.14);
      const aura = ctx.createRadialGradient(cx, oy, drawDia * 0.14, cx, oy, outerR);
      aura.addColorStop(0, `rgba(${hr},${hg},${hb},${(isSun ? 0.30 : 0.20 + breath * 0.08).toFixed(3)})`);
      aura.addColorStop(0.48, `rgba(${hr},${hg},${hb},${(isSun ? 0.12 : 0.07 + breath * 0.03).toFixed(3)})`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, oy, outerR, 0, Math.PI * 2);
      ctx.fill();

      // Breathing geometric halo
      if (isSaturn) {
        ctx.save();
        ctx.translate(cx, oy);
        ctx.rotate(-0.255);
        ctx.strokeStyle = `rgba(${hr},${hg},${hb},${(0.14 + breath * 0.18).toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(0, 0, drawDia * (0.52 + breath * 0.025), drawDia * (0.185 + breath * 0.014), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        const ringRad = drawDia * 0.54 * (0.97 + breath * 0.07);
        ctx.strokeStyle = `rgba(${hr},${hg},${hb},${(0.14 + breath * 0.20).toFixed(3)})`;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.arc(cx, oy, ringRad, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Neptune Step 1: Le Verrier 1846 golden mathematical orbital arc (`c0`), inner listening ripples (`c1`),
      // and tranquil cobalt stillness (`c2`)!
      if (isNeptuneCalc) {
        const arcProg = choreo.c0;
        const arcFade = 1.0 - choreo.c2 * 0.65;
        if (arcProg > 0.01) {
          ctx.save();
          ctx.strokeStyle = `rgba(242, 218, 162, ${(0.36 * Math.sin(arcProg * Math.PI * 0.85) * arcFade).toFixed(3)})`;
          ctx.lineWidth = 1.3;
          ctx.setLineDash([4, 5]);
          ctx.beginPath();
          ctx.arc(cx, oy, drawDia * 0.66, -Math.PI * 0.75, -Math.PI * 0.75 + Math.PI * 1.55 * arcProg);
          ctx.stroke();
          ctx.setLineDash([]);
          // Delicate astronomical crosshair ticks converging on Neptune
          const cr = drawDia * 0.72;
          ctx.strokeStyle = `rgba(242, 218, 162, ${(0.26 * arcProg * arcFade).toFixed(3)})`;
          for (let k = 0; k < 4; k++) {
            const a = (k * Math.PI) * 0.5;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * (cr - 7), oy + Math.sin(a) * (cr - 7));
            ctx.lineTo(cx + Math.cos(a) * (cr + 7), oy + Math.sin(a) * (cr + 7));
            ctx.stroke();
          }
          ctx.restore();
        }
        if (choreo.c1 > 0.02) {
          for (let k = 0; k < 2; k++) {
            const lr = drawDia * (0.56 + k * 0.09 + breath * 0.04);
            ctx.strokeStyle = `rgba(116, 186, 255, ${(0.20 * choreo.c1 * (1 - k * 0.35)).toFixed(3)})`;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(cx, oy, lr, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      // Neptune Step 2: Slow nocturnal deep-ocean breath swell rings (`c1`)
      if (isNeptuneFar && choreo.c1 > 0.02) {
        for (let k = 0; k < 2; k++) {
          const swR = drawDia * (0.60 + k * 0.11 + (breath - 0.5) * 0.08);
          ctx.strokeStyle = `rgba(104, 174, 255, ${(0.20 * choreo.c1 * (1 - k * 0.35)).toFixed(3)})`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(cx, oy, swR, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Neptune Step 4 & 5: Quiet silver-cyan inner dignity rim (`c1`) / cerulean-gold awakening rim (`c1`)
      if (isNeptuneDiamonds && choreo.c1 > 0.02) {
        ctx.strokeStyle = `rgba(176, 224, 255, ${(0.34 * choreo.c1 * (0.82 + 0.18 * breath)).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, oy, drawDia * 0.512, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (isNeptuneReturn && choreo.c1 > 0.02) {
        ctx.strokeStyle = `rgba(182, 226, 255, ${(0.38 * choreo.c1).toFixed(3)})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(cx, oy, drawDia * 0.515, Math.PI * 0.14, Math.PI * 0.86);
        ctx.stroke();
      }

      // Saturne Step 1, 2, 4, 5: Crystalline ring lanes, Cassini clarity, champagne warmth & balanced orbit!
      if (isSaturnThin && (choreo.c1 > 0.02 || choreo.c2 > 0.02)) {
        ctx.save();
        ctx.translate(cx, oy);
        ctx.rotate(-0.255);
        ctx.strokeStyle = `rgba(255, 244, 212, ${(0.24 * choreo.c1 + 0.22 * choreo.c2).toFixed(3)})`;
        ctx.lineWidth = 1.8 - choreo.c2 * 0.9; // Visually thins into paper-fine crystalline line!
        ctx.beginPath();
        ctx.ellipse(0, 0, drawDia * 0.53, drawDia * 0.188, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (isSaturnCassini && (choreo.c0 > 0.02 || choreo.c1 > 0.02)) {
        ctx.save();
        ctx.translate(cx, oy);
        ctx.rotate(-0.255);
        // Inner & outer concentric ice-ring tracks framing the crisp Cassini Division gap!
        ctx.strokeStyle = `rgba(255, 236, 192, ${(0.26 * choreo.c0).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, drawDia * 0.45, drawDia * 0.158, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, 0, drawDia * 0.56, drawDia * 0.198, 0, 0, Math.PI * 2);
        ctx.stroke();
        if (choreo.c1 > 0.02) {
          ctx.strokeStyle = `rgba(248, 224, 168, ${(0.22 * choreo.c1 * (0.8 + 0.2 * breath)).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, drawDia * (0.62 + breath * 0.025), drawDia * (0.22 + breath * 0.012), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (isSaturnChampagne && (choreo.c0 > 0.02 || choreo.c1 > 0.02)) {
        const cg = ctx.createRadialGradient(cx - drawDia * 0.22, oy - drawDia * 0.18, 4, cx, oy, drawDia * 0.78);
        cg.addColorStop(0, `rgba(255, 236, 188, ${(0.22 * choreo.c0).toFixed(3)})`);
        cg.addColorStop(1, 'rgba(255, 220, 150, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx, oy, drawDia * 0.78, 0, Math.PI * 2);
        ctx.fill();
        if (choreo.c1 > 0.02) {
          ctx.strokeStyle = `rgba(255, 238, 196, ${(0.24 * choreo.c1 * (0.82 + 0.18 * breath)).toFixed(3)})`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(cx, oy, drawDia * (0.64 + breath * 0.03), 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      if (isSaturnReturn && choreo.c0 > 0.02) {
        ctx.save();
        ctx.translate(cx, oy);
        ctx.rotate(-0.255);
        ctx.strokeStyle = `rgba(252, 226, 168, ${(0.34 * choreo.c0 * (0.82 + 0.18 * breath)).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, drawDia * 0.58, drawDia * 0.205, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Jupiter Step 2, 3, 5: Calm perspective halo (`c2`), protective gravity shield (`c1`), grounded rim (`c1`)
      if (isJupiterStorm && choreo.c2 > 0.02) {
        ctx.strokeStyle = `rgba(224, 232, 248, ${(0.24 * choreo.c2 * (0.82 + 0.18 * breath)).toFixed(3)})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(cx, oy, drawDia * (0.64 + breath * 0.04), 0, Math.PI * 2);
        ctx.stroke();
      }
      if (isJupiterShield && choreo.c1 > 0.02) {
        ctx.strokeStyle = `rgba(248, 204, 134, ${(0.32 * choreo.c1 * (0.82 + 0.18 * breath)).toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx, oy, drawDia * (0.62 + breath * 0.03), Math.PI * 0.55, Math.PI * 1.45);
        ctx.stroke();
      }
      if (isJupiterReturn && choreo.c1 > 0.02) {
        ctx.strokeStyle = `rgba(242, 192, 132, ${(0.40 * choreo.c1 * (0.82 + 0.18 * breath)).toFixed(3)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, oy, drawDia * 0.515, Math.PI * 0.14, Math.PI * 0.86);
        ctx.stroke();
      }

      // Pluton Step 1, 2, 5: Tranquil distance boundary (`c2`), twilight limb (`c0`/`c1`), awakening rim (`c2`)
      if (isPlutoFar && choreo.c2 > 0.02) {
        ctx.strokeStyle = `rgba(164, 206, 250, ${(0.22 * choreo.c2 * (0.82 + 0.18 * breath)).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, oy, drawDia * (0.66 + breath * 0.04), 0, Math.PI * 2);
        ctx.stroke();
      }
      if (isPlutoTwilight && (choreo.c0 > 0.02 || choreo.c1 > 0.02)) {
        ctx.strokeStyle = `rgba(156, 198, 246, ${(0.34 * choreo.c0).toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx, oy, drawDia * 0.506, Math.PI * 0.58, Math.PI * 1.42);
        ctx.stroke();
        if (choreo.c1 > 0.02) {
          ctx.strokeStyle = `rgba(146, 186, 238, ${(0.20 * choreo.c1 * (0.8 + 0.2 * breath)).toFixed(3)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(cx, oy, drawDia * (0.62 + breath * 0.04), 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      if (isPlutoCharon && choreo.c2 > 0.02) {
        ctx.strokeStyle = `rgba(246, 212, 194, ${(0.38 * choreo.c2 * (0.82 + 0.18 * breath)).toFixed(3)})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(cx, oy, drawDia * 0.514, Math.PI * 0.14, Math.PI * 0.86);
        ctx.stroke();
      }

      // Terre Step 2: Razor-thin 30km luminous sapphire atmospheric rim ("un vernis d'air")
      if (isEarthAir) {
        const rimVis = 0.25 + 0.75 * choreo.c0;
        const rimR = drawDia * 0.502;
        ctx.save();
        ctx.strokeStyle = `rgba(118, 210, 255, ${(0.55 * rimVis * (0.78 + 0.22 * breath)).toFixed(3)})`;
        ctx.lineWidth = 2.6 + breath * 1.4;
        ctx.beginPath();
        ctx.arc(cx, oy, rimR, 0, Math.PI * 2);
        ctx.stroke();
        // Flowing cool forest/ocean breath ribbons emerging at choreo.c1
        if (choreo.c1 > 0.02) {
          for (let k = 0; k < 2; k++) {
            const br = drawDia * (0.57 + k * 0.07) * (0.97 + breath * 0.05);
            const ang = t * (0.28 - k * 0.08) + k * 2.1;
            ctx.strokeStyle = `rgba(148, 232, 245, ${(0.22 * choreo.c1).toFixed(3)})`;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(cx, oy, br, ang, ang + Math.PI * 0.55);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // Earth Step 3: Crisp magnetosphere inner aurora ribbons synced to exact Tova 0.31 cue!
      if (isEarthAurora) {
        const aurVis = choreo.c1;
        for (let k = 0; k < 3; k++) {
          const ar = drawDia * (0.56 + k * 0.06) * (0.98 + breath * 0.045);
          const aStart = -Math.PI * 0.82 + Math.sin(t * 0.5 + k) * 0.09;
          const aEnd = -Math.PI * 0.18 + Math.cos(t * 0.4 + k) * 0.09;
          ctx.strokeStyle = k === 1
            ? `rgba(110, 240, 200, ${((0.18 + breath * 0.20) * (0.18 + 0.82 * aurVis)).toFixed(3)})`
            : `rgba(116, 188, 255, ${((0.12 + breath * 0.10) * (0.18 + 0.82 * aurVis)).toFixed(3)})`;
          ctx.lineWidth = 2.3 - k * 0.5;
          ctx.beginPath();
          ctx.arc(cx, oy, ar, aStart, aEnd);
          ctx.stroke();
        }
      }

      // Lune Step 2: Soft pearlescent silver weightless cushion cradling the Moon (`choreo.c1`)
      if (isMoonFloat && choreo.c1 > 0.02) {
        const mistY = oy + drawDia * 0.42;
        const mg = ctx.createRadialGradient(cx, mistY, 4, cx, mistY, drawDia * 0.68);
        mg.addColorStop(0, `rgba(222, 236, 255, ${(0.22 * choreo.c1 * (0.8 + 0.2 * breath)).toFixed(3)})`);
        mg.addColorStop(0.6, `rgba(174, 198, 232, ${(0.09 * choreo.c1).toFixed(3)})`);
        mg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.ellipse(cx, mistY, drawDia * 0.68, drawDia * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Mars Step 1: Weightless serenity inner halo blooming as floating thoughts settle (`choreo.c2`)
      if (isMarsGravity && choreo.c2 > 0.02) {
        ctx.strokeStyle = `rgba(245, 206, 158, ${(0.22 * choreo.c2 * (0.78 + 0.22 * breath)).toFixed(3)})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(cx, oy, drawDia * (0.60 + breath * 0.04), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Terre Step 1: Crisp orbital sapphire limb clarity at Overview Effect climax (`choreo.c2`)
      if (isEarthOverview && choreo.c2 > 0.02) {
        ctx.strokeStyle = `rgba(124, 212, 255, ${(0.44 * choreo.c2 * (0.82 + 0.18 * breath)).toFixed(3)})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(cx, oy, drawDia * 0.504, -Math.PI * 0.85, Math.PI * 0.15);
        ctx.stroke();
      }

      // Soleil Step 1: Ancient morning rays (Râ -> Amaterasu, `c0`) folding into steady heart warmth (`c1`)
      // + gentle concentric recharge rings (`c2`)!
      if (isSunCore) {
        if (choreo.c0 > 0.02) {
          ctx.save();
          ctx.translate(cx, oy);
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * Math.PI * 2 + (reducedMotion ? 0 : t * 0.04);
            const rIn = drawDia * 0.50;
            const rOut = drawDia * (0.68 + 0.10 * Math.sin(t * 0.8 + k)) * (0.75 + 0.25 * choreo.c0);
            ctx.strokeStyle = `rgba(255, 220, 134, ${(0.22 * choreo.c0).toFixed(3)})`;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
            ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
            ctx.stroke();
          }
          ctx.restore();
        }
        if (choreo.c2 > 0.02) {
          for (let k = 0; k < 2; k++) {
            const pr = drawDia * (0.58 + k * 0.10 + breath * 0.06);
            ctx.strokeStyle = `rgba(255, 224, 148, ${(0.18 * choreo.c2 * (1 - k * 0.35)).toFixed(3)})`;
            ctx.lineWidth = 1.15;
            ctx.beginPath();
            ctx.arc(cx, oy, pr, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      // Soleil Step 3: Generosity filaments (`c0`), breath-synced receive/radiate light exchange (`c1`),
      // and soft champagne shoulder-release halo (`c2`)!
      if (isSunRadiate) {
        if (choreo.c0 > 0.02) {
          ctx.strokeStyle = `rgba(255, 212, 118, ${(0.18 * choreo.c0 * (0.8 + 0.2 * breath)).toFixed(3)})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, oy, drawDia * (0.55 + breath * 0.05), 0, Math.PI * 2);
          ctx.stroke();
        }
        if (choreo.c1 > 0.02) {
          // 8 golden light motes drifting inward on inhale (breath->1) and gently outward on exhale!
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2 + (reducedMotion ? 0 : t * 0.09);
            const radial = drawDia * (0.54 + (1.0 - breath) * 0.24);
            const px = cx + Math.cos(a) * radial;
            const py = oy + Math.sin(a) * radial;
            ctx.fillStyle = `rgba(255, 232, 168, ${(0.52 * choreo.c1).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(px, py, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        if (choreo.c2 > 0.02) {
          ctx.strokeStyle = `rgba(255, 236, 186, ${(0.22 * choreo.c2 * (1.15 - breath * 0.45)).toFixed(3)})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(cx, oy, drawDia * (0.66 + (1.0 - breath) * 0.14), 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Soleil Step 5: Gentle upward radiant stretch rays (`c0`) + clear dawn rim (`c1`)
      if (isSunReturn) {
        if (choreo.c0 > 0.02) {
          ctx.save();
          ctx.translate(cx, oy);
          for (let k = -3; k <= 3; k++) {
            const a = -Math.PI * 0.5 + k * 0.26;
            const r1 = drawDia * 0.52;
            const r2 = drawDia * (0.64 + choreo.c0 * 0.14 + breath * 0.05);
            ctx.strokeStyle = `rgba(255, 228, 154, ${(0.24 * choreo.c0).toFixed(3)})`;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
            ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
            ctx.stroke();
          }
          ctx.restore();
        }
        if (choreo.c1 > 0.02) {
          ctx.strokeStyle = `rgba(255, 240, 198, ${(0.42 * choreo.c1 * (0.82 + 0.18 * breath)).toFixed(3)})`;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(cx, oy, drawDia * 0.52, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Mercure Step 4: Crisp sunlit left limb + crystalline clear-sky halo (`c0` / `c1`)
      if (isMercuryInkSky) {
        if (choreo.c0 > 0.02) {
          ctx.strokeStyle = `rgba(255, 240, 206, ${(0.46 * choreo.c0).toFixed(3)})`;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(cx, oy, drawDia * 0.505, Math.PI * 0.62, Math.PI * 1.38);
          ctx.stroke();
        }
        if (choreo.c1 > 0.02) {
          ctx.strokeStyle = `rgba(202, 224, 255, ${(0.26 * choreo.c1 * (0.82 + 0.18 * breath)).toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(cx, oy, drawDia * (0.62 + breath * 0.04), 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Mercure Step 5: Subtle geometric box-breath (4-4-4-4) rounded frame (`c0`) + awake silver rim (`c1`)
      if (isMercuryReturn) {
        if (choreo.c0 > 0.02) {
          const half = drawDia * (0.58 + breath * 0.045);
          const rad = 18;
          ctx.save();
          ctx.strokeStyle = `rgba(214, 226, 248, ${(0.24 * choreo.c0 * (0.8 + 0.2 * breath)).toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(cx - half + rad, oy - half);
          ctx.lineTo(cx + half - rad, oy - half);
          ctx.quadraticCurveTo(cx + half, oy - half, cx + half, oy - half + rad);
          ctx.lineTo(cx + half, oy + half - rad);
          ctx.quadraticCurveTo(cx + half, oy + half, cx + half - rad, oy + half);
          ctx.lineTo(cx - half + rad, oy + half);
          ctx.quadraticCurveTo(cx - half, oy + half, cx - half, oy + half - rad);
          ctx.lineTo(cx - half, oy - half + rad);
          ctx.quadraticCurveTo(cx - half, oy - half, cx - half + rad, oy - half);
          ctx.stroke();
          ctx.restore();
        }
        if (choreo.c1 > 0.02) {
          ctx.strokeStyle = `rgba(236, 228, 210, ${(0.38 * choreo.c1).toFixed(3)})`;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(cx, oy, drawDia * 0.515, Math.PI * 0.15, Math.PI * 0.85);
          ctx.stroke();
        }
      }

      // Vénus Step 3: Counter-clockwise retrograde golden rings (`c0` / `c1` via monotonic `retroClock`)
      // + soft champagne exhale-release wave (`c2`)!
      if (isVenusRetro) {
        const ringAlpha = 0.16 + 0.22 * choreo.c0;
        ctx.save();
        ctx.translate(cx, oy);
        for (let k = 0; k < 2; k++) {
          const rr = drawDia * (0.58 + k * 0.09);
          // Negative angle = true retrograde counter-clockwise rotation!
          const a0 = -retroClock * (1.0 - k * 0.32) + k * 2.1;
          ctx.strokeStyle = `rgba(246, 214, 156, ${(ringAlpha * (1 - k * 0.25)).toFixed(3)})`;
          ctx.lineWidth = 1.5 - k * 0.35;
          ctx.beginPath();
          ctx.arc(0, 0, rr, a0, a0 + Math.PI * 0.85);
          ctx.stroke();
          // Tiny luminous bead riding backwards along the arc so retrograde direction is unmistakable!
          ctx.fillStyle = `rgba(255, 238, 198, ${(0.72 * choreo.c0).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(Math.cos(a0) * rr, Math.sin(a0) * rr, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        if (choreo.c2 > 0.02) {
          ctx.strokeStyle = `rgba(248, 226, 178, ${(0.22 * choreo.c2 * (1.1 - breath * 0.4)).toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(cx, oy, drawDia * (0.72 + (1.0 - breath) * 0.10), 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Vénus Step 5: Warm golden settling halo (`c0`) + harmonious gold & lavender grounded rim (`c1`)
      if (isVenusReturn) {
        if (choreo.c0 > 0.02) {
          ctx.strokeStyle = `rgba(248, 218, 158, ${(0.24 * choreo.c0 * (0.8 + 0.2 * breath)).toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(cx, oy, drawDia * (0.58 + breath * 0.04), 0, Math.PI * 2);
          ctx.stroke();
        }
        if (choreo.c1 > 0.02) {
          ctx.strokeStyle = `rgba(248, 216, 152, ${(0.40 * choreo.c1).toFixed(3)})`;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(cx, oy, drawDia * 0.515, Math.PI * 0.14, Math.PI * 0.50);
          ctx.stroke();
          ctx.strokeStyle = `rgba(186, 162, 236, ${(0.36 * choreo.c1).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(cx, oy, drawDia * 0.515, Math.PI * 0.50, Math.PI * 0.86);
          ctx.stroke();
        }
      }

      // Mars Step 5 & Lune Step 5: Warm grounded dawn landing rim on lower limb!
      if ((isMarsReturn && choreo.c1 > 0.02) || (isMoonReturn && choreo.c0 > 0.02)) {
        const landAmt = isMarsReturn ? choreo.c1 : choreo.c0;
        ctx.save();
        ctx.strokeStyle = isMarsReturn
          ? `rgba(248, 202, 128, ${(0.42 * landAmt * (0.82 + 0.18 * breath)).toFixed(3)})`
          : `rgba(246, 226, 182, ${(0.38 * landAmt * (0.82 + 0.18 * breath)).toFixed(3)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, oy, drawDia * 0.515, Math.PI * 0.14, Math.PI * 0.86);
        ctx.stroke();
        ctx.restore();
      }

      // Pluton Step 5: Companion moon Charon gliding smoothly into tidal-lock (`c0`) with barycenter bond (`c1`)!
      if (isPlutoCharon) {
        const chVis = choreo.c0;
        const moonImg = getImg(getPlanetImageUrl('lune'));
        const cr = Math.max(18, drawDia * 0.16);
        const chx = cx + drawDia * (0.66 - 0.14 * chVis);
        const chy = oy - drawDia * 0.12 + (reducedMotion ? 0 : Math.cos(moteClock * 0.45) * 3.5);
        if (choreo.c1 > 0.02) {
          // Subtle luminous tidal-lock barycenter bond linking Pluto & Charon ("personne n'est seul")
          const bGrad = ctx.createLinearGradient(cx, oy, chx, chy);
          bGrad.addColorStop(0, `rgba(232, 206, 214, ${(0.34 * choreo.c1).toFixed(3)})`);
          bGrad.addColorStop(0.5, `rgba(176, 214, 255, ${(0.42 * choreo.c1).toFixed(3)})`);
          bGrad.addColorStop(1, `rgba(220, 232, 252, ${(0.34 * choreo.c1).toFixed(3)})`);
          ctx.strokeStyle = bGrad;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(cx + drawDia * 0.44, oy - drawDia * 0.09);
          ctx.lineTo(chx - cr * 0.9, chy);
          ctx.stroke();
        }
        if (moonImg && moonImg.complete && moonImg.naturalWidth) {
          ctx.save();
          ctx.globalAlpha = orbAlpha * (0.22 + 0.74 * chVis);
          ctx.drawImage(moonImg, chx - cr, chy - cr, cr * 2, cr * 2);
          ctx.restore();
        }
      }

      // Draw crisp HD photorealistic planet sprite
      const planetImg = getImg(getPlanetImageUrl(astreId));
      if (planetImg && planetImg.complete && planetImg.naturalWidth) {
        if (isSun) {
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.drawImage(planetImg, cx - drawDia * 0.5, oy - drawDia * 0.5, drawDia, drawDia);
          ctx.restore();
        } else {
          ctx.drawImage(planetImg, cx - drawDia * 0.5, oy - drawDia * 0.5, drawDia, drawDia);
        }
      }

      // Soleil Step 1: Steady warm heart core glow inside the Sun (`c1`, "chaleur dorée, stable, jamais brûlante")
      if (isSunCore && choreo.c1 > 0.02) {
        const cg = ctx.createRadialGradient(cx, oy, 2, cx, oy, drawDia * 0.34);
        cg.addColorStop(0, `rgba(255, 242, 198, ${(0.34 * choreo.c1 * (0.85 + 0.15 * breath)).toFixed(3)})`);
        cg.addColorStop(1, 'rgba(255, 200, 100, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx, oy, drawDia * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soleil Step 2: The single patient golden photon meandering from core -> photosphere (`c0`)
      // then gliding continuously along Mode 12's exact beam vector into infinity (zero mid-air freeze)!
      if (isSunPhoton) {
        const exitFade = 1.0 - smoothstep(0.76, 0.96, prog);
        if (exitFade > 0.01) {
          const phR = drawDia * 0.48;
          const escapeFrac = smoothstep(0.28, 0.92, prog);
          const escapeDist = escapeFrac * Math.min(w * 0.48, drawDia * 2.15);
          const insideR = choreo.c0 * phR;
          const totalDist = insideR + escapeDist;
          // Exact unit vector matching WebGL Mode 12 `normalize(vec2(0.86, 0.32))` -> (0.9372, -0.3487) in 2D canvas Y-down
          const px = cx + totalDist * 0.9372 + (1.0 - choreo.c1) * Math.sin(photonClock * 9.0) * 6.0 * choreo.c0;
          const py = oy - totalDist * 0.3487 + (1.0 - choreo.c1) * Math.cos(photonClock * 7.5) * 5.0 * choreo.c0;
          const vis = exitFade * (0.35 + 0.65 * Math.max(choreo.c0, choreo.c1));
          const pg = ctx.createRadialGradient(px, py, 1, px, py, 16);
          pg.addColorStop(0, `rgba(255, 252, 236, ${(0.95 * vis).toFixed(3)})`);
          pg.addColorStop(0.45, `rgba(255, 224, 144, ${(0.45 * vis).toFixed(3)})`);
          pg.addColorStop(1, 'rgba(255, 200, 100, 0)');
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(px, py, 16, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Soleil Step 4: Velvety dark lunar disc sliding pixel-flush into WebGL Mode 4 totality (`choreo.c0`)!
      if (isSunEclipse) {
        const ecl = choreo.c0;
        if (ecl > 0.01) {
          const moonR = smoothDia * 0.486;
          const offsetX = (1.0 - ecl) * drawDia * 1.15;
          const offsetY = -(1.0 - ecl) * drawDia * 0.22;
          ctx.save();
          ctx.fillStyle = '#03050d';
          ctx.beginPath();
          ctx.arc(cx + offsetX, oy + offsetY, moonR, 0, Math.PI * 2);
          ctx.fill();
          // 2D corona rim only when WebGL is inactive & totality is reached (zero double-ring or floating circle!)
          if (!shaderAlive) {
            const totAlpha = smoothstep(0.88, 1.0, ecl);
            if (totAlpha > 0.01) {
              ctx.strokeStyle = `rgba(255, 244, 214, ${(0.58 * totAlpha * (0.85 + 0.15 * breath)).toFixed(3)})`;
              ctx.lineWidth = 1.6;
              ctx.stroke();
            }
          }
          ctx.restore();
        }
      }

      // Jupiter Step 2: Great Red Spot warm spiral eddy on southern belt (`c0`), calming as we pull back (`c1`)
      if (isJupiterStorm && choreo.c0 > 0.02) {
        const sx = cx + drawDia * 0.11;
        const sy = oy + drawDia * 0.15;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(moteClock * 0.35);
        const sg = ctx.createRadialGradient(0, 0, 1, 0, 0, drawDia * 0.14);
        sg.addColorStop(0, `rgba(232, 118, 76, ${(0.34 * choreo.c0 * (1.0 - choreo.c1 * 0.35)).toFixed(3)})`);
        sg.addColorStop(1, 'rgba(220, 110, 68, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.ellipse(0, 0, drawDia * 0.14, drawDia * 0.085, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Pluton Step 3: Warm rose-ivory glow on Tombaugh Regio (`c1`) + calm 60-BPM heartbeat ripple (`c2`)!
      if (isPlutoHeart) {
        const heartVis = choreo.c1;
        if (heartVis > 0.02) {
          const beatT = (moteClock * 0.92) % 1;
          const dLub = (beatT - 0.14) * 14.0;
          const hBeat = Math.exp(-(dLub * dLub));
          const hx = cx + drawDia * 0.06;
          const hy = oy + drawDia * 0.04;
          const hg = ctx.createRadialGradient(hx, hy, 2, hx, hy, drawDia * 0.28);
          hg.addColorStop(0, `rgba(255, 224, 210, ${(0.34 * heartVis * (0.72 + 0.28 * hBeat)).toFixed(3)})`);
          hg.addColorStop(1, 'rgba(255, 190, 175, 0)');
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(hx, hy, drawDia * 0.28, 0, Math.PI * 2);
          ctx.fill();
          if (choreo.c2 > 0.02) {
            const pRad = drawDia * (0.14 + beatT * 0.44);
            ctx.strokeStyle = `rgba(255, 218, 204, ${(0.32 * (1 - beatT) * choreo.c2).toFixed(3)})`;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.arc(hx, hy, pRad, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      // Lune Step 1: Continuous lunar phase progression ("qui croît et décroît sans jamais se hâter")
      // Sweeps calmly across the Moon during 0.02..0.34 (`c0`), then lifts smoothly (`c2`) into full silver stillness!
      if (isMoonPhases && choreo.c2 > 0.015) {
        const sweep = -0.34 + choreo.c0 * 1.18;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, oy, drawDia * 0.485, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = `rgba(4, 7, 18, ${(0.58 * choreo.c2).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx + sweep * drawDia * 0.92, oy, drawDia * 0.52, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Saturn: Shimmering icy dust gliding monotonically along the inclined ring plane (`moteClock`)
      if (isSaturn) {
        ctx.save();
        ctx.translate(cx, oy);
        ctx.rotate(-0.255);
        for (const d of saturnDust) {
          const a = d.ang + moteClock * d.speed;
          const px = Math.cos(a) * drawDia * d.radRatio;
          const py = Math.sin(a) * drawDia * d.radRatio * 0.34;
          if (Math.sin(a) < -0.08 && Math.abs(px) < drawDia * 0.21) continue;
          const sh = reducedMotion ? 0.32 : 0.15 + 0.45 * (0.5 + 0.5 * Math.sin(moteClock * 1.4 + d.phase));
          ctx.fillStyle = `rgba(255, 240, 200, ${sh.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, d.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Mercury Step 1: Alchemical quicksilver shimmer ring on the threshold (`choreo.c1` / `c2`)
      if (isMercuryThreshold && (choreo.c1 > 0.02 || choreo.c2 > 0.02)) {
        ctx.strokeStyle = `rgba(222, 232, 248, ${(0.22 * Math.max(choreo.c1, choreo.c2) * (0.82 + 0.18 * breath)).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, oy, drawDia * (0.55 + breath * 0.04), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Mercury Step 2: Delicate molten-amber vs indigo meridian terminator line (`c0` / `c1` / `c2`)
      if (isMercuryDawn) {
        const cr = drawDia * 0.57 * (0.98 + breath * 0.04);
        ctx.strokeStyle = `rgba(246, 174, 114, ${(0.22 * choreo.c0 * (1.0 - choreo.c2 * 0.4)).toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx, oy, cr, Math.PI * 0.58, Math.PI * 1.42);
        ctx.stroke();
        ctx.strokeStyle = `rgba(136, 174, 245, ${(0.22 * choreo.c0 * (1.0 - choreo.c2 * 0.35)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, oy, cr, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
        if (choreo.c1 > 0.02) {
          // Soft tapered twilight meridian line hugging Mercury's curvature (transparent at poles -> luminous at equator)
          const tTop = oy - drawDia * 0.48;
          const tBot = oy + drawDia * 0.48;
          const tGrad = ctx.createLinearGradient(cx, tTop, cx, tBot);
          const peakA = (0.36 * choreo.c1 * (0.82 + 0.18 * breath)).toFixed(3);
          tGrad.addColorStop(0, 'rgba(232, 240, 255, 0)');
          tGrad.addColorStop(0.22, `rgba(232, 240, 255, ${peakA})`);
          tGrad.addColorStop(0.78, `rgba(232, 240, 255, ${peakA})`);
          tGrad.addColorStop(1, 'rgba(232, 240, 255, 0)');
          ctx.strokeStyle = tGrad;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cx, tTop);
          ctx.lineTo(cx, tBot);
          ctx.stroke();
        }
      }

      // Venus Step 1: Dual dawn-gold & evening-violet arcs (`c0`), Morning/Evening Star diamond gleam (`c1`),
      // and breath-harmonized morning/evening balance (`c2`)!
      if (isVenusDual) {
        const vr = drawDia * 0.58 * (0.98 + breath * 0.04);
        const mBoost = 1.0 + choreo.c2 * (breath - 0.5) * 0.55;
        const eBoost = 1.0 + choreo.c2 * (0.5 - breath) * 0.55;
        ctx.strokeStyle = `rgba(248, 214, 152, ${(Math.min(0.65, (0.14 + 0.24 * choreo.c0) * mBoost)).toFixed(3)})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(cx, oy, vr, -Math.PI * 0.92, -Math.PI * 0.12);
        ctx.stroke();
        ctx.strokeStyle = `rgba(176, 150, 232, ${(Math.min(0.65, (0.12 + 0.22 * choreo.c0) * eBoost)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, oy, vr * 1.05, Math.PI * 0.08, Math.PI * 0.88);
        ctx.stroke();
        if (choreo.c1 > 0.02) {
          // Crisp 4-point Morning/Evening Star diamond glint on Venus's limb
          const gx = cx - drawDia * 0.36;
          const gy = oy - drawDia * 0.36;
          const gs = (7 + breath * 5) * choreo.c1;
          ctx.strokeStyle = `rgba(255, 246, 218, ${(0.82 * choreo.c1).toFixed(3)})`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(gx - gs, gy);
          ctx.lineTo(gx + gs, gy);
          ctx.moveTo(gx, gy - gs);
          ctx.lineTo(gx, gy + gs);
          ctx.stroke();
        }
      }

      // Venus Step 2 & 4: Soft pearlescent veil rim (`c1`)
      if ((isVenusClouds || isVenusAlbedo) && choreo.c1 > 0.02) {
        ctx.strokeStyle = `rgba(255, 236, 192, ${(0.32 * choreo.c1 * (0.82 + 0.18 * breath)).toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx, oy, drawDia * 0.512, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Jupiter Step 4: Four Galilean moons in exact 4:2:1 Laplace orbital resonance (zero per-frame allocations!)
      if (isJupiterMoons) {
        const mVis = 0.25 + 0.75 * choreo.c0;
        ctx.save();
        ctx.translate(cx, oy);
        ctx.rotate(-0.18);
        for (let idx = 0; idx < JUPITER_MOONS.length; idx++) {
          const m = JUPITER_MOONS[idx];
          const mr = drawDia * m.rRatio;
          // Crisp delicate elliptical orbital thread for each moon (reset globalAlpha each iteration!)
          ctx.globalAlpha = orbAlpha;
          ctx.strokeStyle = `rgba(226, 214, 192, ${(0.07 + 0.11 * choreo.c0 + 0.06 * choreo.c1 * breath).toFixed(3)})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.ellipse(0, 0, mr, mr * 0.22, 0, 0, Math.PI * 2);
          ctx.stroke();

          const ang = moteClock * m.spd + m.ph;
          const mx = Math.cos(ang) * mr;
          const my = Math.sin(ang) * mr * 0.22;
          const individualVis = Math.max(0.18, Math.min(1, mVis * 1.3 - idx * 0.16));
          if (Math.sin(ang) > -0.15 || Math.abs(mx) > drawDia * 0.46) {
            ctx.globalAlpha = orbAlpha * individualVis;
            ctx.fillStyle = m.col;
            ctx.beginPath();
            ctx.arc(mx, my, m.sz, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      ctx.restore();
    }

    // 7. Delicate cinematic bottom velvet scrim (WCAG AA text legibility)
    const scrimH = vueMode === 'image' ? h * 0.18 : isMarsSunset ? h * 0.42 : h * 0.50;
    const scrim = ctx.createLinearGradient(0, h - scrimH, 0, h);
    scrim.addColorStop(0, 'rgba(2, 3, 8, 0)');
    scrim.addColorStop(0.55, vueMode === 'image' ? 'rgba(2, 3, 8, 0.22)' : 'rgba(2, 3, 8, 0.66)');
    scrim.addColorStop(1, vueMode === 'image' ? 'rgba(2, 3, 8, 0.45)' : 'rgba(2, 3, 8, 0.92)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, h - scrimH, w, scrimH);

    if (!reducedMotion) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  rafId = requestAnimationFrame(renderFrame);

  return {
    setState,
    redrawOnce() {
      renderFrame(performance.now());
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      shader?.destroy();
      window.removeEventListener('resize', resize);
      window.removeEventListener('orientationchange', onOrient);
      window.visualViewport?.removeEventListener('resize', resize);
    }
  };
}
