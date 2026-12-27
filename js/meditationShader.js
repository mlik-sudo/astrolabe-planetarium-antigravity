// ============================================================================
// MEDITATION WEBGL ATMOSPHERIC SHADER ENGINE (V15.0 — CINEMA EDITION)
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
uniform float u_mode;   // 0..8 integer-like scene selector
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
  float shift = smoothWin(0.18, 0.68, u_prog);
  float deepDusk = smoothWin(0.52, 0.92, u_prog);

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
// u_prog 0.00..0.24: Distant sun glides behind Pluto
// u_prog 0.24..0.64: Velvet eclipse silhouette + multi-layered blue haze ring ignites
// u_prog 0.64..1.00: Serene glowing sapphire ring breathing in deep space
// ============================================================================
vec3 renderPlutoEclipse(vec2 uv, vec2 asp, vec2 pCent, float rNorm) {
  vec3 col = renderCosmicBase(uv, asp, pCent) * 0.65;
  vec2 d = (uv - pCent) * asp;
  float r = length(d);

  float eclipse = smoothWin(0.16, 0.56, u_prog);
  float ringRad = max(0.09, rNorm * (0.98 + (u_breath - 0.5) * 0.03));

  // Sun gliding behind Pluto from upper-right to dead-center behind disc
  vec2 sunOff = mix(vec2(ringRad * 1.45, ringRad * 0.52), vec2(0.0, 0.0), eclipse);
  float rSun = length(d - sunOff);
  float sunGlare = exp(-rSun * 11.0) * (1.0 - eclipse * 0.85);
  col += vec3(0.92, 0.96, 1.0) * sunGlare * 0.95;

  // Blooming multi-layered icy-blue Rayleigh atmospheric haze around limb!
  float ang = atan(d.y, d.x);
  float strata = 0.88 + 0.12 * sin(ang * 3.0 + u_time * 0.35) * cos(ang * 2.0 - u_time * 0.2);
  float ringDist = abs(r - ringRad * 1.015);
  float sharpRing = exp(-ringDist * (58.0 / max(0.12, ringRad * 4.2))) * strata;
  float outerHaze = exp(-max(0.0, r - ringRad) * 14.0) * smoothstep(ringRad * 0.88, ringRad * 1.01, r);
  float ringPower = (0.12 + 0.88 * eclipse) * (0.86 + 0.24 * u_breath);

  col += vec3(0.68, 0.92, 1.0) * sharpRing * ringPower * 1.15;
  col += vec3(0.24, 0.60, 0.98) * outerHaze * ringPower * 0.58;

  // Dark velvety obsidian silhouette of Pluto occulting everything inside the ring
  float discMask = 1.0 - smoothstep(ringRad * 0.96, ringRad * 1.01, r);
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
  float auroraOn = smoothWin(0.28, 0.72, u_prog);

  // Subtle golden solar wind curving gracefully around the left bow-shock shield
  float bowX = d.x + rNorm * 1.35 + (d.y * d.y) * 1.8;
  float windWave = sin(d.y * 34.0 - u_time * 1.4 + fbm(d * 6.0) * 3.0) * 0.5 + 0.5;
  float bowArc = exp(-abs(bowX) * 14.0) * (1.0 - smoothstep(rNorm * 0.6, rNorm * 2.4, abs(d.y)));
  col += vec3(0.95, 0.76, 0.42) * bowArc * windWave * (0.18 + 0.14 * (1.0 - auroraOn * 0.4));

  // Translucent cyan magnetosphere shield arc
  float shield = exp(-abs(r - rNorm * 1.38) * 38.0) * (1.0 - smoothstep(-0.5, 0.2, d.x / max(0.01, r)));
  col += vec3(0.32, 0.82, 1.0) * shield * (0.20 + 0.30 * auroraOn) * (0.85 + 0.25 * u_breath);

  // Rippling emerald-teal & violet northern/southern aurora curtains!
  float curtainY = (uv.y - (pCent.y + rNorm * 0.45));
  float wave = fbm(vec2(uv.x * 4.2 + u_time * 0.14, uv.y * 2.4 - u_time * 0.09));
  float ribbon = exp(-abs(curtainY - (wave - 0.5) * 0.24) * 11.0);
  float shimmer = 0.6 + 0.4 * sin(uv.x * 16.0 - u_time * 1.1 + wave * 5.0);
  vec3 aurCol = mix(vec3(0.14, 0.92, 0.68), vec3(0.46, 0.48, 0.98), smoothstep(0.0, 0.22, curtainY + 0.05));
  col += aurCol * ribbon * shimmer * auroraOn * (0.34 + 0.16 * u_breath);
  return col;
}

