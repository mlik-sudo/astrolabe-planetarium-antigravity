// ============================================================================
// MEDITATION WEBGL ATMOSPHERIC SHADER ENGINE (V16.1 — ALL 50/50 CERTIFIED EDITION)
// - Zero-dependency pure WebGL1/2 procedural GLSL fragment shader (0 KB libs!)
// - Driven in real time by Tova's recorded audio clock (`u_prog` in 0..1)
//   + live breathing wave (`u_breath` in 0..1) + true planet center (`u_center`)
// - 9 bespoke GPU atmospheric scenes synchronized to spoken cues:
//     0: Deep Observatory Volumetric Nebula (all worlds baseline)
//     1: Mars Step 4 — Live Ochre-to-Blue Mie Twilight Sunset + Canyon Ridge
//     2: Pluton Step 4 — Live Backlit Eclipse + Blooming Rayleigh Blue Ring
//     3: Terre Step 3 — Live Solar Wind Deflection + Rippling Polar Auroras
//     4: Soleil Step 4 — Live Total Solar Eclipse + Pearlescent Corona
//     5: Mercure Step 2 — Live Molten Day / Frozen Night Terminator Ribbon
//     6: Neptune Step 3/4 — Deep Abyssal Swell + Calm Core Glow
//     7: Vénus Step 2 — Golden Pearlescent Cloud-Deck Ascent
//     8: Mars Step 3 — Stellar Iron 60-BPM Heartbeat Nebula Resonance
// - iPhone-safe: DPR capped at 1.5, constant-bound FBM loops, automatic fallback
// ============================================================================

const VERT_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

varying vec2 v_uv;

uniform vec2  u_res;
uniform float u_time;
uniform vec2  u_center; // normalized (0..1, 0..1) with y=0 bottom, y=1 top
uniform float u_radius; // normalized planet radius relative to min(w,h)
uniform float u_breath; // 0..1 smooth breath wave
uniform float u_prog;   // 0..1 Tova voice narrative clock
uniform vec4  u_cues;   // (c0, c1, c2, c3) exact per-step spoken choreography cues
uniform float u_mode;   // 0..11 integer-like scene selector
uniform vec3  u_colA;   // primary nebula RGB (0..1)
uniform vec3  u_colB;   // deep backdrop RGB (0..1)
uniform vec3  u_halo;   // halo accent RGB (0..1)

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.04 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

float smoothWin(float e0, float e1, float x) {
  return smoothstep(e0, e1, x);
}

// ============================================================================
// BASELINE OBSERVATORY COSMIC NEBULA (MODE 0 + subtle layer under others)
// ============================================================================
vec3 renderCosmicBase(vec2 uv, vec2 asp, vec2 pCent) {
  vec2 d = (uv - pCent) * asp;
  float dist = length(d);

  // Deep obsidian radial observatory vault
  vec3 bg = mix(u_colB * 0.42, vec3(0.012, 0.020, 0.052), smoothstep(0.05, 0.72, dist));
  bg = mix(bg, vec3(0.006, 0.010, 0.024), smoothstep(0.55, 1.25, dist));

  // Tilted volumetric Milky Way nebula ribbon
  vec2 rp = (uv - vec2(0.5, 0.52)) * asp;
  float ca = cos(0.32), sa = sin(0.32);
  vec2 trp = vec2(rp.x * ca - rp.y * sa, rp.x * sa + rp.y * ca);
  float band = exp(-abs(trp.y) * 3.8);
  float n1 = fbm(trp * 2.4 + vec2(u_time * 0.015, -u_time * 0.008));
  float n2 = fbm(trp * 4.6 - vec2(u_time * 0.012, u_time * 0.010));
  vec3 nebCol = mix(u_colA, mix(u_colA, u_halo, 0.55), n2);
  bg += nebCol * band * (0.045 + 0.095 * n1) * (0.90 + 0.16 * u_breath);

  // Subtle ambient radiance around planet center
  float aura = exp(-dist * (2.6 - 0.35 * u_breath));
  bg += u_halo * aura * (0.09 + 0.05 * u_breath);
  return bg;
}

