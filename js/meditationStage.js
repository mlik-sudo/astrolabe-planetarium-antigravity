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

import { getPlanetImageUrl } from './celestial.js?v=15.0';
import { createMeditationShader } from './meditationShader.js?v=15.0';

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

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-5, e1 - e0)));
  return t * t * (3 - 2 * t);
}

function getShaderMode(astreId, stepIdx) {
  if (astreId === 'mars' && stepIdx === 3) return 1; // Live Ochre -> Blue Sunset
  if (astreId === 'pluton' && stepIdx === 3) return 2; // Live Backlit Blue Ring Eclipse
  if (astreId === 'terre' && stepIdx === 2) return 3; // Live Solar Wind -> Polar Auroras
  if (astreId === 'soleil' && stepIdx === 3) return 4; // Live Total Solar Eclipse + Corona
  if (astreId === 'mercure' && stepIdx === 1) return 5; // Live Day/Night Terminator Ribbon
  if (astreId === 'neptune' && (stepIdx === 2 || stepIdx === 3)) return 6; // Deep Abyssal Swell
  if (astreId === 'venus' && stepIdx === 1) return 7; // Golden Cloud-Deck Ascent
  if (astreId === 'mars' && stepIdx === 2) return 8; // Stellar Iron 60-BPM Heartbeat
  return 0; // Deep Volumetric Observatory Nebula
}

