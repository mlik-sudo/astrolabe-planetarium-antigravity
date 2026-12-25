// ============================================================================
// MEDITATION STAGE V11.2 — LIVING COSMIC SANCTUARY RENDERER (SINGLE 120Hz rAF)
// - Dynamic mathematical centering inside the exact free `.med-v11-sky` rect
// - Zero cross-fade ghosting on planet changes
// - Portrait-safe Pluto Step 4 Backlit Haze IMAX (100% of blue ring fits 390px!)
//   with Rayleigh halo mathematically locked to the true rendered orb center/radius
// - Sky-aligned Mars Step 4 Martian Valley Blue Sunset panorama
// - Saturn inclined elliptical champagne ring glow + gentle icy dust shimmer
// - Full `prefers-reduced-motion: reduce` reactivity (img.onload + setState + resize)
// - Single unified rAF driving both canvas + optional HUD breath callback (zero allocs)
// ============================================================================

import { getPlanetImageUrl } from './celestial.js?v=13.3';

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

export function createMeditationStage(canvas, { onFrame } = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

  const imgCache = new Map();
  let rafId = null;
  let startTs = performance.now();

  let w = Math.max(320, window.innerWidth);
  let h = Math.max(400, window.innerHeight);
  let dpr = Math.min(2, window.devicePixelRatio || 1);

  // Live mutable stage parameters (zero per-frame object allocations!)
  let astreId = 'mars';
  let stepIdx = 0;
  let vueMode = 'commandes'; // 'commandes' | 'phrase' | 'image'
  let playing = true;
  let breathProgress = 0.5;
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

  const motes = Array.from({ length: 30 }, (_, i) => ({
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

  const resize = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = Math.max(280, window.innerWidth);
    h = Math.max(240, window.innerHeight);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
        smoothSpecial = 0.0; // Instant clean reset -> ZERO ghosting across planets!
        lastAstreId = astreId;
        getImg(getPlanetImageUrl(astreId));
      }
      changed = true;
    }
    if (next.stepIdx !== undefined && next.stepIdx !== stepIdx) {
      stepIdx = next.stepIdx;
      changed = true;
    }
    if (next.vueMode !== undefined && next.vueMode !== vueMode) {
      vueMode = next.vueMode;
      changed = true;
    }
    if (next.playing !== undefined) playing = next.playing;
    if (next.breathProgress !== undefined) breathProgress = next.breathProgress;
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
    if (reducedMotion && changed) {
      renderFrame(performance.now());
    }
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
    // 'commandes': mathematically centered in BOTH X and Y inside the measured `.med-v11-sky` free space!
    const left = hasSkyRect && skyRight > skyLeft + 40 ? skyLeft : 0;
    const right = hasSkyRect && skyRight > skyLeft + 40 ? skyRight : w;
    const top = hasSkyRect ? skyTop : h * 0.16;
    const bot = hasSkyRect ? skyBottom : h * 0.50;
    const skyW = Math.max(120, right - left);
    const skyH = Math.max(100, bot - top);
    // Reserve 30px at bottom of sky for the quiet breath chip so planet NEVER touches top bar or chip!
    const usableH = Math.max(80, skyH - 32);
    const targetCx = (left + right) * 0.5;
    const targetCy = top + usableH * 0.5 + 2;
    const maxBySky = usableH * (isSaturn ? 1.10 : 0.86);
    const maxByW = skyW * (isSaturn ? 0.90 : 0.78);
    const targetDia = Math.max(92, Math.min(maxBySky, maxByW, isSaturn ? 340 : 270));
    return { cx: targetCx, cy: targetCy, dia: targetDia };
  }

  // Soft-edge offscreen cache for Pluto backlit haze (eliminates any hard circular clip boundary!)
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
    // Allow host controller to supply continuous breath wave & update HUD line in the SAME rAF!
    if (onFrame) {
      const nextBreath = onFrame(nowTs);
      if (typeof nextBreath === 'number') breathProgress = nextBreath;
    }

    const t = reducedMotion ? 0 : (nowTs - startTs) * 0.001;
    const pal = PLANET_PALETTES[astreId] || PLANET_PALETTES.mars;
    const isPortrait = w < 640;
    const isMarsSunset = astreId === 'mars' && stepIdx === 3;
    const isPlutoHaze = astreId === 'pluton' && stepIdx === 3;
    const isPlutoCharon = astreId === 'pluton' && stepIdx === 4;
    const isEarthAurora = astreId === 'terre' && stepIdx === 2;
    const isMoonEarthrise = astreId === 'lune' && stepIdx === 3;
    const isJupiterMoons = astreId === 'jupiter' && stepIdx === 3;
    const isMercuryDawn = astreId === 'mercure' && (stepIdx === 1 || stepIdx === 2);
    const isVenusDual = astreId === 'venus' && (stepIdx === 0 || stepIdx === 1);
    const isNeptuneDeep = astreId === 'neptune' && (stepIdx === 2 || stepIdx === 3);

    const { cx: targetCx, cy: targetCy, dia: targetDia } = computeTargets();
    const targetSpecial = (isMarsSunset || isPlutoHaze) ? 1.0 : 0.0;
    const lerp = reducedMotion ? 1.0 : 0.12;
    smoothCx += (targetCx - smoothCx) * lerp;
    smoothCy += (targetCy - smoothCy) * lerp;
    smoothDia += (targetDia - smoothDia) * lerp;
    smoothSpecial += (targetSpecial - smoothSpecial) * (reducedMotion ? 1.0 : 0.12);

    const cx = smoothCx;
    const cy = smoothCy;
    const breath = breathProgress;

    // 1. Deep observatory obsidian backdrop
    const bgGrad = ctx.createRadialGradient(cx, cy, 12, cx, h * 0.5, Math.max(w, h) * 0.88);
    const [rB, gB, bB] = pal.nebulaB;
    bgGrad.addColorStop(0, `rgb(${Math.round(rB * 0.42)}, ${Math.round(gB * 0.44)}, ${Math.round(bB * 0.54)})`);
    bgGrad.addColorStop(0.52, '#040712');
    bgGrad.addColorStop(1, '#020308');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Subtle tilted Milky Way nebula ribbon
    ctx.save();
    ctx.translate(cx, h * 0.44);
    ctx.rotate(-0.34);
    const mwGrad = ctx.createLinearGradient(0, -h * 0.34, 0, h * 0.34);
    const [rA, gA, bA] = (isMarsSunset || isPlutoHaze) ? [92, 168, 245] : pal.nebulaA;
    mwGrad.addColorStop(0, 'rgba(0,0,0,0)');
    mwGrad.addColorStop(0.32, `rgba(${rA},${gA},${bA},0.05)`);
    mwGrad.addColorStop(0.5, `rgba(${Math.round((rA + 180) * 0.5)},${Math.round((gA + 200) * 0.5)},${Math.round((bA + 240) * 0.5)},0.08)`);
    mwGrad.addColorStop(0.68, `rgba(${rA},${gA},${bA},0.04)`);
    mwGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mwGrad;
    ctx.fillRect(-Math.max(w, h), -h * 0.34, Math.max(w, h) * 2, h * 0.68);
    ctx.restore();

    // 3. Multi-depth twinkling starfield
    for (const s of stars) {
      const sx = ((s.x + t * 0.0005 * s.depth) % 1) * w;
      const sy = s.y * h;
      const tw = reducedMotion ? 0.55 : 0.22 + 0.58 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      ctx.globalAlpha = tw * (isMarsSunset ? (1 - smoothSpecial * 0.5) : 1);
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3B. Subtle floating dome stardust motes (drawn BEFORE planets & Pluto eclipse so motes NEVER shine through dark planetary disks!)
    for (const m of motes) {
      const mx = (((m.x + t * m.vx) % 1) + 1) % 1 * w;
      const my = (((m.y + t * m.vy) % 1) + 1) % 1 * h;
      const ma = reducedMotion ? 0.12 : 0.07 + 0.14 * (0.5 + 0.5 * Math.sin(t * 0.85 + m.phase));
      ctx.fillStyle = `rgba(245, 224, 178, ${(ma * (isMarsSunset ? (1 - smoothSpecial * 0.65) : 1)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    let skipStandardOrb = false;

    // 4A. Mars Step 4: Sky-aligned Martian Valley Blue Sunset Panorama (sun always framed cleanly in visible sky!)
    if (isMarsSunset && smoothSpecial > 0.02) {
      const valleyImg = getImg(MARS_VALLEY_URL);
      if (valleyImg && valleyImg.complete && valleyImg.naturalWidth) {
        const iw = valleyImg.naturalWidth;
        const ih = valleyImg.naturalHeight;
        const zoom = 1.05 + (reducedMotion ? 0 : breath * 0.015);
        const scale = Math.max(w / iw, h / ih) * zoom;
        const dw = iw * scale;
        const dh = ih * scale;
        // In the source photo, the blue setting Sun sits precisely at y = 50% of image height.
        // Align that sun horizon cleanly to `sunAnchorY` so it NEVER hides behind the reading card!
        const sunAnchorY = vueMode === 'commandes' ? (cy + smoothDia * 0.14) : vueMode === 'phrase' ? h * 0.44 : h * 0.50;
        const driftX = reducedMotion ? 0 : Math.sin(t * 0.08) * 12;
        const dx = (w - dw) * 0.5 + driftX;
        const dy = Math.min(0, Math.max(h - dh, sunAnchorY - dh * 0.50));
        const actualSunY = dy + dh * 0.50;

        ctx.save();
        ctx.globalAlpha = smoothSpecial * 0.96;
        ctx.drawImage(valleyImg, dx, dy, dw, dh);
        ctx.restore();

        // Living sapphire-blue Rayleigh scattering halo locked mathematically to actualSunY!
        const haloR = Math.max(w, h) * (0.28 + breath * 0.05);
        const blueGlow = ctx.createRadialGradient(cx + driftX * 0.5, actualSunY, 4, cx + driftX * 0.5, actualSunY, haloR);
        blueGlow.addColorStop(0, `rgba(220, 244, 255, ${(0.34 * smoothSpecial).toFixed(3)})`);
        blueGlow.addColorStop(0.24, `rgba(116, 194, 255, ${(0.22 * smoothSpecial).toFixed(3)})`);
        blueGlow.addColorStop(0.62, `rgba(42, 92, 165, ${(0.10 * smoothSpecial).toFixed(3)})`);
        blueGlow.addColorStop(1, 'rgba(4, 8, 20, 0)');
        ctx.fillStyle = blueGlow;
        ctx.fillRect(0, 0, w, h);

        skipStandardOrb = smoothSpecial > 0.92;
      }
    }

    // 4B. Pluton Step 4: Portrait-safe Backlit Blue Haze IMAX (100% of blue ring ALWAYS fits inside 390px!)
    if (isPlutoHaze && smoothSpecial > 0.02) {
      const hazeImg = getImg(PLUTO_HAZE_URL);
      if (hazeImg && hazeImg.complete && hazeImg.naturalWidth) {
        const iw = hazeImg.naturalWidth;
        const ih = hazeImg.naturalHeight;
        // In pluto_backlit_haze.jpg, Pluto's backlit blue haze ring has diameter ≈ 54% of ih, centered at (50%, 50%).
        // Size the image so the full blue ring fits comfortably inside BOTH viewport width AND available sky height!
        const targetRingDia =
          vueMode === 'commandes'
            ? Math.min(smoothDia * 1.18, w * 0.78)
            : Math.min(w * (isPortrait ? 0.74 : 0.44), h * (isPortrait ? 0.42 : 0.54));
        const imgScale = (targetRingDia / (ih * 0.54)) * (1.0 + (reducedMotion ? 0 : (breath - 0.5) * 0.03));
        const dw = iw * imgScale;
        const dh = ih * imgScale;
        const driftX = reducedMotion ? 0 : Math.sin(t * 0.07) * 5;
        const dx = cx - dw * 0.5 + driftX;
        const dy = cy - dh * 0.5;

        // First occult stars & motes strictly behind Pluto's dark eclipse disk while keeping the surrounding starfield 100% alive!
        const trueRingR = targetRingDia * 0.5;
        ctx.save();
        ctx.globalAlpha = smoothSpecial;
        ctx.fillStyle = '#020308';
        ctx.beginPath();
        ctx.arc(cx + driftX, cy, trueRingR * 0.90, 0, Math.PI * 2);
        ctx.fill();

        // Screen-blend softly radial-feathered backlit haze (ZERO hard circle edge, seamless infinite starfield transition!)
        const softPluto = getPlutoSoftSprite(hazeImg);
        if (softPluto) {
          const softDia = dh; // square cropped to ih x ih, scaled to dh x dh
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.drawImage(softPluto, cx - softDia * 0.5 + driftX, cy - softDia * 0.5, softDia, softDia);
          ctx.restore();
        }
        ctx.restore();

        // Pulsing Rayleigh ice-blue halo mathematically locked to the TRUE rendered ring center (cx+driftX, cy) & radius!
        const glow = ctx.createRadialGradient(cx + driftX, cy, trueRingR * 0.78, cx + driftX, cy, trueRingR * 1.56);
        glow.addColorStop(0, 'rgba(0,0,0,0)');
        glow.addColorStop(0.46, `rgba(128, 210, 255, ${((0.18 + breath * 0.14) * smoothSpecial).toFixed(3)})`);
        glow.addColorStop(0.76, `rgba(68, 142, 232, ${(0.07 * smoothSpecial).toFixed(3)})`);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx + driftX, cy, trueRingR * 1.60, 0, Math.PI * 2);
        ctx.fill();

        skipStandardOrb = smoothSpecial > 0.72;
      }
    }

    // 5. Standard Monumental Living Celestial Orb (cleanly fades to 0 during Mars Valley / Pluto IMAX with zero lingering ghost!)
    const orbAlpha = (isMarsSunset || isPlutoHaze) ? Math.max(0, 1 - smoothSpecial * 2.8) : 1.0;
    if (!skipStandardOrb && orbAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = orbAlpha;

      const isSaturn = astreId === 'saturne';
      const isSun = astreId === 'soleil';
      const floatY = reducedMotion ? 0 : Math.sin(t * 0.55) * 4.5;
      const breathScale = 1.0 + (reducedMotion ? 0 : (breath - 0.5) * 0.044);
      const drawDia = smoothDia * breathScale;
      const oy = cy + floatY;

      // Volumetric planetary atmospheric aura synced continuously to breath
      const [hr, hg, hb] = pal.halo;
      const outerR = drawDia * (isSun ? 1.08 : isSaturn ? 0.72 : 0.92) * (0.94 + breath * 0.14);
      const aura = ctx.createRadialGradient(cx, oy, drawDia * 0.14, cx, oy, outerR);
      aura.addColorStop(0, `rgba(${hr},${hg},${hb},${(isSun ? 0.34 : 0.22 + breath * 0.08).toFixed(3)})`);
      aura.addColorStop(0.48, `rgba(${hr},${hg},${hb},${(isSun ? 0.14 : 0.075 + breath * 0.035).toFixed(3)})`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, oy, outerR, 0, Math.PI * 2);
      ctx.fill();

      // Breathing geometric halo:
      // - For Saturn: inclined elliptical champagne halo matching the exact ring tilt (NEVER slices across the rings!)
      // - For round worlds: delicate outer atmospheric light ring
      if (isSaturn) {
        ctx.save();
        ctx.translate(cx, oy);
        ctx.rotate(-0.255); // Exact -14.6° tilt matching saturne.png ring plane!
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

      // Earth Step 3: Gentle undulating emerald-cyan magnetosphere Aurora arcs
      if (isEarthAurora) {
        for (let k = 0; k < 3; k++) {
          const ar = drawDia * (0.56 + k * 0.06) * (0.98 + breath * 0.045);
          const aStart = -Math.PI * 0.82 + Math.sin(t * 0.5 + k) * 0.09;
          const aEnd = -Math.PI * 0.18 + Math.cos(t * 0.4 + k) * 0.09;
          ctx.strokeStyle = k === 1
            ? `rgba(110, 240, 200, ${(0.22 + breath * 0.16).toFixed(3)})`
            : `rgba(116, 188, 255, ${(0.14 + breath * 0.10).toFixed(3)})`;
          ctx.lineWidth = 2.3 - k * 0.5;
          ctx.beginPath();
          ctx.arc(cx, oy, ar, aStart, aEnd);
          ctx.stroke();
        }
      }

      // Moon Step 4: Distant luminous blue Earthrise
      if (isMoonEarthrise) {
        const earthImg = getImg(getPlanetImageUrl('terre'));
        const er = Math.max(16, drawDia * 0.13);
        const ex = cx + drawDia * 0.46;
        const ey = oy - drawDia * 0.30 + (reducedMotion ? 0 : Math.sin(t * 0.4) * 3);
        const eg = ctx.createRadialGradient(ex, ey, 2, ex, ey, er * 2.2);
        eg.addColorStop(0, 'rgba(110, 190, 255, 0.38)');
        eg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.arc(ex, ey, er * 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (earthImg && earthImg.complete && earthImg.naturalWidth) {
          ctx.drawImage(earthImg, ex - er, ey - er, er * 2, er * 2);
        }
      }

      // Pluton Step 5: Companion moon Charon softly visible beside Pluton
      if (isPlutoCharon) {
        const moonImg = getImg(getPlanetImageUrl('lune'));
        const cr = Math.max(18, drawDia * 0.16);
        const chx = cx + drawDia * 0.50;
        const chy = oy - drawDia * 0.12 + (reducedMotion ? 0 : Math.cos(t * 0.45) * 3.5);
        if (moonImg && moonImg.complete && moonImg.naturalWidth) {
          ctx.save();
          ctx.globalAlpha = orbAlpha * 0.88;
          ctx.drawImage(moonImg, chx - cr, chy - cr, cr * 2, cr * 2);
          ctx.restore();
        }
      }

      // Draw crisp HD photorealistic planet sprite (screen-blend the Sun so any dark corona edges melt radiantly into the golden aura!)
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

      // Saturn: Delicate shimmering icy dust particles gliding calmly along the inclined ring plane (with realistic back-of-globe occlusion!)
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

      // Mercury Step 2/3: Delicate silver-amber dawn terminator crescent shimmer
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

      // Neptune Step 3/4: Deep abyssal sapphire diamond-clarity halo shimmers
      if (isNeptuneDeep) {
        for (let k = 0; k < 2; k++) {
          const nr = drawDia * (0.58 + k * 0.07) * (0.97 + breath * 0.05);
          ctx.strokeStyle = `rgba(110, 182, 255, ${(0.20 - k * 0.06 + breath * 0.12).toFixed(3)})`;
          ctx.lineWidth = 1.8 - k * 0.5;
          ctx.beginPath();
          ctx.arc(cx, oy, nr, Math.PI * 0.12 + Math.sin(t * 0.35 + k) * 0.15, Math.PI * 0.88 + Math.cos(t * 0.35 + k) * 0.15);
          ctx.stroke();
        }
      }

      // Jupiter Step 4: Four Galilean moons gliding calmly in resonance
      if (isJupiterMoons) {
        const moons = [
          { r: drawDia * 0.62, spd: 0.36, ph: 0.4, sz: 3.0, col: '#ffe18c' },
          { r: drawDia * 0.72, spd: 0.25, ph: 2.1, sz: 2.6, col: '#d8ecff' },
          { r: drawDia * 0.84, spd: 0.17, ph: 4.0, sz: 3.3, col: '#e8d8c4' },
          { r: drawDia * 0.96, spd: 0.11, ph: 5.5, sz: 2.4, col: '#b8c4d8' }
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

    // 7. Delicate cinematic bottom velvet scrim (preserves Mars blue sunset glow while guaranteeing WCAG AA text legibility!)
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
      window.removeEventListener('resize', resize);
      window.removeEventListener('orientationchange', onOrient);
      window.visualViewport?.removeEventListener('resize', resize);
    }
  };
}