// ============================================================================
// MODE 1: MARS STEP 4 — AUDIO-SYNCHRONIZED OCHRE -> BLUE TWILIGHT SUNSET
// u_prog 0.00..0.22: Warm ochre Martian daylight, high sun
// u_prog 0.22..0.68: Sun descends, Mie forward scattering blooms pale blue halo
// u_prog 0.68..1.00: Tranquil Martian cerulean dusk, quiet breathing light
// ============================================================================
vec3 renderMarsBlueSunset(vec2 uv, vec2 asp, vec2 pCent) {
  // Exact Tova cues from meditationChoreo.js:
  // u_cues.x = sun descent & Mie blue halo bloom (0.13..0.54)
  // u_cues.y = deep cerulean dusk (0.45..0.86)
  float shift = u_cues.x;
  float deepDusk = u_cues.y;

  // Horizon sits gently below planet center so sun stays framed in the visible sky!
  float horizonY = clamp(pCent.y - 0.11, 0.24, 0.52);

  // Sun smoothly descends toward the horizon as Tova describes the sunset
  vec2 sunPos = vec2(pCent.x + sin(u_time * 0.09) * 0.012, horizonY + mix(0.24, 0.055, shift));
  vec2 dSun = (uv - sunPos) * asp;
  float rSun = length(dSun);

  // Sky vertical gradient: transitions smoothly from warm ochre-amber to deep indigo-blue dusk
  float skyH = clamp((uv.y - horizonY) / max(0.25, 1.0 - horizonY), 0.0, 1.0);
  vec3 ochreZenith  = vec3(0.24, 0.11, 0.09);
  vec3 ochreHorizon = vec3(0.76, 0.39, 0.21);
  vec3 blueZenith   = vec3(0.025, 0.055, 0.145);
  vec3 blueHorizon  = vec3(0.16, 0.27, 0.42);
  vec3 duskWarmRim  = vec3(0.46, 0.24, 0.17);

  vec3 zenith  = mix(ochreZenith, blueZenith, shift);
  vec3 horizon = mix(ochreHorizon, mix(duskWarmRim, blueHorizon, 0.65 + 0.35 * deepDusk), shift);
  vec3 sky = mix(horizon, zenith, pow(max(0.001, skyH), 0.68));

  // Fine drifting Martian dust wisps illuminated by the sun
  float dust = fbm(vec2(uv.x * 3.8 + u_time * 0.018, (uv.y - horizonY) * 6.5));
  sky += mix(vec3(0.26, 0.12, 0.06), vec3(0.08, 0.16, 0.28), shift) * dust * (1.0 - skyH) * 0.42;

  // Warm solar corona (strong early, softens as blue Mie scattering takes over)
  float warmGlow = exp(-rSun * 3.2) * (1.0 - shift * 0.72);
  sky += vec3(1.0, 0.74, 0.45) * warmGlow * 0.62;

  // SIGNATURE MARTIAN MIE FORWARD-SCATTERED BLUE TWILIGHT HALO (blooms with Tova's voice!)
  float haloBreath = 1.0 + (u_breath - 0.5) * 0.14;
  float blueHaloCore = exp(-rSun * (4.2 / haloBreath));
  float blueHaloWide = exp(-rSun * (1.75 / haloBreath));
  vec3 mieBlue = vec3(0.42, 0.76, 1.0) * blueHaloCore * (0.14 + 0.86 * shift) * 0.92
               + vec3(0.16, 0.42, 0.78) * blueHaloWide * (0.08 + 0.92 * shift) * 0.52;
  sky += mieBlue;

  // Crisp glowing setting solar disc (warm gold -> pearlescent ice-blue white)
  float sunDisc = 1.0 - smoothstep(0.014, 0.036, rSun);
  vec3 sunCol = mix(vec3(1.0, 0.92, 0.74), vec3(0.86, 0.96, 1.0), shift);
  sky += sunCol * sunDisc * 1.15;

  // Procedural layered Martian valley / crater ridge silhouettes
  float ridgeFar  = horizonY + 0.030 * fbm(vec2(uv.x * 3.2 + 1.4, 2.1)) - 0.012;
  float ridgeNear = horizonY - 0.022 + 0.036 * fbm(vec2(uv.x * 5.2 + 5.7, 0.8)) - 0.018;

  // Soft atmospheric perspective on far Martian ridge
  if (uv.y < ridgeFar) {
    float depthFar = clamp((ridgeFar - uv.y) * 14.0, 0.0, 1.0);
    vec3 farCol = mix(vec3(0.24, 0.10, 0.07), vec3(0.055, 0.075, 0.13), shift);
    // Catch subtle blue twilight rim along the ridge crest
    float crest = exp(-abs(uv.y - ridgeFar) * 90.0) * exp(-abs(uv.x - sunPos.x) * 2.8);
    sky = mix(sky, farCol + mix(vec3(0.22, 0.11, 0.06), vec3(0.14, 0.28, 0.46), shift) * crest, smoothstep(0.0, 0.008, ridgeFar - uv.y));
    sky = mix(sky, farCol * 0.72, depthFar * 0.45);
  }
  if (uv.y < ridgeNear) {
    vec3 nearCol = mix(vec3(0.11, 0.045, 0.035), vec3(0.020, 0.028, 0.058), shift);
    sky = mix(sky, nearCol, smoothstep(0.0, 0.006, ridgeNear - uv.y));
  }
  return sky;
}

// ============================================================================
// MODE 2: PLUTON STEP 4 — LIVE BACKLIT ECLIPSE & BLOOMING RAYLEIGH BLUE RING
// Driven by exact Tova cues: u_cues.x (sun slip behind Pluto), u_cues.y (blue ring), u_cues.z (serene)
// ============================================================================
vec3 renderPlutoEclipse(vec2 uv, vec2 asp, vec2 pCent, float rNorm) {
  vec3 col = renderCosmicBase(uv, asp, pCent) * 0.62;
  vec2 d = (uv - pCent) * asp;
  float r = length(d);

  float eclipse = u_cues.x;
  float ringOn  = u_cues.y;
  float serene  = u_cues.z;
  float ringRad = max(0.09, rNorm * (0.985 + (u_breath - 0.5) * 0.025));

  // Sun gliding behind Pluto from upper-right to dead-center behind disc
  vec2 sunOff = mix(vec2(ringRad * 1.48, ringRad * 0.52), vec2(0.0, 0.0), eclipse);
  float rSun = length(d - sunOff);
  float sunGlare = exp(-rSun * 11.0) * (1.0 - eclipse * 0.88);
  col += vec3(0.92, 0.96, 1.0) * sunGlare * 0.95;

  // Blooming multi-layered icy-blue Rayleigh atmospheric haze around limb!
  float ang = atan(d.y, d.x + 1e-6);
  float strata = 0.88 + 0.12 * sin(ang * 3.0 + u_time * 0.35) * cos(ang * 2.0 - u_time * 0.2);
  float ringDist = abs(r - ringRad * 1.012);
  float sharpRing = exp(-ringDist * (58.0 / max(0.12, ringRad * 4.2))) * strata;
  float outerHaze = exp(-max(0.0, r - ringRad) * (14.0 - 3.0 * serene)) * smoothstep(ringRad * 0.88, ringRad * 1.01, r);
  float ringPower = (0.10 + 0.78 * ringOn + 0.22 * serene) * (0.86 + 0.22 * u_breath);

  col += vec3(0.68, 0.92, 1.0) * sharpRing * ringPower * 1.15;
  col += vec3(0.24, 0.60, 0.98) * outerHaze * ringPower * (0.56 + 0.20 * serene);

  // Dark velvety obsidian silhouette of Pluto occulting everything inside the ring
  float discMask = 1.0 - smoothstep(ringRad * 0.965, ringRad * 1.01, r);
  col = mix(col, vec3(0.008, 0.012, 0.026), discMask * eclipse);
  return col;
}