// ============================================================================
// MODE 4: SOLEIL STEP 4 — LIVE TOTAL SOLAR ECLIPSE & PEARLESCENT CORONA
// ============================================================================
vec3 renderSolarEclipse(vec2 uv, vec2 asp, vec2 pCent, float rNorm) {
  float eclipse = smoothWin(0.18, 0.58, u_prog);
  vec3 base = renderCosmicBase(uv, asp, pCent);
  // Warm golden ambience dims smoothly into deep indigo twilight during totality
  vec3 col = mix(base + vec3(0.12, 0.06, 0.01), base * vec3(0.55, 0.68, 1.15), eclipse);

  vec2 d = (uv - pCent) * asp;
  float r = length(d);
  float ang = atan(d.y, d.x);

  // Radial pearlescent coronal streamers unfurling as totality arrives!
  float rays1 = fbm(vec2(cos(ang) * 2.4 + u_time * 0.06, sin(ang) * 2.4 - u_time * 0.05));
  float rays2 = 0.5 + 0.5 * cos(ang * 5.0 + rays1 * 3.5);
  float coronaFalloff = exp(-max(0.0, r - rNorm * 0.92) * (5.2 - 0.8 * u_breath));
  float innerRim = exp(-abs(r - rNorm * 0.98) * 52.0);

  vec3 coronaCol = mix(vec3(1.0, 0.78, 0.36), vec3(0.95, 0.97, 1.0), eclipse * 0.75);
  col += coronaCol * coronaFalloff * (0.28 + 0.52 * rays1 * rays2) * (0.30 + 0.70 * eclipse);
  col += vec3(1.0, 0.95, 0.84) * innerRim * (0.22 + 0.85 * eclipse) * (0.85 + 0.25 * u_breath);
  return col;
}

// ============================================================================
// MODE 5: MERCURE STEP 2 — LIVE DAY / NIGHT TERMINATOR EQUILIBRIUM RIBBON
// ============================================================================
vec3 renderMercuryTerminator(vec2 uv, vec2 asp, vec2 pCent) {
  vec3 col = renderCosmicBase(uv, asp, pCent);
  float balance = smoothWin(0.15, 0.68, u_prog);

  // Scorching amber-copper on left, frozen indigo on right, serene silver-twilight band in middle
  float xRel = (uv.x - pCent.x) * asp.x;
  float hotSide  = 1.0 - smoothstep(-0.55, 0.08, xRel);
  float coldSide = smoothstep(-0.08, 0.55, xRel);
  float termBand = exp(-abs(xRel) * 9.5);
  float wisp = fbm(vec2(uv.x * 3.0, uv.y * 4.5 + u_time * 0.05));

  col += vec3(0.56, 0.24, 0.08) * hotSide * (0.22 + 0.10 * wisp) * (1.0 - balance * 0.25);
  col += vec3(0.07, 0.14, 0.36) * coldSide * (0.26 + 0.10 * wisp);
  col += vec3(0.76, 0.82, 0.95) * termBand * (0.10 + 0.24 * balance) * (0.85 + 0.25 * u_breath);
  return col;
}

// ============================================================================
// MODE 6: NEPTUNE STEP 3/4 — DEEP ABYSSAL SWELL & CALM CORE
// ============================================================================
vec3 renderNeptuneAbyss(vec2 uv, vec2 asp, vec2 pCent) {
  vec3 col = renderCosmicBase(uv, asp, pCent);
  float depth = smoothWin(0.18, 0.72, u_prog);

  // Supersonic horizontal upper-atmosphere wind bands softening into tranquil ocean swell
  float windSpeed = mix(0.45, 0.10, depth);
  float bandNoise = fbm(vec2(uv.x * 5.0 + u_time * windSpeed, uv.y * 8.0));
  float swell = fbm(vec2(uv.x * 2.2 - u_time * 0.04, uv.y * 2.6 + u_time * 0.03));

  col += vec3(0.10, 0.34, 0.78) * bandNoise * (1.0 - depth * 0.65) * 0.24;
  col += vec3(0.06, 0.26, 0.62) * swell * (0.14 + 0.22 * depth) * (0.88 + 0.20 * u_breath);

  // Tranquil cobalt-cyan heart glow around planet center
  float r = length((uv - pCent) * asp);
  col += vec3(0.28, 0.68, 1.0) * exp(-r * 3.8) * depth * (0.16 + 0.10 * u_breath);
  return col;
}