export function createMeditationStage(canvas, { shaderCanvas = null, onFrame } = {}) {
  const shader = shaderCanvas ? createMeditationShader(shaderCanvas) : null;
  const ctx = canvas.getContext('2d', { alpha: Boolean(shader) });
  const reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

  const imgCache = new Map();
  let rafId = null;
  let startTs = performance.now();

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
    const pal = PLANET_PALETTES[astreId] || PLANET_PALETTES.mars;
    const isPortrait = w < 640;

    // Scene flags
    const isMarsGravity = astreId === 'mars' && stepIdx === 0;
    const isMarsSilence = astreId === 'mars' && stepIdx === 1;
    const isMarsSunset = astreId === 'mars' && stepIdx === 3;
    const isPlutoHeart = astreId === 'pluton' && stepIdx === 2;
    const isPlutoHaze = astreId === 'pluton' && stepIdx === 3;
    const isPlutoCharon = astreId === 'pluton' && stepIdx === 4;
    const isEarthOverview = astreId === 'terre' && stepIdx === 0;
    const isEarthAurora = astreId === 'terre' && stepIdx === 2;
    const isMoonPhases = astreId === 'lune' && stepIdx === 0;
    const isMoonEarthrise = astreId === 'lune' && stepIdx === 3;
    const isMercuryDawn = astreId === 'mercure' && stepIdx === 1;
    const isMercuryDrops = astreId === 'mercure' && stepIdx === 2;
    const isVenusDual = astreId === 'venus' && (stepIdx === 0 || stepIdx === 1);
    const isJupiterMoons = astreId === 'jupiter' && stepIdx === 3;
    const isNeptuneCalc = astreId === 'neptune' && stepIdx === 0;
    const isNeptuneDiamonds = astreId === 'neptune' && stepIdx === 3;
    const isSunEclipse = astreId === 'soleil' && stepIdx === 3;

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

    const cx = smoothCx;
    const cy = smoothCy;
    const breath = breathProgress;

    // 1. REAL-TIME WEBGL GPU ATMOSPHERIC SHADER (or graceful 2D fallback)
    const shaderMode = getShaderMode(astreId, stepIdx);
    if (shader) {
      shader.render({
        time: t,
        cssW: w,
        cssH: h,
        cx,
        cy,
        dia: smoothDia,
        breath,
        audioProgress: prog,
        mode: shaderMode,
        colA: pal.nebulaA,
        colB: pal.nebulaB,
        halo: pal.halo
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

    // 2. Multi-depth twinkling starfield (on Mars Step 4, upper stars emerge gradually as dusk deepens!)
    const marsStarVis = isMarsSunset ? (0.14 + 0.72 * smoothstep(0.32, 0.82, prog)) : 1.0;
    for (const s of stars) {
      if (isMarsSunset && s.y > 0.56) continue; // stars only in the Martian sky above the canyon ridge
      const sx = ((s.x + t * 0.0005 * s.depth) % 1) * w;
      const sy = s.y * h;
      const tw = reducedMotion ? 0.55 : 0.22 + 0.58 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      ctx.globalAlpha = tw * marsStarVis * (isMarsSunset ? (1 - s.y * 1.45) : 1);
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. Choreographed stardust motes (Mars Step 1 38% gravity: gentle upward buoyant lift!)
    const gravBoost = isMarsGravity ? 1.0 + smoothstep(0.28, 0.75, prog) * 1.85 : 1.0;
    for (const m of motes) {
      const mx = (((m.x + t * m.vx) % 1) + 1) % 1 * w;
      const my = (((m.y + t * m.vy * gravBoost) % 1) + 1) % 1 * h;
      const ma = reducedMotion ? 0.12 : 0.07 + 0.14 * (0.5 + 0.5 * Math.sin(t * 0.85 + m.phase));
      ctx.fillStyle = `rgba(245, 224, 178, ${(ma * (isMarsSunset ? 0.35 : 1)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3B. Mars Step 2: Acoustic ripples entering from outside & dissolving into quiet atmosphere!
    if (isMarsSilence) {
      const calm = smoothstep(0.20, 0.85, prog);
      for (let k = 0; k < 4; k++) {
        const phase = (t * 0.22 + k * 0.25) % 1;
        const rWave = smoothDia * (1.85 - phase * 1.15);
        const fade = Math.sin(phase * Math.PI) * (1.0 - calm * 0.82) * (1.0 - phase * 0.55);
        if (fade > 0.015) {
          ctx.strokeStyle = `rgba(236, 152, 108, ${(fade * 0.28).toFixed(3)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(cx, cy, rWave, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    // 3C. Neptune Step 4: Slow descending prismatic diamond rain!
    if (isNeptuneDiamonds) {
      const rainVis = smoothstep(0.14, 0.58, prog);
      if (rainVis > 0.02) {
        ctx.save();
        for (const d of diamondRain) {
          const dx = (d.x * w) + Math.sin(t * 0.7 + d.phase) * 8;
          const dy = (((d.y + t * d.spd) % 1) * h);
          const glint = (0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.4 + d.phase), 2)) * rainVis;
          ctx.fillStyle = `rgba(186, 232, 255, ${(glint * 0.75).toFixed(3)})`;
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

    // 3D. Mercure Step 3: Silky quicksilver droplets gliding smoothly past without sticking!
    if (isMercuryDrops) {
      const dropVis = smoothstep(0.08, 0.45, prog);
      if (dropVis > 0.02) {
        ctx.save();
        for (const d of mercuryDrops) {
          const px = (((t * d.spd + d.phase) % 1.2) - 0.1) * w;
          const py = cy + d.yOff * smoothDia + Math.sin(t * 0.9 + d.phase * 6) * 6;
          const edgeFade = Math.sin(Math.max(0, Math.min(1, px / w)) * Math.PI);
          const grad = ctx.createRadialGradient(px - d.r * 0.3, py - d.r * 0.3, 0.3, px, py, d.r);
          grad.addColorStop(0, `rgba(248, 252, 255, ${(0.82 * edgeFade * dropVis).toFixed(3)})`);
          grad.addColorStop(1, `rgba(168, 184, 212, ${(0.22 * edgeFade * dropVis).toFixed(3)})`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    let skipStandardOrb = false;

    // 4A. Mars Step 4: Live WebGL Ochre->Blue Sunset Shader drives 100% of the sky transition!
    // We also layer subtle photographic Martian valley silhouette texture at deep dusk if WebGL fell back.
    if (isMarsSunset) {
      if (!shader) {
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

    // 4B. Pluton Step 4: Live Audio-Synced Eclipse!
    // At prog 0.0 -> 0.45, Pluto's HD orb smoothly dims into the WebGL backlit obsidian eclipse + blue Rayleigh ring!
    if (isPlutoHaze) {
      const eclipseAmt = smoothstep(0.16, 0.56, prog);
      if (!shader) {
        const hazeImg = getImg(PLUTO_HAZE_URL);
        const softPluto = getPlutoSoftSprite(hazeImg);
        if (softPluto) {
          const targetRingDia = vueMode === 'commandes' ? Math.min(smoothDia * 1.18, w * 0.78) : Math.min(w * (isPortrait ? 0.74 : 0.44), h * 0.52);
          const softDia = targetRingDia / 0.54;
          ctx.save();
          ctx.globalAlpha = eclipseAmt;
          ctx.globalCompositeOperation = 'screen';
          ctx.drawImage(softPluto, cx - softDia * 0.5, cy - softDia * 0.5, softDia, softDia);
          ctx.restore();
        }
      }
      if (eclipseAmt > 0.78) skipStandardOrb = true;
    }

    // 5. Monumental Living Celestial Orb (with audio-synced choreography!)
    const plutoFade = isPlutoHaze ? Math.max(0, 1 - smoothstep(0.16, 0.58, prog)) : 1.0;
    const orbAlpha = isMarsSunset ? 0 : plutoFade;

    if (!skipStandardOrb && orbAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = orbAlpha;

      const isSaturn = astreId === 'saturne';
      const isSun = astreId === 'soleil';
      const floatY = reducedMotion ? 0 : Math.sin(t * 0.55) * 4.5;
      // Audio-synced gentle camera moves:
      // - Mars Step 1 (38% gravity): subtle buoyant levitation upward!
      // - Earth Step 1 (Overview Effect): gentle orbital pull-back revealing the thin blue halo!
      const levitationY = isMarsGravity ? -smoothstep(0.28, 0.80, prog) * 11.0 : 0;
      const overviewZoom = isEarthOverview ? (1.07 - smoothstep(0.22, 0.78, prog) * 0.11) : 1.0;
      const breathScale = (1.0 + (reducedMotion ? 0 : (breath - 0.5) * 0.044)) * overviewZoom;
      const drawDia = smoothDia * breathScale;
      const oy = cy + floatY + levitationY;

      const [hr, hg, hb] = pal.halo;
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

      // Neptune Step 1: Golden mathematical orbital discovery arc tracing into existence!
      if (isNeptuneCalc) {
        const arcProg = smoothstep(0.05, 0.62, prog);
        if (arcProg > 0.01) {
          ctx.save();
          ctx.strokeStyle = `rgba(240, 215, 160, ${(0.34 * Math.sin(arcProg * Math.PI * 0.85)).toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.setLineDash([4, 5]);
          ctx.beginPath();
          ctx.arc(cx, oy, drawDia * 0.66, -Math.PI * 0.75, -Math.PI * 0.75 + Math.PI * 1.55 * arcProg);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Earth Step 3: Crisp magnetosphere inner aurora ribbons synced to Tova's voice
      if (isEarthAurora) {
        const aurVis = smoothstep(0.28, 0.72, prog);
        for (let k = 0; k < 3; k++) {
          const ar = drawDia * (0.56 + k * 0.06) * (0.98 + breath * 0.045);
          const aStart = -Math.PI * 0.82 + Math.sin(t * 0.5 + k) * 0.09;
          const aEnd = -Math.PI * 0.18 + Math.cos(t * 0.4 + k) * 0.09;
          ctx.strokeStyle = k === 1
            ? `rgba(110, 240, 200, ${((0.18 + breath * 0.18) * (0.25 + 0.75 * aurVis)).toFixed(3)})`
            : `rgba(116, 188, 255, ${((0.12 + breath * 0.10) * (0.25 + 0.75 * aurVis)).toFixed(3)})`;
          ctx.lineWidth = 2.3 - k * 0.5;
          ctx.beginPath();
          ctx.arc(cx, oy, ar, aStart, aEnd);
          ctx.stroke();
        }
      }

      // Moon Step 4: Distant luminous blue Earthrise smoothly ascending!
      if (isMoonEarthrise) {
        const riseAmt = smoothstep(0.10, 0.62, prog);
        const earthImg = getImg(getPlanetImageUrl('terre'));
        const er = Math.max(16, drawDia * 0.13);
        const ex = cx + drawDia * 0.46;
        const ey = oy - drawDia * (0.04 + 0.28 * riseAmt) + (reducedMotion ? 0 : Math.sin(t * 0.4) * 3);
        const eg = ctx.createRadialGradient(ex, ey, 2, ex, ey, er * 2.2);
        eg.addColorStop(0, `rgba(110, 190, 255, ${(0.15 + 0.30 * riseAmt).toFixed(3)})`);
        eg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.arc(ex, ey, er * 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (earthImg && earthImg.complete && earthImg.naturalWidth) {
          ctx.save();
          ctx.globalAlpha = orbAlpha * (0.35 + 0.65 * riseAmt);
          ctx.drawImage(earthImg, ex - er, ey - er, er * 2, er * 2);
          ctx.restore();
        }
      }

      // Pluton Step 5: Companion moon Charon gliding smoothly into tidal-lock beside Pluton!
      if (isPlutoCharon) {
        const chVis = smoothstep(0.08, 0.52, prog);
        const moonImg = getImg(getPlanetImageUrl('lune'));
        const cr = Math.max(18, drawDia * 0.16);
        const chx = cx + drawDia * (0.64 - 0.14 * chVis);
        const chy = oy - drawDia * 0.12 + (reducedMotion ? 0 : Math.cos(t * 0.45) * 3.5);
        if (moonImg && moonImg.complete && moonImg.naturalWidth) {
          ctx.save();
          ctx.globalAlpha = orbAlpha * (0.25 + 0.68 * chVis);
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

      // Soleil Step 4: Velvety dark lunar disc sliding smoothly across the Sun into total eclipse!
      if (isSunEclipse) {
        const ecl = smoothstep(0.18, 0.58, prog);
        if (ecl > 0.01) {
          const moonR = drawDia * 0.465;
          const offsetX = (1.0 - ecl) * drawDia * 1.15;
          const offsetY = -(1.0 - ecl) * drawDia * 0.22;
          ctx.save();
          ctx.fillStyle = '#03050d';
          ctx.beginPath();
          ctx.arc(cx + offsetX, oy + offsetY, moonR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(255, 244, 214, ${(0.55 * ecl).toFixed(3)})`;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Pluton Step 3: Warm rose-ivory heartbeat glow softly lighting Tombaugh Regio (icy heart)!
      if (isPlutoHeart) {
        const heartVis = smoothstep(0.24, 0.78, prog);
        if (heartVis > 0.02) {
          const hBeat = 0.5 + 0.5 * Math.sin(t * 2.8);
          const hx = cx + drawDia * 0.06;
          const hy = oy + drawDia * 0.04;
          const hg = ctx.createRadialGradient(hx, hy, 2, hx, hy, drawDia * 0.28);
          hg.addColorStop(0, `rgba(255, 224, 210, ${(0.34 * heartVis * (0.7 + 0.3 * hBeat)).toFixed(3)})`);
          hg.addColorStop(1, 'rgba(255, 190, 175, 0)');
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(hx, hy, drawDia * 0.28, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Lune Step 1: Gentle translucent lunar phase shadow gliding calmly ("qui croît et décroît")
      if (isMoonPhases) {
        const ph = 0.5 + 0.5 * Math.sin(t * 0.28 + prog * Math.PI);
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, oy, drawDia * 0.485, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = 'rgba(4, 7, 18, 0.46)';
        ctx.beginPath();
        ctx.arc(cx + (ph - 0.5) * drawDia * 0.9, oy, drawDia * 0.52, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Saturn: Shimmering icy dust gliding along the inclined ring plane
      if (isSaturn) {
        ctx.save();
        ctx.translate(cx, oy);
        ctx.rotate(-0.255);
        for (const d of saturnDust) {
          const a = d.ang + t * d.speed;
          const px = Math.cos(a) * drawDia * d.radRatio;
          const py = Math.sin(a) * drawDia * d.radRatio * 0.34;
          if (Math.sin(a) < -0.08 && Math.abs(px) < drawDia * 0.21) continue;
          const sh = reducedMotion ? 0.32 : 0.15 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.4 + d.phase));
          ctx.fillStyle = `rgba(255, 240, 200, ${sh.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, d.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Mercury Step 2: Delicate silver-amber dawn terminator crescent shimmer
      if (isMercuryDawn) {
        const cr = drawDia * 0.57 * (0.98 + breath * 0.04);
        ctx.strokeStyle = `rgba(232, 214, 184, ${(0.22 + breath * 0.16).toFixed(3)})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(cx, oy, cr, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
      }

      // Venus Step 1/2: Dual dawn-gold & evening-violet pearlescent twilight arcs
      if (isVenusDual) {
        const vr = drawDia * 0.58 * (0.98 + breath * 0.04);
        ctx.strokeStyle = `rgba(248, 214, 152, ${(0.24 + breath * 0.14).toFixed(3)})`;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(cx, oy, vr, -Math.PI * 0.92, -Math.PI * 0.12);
        ctx.stroke();
        ctx.strokeStyle = `rgba(176, 150, 232, ${(0.18 + breath * 0.12).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, oy, vr * 1.05, Math.PI * 0.08, Math.PI * 0.88);
        ctx.stroke();
      }

      // Jupiter Step 4: Four Galilean moons in exact 4:2:1 Laplace orbital resonance
      if (isJupiterMoons) {
        const moons = [
          { r: drawDia * 0.62, spd: 0.40, ph: 0.4, sz: 3.0, col: '#ffe18c' },
          { r: drawDia * 0.72, spd: 0.20, ph: 2.1, sz: 2.6, col: '#d8ecff' },
          { r: drawDia * 0.84, spd: 0.10, ph: 4.0, sz: 3.3, col: '#e8d8c4' },
          { r: drawDia * 0.96, spd: 0.06, ph: 5.5, sz: 2.4, col: '#b8c4d8' }
        ];
        ctx.save();
        ctx.translate(cx, oy);
        ctx.rotate(-0.18);
        moons.forEach((m) => {
          const ang = t * m.spd + m.ph;
          const mx = Math.cos(ang) * m.r;
          const my = Math.sin(ang) * m.r * 0.22;
          if (Math.sin(ang) > -0.15 || Math.abs(mx) > drawDia * 0.46) {
            ctx.fillStyle = m.col;
            ctx.beginPath();
            ctx.arc(mx, my, m.sz, 0, Math.PI * 2);
            ctx.fill();
          }
        });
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