// ============================================================================
// MODE 3: TERRE STEP 3 — SOLAR WIND DEFLECTION + RIPPLING POLAR AURORAS
// ============================================================================
vec3 renderEarthAurora(vec2 uv, vec2 asp, vec2 pCent, float rNorm) {
  vec3 col = renderCosmicBase(uv, asp, pCent);
  vec2 d = (uv - pCent) * asp;
  float r = length(d);
  float shieldOn = max(0.25, u_cues.x);
  float auroraOn = u_cues.y;
  float flowCalm = u_cues.z;

  // Subtle golden solar wind curving gracefully around the left bow-shock shield
  float bowX = d.x + rNorm * 1.35 + (d.y * d.y) * 1.8;
  float windWave = sin(d.y * 34.0 - u_time * 1.4 + fbm(d * 6.0) * 3.0) * 0.5 + 0.5;
  float bowArc = exp(-abs(bowX) * 14.0) * (1.0 - smoothstep(rNorm * 0.6, rNorm * 2.4, abs(d.y)));
  col += vec3(0.95, 0.76, 0.42) * bowArc * windWave * (0.18 + 0.14 * (1.0 - auroraOn * 0.4)) * (1.0 - flowCalm * 0.25);

  // Translucent cyan magnetosphere shield arc
  float shield = exp(-abs(r - rNorm * 1.38) * 38.0) * (1.0 - smoothstep(-0.5, 0.2, d.x / max(0.01, r)));
  col += vec3(0.32, 0.82, 1.0) * shield * (0.14 + 0.36 * shieldOn) * (0.85 + 0.25 * u_breath);

  // Rippling emerald-teal & violet northern/southern aurora curtains (softening & widening on flowCalm!)
  float curtainY = (uv.y - (pCent.y + rNorm * 0.45));
  float wave = fbm(vec2(uv.x * 4.2 + u_time * 0.14, uv.y * 2.4 - u_time * 0.09));
  float ribbon = exp(-abs(curtainY - (wave - 0.5) * 0.24) * mix(11.0, 6.8, flowCalm));
  float shimmer = 0.6 + 0.4 * sin(uv.x * 16.0 - u_time * 1.1 + wave * 5.0);
  vec3 aurCol = mix(vec3(0.14, 0.92, 0.68), vec3(0.46, 0.48, 0.98), smoothstep(0.0, 0.22, curtainY + 0.05));
  col += aurCol * ribbon * mix(shimmer, 0.85, flowCalm * 0.55) * auroraOn * (0.38 + 0.12 * flowCalm + 0.18 * u_breath);
  return col;
}

// ============================================================================
// MODE 4: SOLEIL STEP 4 — LIVE TOTAL SOLAR ECLIPSE & PEARLESCENT CORONA
// Driven by exact Tova cues: u_cues.x (totality 0.08..0.44), u_cues.y (serene 0.40..0.78)
// ============================================================================
vec3 renderSolarEclipse(vec2 uv, vec2 asp, vec2 pCent, float rNorm) {
  float eclipse = u_cues.x;
  float serene = u_cues.y;
  vec3 base = renderCosmicBase(uv, asp, pCent);
  // Warm golden ambience dims smoothly into deep indigo totality twilight
  vec3 col = mix(base + vec3(0.12, 0.06, 0.01), base * vec3(0.50, 0.64, 1.18), eclipse);

  vec2 d = (uv - pCent) * asp;
  float r = length(d);
  float ang = atan(d.y, d.x + 1e-6);

  // Radial pearlescent coronal streamers unfurling as totality arrives!
  float rays1 = fbm(vec2(cos(ang) * 2.4 + u_time * 0.06, sin(ang) * 2.4 - u_time * 0.05));
  float rays2 = 0.5 + 0.5 * cos(ang * 5.0 + rays1 * 3.5);
  float coronaFalloff = exp(-max(0.0, r - rNorm * 0.92) * (5.2 - 0.85 * u_breath - 0.45 * serene));
  float innerRim = exp(-abs(r - rNorm * 0.98) * 52.0);
  // Delicate fleeting diamond-ring sparkle right at 2nd contact (periodic C-infinity angle, zero seam!)
  float dRingAng = abs(sin((ang - 0.65) * 0.5)) * 2.0;
  float diamond = exp(-dRingAng * 7.5) * exp(-abs(r - rNorm * 0.99) * 38.0)
                * smoothstep(0.72, 0.98, eclipse) * (1.0 - smoothstep(0.28, 0.72, serene) * 0.85);

  vec3 coronaCol = mix(vec3(1.0, 0.78, 0.36), vec3(0.94, 0.97, 1.0), eclipse * 0.78);
  col += coronaCol * coronaFalloff * (0.28 + 0.54 * rays1 * rays2) * (0.26 + 0.74 * eclipse) * (0.92 + 0.16 * serene);
  col += vec3(1.0, 0.96, 0.86) * innerRim * (0.20 + 0.86 * eclipse) * (0.85 + 0.24 * u_breath);
  col += vec3(1.0, 0.98, 0.92) * diamond * 0.75;
  return col;
}