// ============================================================================
// MODE 7: VÉNUS STEP 2 — GOLDEN PEARLESCENT CLOUD-DECK ASCENT
// ============================================================================
vec3 renderVenusClouds(vec2 uv, vec2 asp, vec2 pCent) {
  vec3 col = renderCosmicBase(uv, asp, pCent);
  float rise = smoothWin(0.12, 0.70, u_prog);

  // Soft swirling golden-champagne cloud deck below the horizon
  float deckY = pCent.y - 0.18 - rise * 0.06;
  float below = 1.0 - smoothstep(deckY - 0.12, deckY + 0.28, uv.y);
  float c1 = fbm(vec2(uv.x * 3.0 + u_time * 0.03, uv.y * 4.5));
  float c2 = fbm(vec2(uv.x * 5.2 - u_time * 0.02, uv.y * 6.0 + 3.1));
  vec3 goldCloud = mix(vec3(0.48, 0.31, 0.16), vec3(0.92, 0.76, 0.48), c1 * 0.7 + c2 * 0.3);
  col = mix(col, goldCloud * 0.65, below * (0.28 + 0.32 * rise));

  // Warm radiant golden horizon mist above the clouds
  float mist = exp(-abs(uv.y - (deckY + 0.10)) * 7.5);
  col += vec3(0.96, 0.78, 0.46) * mist * (0.12 + 0.18 * rise) * (0.88 + 0.20 * u_breath);
  return col;
}

// ============================================================================
// MODE 8: MARS STEP 3 — STELLAR IRON 60-BPM HEARTBEAT RESONANCE
// ============================================================================
vec3 renderMarsIronHeartbeat(vec2 uv, vec2 asp, vec2 pCent) {
  vec3 col = renderCosmicBase(uv, asp, pCent);
  float kin = smoothWin(0.18, 0.68, u_prog);

  // Realistic calm 60 BPM double heartbeat (lub-dub) — pure multiplication (zero pow(neg) NaN on iPhone GPU!)
  float beatT = fract(u_time * 0.92);
  float dLub = (beatT - 0.14) * 14.0;
  float dDub = (beatT - 0.31) * 16.0;
  float lub = exp(-(dLub * dLub));
  float dub = exp(-(dDub * dDub)) * 0.65;
  float pulse = (lub + dub) * kin;

  vec2 d = (uv - pCent) * asp;
  float r = length(d);
  float neb = fbm(d * 4.5 + vec2(u_time * 0.04, -u_time * 0.03));

  // Warm iron-oxide crimson & starlight gold pulse radiating outward
  col += vec3(0.78, 0.24, 0.14) * exp(-r * 2.8) * (0.14 + 0.22 * pulse) * (0.7 + 0.5 * neb);
  float waveR = 0.12 + beatT * 0.42;
  float ring = exp(-abs(r - waveR) * 28.0) * (1.0 - beatT) * kin;
  col += vec3(0.96, 0.62, 0.34) * ring * 0.24;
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

  let prog;
  let vbo;
  try {
    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog));
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  } catch (err) {
    console.warn('Meditation WebGL shader fallback:', err);
    return null;
  }

  gl.useProgram(prog);
  const aPos = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const loc = {
    res: gl.getUniformLocation(prog, 'u_res'),
    time: gl.getUniformLocation(prog, 'u_time'),
    center: gl.getUniformLocation(prog, 'u_center'),
    radius: gl.getUniformLocation(prog, 'u_radius'),
    breath: gl.getUniformLocation(prog, 'u_breath'),
    prog: gl.getUniformLocation(prog, 'u_prog'),
    mode: gl.getUniformLocation(prog, 'u_mode'),
    colA: gl.getUniformLocation(prog, 'u_colA'),
    colB: gl.getUniformLocation(prog, 'u_colB'),
    halo: gl.getUniformLocation(prog, 'u_halo')
  };

  let cw = 0;
  let ch = 0;

  return {
    resize(cssW, cssH) {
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
    render({ time, cssW, cssH, cx, cy, dia, breath, audioProgress, mode, colA, colB, halo }) {
      if (gl.isContextLost()) return;
      this.resize(cssW, cssH);
      gl.useProgram(prog);
      gl.uniform2f(loc.res, cw, ch);
      gl.uniform1f(loc.time, time);
      gl.uniform2f(loc.center, cx / Math.max(1, cssW), 1.0 - cy / Math.max(1, cssH));
      gl.uniform1f(loc.radius, (dia * 0.5) / Math.max(1, Math.min(cssW, cssH)));
      gl.uniform1f(loc.breath, breath);
      gl.uniform1f(loc.prog, audioProgress);
      gl.uniform1f(loc.mode, mode);
      gl.uniform3f(loc.colA, colA[0] / 255, colA[1] / 255, colA[2] / 255);
      gl.uniform3f(loc.colB, colB[0] / 255, colB[1] / 255, colB[2] / 255);
      gl.uniform3f(loc.halo, halo[0] / 255, halo[1] / 255, halo[2] / 255);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    destroy() {
      try {
        if (vbo) gl.deleteBuffer(vbo);
        if (prog) gl.deleteProgram(prog);
      } catch {
        // ignore
      }
    }
  };
}