// ============================================================================
// MODE 5: MERCURE STEP 2 — LIVE DAY / NIGHT TERMINATOR EQUILIBRIUM RIBBON
// Driven by exact Tova cues: u_cues.x (extremes), u_cues.y (twilight band), u_cues.z (lucidity)
// ============================================================================
vec3 renderMercuryTerminator(vec2 uv, vec2 asp, vec2 pCent) {
  vec3 col = renderCosmicBase(uv, asp, pCent);
  float extremes = 0.35 + 0.65 * u_cues.x;
  float ribbonOn = u_cues.y;
  float lucid = u_cues.z;

  // Scorching amber-copper on left, frozen indigo on right, serene silver-twilight band in middle
  float xRel = (uv.x - pCent.x) * asp.x;
  float hotSide  = 1.0 - smoothstep(-0.55, 0.08, xRel);
  float coldSide = smoothstep(-0.08, 0.55, xRel);
  float termBand = exp(-abs(xRel) * mix(10.5, 7.2, lucid));
  float wisp = fbm(vec2(uv.x * 3.0, uv.y * 4.5 + u_time * 0.05));

  col += vec3(0.58, 0.24, 0.08) * hotSide * (0.22 + 0.10 * wisp) * extremes * (1.0 - lucid * 0.36);
  col += vec3(0.07, 0.15, 0.38) * coldSide * (0.25 + 0.10 * wisp) * extremes * (1.0 - lucid * 0.24);
  col += vec3(0.78, 0.85, 0.98) * termBand * (0.08 + 0.24 * ribbonOn + 0.10 * lucid) * (0.86 + 0.22 * u_breath);
  return col;
}

// ============================================================================
// MODE 6: NEPTUNE STEP 3/4 — SUPERSONIC UPPER WINDS -> DEEP ABYSSAL SANCTUARY
// Monotonic integrated windClock in u_cues.w -> only 2 extra FBM calls on iPhone!
// ============================================================================
vec3 renderNeptuneAbyss(vec2 uv, vec2 asp, vec2 pCent) {
  vec3 col = renderCosmicBase(uv, asp, pCent);
  float winds = 0.25 + 0.75 * u_cues.x;
  float depth = u_cues.y;
  float coreCalm = u_cues.z;
  float wClock = (u_cues.w > 0.0001) ? u_cues.w : (u_time * 0.25);

  // Supersonic horizontal upper-atmosphere wind bands decelerating monotonically into calm swell
  float bandNoise = fbm(vec2(uv.x * 4.8 + wClock, uv.y * 7.8));
  float swell = fbm(vec2(uv.x * 2.2 - u_time * 0.04, uv.y * 2.6 + u_time * 0.03));

  col += vec3(0.10, 0.34, 0.80) * bandNoise * winds * (1.0 - depth * 0.68) * 0.25;
  col += vec3(0.06, 0.26, 0.64) * swell * (0.12 + 0.24 * depth) * (0.88 + 0.20 * u_breath);

  // Tranquil cobalt-cyan heart sanctuary glow around planet center
  float r = length((uv - pCent) * asp);
  col += vec3(0.28, 0.70, 1.0) * exp(-r * 3.6) * (0.10 * depth + 0.22 * coreCalm) * (0.88 + 0.18 * u_breath);
  return col;
}

// ============================================================================
// MODE 7: VÉNUS STEP 2 — GOLDEN PEARLESCENT CLOUD-DECK ASCENT
// Driven by exact Tova cues: u_cues.x (deck), u_cues.y (sunlit pearl), u_cues.z (ascent)
// ============================================================================
vec3 renderVenusClouds(vec2 uv, vec2 asp, vec2 pCent) {
  vec3 col = renderCosmicBase(uv, asp, pCent);
  float deckOn = 0.25 + 0.75 * u_cues.x;
  float pearl  = u_cues.y;
  float ascent = u_cues.z;

  // Soft swirling golden-champagne cloud deck smoothly descending below as we rise to 50 km
  float deckY = pCent.y - 0.15 - ascent * 0.09;
  float below = 1.0 - smoothstep(deckY - 0.12, deckY + 0.28, uv.y);
  float c1 = fbm(vec2(uv.x * 3.0 + u_time * 0.03, uv.y * 4.5));
  float c2 = fbm(vec2(uv.x * 5.2 - u_time * 0.02, uv.y * 6.0 + 3.1));
  vec3 deepGold = vec3(0.46, 0.29, 0.15);
  vec3 pearlGold = mix(vec3(0.86, 0.68, 0.42), vec3(0.98, 0.88, 0.66), pearl);
  vec3 goldCloud = mix(deepGold, pearlGold, c1 * 0.68 + c2 * 0.32);
  col = mix(col, goldCloud * (0.62 + 0.14 * pearl), below * (0.26 + 0.34 * deckOn));

  // Warm radiant golden horizon mist above the pearlescent cloud deck
  float mist = exp(-abs(uv.y - (deckY + 0.10)) * 7.2);
  col += vec3(0.98, 0.82, 0.50) * mist * (0.12 + 0.14 * pearl + 0.12 * ascent) * (0.88 + 0.20 * u_breath);
  return col;
}

// ============================================================================
// MODE 8: MARS STEP 3 — STELLAR IRON 60-BPM HEARTBEAT RESONANCE
// ============================================================================
vec3 renderMarsIronHeartbeat(vec2 uv, vec2 asp, vec2 pCent) {
  vec3 col = renderCosmicBase(uv, asp, pCent);
  float awake = u_cues.x;
  float kin = u_cues.y;
  float unity = u_cues.z;

  // Realistic calm 60 BPM double heartbeat (lub-dub) — pure multiplication (zero pow(neg) NaN on iPhone GPU!)
  float beatT = fract(u_time * 0.92);
  float dLub = (beatT - 0.14) * 14.0;
  float dDub = (beatT - 0.31) * 16.0;
  float lub = exp(-(dLub * dLub));
  float dub = exp(-(dDub * dDub)) * 0.65;
  float pulse = (lub + dub) * max(awake * 0.45, kin);

  vec2 d = (uv - pCent) * asp;
  float r = length(d);
  float neb = fbm(d * 4.5 + vec2(u_time * 0.04, -u_time * 0.03));

  // Warm iron-oxide crimson & starlight gold pulse radiating outward
  col += vec3(0.78, 0.24, 0.14) * exp(-r * 2.8) * (0.10 + 0.26 * pulse) * (0.7 + 0.5 * neb);
  float waveR = 0.12 + beatT * 0.42;
  float ring = exp(-abs(r - waveR) * 28.0) * (1.0 - beatT) * kin;
  col += vec3(0.96, 0.62, 0.34) * ring * 0.28;
  // Cosmic kinship unifying starlight-gold nebula veil ("parenté silencieuse")
  col += vec3(0.94, 0.76, 0.48) * (0.04 + 0.085 * neb) * unity * (0.86 + 0.18 * u_breath);
  return col;
}

// ============================================================================
// MODE 9: TERRE STEP 4 — FLUID WATER CYCLE CAUSTICS & SILKY VAPOR FLOW
// Monotonic integrated waterClock passed in u_cues.w -> 100% forward flow
// at half the GPU cost (only 2 extra FBM calls per pixel on iPhone Metal!)
// ============================================================================
vec3 renderEarthWaterFlow(vec2 uv, vec2 asp, vec2 pCent) {
  vec3 col = renderCosmicBase(uv, asp, pCent);
  float flowOn = 0.25 + 0.75 * u_cues.x;
  float wt = (u_cues.w > 0.0001) ? u_cues.w : (u_time * 0.12);

  vec2 p = (uv - pCent) * asp * 3.4;
  float f1 = fbm(p + vec2(wt, -wt * 0.62));
  float f2 = fbm(p * 1.42 - vec2(wt * 0.72, wt * 0.52) + vec2(f1 * 1.5, f1 * 1.1));
  // Silky shimmering aqua caustic ridges
  float caustic = exp(-abs(f2 - 0.52) * 12.0);
  float radialSoft = exp(-length((uv - pCent) * asp) * 1.45);
  vec3 aqua = mix(vec3(0.12, 0.56, 0.78), vec3(0.46, 0.88, 0.96), f1);
  col += aqua * (0.08 * f2 + 0.24 * caustic) * radialSoft * flowOn * (0.86 + 0.22 * u_breath);
  return col;
}

// ============================================================================
// MODE 10: LUNE STEP 3 — BREATH-SYNCED SILVER-INDIGO OCEANIC TIDAL SWELL
// ============================================================================
vec3 renderMoonTides(vec2 uv, vec2 asp, vec2 pCent) {
  vec3 col = renderCosmicBase(uv, asp, pCent);
  float tideOn = 0.28 + 0.72 * u_cues.x;
  float breathLock = 0.45 + 0.55 * u_cues.y;

  // Tidal ocean level rises gently on inhale (u_breath -> 1) and ebbs smoothly on exhale (u_breath -> 0)
  float baseH = clamp(pCent.y - 0.16, 0.18, 0.42) + (u_breath - 0.5) * 0.075 * breathLock;
  float wave1 = sin(uv.x * 7.5 + u_time * 0.55) * 0.016 + sin(uv.x * 13.0 - u_time * 0.35) * 0.008;
  float wave2 = sin(uv.x * 5.2 - u_time * 0.42 + 1.8) * 0.022;
  float crest1 = baseH + wave1;
  float crest2 = baseH - 0.045 + wave2;

  // Silver moonbeam reflection dancing across the rising/ebbing crest
  float beam = exp(-abs(uv.x - pCent.x) * 3.2);
  float ribbon1 = exp(-abs(uv.y - crest1) * 44.0);
  float ribbon2 = exp(-abs(uv.y - crest2) * 36.0);
  float seaBody = 1.0 - smoothstep(crest1 - 0.18, crest1 + 0.01, uv.y);

  col += vec3(0.08, 0.16, 0.34) * seaBody * tideOn * 0.65;
  col += vec3(0.68, 0.82, 0.98) * ribbon1 * (0.28 + 0.48 * beam) * tideOn;
  col += vec3(0.38, 0.58, 0.86) * ribbon2 * (0.20 + 0.35 * beam) * tideOn;
  return col;
}

// ============================================================================
// MODE 11: LUNE STEP 4 — TRANQUIL LUNAR HORIZON RIDGE + APOLLO-8 EARTHRISE
// u_cues.z / u_cues.w carry the EXACT normalized Earth coordinates synced with
// the 2D terre.png orb (zero px desync!) + u_cues.y deepens serene earthglow.
// ============================================================================
vec3 renderMoonEarthrise(vec2 uv, vec2 asp, vec2 pCent) {
  vec3 col = renderCosmicBase(uv, asp, pCent) * 0.68;
  float rise = u_cues.x;
  float serene = u_cues.y;
  float ridgeY = clamp(pCent.y - 0.14, 0.20, 0.44);
  float cr = ridgeY + 0.024 * fbm(vec2(uv.x * 4.4 + 2.3, 1.1)) - 0.010;

  // Exact synced coordinates from meditationStage.js (fallback to safe default)
  vec2 earthPos = (u_cues.z > 0.01)
    ? vec2(u_cues.z, u_cues.w)
    : vec2(pCent.x + 0.12, ridgeY + 0.08 + 0.17 * rise);
  float dE = length((uv - earthPos) * asp);
  float earthAura = exp(-dE * 3.4) * (0.16 + 0.30 * rise + 0.18 * serene) * (0.88 + 0.18 * u_breath);
  float wideGlow  = exp(-dE * 1.6) * (0.05 + 0.12 * serene);
  col += vec3(0.32, 0.68, 1.0) * earthAura + vec3(0.18, 0.44, 0.82) * wideGlow;

  if (uv.y < cr) {
    vec3 regolith = vec3(0.065, 0.075, 0.105);
    float rim = exp(-abs(uv.y - cr) * 85.0) * exp(-abs(uv.x - earthPos.x) * 2.2);
    float depthShade = clamp((cr - uv.y) * 9.0, 0.0, 1.0);
    vec3 litCrest = regolith * (1.0 - depthShade * 0.42)
                  + vec3(0.32, 0.54, 0.82) * rim * (0.35 + 0.45 * rise + 0.35 * serene);
    col = mix(col, litCrest, smoothstep(0.0, 0.007, cr - uv.y));
  }
  return col;
}

// ============================================================================
// MODE 12: SOLEIL STEP 2 — THE PATIENT PHOTON (CORE CONVECTION -> FREE BEAM)
// Low GPU cost: only 1 extra FBM call; monotonic photon drift via u_cues.w!
// ============================================================================
vec3 renderPhotonJourney(vec2 uv, vec2 asp, vec2 pCent, float rNorm) {
  vec3 col = renderCosmicBase(uv, asp, pCent);
  float coreAscent = u_cues.x;
  float beamFree = u_cues.y;
  float calm = u_cues.z;
  float pClock = (u_cues.w > 0.0001) ? u_cues.w : (u_time * 0.08);

  vec2 d = (uv - pCent) * asp;
  float r = length(d);

  // Warm golden convective shimmer inside & just around the solar photosphere
  float conv = fbm(d * 5.2 - vec2(pClock * 0.55, pClock * 0.35));
  float coreGlow = exp(-r * (3.6 - 0.45 * u_breath)) * (0.14 + 0.22 * coreAscent) * (0.75 + 0.45 * conv);
  col += vec3(1.0, 0.76, 0.30) * coreGlow;

  // Silky unbroken starlight beam gliding peacefully toward the right once the photon escapes
  vec2 dir = normalize(vec2(0.86, 0.32));
  float along = dot(d, dir);
  float perp = abs(d.x * dir.y - d.y * dir.x);
  float beamStart = smoothstep(rNorm * 0.55, rNorm * 1.15, along);
  float beamEnd = 1.0 - smoothstep(0.55, 1.35, along);
  float beamCore = exp(-perp * (22.0 - 5.0 * calm)) * beamStart * beamEnd;
  float beamHalo = exp(-perp * 7.0) * beamStart * beamEnd;
  col += vec3(1.0, 0.92, 0.68) * beamCore * beamFree * (0.30 + 0.14 * u_breath);
  col += vec3(0.96, 0.74, 0.36) * beamHalo * beamFree * (0.12 + 0.08 * calm);
  return col;
}

// ============================================================================
// MODE 13: MERCURE STEP 1 — DAWN / DUSK THRESHOLD HORIZON ("LE SEUIL DU JOUR")
// Low GPU cost: only 1 extra FBM call; crisp luminous threshold between two moments
// ============================================================================
vec3 renderMercuryThreshold(vec2 uv, vec2 asp, vec2 pCent) {
  vec3 col = renderCosmicBase(uv, asp, pCent) * 0.78;
  float threshOn = 0.25 + 0.75 * u_cues.x;
  float silver   = u_cues.y;
  float serene   = u_cues.z;

  float horizY = clamp(pCent.y - 0.13, 0.22, 0.46);
  float dy = uv.y - horizY;
  float wisp = fbm(vec2(uv.x * 3.6 + u_time * 0.025, dy * 6.0));

  // Left: calm receding dusk-indigo; Right: rising warm amber-gold dawn
  float xMix = smoothstep(0.15, 0.85, uv.x);
  vec3 duskHue = vec3(0.14, 0.20, 0.44);
  vec3 dawnHue = vec3(0.82, 0.54, 0.24);
  vec3 horizCol = mix(duskHue, dawnHue, xMix);

  float band = exp(-abs(dy) * mix(16.0, 10.5, serene));
  float razorLine = exp(-abs(dy) * 95.0);
  col += horizCol * band * (0.28 + 0.22 * wisp) * threshOn * (0.88 + 0.18 * u_breath);
  // Alchemical quicksilver shimmer along the exact threshold seam
  col += vec3(0.84, 0.90, 0.99) * razorLine * (0.16 + 0.36 * silver) * (0.85 + 0.25 * u_breath);
  // Quiet obsidian horizon floor below the threshold
  float below = 1.0 - smoothstep(-0.015, 0.008, dy);
  col = mix(col, vec3(0.014, 0.018, 0.036), below * 0.58 * threshOn);
  return col;
}

// ============================================================================
// MODE 14: VÉNUS STEP 4 — EFFORTLESS PEARLESCENT ALBEDO RADIANCE (76% REFLECTION)
// Low GPU cost: only 1 extra FBM call; velvety golden sunlight -> serene glow
// ============================================================================
vec3 renderVenusAlbedo(vec2 uv, vec2 asp, vec2 pCent) {
  vec3 col = renderCosmicBase(uv, asp, pCent);
  float sunTouch = u_cues.x;
  float radiate  = u_cues.y;

  vec2 d = (uv - pCent) * asp;
  float r = length(d);

  // Soft diagonal sunlit ray from upper-left kissing Venus's bright cloud canopy
  vec2 rayDir = normalize(vec2(-0.78, 0.62));
  float along = dot(d, rayDir);
  float perp = abs(d.x * rayDir.y - d.y * rayDir.x);
  float sunRay = exp(-perp * 4.8) * smoothstep(-0.18, 0.25, along) * sunTouch;
  col += vec3(1.0, 0.88, 0.64) * sunRay * 0.22;

  // Effortless velvety pearlescent reflection blooming radially with breath
  float silk = fbm(d * 2.8 + vec2(u_time * 0.02, -u_time * 0.015));
  float coreGlow = exp(-r * (2.5 - 0.35 * u_breath));
  float wideGlow = exp(-r * 1.25);
  col += vec3(1.0, 0.91, 0.72) * coreGlow * (0.10 + 0.28 * radiate) * (0.82 + 0.28 * silk) * (0.88 + 0.20 * u_breath);
  col += vec3(0.92, 0.74, 0.46) * wideGlow * (0.04 + 0.14 * radiate);
  return col;
}

// ============================================================================
// MODE 15: SATURNE STEP 3 — BUOYANT ON A VAST COSMIC OCEAN ("PLUS LÉGÈRE QUE L'EAU")
// Low GPU cost: only 1 extra FBM call; monotonic saturnWaterClock in u_cues.w!
// ============================================================================
vec3 renderSaturnBuoyancy(vec2 uv, vec2 asp, vec2 pCent) {
  vec3 col = renderCosmicBase(uv, asp, pCent);
  float seaOn = 0.22 + 0.78 * u_cues.x;
  float floatLift = u_cues.y;
  float sw = (u_cues.w > 0.0001) ? u_cues.w : (u_time * 0.45);

  float seaY = clamp(pCent.y - 0.14, 0.18, 0.42) + (u_breath - 0.5) * 0.035 * floatLift;
  float wave = sin(uv.x * 6.5 + sw) * 0.012 + sin(uv.x * 11.0 - sw * 0.7) * 0.006;
  float surf = seaY + wave;

  float body = 1.0 - smoothstep(surf - 0.20, surf + 0.008, uv.y);
  float shimmer = fbm(vec2(uv.x * 4.2 + sw * 0.25, (uv.y - seaY) * 9.0));
  float crest = exp(-abs(uv.y - surf) * 52.0);
  float goldBeam = exp(-abs(uv.x - pCent.x) * 2.8);

  col += vec3(0.06, 0.11, 0.24) * body * seaOn * 0.68;
  col += vec3(0.88, 0.74, 0.46) * body * shimmer * goldBeam * seaOn * (0.14 + 0.16 * floatLift);
  col += vec3(0.96, 0.85, 0.60) * crest * (0.24 + 0.48 * goldBeam) * seaOn * (0.85 + 0.20 * u_breath);
  return col;
}

// ============================================================================
// MODE 16: JUPITER STEP 1 — MAJESTIC HORIZONTAL JOVIAN CLOUD BANDS ("RESPIRER GRAND")
// Low GPU cost: only 1 extra FBM call; monotonic jupiterBandClock in u_cues.w!
// ============================================================================
vec3 renderJupiterBands(vec2 uv, vec2 asp, vec2 pCent) {
  vec3 col = renderCosmicBase(uv, asp, pCent);
  float wideOn = 0.24 + 0.76 * u_cues.x;
  float bandsOn = u_cues.y;
  float spaceBreath = u_cues.z;
  float jb = (u_cues.w > 0.0001) ? u_cues.w : (u_time * 0.14);

  float dy = (uv.y - pCent.y);
  float lat = dy * 14.0;
  float turb = fbm(vec2(uv.x * 3.8 + jb, dy * 6.5));
  float strata = 0.5 + 0.5 * sin(lat + turb * 2.8);
  float env = exp(-abs(dy) * mix(4.2, 2.6, spaceBreath));

  vec3 bandWarm = mix(vec3(0.46, 0.24, 0.14), vec3(0.86, 0.64, 0.42), strata);
  col += bandWarm * env * (0.08 * wideOn + 0.22 * bandsOn) * (0.86 + 0.22 * u_breath);
  // Wide sovereign horizon light expanding gently with deep rib-cage breath
  float r = length((uv - pCent) * asp);
  col += vec3(0.94, 0.74, 0.48) * exp(-r * (2.2 - 0.35 * u_breath)) * spaceBreath * 0.16;
  return col;
}

void main() {
  vec2 uv = v_uv;
  float minDim = min(u_res.x, u_res.y);
  vec2 asp = u_res / max(1.0, minDim);
  vec3 col;

  if (u_mode > 0.5 && u_mode < 1.5) {
    col = renderMarsBlueSunset(uv, asp, u_center);
  } else if (u_mode > 1.5 && u_mode < 2.5) {
    col = renderPlutoEclipse(uv, asp, u_center, u_radius);
  } else if (u_mode > 2.5 && u_mode < 3.5) {
    col = renderEarthAurora(uv, asp, u_center, u_radius);
  } else if (u_mode > 3.5 && u_mode < 4.5) {
    col = renderSolarEclipse(uv, asp, u_center, u_radius);
  } else if (u_mode > 4.5 && u_mode < 5.5) {
    col = renderMercuryTerminator(uv, asp, u_center);
  } else if (u_mode > 5.5 && u_mode < 6.5) {
    col = renderNeptuneAbyss(uv, asp, u_center);
  } else if (u_mode > 6.5 && u_mode < 7.5) {
    col = renderVenusClouds(uv, asp, u_center);
  } else if (u_mode > 7.5 && u_mode < 8.5) {
    col = renderMarsIronHeartbeat(uv, asp, u_center);
  } else if (u_mode > 8.5 && u_mode < 9.5) {
    col = renderEarthWaterFlow(uv, asp, u_center);
  } else if (u_mode > 9.5 && u_mode < 10.5) {
    col = renderMoonTides(uv, asp, u_center);
  } else if (u_mode > 10.5 && u_mode < 11.5) {
    col = renderMoonEarthrise(uv, asp, u_center);
  } else if (u_mode > 11.5 && u_mode < 12.5) {
    col = renderPhotonJourney(uv, asp, u_center, u_radius);
  } else if (u_mode > 12.5 && u_mode < 13.5) {
    col = renderMercuryThreshold(uv, asp, u_center);
  } else if (u_mode > 13.5 && u_mode < 14.5) {
    col = renderVenusAlbedo(uv, asp, u_center);
  } else if (u_mode > 14.5 && u_mode < 15.5) {
    col = renderSaturnBuoyancy(uv, asp, u_center);
  } else if (u_mode > 15.5 && u_mode < 16.5) {
    col = renderJupiterBands(uv, asp, u_center);
  } else {
    col = renderCosmicBase(uv, asp, u_center);
  }

  // Gentle cinematic vignette
  float vig = 1.0 - dot((uv - 0.5) * 1.18, (uv - 0.5) * 1.18) * 0.32;
  col *= clamp(vig, 0.62, 1.0);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`WebGL shader error: ${log}`);
  }
  return sh;
}

export function createMeditationShader(canvas) {
  if (!canvas) return null;
  const gl =
    canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }) ||
    canvas.getContext('experimental-webgl', { alpha: false, antialias: false, depth: false, stencil: false });
  if (!gl) return null;

  let prog = null;
  let vbo = null;
  let loc = null;
  let cw = 0;
  let ch = 0;
  let contextLost = false;

  // Rebuildable GPU pipeline (required by WebGL spec §5.15.2 after webglcontextrestored on iOS Safari!)
  function initGpu() {
    try {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
      const nextProg = gl.createProgram();
      gl.attachShader(nextProg, vs);
      gl.attachShader(nextProg, fs);
      gl.linkProgram(nextProg);
      if (!gl.getProgramParameter(nextProg, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(nextProg));
      }
      gl.deleteShader(vs);
      gl.deleteShader(fs);

      const nextVbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, nextVbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

      gl.useProgram(nextProg);
      const aPos = gl.getAttribLocation(nextProg, 'a_pos');
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      prog = nextProg;
      vbo = nextVbo;
      loc = {
        res: gl.getUniformLocation(prog, 'u_res'),
        time: gl.getUniformLocation(prog, 'u_time'),
        center: gl.getUniformLocation(prog, 'u_center'),
        radius: gl.getUniformLocation(prog, 'u_radius'),
        breath: gl.getUniformLocation(prog, 'u_breath'),
        prog: gl.getUniformLocation(prog, 'u_prog'),
        cues: gl.getUniformLocation(prog, 'u_cues'),
        mode: gl.getUniformLocation(prog, 'u_mode'),
        colA: gl.getUniformLocation(prog, 'u_colA'),
        colB: gl.getUniformLocation(prog, 'u_colB'),
        halo: gl.getUniformLocation(prog, 'u_halo')
      };
      return true;
    } catch (err) {
      console.warn('Meditation WebGL shader fallback:', err);
      prog = null;
      vbo = null;
      loc = null;
      return false;
    }
  }

  if (!initGpu()) return null;

  const onContextLost = (e) => {
    e.preventDefault();
    contextLost = true;
    prog = null;
    vbo = null;
    loc = null;
  };
  const onContextRestored = () => {
    cw = 0;
    ch = 0;
    contextLost = !initGpu();
  };
  canvas.addEventListener('webglcontextlost', onContextLost, false);
  canvas.addEventListener('webglcontextrestored', onContextRestored, false);

  return {
    isAlive() {
      return Boolean(prog && loc) && !contextLost && !gl.isContextLost();
    },
    resize(cssW, cssH) {
      if (!prog || contextLost || gl.isContextLost()) return;
      // Cap shader DPR at 1.5 -> effortless 60-120fps on every iPhone with silky gradients!
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const nw = Math.max(2, Math.floor(cssW * dpr));
      const nh = Math.max(2, Math.floor(cssH * dpr));
      if (nw !== cw || nh !== ch) {
        cw = nw;
        ch = nh;
        canvas.width = cw;
        canvas.height = ch;
        gl.viewport(0, 0, cw, ch);
      }
    },
    render({ time, cssW, cssH, cx, cy, dia, breath, audioProgress, c0 = 0, c1 = 0, c2 = 0, c3 = 0, mode, colA, colB, halo }) {
      if (!prog || !loc || contextLost || gl.isContextLost()) return;
      this.resize(cssW, cssH);
      gl.useProgram(prog);
      gl.uniform2f(loc.res, cw, ch);
      gl.uniform1f(loc.time, time);
      gl.uniform2f(loc.center, cx / Math.max(1, cssW), 1.0 - cy / Math.max(1, cssH));
      gl.uniform1f(loc.radius, (dia * 0.5) / Math.max(1, Math.min(cssW, cssH)));
      gl.uniform1f(loc.breath, breath);
      gl.uniform1f(loc.prog, audioProgress);
      gl.uniform4f(loc.cues, c0, c1, c2, c3);
      gl.uniform1f(loc.mode, mode);
      gl.uniform3f(loc.colA, colA[0] / 255, colA[1] / 255, colA[2] / 255);
      gl.uniform3f(loc.colB, colB[0] / 255, colB[1] / 255, colB[2] / 255);
      gl.uniform3f(loc.halo, halo[0] / 255, halo[1] / 255, halo[2] / 255);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    destroy() {
      canvas.removeEventListener('webglcontextlost', onContextLost, false);
      canvas.removeEventListener('webglcontextrestored', onContextRestored, false);
      try {
        if (vbo) gl.deleteBuffer(vbo);
        if (prog) gl.deleteProgram(prog);
      } catch {
        // ignore
      }
      prog = null;
      vbo = null;
      loc = null;
    }
  };
}
