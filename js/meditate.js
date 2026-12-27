// ============================================================================
// GUIDED MEDITATION SANCTUARY V11.2 — APPLE DESIGN AWARD CALIBER
// - Monolithic 1.5px SF-Symbols-style vector SVG icons (ZERO raw UI emojis!)
// - Strict 44x44pt Apple HIG mobile ergonomics across header, dock, step dots & mixer
// - Dynamic `.med-v11-sky` measurement passed to `meditationStage.js` -> planet
//   mathematically centered with ZERO top-bar or card collision on any viewport
// - Single unified 120Hz rAF loop with cached DOM refs (ZERO per-frame querySelector)
// - Pure `opacity: 0` stillness in `Contempler` + `pointerdown` mobile wake
// - Body scroll lock (`overflow: hidden`) while open -> ZERO background scrollbar
// - Web Audio `GainNode` mixer routing for true iOS Safari volume & smooth fades
// ============================================================================

import { MEDITATIONS, getPlanetImageUrl } from './celestial.js?v=16.1';
import { createMeditationStage } from './meditationStage.js?v=16.1';

const RHYTHMS = {
  '5-5': {
    label: 'Cohérence 5-5',
    short: '5–5',
    hint: '5 s inspire · 5 s expire — Équilibre (cohérence cardiaque)',
    phases: [{ name: 'Inspirez', sec: 5, kind: 'in' }, { name: 'Expirez', sec: 5, kind: 'out' }]
  },
  '4-6': {
    label: 'Calme 4-6',
    short: '4–6',
    hint: '4 s inspire · 6 s expire — Apaisement (expiration longue)',
    phases: [{ name: 'Inspirez', sec: 4, kind: 'in' }, { name: 'Expirez', sec: 6, kind: 'out' }]
  },
  '4-4-4-4': {
    label: 'Carré 4-4-4-4',
    short: '4–4–4–4',
    hint: '4 s inspire · 4 s pause · 4 s expire · 4 s pause — Ancrage & clarté',
    phases: [
      { name: 'Inspirez', sec: 4, kind: 'in' },
      { name: 'Retenez', sec: 4, kind: 'hold_in' },
      { name: 'Expirez', sec: 4, kind: 'out' },
      { name: 'Pause', sec: 4, kind: 'hold_out' }
    ]
  }
};

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

// Fine 1.5px monolithic vector icons (Apple SF Symbols aesthetic)
const SVG_ICONS = {
  play: '<svg class="med-ico" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6.2 4.3a1 1 0 0 1 1.5-.86l8.4 5.2a1 1 0 0 1 0 1.72l-8.4 5.2A1 1 0 0 1 6.2 14.7V4.3z"/></svg>',
  pause: '<svg class="med-ico" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><rect x="5" y="4" width="3.4" height="12" rx="1.2"/><rect x="11.6" y="4" width="3.4" height="12" rx="1.2"/></svg>',
  micOn: '<svg class="med-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7.5" y="3" width="5" height="9" rx="2.5"/><path d="M4.5 9.8a5.5 5.5 0 0 0 11 0M10 15.3V18M7.5 18h5"/></svg>',
  micOff: '<svg class="med-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7.5" y="3" width="5" height="9" rx="2.5"/><path d="M4.5 9.8a5.5 5.5 0 0 0 11 0M10 15.3V18M3 3l14 14"/></svg>',
  soundOn: '<svg class="med-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8h3l4.2-3.5v11L6.5 12h-3a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><path d="M13.5 7.2a4 4 0 0 1 0 5.6M15.8 5a7 7 0 0 1 0 10"/></svg>',
  soundOff: '<svg class="med-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8h3l4.2-3.5v11L6.5 12h-3a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><path d="M13.2 7.5l4.3 5M17.5 7.5l-4.3 5"/></svg>',
  sliders: '<svg class="med-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3 5.5h14M3 10h14M3 14.5h14"/><circle cx="7" cy="5.5" r="2" fill="#0b1124"/><circle cx="13" cy="10" r="2" fill="#0b1124"/><circle cx="8.5" cy="14.5" r="2" fill="#0b1124"/></svg>',
  sparkle: '<svg class="med-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M10 2.5l1.9 5.6 5.6 1.9-5.6 1.9L10 17.5l-1.9-5.6L2.5 10l5.6-1.9L10 2.5z"/></svg>',
  eye: '<svg class="med-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.2 10s3-5.2 7.8-5.2S17.8 10 17.8 10s-3 5.2-7.8 5.2S2.2 10 2.2 10z"/><circle cx="10" cy="10" r="2.4"/></svg>',
  menu: '<svg class="med-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3.5 6h13M3.5 10h13M3.5 14h13"/></svg>',
  close: '<svg class="med-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>',
  prev: '<svg class="med-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 4.8L7.3 10l5.2 5.2"/></svg>',
  next: '<svg class="med-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 4.8L12.7 10l-5.2 5.2"/></svg>',
  upload: '<svg class="med-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13V4.5M6.5 7.8L10 4.3l3.5 3.5M4 13.5v2a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-2"/></svg>'
};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function splitSentences(text) {
  const parts = [];
  String(text || '')
    .split('\n')
    .map((p) => p.trim())
    .filter(Boolean)
    .forEach((para) => {
      const segs = para.match(/[^.!?]+[.!?]+(?:\s*»)?|[^.!?]+$/g) || [para];
      segs.forEach((s) => {
        const clean = s.trim();
        if (clean) parts.push(clean);
      });
    });
  return parts;
}

const STUDIO_VOICE_MANIFEST = {
  mars: { 1: './voix/mars-1.m4a?v=13.3', 2: './voix/mars-2.m4a', 3: './voix/mars-3.m4a', 4: './voix/mars-4.m4a', 5: './voix/mars-5.m4a' },
  pluton: { 1: './voix/pluton-1.m4a?v=13.3', 2: './voix/pluton-2.m4a', 3: './voix/pluton-3.m4a', 4: './voix/pluton-4.m4a', 5: './voix/pluton-5.m4a' },
  terre: { 1: './voix/terre-1.m4a?v=13.3', 2: './voix/terre-2.m4a', 3: './voix/terre-3.m4a', 4: './voix/terre-4.m4a', 5: './voix/terre-5.m4a' },
  lune: { 1: './voix/lune-1.m4a?v=13.3', 2: './voix/lune-2.m4a', 3: './voix/lune-3.m4a', 4: './voix/lune-4.m4a', 5: './voix/lune-5.m4a' },
  mercure: { 1: './voix/mercure-1.m4a', 2: './voix/mercure-2.m4a', 3: './voix/mercure-3.m4a', 4: './voix/mercure-4.m4a', 5: './voix/mercure-5.m4a' },
  venus: { 1: './voix/venus-1.m4a', 2: './voix/venus-2.m4a', 3: './voix/venus-3.m4a', 4: './voix/venus-4.m4a', 5: './voix/venus-5.m4a' },
  saturne: { 1: './voix/saturne-1.m4a?v=13.3', 2: './voix/saturne-2.m4a', 3: './voix/saturne-3.m4a', 4: './voix/saturne-4.m4a', 5: './voix/saturne-5.m4a' },
  jupiter: { 1: './voix/jupiter-1.m4a?v=13.3', 2: './voix/jupiter-2.m4a', 3: './voix/jupiter-3.m4a', 4: './voix/jupiter-4.m4a', 5: './voix/jupiter-5.m4a' },
  neptune: { 1: './voix/neptune-1.m4a', 2: './voix/neptune-2.m4a', 3: './voix/neptune-3.m4a', 4: './voix/neptune-4.m4a', 5: './voix/neptune-5.m4a' },
  soleil: { 1: './voix/soleil-1.m4a?v=13.3', 2: './voix/soleil-2.m4a', 3: './voix/soleil-3.m4a', 4: './voix/soleil-4.m4a', 5: './voix/soleil-5.m4a' }
};

function getStudioTrackUrl(id, stepNumber) {
  return STUDIO_VOICE_MANIFEST[id]?.[stepNumber] || null;
}

const SOUNDSCAPES = {
  mars: { label: 'Crépuscule martien · nappe chaude', file: './voix/amb-mars.m4a' },
  pluton: { label: 'Horizon bleu · velours cristallin', file: './voix/amb-pluton.m4a' },
  terre: { label: 'Oasis terrestre · houle d’océan', file: './voix/amb-terre.m4a' },
  lune: { label: 'Silence lunaire · calme feutré', file: './voix/amb-lune.m4a' },
  mercure: { label: 'Vif-argent · seuil de l’aube', file: './voix/amb-mercure.m4a' },
  venus: { label: 'Voile doré · aube et crépuscule', file: './voix/amb-venus.m4a' },
  saturne: { label: 'Anneaux · harmoniques dorées', file: './voix/amb-saturne.m4a' },
  jupiter: { label: 'Cathédrale jovienne · souffle ample', file: './voix/amb-jupiter.m4a' },
  neptune: { label: 'Azur profond · houle silencieuse', file: './voix/amb-neptune.m4a' },
  soleil: { label: 'Chaleur solaire · résonance dorée', file: './voix/amb-soleil.m4a' }
};

export function createMeditationController({ modalRoot, onClose }) {
  let astreId = 'mars';
  let stepIdx = 0;
  let rhythmKey = '4-6';
  let rhythmUserLocked = false;
  let vueMode = 'commandes'; // 'commandes' | 'phrase' | 'image'
  let playing = true;
  let voiceOn = false;
  let soundOn = false;
  let voiceVol = 0.95;
  let soundVol = 0.38;
  let factOpen = false;
  let mixerOpen = false;

  let breathStartMs = performance.now();
  let pausedBreathOffsetMs = 0;
  let activeSentIdx = 0;
  let pendingCinemaTxt = '';
  let cinemaSwapTimer = null;
  let idleTimer = null;
  let reducedBreathTimer = null;
  let ttsPauseTimer = null;
  let ttsToken = 0;
  let wakeGuardUntil = 0;
  let stage = null;
  let keyHandler = null;
  let pointerHandler = null;
  let clickGuardHandler = null;
  let outsideMixerHandler = null;
  let resizeSkyHandler = null;
  let prevBodyOverflow = '';
  let prevHtmlOverflow = '';

  // Cached DOM references updated on render() -> ZERO per-frame querySelector!
  let cachedEls = {
    horizonLine: null,
    breathPhase: null,
    breathSec: null,
    cmdBreathPhase: null,
    cmdBreathSec: null,
    shell: null,
    cinemaPhrase: null,
    audioFill: null,
    audioTime: null,
    sentEls: []
  };

  // Web Audio GainNode routing (enables true volume mixing & smooth fades even on iOS Safari!)
  let audioCtx = null;
  let voiceGainNode = null;
  let ambGainNode = null;
  const connectedMediaEls = new WeakSet();

  let ambAudio = null;
  let ambAstreId = null;
  let ambFadeHandle = null;
  let studioAudio = null;
  let studioAudioKey = '';
  let customAudio = null;
  let customAudioUrl = null;
  let customAudioName = '';

  function ensureAudioGraph() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) {
        audioCtx = new AC();
        voiceGainNode = audioCtx.createGain();
        voiceGainNode.gain.value = voiceVol;
        voiceGainNode.connect(audioCtx.destination);
        ambGainNode = audioCtx.createGain();
        ambGainNode.gain.value = soundVol;
        ambGainNode.connect(audioCtx.destination);
      }
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    } catch {
      return null;
    }
  }

  function routeThroughGain(audioEl, channel, fallbackVol) {
    try {
      const ctx = ensureAudioGraph();
      const gainNode = channel === 'voice' ? voiceGainNode : ambGainNode;
      if (ctx && gainNode && !connectedMediaEls.has(audioEl)) {
        const src = ctx.createMediaElementSource(audioEl);
        src.connect(gainNode);
        connectedMediaEls.add(audioEl);
        audioEl.volume = 1;
        return true;
      }
      if (connectedMediaEls.has(audioEl)) return true;
    } catch {
      // Fallback to native element volume
    }
    audioEl.volume = Math.max(0, Math.min(1, fallbackVol));
    return false;
  }

  function applyVoiceVolume() {
    if (voiceGainNode && audioCtx) {
      voiceGainNode.gain.setTargetAtTime(voiceVol, audioCtx.currentTime, 0.04);
    }
    if (customAudio && !connectedMediaEls.has(customAudio)) customAudio.volume = voiceVol;
    if (studioAudio && !connectedMediaEls.has(studioAudio)) studioAudio.volume = voiceVol;
  }

  function applyAmbVolume(target, rampSec = 0.08, pauseOnZero = false) {
    if (ambFadeHandle) {
      clearInterval(ambFadeHandle);
      ambFadeHandle = null;
    }
    if (ambAudio && connectedMediaEls.has(ambAudio) && ambGainNode && audioCtx) {
      const now = audioCtx.currentTime;
      ambGainNode.gain.cancelScheduledValues(now);
      ambGainNode.gain.setTargetAtTime(Math.max(0.0001, target), now, rampSec);
      if (pauseOnZero && target <= 0.001) {
        ambFadeHandle = setTimeout(() => {
          if (ambAudio && (!soundOn || !playing)) ambAudio.pause();
        }, Math.round(rampSec * 3200));
      }
      return;
    }
    if (!ambAudio) return;
    const startVol = ambAudio.volume;
    const steps = 14;
    let step = 0;
    ambFadeHandle = setInterval(() => {
      step += 1;
      if (!ambAudio) {
        clearInterval(ambFadeHandle);
        ambFadeHandle = null;
        return;
      }
      ambAudio.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * (step / steps)));
      if (step >= steps) {
        clearInterval(ambFadeHandle);
        ambFadeHandle = null;
        if (pauseOnZero && target <= 0.001) ambAudio.pause();
      }
    }, 35);
  }

  function getCurrentMed() {
    return MEDITATIONS.find((m) => m.id === astreId) || MEDITATIONS[0];
  }

  function fmtSec(s) {
    if (!Number.isFinite(s) || s < 0) return '0:00';
    const m = Math.floor(s / 60);
    const r = Math.floor(s % 60);
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  function stopVoice(resetTrack = false) {
    ttsToken += 1;
    if (ttsPauseTimer) {
      clearTimeout(ttsPauseTimer);
      ttsPauseTimer = null;
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (customAudio) customAudio.pause();
    if (studioAudio) {
      studioAudio.pause();
      if (resetTrack) {
        studioAudio = null;
        studioAudioKey = '';
      }
    }
  }

  function playStepChime() {
    if (!soundOn) return;
    try {
      const ctx = ensureAudioGraph();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.013 * Math.max(0.2, soundVol), now + 0.22);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 2.6);
    } catch {
      // Ignore
    }
  }

  function syncAudioPad() {
    if (!soundOn || !playing) {
      if (ambAudio) applyAmbVolume(0, 0.25, true);
      return;
    }
    const sc = SOUNDSCAPES[astreId] || SOUNDSCAPES.mars;
    if (!ambAudio || ambAstreId !== astreId) {
      if (ambAudio) {
        ambAudio.pause();
        ambAudio = null;
      }
      ambAudio = new Audio(sc.file);
      ambAudio.loop = true;
      ambAstreId = astreId;
      routeThroughGain(ambAudio, 'amb', 0.001);
    }
    if (ambAudio.paused) ambAudio.play().catch(() => {});
    applyAmbVolume(Math.max(0.04, Math.min(1, soundVol)), 0.35, false);
  }

  function updateTeleprompter() {
    const med = getCurrentMed();
    const st = med.steps[stepIdx] || med.steps[0];
    const sentences = splitSentences(st.text);
    const activeAudio = customAudio || studioAudio;
    const { sentEls, audioFill, audioTime, cinemaPhrase } = cachedEls;

    if (!activeAudio || !Number.isFinite(activeAudio.duration) || activeAudio.duration <= 0) {
      const hasTova = Boolean(getStudioTrackUrl(astreId, stepIdx + 1));
      const hasSynth = 'speechSynthesis' in window;
      if (audioFill && (hasTova || !voiceOn)) audioFill.style.width = '0%';
      if (audioTime) {
        audioTime.textContent = voiceOn
          ? (hasTova ? 'Chargement · Tova…' : (hasSynth ? 'Voix douce active' : 'Lecture silencieuse · Ambiance Om'))
          : (hasTova ? 'Voix studio Tova prête' : (hasSynth ? 'Voix douce prête · Ambiance Om' : 'Lecture silencieuse · Ambiance Om'));
      }
      sentEls.forEach((el, idx) => {
        el.classList.toggle('is-speaking', idx === 0 && !voiceOn);
        el.classList.remove('is-spoken');
      });
      if (cinemaPhrase && sentences.length) {
        const preview = sentences[Math.min(activeSentIdx, sentences.length - 1)] || sentences[0];
        if (pendingCinemaTxt !== preview && cinemaPhrase.textContent !== preview) {
          pendingCinemaTxt = preview;
          cinemaPhrase.textContent = preview;
        }
      }
      return;
    }

    const dur = activeAudio.duration;
    const cur = Math.min(dur, activeAudio.currentTime || 0);
    if (audioFill) audioFill.style.width = `${Math.max(0, Math.min(100, (cur / dur) * 100)).toFixed(1)}%`;
    if (audioTime) audioTime.textContent = `${fmtSec(cur)} / ${fmtSec(dur)} · Tova`;

    if (!sentences.length) return;
    const leadIn = 0.85;
    const speakSpan = Math.max(1, dur - leadIn - 4.0);
    const weights = sentences.map((s) => Math.max(16, s.length + 24));
    const totalW = weights.reduce((a, b) => a + b, 0);
    let acc = leadIn;
    let idx = 0;
    for (let i = 0; i < sentences.length; i++) {
      const segDur = (weights[i] / totalW) * speakSpan;
      if (cur >= acc && cur < acc + segDur) {
        idx = i;
        break;
      }
      if (cur >= acc + segDur) idx = i;
      acc += segDur;
    }

    const changed = idx !== activeSentIdx;
    activeSentIdx = idx;

    sentEls.forEach((el, i) => {
      const isNow = voiceOn && !activeAudio.paused && i === idx;
      el.classList.toggle('is-speaking', isNow);
      el.classList.toggle('is-spoken', voiceOn && i < idx);
      if (changed && isNow && vueMode === 'commandes') {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });

    if (cinemaPhrase) {
      const targetTxt = sentences[idx] || sentences[0];
      if (targetTxt !== pendingCinemaTxt && cinemaPhrase.textContent !== targetTxt) {
        pendingCinemaTxt = targetTxt;
        if (cinemaSwapTimer) clearTimeout(cinemaSwapTimer);
        cinemaPhrase.classList.add('is-swapping');
        cinemaSwapTimer = setTimeout(() => {
          if (!cinemaPhrase.isConnected) return;
          cinemaPhrase.textContent = targetTxt;
          cinemaPhrase.classList.remove('is-swapping');
        }, 220);
      }
    }
  }

  function speakCurrentStep() {
    stopVoice(false);
    if (!voiceOn || !playing) return;
    if (customAudio) {
      routeThroughGain(customAudio, 'voice', voiceVol);
      applyVoiceVolume();
      customAudio.ontimeupdate = updateTeleprompter;
      customAudio.play().catch(() => {});
      return;
    }
    const studioUrl = getStudioTrackUrl(astreId, stepIdx + 1);
    if (studioUrl) {
      const nextKey = `${astreId}:${stepIdx + 1}`;
      if (studioAudio && studioAudioKey === nextKey && !studioAudio.ended) {
        applyVoiceVolume();
        studioAudio.play().catch(() => {});
        updateTeleprompter();
        return;
      }
      studioAudioKey = nextKey;
      studioAudio = new Audio(studioUrl);
      routeThroughGain(studioAudio, 'voice', voiceVol);
      applyVoiceVolume();
      studioAudio.addEventListener('timeupdate', updateTeleprompter);
      studioAudio.addEventListener('loadedmetadata', updateTeleprompter);
      studioAudio.addEventListener('ended', () => {
        if (!playing || !voiceOn) return;
        const med = getCurrentMed();
        if (stepIdx < med.steps.length - 1) {
          stepIdx += 1;
          activeSentIdx = 0;
          pendingCinemaTxt = '';
          render();
          playStepChime();
          speakCurrentStep();
        } else {
          playing = false;
          syncAudioPad();
          render();
        }
      });
      studioAudio.play().catch(() => {});
      return;
    }

    // Gentle sentence-by-sentence French speechSynthesis fallback for new worlds (Mercure, Vénus, Neptune)
    if (!('speechSynthesis' in window)) return;
    const med = getCurrentMed();
    const st = med.steps[stepIdx] || med.steps[0];
    const sentences = splitSentences(st.text);
    if (!sentences.length) return;
    const myToken = ++ttsToken;
    const pickFrenchVoice = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      return (
        voices.find((v) => /fr[-_]?CA/i.test(v.lang) && /Amélie|Thomas|Chantal|Google|Enhanced|Premium/i.test(v.name)) ||
        voices.find((v) => /fr/i.test(v.lang) && /Thomas|Audrey|Amélie|Marie|Google|Natural/i.test(v.name)) ||
        voices.find((v) => /^fr/i.test(v.lang)) ||
        null
      );
    };
    const speakIdx = (idx) => {
      if (myToken !== ttsToken || !playing || !voiceOn) return;
      if (idx >= sentences.length) {
        if (stepIdx < med.steps.length - 1) {
          stepIdx += 1;
          activeSentIdx = 0;
          pendingCinemaTxt = '';
          render();
          playStepChime();
          speakCurrentStep();
        } else {
          playing = false;
          syncAudioPad();
          render();
        }
        return;
      }
      activeSentIdx = idx;
      const { sentEls, audioFill, cinemaPhrase } = cachedEls;
      sentEls.forEach((el, i) => {
        el.classList.toggle('is-speaking', i === idx);
        el.classList.toggle('is-spoken', i < idx);
        if (i === idx && vueMode === 'commandes') el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
      if (audioFill) audioFill.style.width = `${(((idx + 0.5) / sentences.length) * 100).toFixed(1)}%`;
      if (cinemaPhrase && sentences[idx]) {
        cinemaPhrase.textContent = sentences[idx];
      }
      const utt = new SpeechSynthesisUtterance(sentences[idx]);
      const v = pickFrenchVoice();
      if (v) utt.voice = v;
      utt.lang = v?.lang || 'fr-CA';
      utt.rate = 0.88;
      utt.pitch = 0.96;
      utt.volume = Math.max(0.05, Math.min(1, voiceVol));
      utt.onend = () => {
        if (myToken !== ttsToken || !playing || !voiceOn) return;
        ttsPauseTimer = setTimeout(() => speakIdx(idx + 1), 1800);
      };
      utt.onerror = () => {
        if (myToken !== ttsToken) return;
      };
      window.speechSynthesis.speak(utt);
    };
    speakIdx(Math.min(activeSentIdx, sentences.length - 1));
  }

  function getContinuousBreath(nowMs) {
    const phases = RHYTHMS[rhythmKey].phases;
    const totalMs = phases.reduce((acc, p) => acc + p.sec * 1000, 0);
    const elapsed = playing ? (nowMs - breathStartMs + pausedBreathOffsetMs) : pausedBreathOffsetMs;
    let pos = ((elapsed % totalMs) + totalMs) % totalMs;
    for (const ph of phases) {
      const phMs = ph.sec * 1000;
      if (pos < phMs) {
        const frac = pos / phMs;
        let progress = 0.5;
        if (ph.kind === 'in') progress = 0.5 - 0.5 * Math.cos(Math.PI * frac);
        else if (ph.kind === 'hold_in') progress = 1.0;
        else if (ph.kind === 'out') progress = 0.5 + 0.5 * Math.cos(Math.PI * frac);
        else progress = 0.0;
        const left = Math.max(1, Math.ceil((phMs - pos) / 1000));
        return { name: ph.name, left, progress };
      }
      pos -= phMs;
    }
    return { name: 'Inspirez', left: 5, progress: 0.5 };
  }

  // Pre-allocated frame telemetry object (ZERO per-frame GC allocations at 120Hz!)
  const frameTelemetry = { breath: 0.5, audioProgress: 0 };
  let silentElapsedMs = 0;
  let lastFrameNowMs = performance.now();
  let lastChoreoKey = '';

  // Called once per frame inside the SINGLE stage rAF loop (zero extra rAF, zero querySelector!)
  function handleStageFrame(nowMs) {
    const b = getContinuousBreath(nowMs);
    const { horizonLine, breathPhase, breathSec, cmdBreathPhase, cmdBreathSec } = cachedEls;
    if (horizonLine) {
      horizonLine.style.transform = `scaleX(${(0.16 + b.progress * 0.84).toFixed(4)})`;
      horizonLine.style.opacity = (0.45 + b.progress * 0.55).toFixed(3);
    }
    const upName = b.name.toUpperCase();
    const secTxt = `· ${b.left} s`;
    if (breathPhase && breathPhase.textContent !== upName) breathPhase.textContent = upName;
    if (breathSec && breathSec.textContent !== secTxt) breathSec.textContent = secTxt;
    if (cmdBreathPhase && cmdBreathPhase.textContent !== upName) cmdBreathPhase.textContent = upName;
    if (cmdBreathSec && cmdBreathSec.textContent !== secTxt) cmdBreathSec.textContent = secTxt;

    // Live audio-clock choreography: Tova's recorded audio drives every visual cue!
    const key = `${astreId}:${stepIdx}`;
    if (key !== lastChoreoKey) {
      lastChoreoKey = key;
      silentElapsedMs = 0;
      lastFrameNowMs = nowMs;
    } else {
      const dtMs = Math.min(120, Math.max(0, nowMs - lastFrameNowMs));
      lastFrameNowMs = nowMs;
      if (playing) silentElapsedMs += dtMs;
    }
    const activeAudio = customAudio || studioAudio;
    let prog = 0;
    if (voiceOn && activeAudio && Number.isFinite(activeAudio.duration) && activeAudio.duration > 0) {
      prog = Math.max(0, Math.min(1, (activeAudio.currentTime || 0) / activeAudio.duration));
    } else {
      // Gentle 34-second pause-aware silent cinema arc when Voice is OFF!
      prog = Math.min(1, (silentElapsedMs * 0.001) / 34.0);
    }
    frameTelemetry.breath = b.progress;
    frameTelemetry.audioProgress = prog;
    return frameTelemetry;
  }

  function measureAndSyncSky() {
    if (!stage) return;
    const skyEl = modalRoot.querySelector('#med-sky-tap');
    if (skyEl && vueMode === 'commandes') {
      const r = skyEl.getBoundingClientRect();
      stage.setState({ astreId, stepIdx, vueMode, playing, skyLeft: r.left, skyRight: r.right, skyTop: r.top, skyBottom: r.bottom });
    } else {
      stage.setState({ astreId, stepIdx, vueMode, playing });
    }
  }

  function bumpWakeImmersion(fromPointerDown = false) {
    if (vueMode === 'commandes') return;
    if (fromPointerDown && cachedEls.shell?.classList.contains('is-quiet-ui')) {
      // Prevent an accidental ghost-click on an invisible top button when tapping to wake Contempler!
      wakeGuardUntil = performance.now() + 260;
    }
    if (cachedEls.shell) cachedEls.shell.classList.remove('is-quiet-ui');
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (cachedEls.shell && vueMode !== 'commandes') cachedEls.shell.classList.add('is-quiet-ui');
    }, 3200);
  }

  function setVueMode(nextMode) {
    vueMode = nextMode;
    mixerOpen = false;
    pendingCinemaTxt = '';
    render();
    if (vueMode !== 'commandes') bumpWakeImmersion();
  }

  function teardown() {
    stopVoice(true);
    document.body.style.overflow = prevBodyOverflow;
    document.documentElement.style.overflow = prevHtmlOverflow;
    if (cinemaSwapTimer) clearTimeout(cinemaSwapTimer);
    if (customAudioUrl) {
      URL.revokeObjectURL(customAudioUrl);
      customAudioUrl = null;
    }
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
    if (reducedBreathTimer) {
      clearInterval(reducedBreathTimer);
      reducedBreathTimer = null;
    }
    if (stage) {
      stage.destroy();
      stage = null;
    }
    if (ambFadeHandle) {
      clearInterval(ambFadeHandle);
      clearTimeout(ambFadeHandle);
      ambFadeHandle = null;
    }
    if (ambAudio) {
      ambAudio.pause();
      ambAudio = null;
      ambAstreId = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
      voiceGainNode = null;
      ambGainNode = null;
    }
    if (keyHandler) {
      document.removeEventListener('keydown', keyHandler, true);
      keyHandler = null;
    }
    if (pointerHandler) {
      modalRoot.removeEventListener('pointermove', pointerHandler);
      modalRoot.removeEventListener('pointerdown', pointerHandler);
      pointerHandler = null;
    }
    if (clickGuardHandler) {
      modalRoot.removeEventListener('click', clickGuardHandler, true);
      clickGuardHandler = null;
    }
    if (outsideMixerHandler) {
      modalRoot.removeEventListener('pointerdown', outsideMixerHandler);
      outsideMixerHandler = null;
    }
    if (resizeSkyHandler) {
      window.removeEventListener('resize', resizeSkyHandler);
      window.removeEventListener('orientationchange', resizeSkyHandler);
      window.visualViewport?.removeEventListener('resize', resizeSkyHandler);
      resizeSkyHandler = null;
    }
  }

  function render() {
    const med = getCurrentMed();
    const st = med.steps[stepIdx] || med.steps[0];
    const sc = SOUNDSCAPES[astreId] || SOUNDSCAPES.mars;
    const sentences = splitSentences(st.text);

    // Preserve horizontal scroll position of the planet strip across re-renders!
    const prevPlanetScroll = modalRoot.querySelector('.med-v11-planets')?.scrollLeft || 0;

    if (!modalRoot.querySelector('#med-cosmos-bg')) {
      modalRoot.innerHTML = `<canvas id="med-shader-bg" class="med-shader-bg"></canvas><canvas id="med-cosmos-bg" class="med-cosmos-bg"></canvas><div id="med-ui-layer" class="med-ui-layer"></div>`;
      stage = createMeditationStage(modalRoot.querySelector('#med-cosmos-bg'), {
        shaderCanvas: modalRoot.querySelector('#med-shader-bg'),
        onFrame: handleStageFrame
      });
    }

    const uiLayer = modalRoot.querySelector('#med-ui-layer');
    uiLayer.innerHTML = `
      <div class="med-v11-shell" data-vue="${vueMode}" data-astre="${astreId}">
        <!-- IMMERSION / CONTEMPLER FLOATING BAR (mutually exclusive with commandes top bar -> ZERO overlap!) -->
        ${vueMode !== 'commandes'
          ? `<div class="med-immersion-top">
              <button class="med-glass-pill med-restore-pill" id="med-restore-btn">
                ${SVG_ICONS.menu}<span>Commandes</span>
              </button>
              <div class="med-immersion-quick">
                ${vueMode === 'phrase'
                  ? `<button class="med-glass-pill" id="med-to-image" aria-label="Mode Contempler" title="L’astre seul, sans un mot">${SVG_ICONS.eye}<span class="med-lbl-desk">Contempler</span></button>`
                  : `<button class="med-glass-pill" id="med-to-phrase" aria-label="Afficher les phrases" title="Afficher les phrases">${SVG_ICONS.sparkle}<span class="med-lbl-desk">Phrases</span></button>`}
                <button class="med-glass-icon" id="med-imm-play" aria-label="${playing ? 'Pause' : 'Reprendre'}">${playing ? SVG_ICONS.pause : SVG_ICONS.play}</button>
                <button class="med-glass-icon" id="med-close-imm" aria-label="Fermer">${SVG_ICONS.close}</button>
              </div>
            </div>`
          : ''}

        <!-- TIER 1: COMMANDES -->
        ${vueMode === 'commandes'
          ? `
          <header class="med-v11-top">
            <div class="med-v11-top-row">
              <div class="med-v11-brand">
                <span class="med-v11-kicker">OBSERVATOIRE · SANCTUAIRE</span>
                <h3>${esc(med.subtitle)}</h3>
              </div>
              <div class="med-v11-mode-actions">
                <button class="med-glass-pill" id="med-btn-phrase" aria-label="Mode Immersion" title="Mode cinéma avec phrase synchronisée (touche F)">${SVG_ICONS.sparkle}<span class="med-lbl-desk">Immersion</span></button>
                <button class="med-glass-pill" id="med-btn-image" aria-label="Mode Contempler" title="L’astre seul, sans un mot (touche C)">${SVG_ICONS.eye}<span class="med-lbl-desk">Contempler</span></button>
                <button class="med-glass-icon" id="med-close" aria-label="Fermer la méditation">${SVG_ICONS.close}</button>
              </div>
            </div>

            <div class="med-v11-planets" role="tablist" aria-label="Choisir un astre">
              ${MEDITATIONS.map(
                (m) => `
                <button role="tab" aria-selected="${m.id === astreId ? 'true' : 'false'}" class="med-v11-chip ${m.id === astreId ? 'is-active' : ''}" data-med-astre="${m.id}">
                  <img src="${getPlanetImageUrl(m.id)}" alt="" class="med-chip-img" />
                  <span>${esc(m.name)}</span>
                </button>
              `
              ).join('')}
            </div>
          </header>

          <!-- OPEN SKY SPACER: planet is mathematically centered inside this exact rect! -->
          <div class="med-v11-sky" id="med-sky-tap" title="Cliquer pour passer en mode Immersion">
            <div class="med-sky-breath-chip" id="med-cmd-breath"><span id="med-cmd-breath-phase">INSPIREZ</span> <span class="med-breath-sec" id="med-cmd-breath-sec">· 5 s</span></div>
          </div>

          <!-- EDITORIAL CONTENT LAYER -->
          <section class="med-v11-reading">
            <div class="med-v11-step-head">
              <button class="med-step-arrow" id="med-prev" ${stepIdx === 0 ? 'disabled' : ''} aria-label="Étape précédente">${SVG_ICONS.prev}</button>
              <div class="med-step-meta">
                <span class="med-step-roman">ÉTAPE ${ROMAN[stepIdx] || stepIdx + 1} / ${med.steps.length}</span>
                <strong>${esc(st.title)}</strong>
              </div>
              <button class="med-step-arrow" id="med-next" ${stepIdx === med.steps.length - 1 ? 'disabled' : ''} aria-label="Étape suivante">${SVG_ICONS.next}</button>
            </div>

            <div class="med-v11-scrubber" id="med-audio-scrubber" title="Cliquer pour avancer dans cette étape">
              <div class="med-audio-prog-track"><div class="med-audio-prog-fill" id="med-audio-prog-fill"></div></div>
              <span class="med-audio-time" id="med-audio-time">${getStudioTrackUrl(astreId, stepIdx + 1) ? (voiceOn ? 'Prêt · Tova' : 'Voix studio Tova prête') : ('speechSynthesis' in window ? (voiceOn ? 'Voix douce active' : 'Voix douce prête · Ambiance Om') : 'Lecture silencieuse · Ambiance Om')}</span>
            </div>

            ${stepIdx === 0 && med.culturalWink
              ? `<p class="med-cultural-wink"><span class="med-era-dot">${esc(med.era || 'Mémoire ancienne')}</span> ${esc(med.culturalWink)}</p>`
              : ''}

            <div class="med-narrative" id="med-narrative">
              <p class="med-serif-flow">
                ${sentences.map((s, idx) => `<span class="med-sent" data-sidx="${idx}">${esc(s)} </span>`).join('')}
              </p>
            </div>

            <div class="med-v11-fact">
              <button class="med-fact-toggle" id="med-fact-toggle" aria-expanded="${factOpen ? 'true' : 'false'}">
                <span class="fact-tag">✦ Science &amp; mémoire · ${esc(med.era || sc.label)}</span>
                <span>${factOpen ? '▾' : '▸'}</span>
              </button>
              ${factOpen
                ? `<p class="med-fact-body">${esc(st.fact)}</p>${med.culturalNote ? `<p class="med-fact-cultural"><strong>${esc(med.era || 'Mémoire')} ·</strong> ${esc(med.culturalNote)}</p>` : ''}`
                : ''}
            </div>
          </section>

          <!-- FLOATING LIQUID GLASS RÉGLAGES & MIXER POPOVER -->
          ${mixerOpen
            ? `<div class="med-v11-mixer-pop" id="med-mixer-pop" role="dialog" aria-label="Réglages sonores et souffle">
                <div class="med-mixer-head">
                  <strong>Souffle &amp; Équilibre sonore</strong>
                  <button class="med-glass-icon-xs" id="med-mixer-close" aria-label="Fermer">${SVG_ICONS.close}</button>
                </div>
                <div class="med-rhythm-pills" role="group" aria-label="Rythme respiratoire">
                  ${Object.entries(RHYTHMS)
                    .map(([k, r]) => {
                      const titleWord = r.label.split(' ')[0];
                      return `<button class="med-rhythm-pill ${k === rhythmKey ? 'is-active' : ''}" data-rhythm="${k}"><strong>${esc(titleWord)}</strong><small>${esc(r.short)}</small></button>`;
                    })
                    .join('')}
                </div>
                <div class="med-rhythm-hint">${esc(RHYTHMS[rhythmKey].hint)}</div>
                <label class="mixer-lbl">${getStudioTrackUrl(astreId, stepIdx + 1) ? 'Voix Tova' : 'Voix douce'} (${Math.round(voiceVol * 100)} %)
                  <input type="range" id="med-vol-voice" min="0" max="1" step="0.05" value="${voiceVol}" />
                </label>
                <label class="mixer-lbl">Ambiance ${esc(med.name)} (${Math.round(soundVol * 100)} %)
                  <input type="range" id="med-vol-sound" min="0" max="1" step="0.05" value="${soundVol}" />
                </label>
                <div class="med-audio-upload-row">
                  <label class="med-upload-btn" for="med-audio-file">${SVG_ICONS.upload}<span>Piste perso (.m4a / .mp3)</span></label>
                  <input type="file" id="med-audio-file" accept="audio/*" class="hidden" />
                  <small>${customAudioName ? `Active : ${esc(customAudioName)}` : (getStudioTrackUrl(astreId, stepIdx + 1) ? '50 pistes Tova incluses hors-ligne' : 'Voix système douce · Ambiance Om hors-ligne')}</small>
                </div>
              </div>`
            : ''}

          <!-- FLOATING LIQUID GLASS BOTTOM DOCK (4 spacious 44pt buttons -> ZERO mobile crowding!) -->
          <footer class="med-v11-dock">
            <button class="med-dock-primary" id="med-play" aria-label="${playing ? 'Mettre en pause' : 'Reprendre'}">
              ${playing ? SVG_ICONS.pause : SVG_ICONS.play}<span>${playing ? 'Pause' : 'Reprendre'}</span>
            </button>
            <button class="med-dock-btn ${voiceOn ? 'is-on' : ''}" id="med-voice" aria-pressed="${voiceOn ? 'true' : 'false'}" aria-label="${voiceOn ? 'Couper la voix Tova' : 'Activer la voix Tova'}">
              ${voiceOn ? SVG_ICONS.micOn : SVG_ICONS.micOff}<span>Voix</span>
            </button>
            <button class="med-dock-btn ${soundOn ? 'is-on' : ''}" id="med-sound" aria-pressed="${soundOn ? 'true' : 'false'}" aria-label="${soundOn ? 'Couper l’ambiance sonore' : 'Activer l’ambiance sonore'}">
              ${soundOn ? SVG_ICONS.soundOn : SVG_ICONS.soundOff}<span>Son</span>
            </button>
            <button class="med-dock-btn ${mixerOpen ? 'is-on' : ''}" id="med-mixer-toggle" aria-expanded="${mixerOpen ? 'true' : 'false'}" aria-label="Réglages du souffle et des volumes">
              ${SVG_ICONS.sliders}<span>${esc(RHYTHMS[rhythmKey].short)}</span>
            </button>
          </footer>
          `
          : ''}

        <!-- TIER 2: PHRASE / IMMERSION CINÉMA -->
        ${vueMode === 'phrase'
          ? `
          <div class="med-cinema-stage" id="med-cinema-stage">
            <div class="med-cinema-lower">
              <div class="med-cinema-etape">ÉTAPE ${ROMAN[stepIdx] || stepIdx + 1} · ${esc(st.title.toUpperCase())}</div>
              <p class="med-cinema-phrase" id="med-cinema-phrase">${esc(sentences[Math.min(activeSentIdx, sentences.length - 1)] || sentences[0] || '')}</p>
              <div class="med-horizon-wrap" aria-hidden="true">
                <div class="med-horizon-track">
                  <div class="med-horizon-line" id="med-horizon-line"></div>
                </div>
                <div class="med-breath-word" id="med-breath-word"><span id="med-breath-phase">INSPIREZ</span> <span class="med-breath-sec" id="med-breath-sec">· 5 s</span></div>
              </div>
              <div class="med-cinema-step-dots">
                <button class="med-dot-nav" id="med-imm-prev" ${stepIdx === 0 ? 'disabled' : ''} aria-label="Étape précédente">${SVG_ICONS.prev}</button>
                ${med.steps.map((_, i) => `<button class="med-step-dot ${i === stepIdx ? 'is-active' : ''}" data-jump-step="${i}" aria-label="Étape ${i + 1}"><span class="med-dot-core"></span></button>`).join('')}
                <button class="med-dot-nav" id="med-imm-next" ${stepIdx === med.steps.length - 1 ? 'disabled' : ''} aria-label="Étape suivante">${SVG_ICONS.next}</button>
              </div>
            </div>
          </div>
          `
          : ''}

        <!-- TIER 3: IMAGE / CONTEMPLER ("L'astre seul, sans un mot") -->
        ${vueMode === 'image' ? '<div class="med-pure-cosmos-tap" id="med-pure-tap"></div>' : ''}
      </div>
    `;

    // Restore horizontal planet strip scroll without jump
    const planetStrip = uiLayer.querySelector('.med-v11-planets');
    if (planetStrip && prevPlanetScroll > 0) planetStrip.scrollLeft = prevPlanetScroll;

    // Cache live DOM refs for zero-querySelector 120Hz loop
    cachedEls = {
      horizonLine: uiLayer.querySelector('#med-horizon-line'),
      breathPhase: uiLayer.querySelector('#med-breath-phase'),
      breathSec: uiLayer.querySelector('#med-breath-sec'),
      cmdBreathPhase: uiLayer.querySelector('#med-cmd-breath-phase'),
      cmdBreathSec: uiLayer.querySelector('#med-cmd-breath-sec'),
      shell: uiLayer.querySelector('.med-v11-shell'),
      cinemaPhrase: uiLayer.querySelector('#med-cinema-phrase'),
      audioFill: uiLayer.querySelector('#med-audio-prog-fill'),
      audioTime: uiLayer.querySelector('#med-audio-time'),
      sentEls: Array.from(uiLayer.querySelectorAll('.med-narrative .med-sent'))
    };

    // Measure actual `.med-v11-sky` after paint and sync exact planet centering!
    measureAndSyncSky();
    requestAnimationFrame(measureAndSyncSky);

    // --- Event bindings ---
    const doClose = () => {
      teardown();
      onClose();
    };
    uiLayer.querySelector('#med-close')?.addEventListener('click', doClose);
    uiLayer.querySelector('#med-close-imm')?.addEventListener('click', doClose);

    uiLayer.querySelector('#med-btn-phrase')?.addEventListener('click', () => setVueMode('phrase'));
    uiLayer.querySelector('#med-btn-image')?.addEventListener('click', () => setVueMode('image'));
    uiLayer.querySelector('#med-restore-btn')?.addEventListener('click', () => setVueMode('commandes'));
    uiLayer.querySelector('#med-to-image')?.addEventListener('click', () => setVueMode('image'));
    uiLayer.querySelector('#med-to-phrase')?.addEventListener('click', () => setVueMode('phrase'));

    uiLayer.querySelector('#med-sky-tap')?.addEventListener('click', () => setVueMode('phrase'));
    uiLayer.querySelector('#med-pure-tap')?.addEventListener('click', () => bumpWakeImmersion());

    const togglePlay = () => {
      const now = performance.now();
      if (playing) pausedBreathOffsetMs += now - breathStartMs;
      else breathStartMs = now;
      lastFrameNowMs = now;
      playing = !playing;
      syncAudioPad();
      if (playing && voiceOn) speakCurrentStep();
      else stopVoice(false);
      render();
      if (vueMode !== 'commandes') bumpWakeImmersion(false);
    };
    uiLayer.querySelector('#med-play')?.addEventListener('click', togglePlay);
    uiLayer.querySelector('#med-imm-play')?.addEventListener('click', togglePlay);

    uiLayer.querySelector('#med-voice')?.addEventListener('click', () => {
      voiceOn = !voiceOn;
      const activeAudio = customAudio || studioAudio;
      if (!voiceOn && activeAudio && Number.isFinite(activeAudio.duration) && activeAudio.duration > 0) {
        // Seamless handoff from Tova audio clock to silent cinema clock (zero freeze & zero jump!)
        silentElapsedMs = (activeAudio.currentTime / activeAudio.duration) * 34000;
        lastFrameNowMs = performance.now();
      }
      if (playing && voiceOn) speakCurrentStep();
      else stopVoice(false);
      render();
    });

    uiLayer.querySelector('#med-sound')?.addEventListener('click', () => {
      soundOn = !soundOn;
      syncAudioPad();
      if (soundOn) playStepChime();
      render();
    });

    uiLayer.querySelector('#med-mixer-toggle')?.addEventListener('click', () => {
      mixerOpen = !mixerOpen;
      render();
    });
    uiLayer.querySelector('#med-mixer-close')?.addEventListener('click', () => {
      mixerOpen = false;
      render();
    });

    uiLayer.querySelectorAll('[data-rhythm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        rhythmKey = btn.getAttribute('data-rhythm');
        rhythmUserLocked = true;
        breathStartMs = performance.now();
        pausedBreathOffsetMs = 0;
        render();
      });
    });

    uiLayer.querySelector('#med-vol-voice')?.addEventListener('input', (e) => {
      voiceVol = Number(e.target.value);
      applyVoiceVolume();
      const lbl = e.target.closest('label');
      const vName = getStudioTrackUrl(astreId, stepIdx + 1) ? 'Voix Tova' : 'Voix douce';
      if (lbl && lbl.firstChild) lbl.firstChild.textContent = `${vName} (${Math.round(voiceVol * 100)} %) `;
    });

    uiLayer.querySelector('#med-vol-sound')?.addEventListener('input', (e) => {
      soundVol = Number(e.target.value);
      if (soundOn && playing) applyAmbVolume(Math.max(0.04, Math.min(1, soundVol)), 0.05, false);
      const lbl = e.target.closest('label');
      if (lbl && lbl.firstChild) lbl.firstChild.textContent = `Ambiance ${med.name} (${Math.round(soundVol * 100)} %) `;
    });

    uiLayer.querySelector('#med-fact-toggle')?.addEventListener('click', () => {
      factOpen = !factOpen;
      render();
    });

    const goStep = (nextIdx) => {
      const clamped = Math.max(0, Math.min(med.steps.length - 1, nextIdx));
      if (clamped === stepIdx) return;
      stepIdx = clamped;
      activeSentIdx = 0;
      pendingCinemaTxt = '';
      stopVoice(true);
      render();
      playStepChime();
      if (playing && voiceOn) speakCurrentStep();
      if (vueMode !== 'commandes') bumpWakeImmersion(false);
    };

    uiLayer.querySelector('#med-prev')?.addEventListener('click', () => goStep(stepIdx - 1));
    uiLayer.querySelector('#med-next')?.addEventListener('click', () => goStep(stepIdx + 1));
    uiLayer.querySelector('#med-imm-prev')?.addEventListener('click', () => goStep(stepIdx - 1));
    uiLayer.querySelector('#med-imm-next')?.addEventListener('click', () => goStep(stepIdx + 1));
    uiLayer.querySelectorAll('[data-jump-step]').forEach((b) => {
      b.addEventListener('click', () => goStep(Number(b.getAttribute('data-jump-step'))));
    });

    uiLayer.querySelectorAll('[data-med-astre]').forEach((b) => {
      b.addEventListener('click', () => {
        const nextId = b.getAttribute('data-med-astre');
        if (nextId === astreId) return;
        astreId = nextId;
        stepIdx = 0;
        activeSentIdx = 0;
        pendingCinemaTxt = '';
        const nextMed = MEDITATIONS.find((m) => m.id === astreId);
        if (!rhythmUserLocked && nextMed?.defaultRhythm && RHYTHMS[nextMed.defaultRhythm]) {
          rhythmKey = nextMed.defaultRhythm;
          breathStartMs = performance.now();
          pausedBreathOffsetMs = 0;
        }
        stopVoice(true);
        render();
        if (playing) {
          syncAudioPad();
          if (voiceOn) speakCurrentStep();
        }
      });
    });

    uiLayer.querySelector('#med-audio-scrubber')?.addEventListener('click', (e) => {
      if (!voiceOn) {
        voiceOn = true;
        playing = true;
        speakCurrentStep();
        render();
        return;
      }
      const activeAudio = customAudio || studioAudio;
      if (!activeAudio || !Number.isFinite(activeAudio.duration) || activeAudio.duration <= 0) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      activeAudio.currentTime = ratio * activeAudio.duration;
      updateTeleprompter();
    });

    uiLayer.querySelector('#med-audio-file')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (customAudio) customAudio.pause();
      if (customAudioUrl) URL.revokeObjectURL(customAudioUrl);
      customAudioUrl = URL.createObjectURL(file);
      customAudio = new Audio(customAudioUrl);
      routeThroughGain(customAudio, 'voice', voiceVol);
      applyVoiceVolume();
      customAudio.ontimeupdate = updateTeleprompter;
      customAudioName = file.name;
      voiceOn = true;
      if (playing) customAudio.play().catch(() => {});
      render();
    });

    updateTeleprompter();
  }

  return {
    open(initialAstreId) {
      if (initialAstreId && MEDITATIONS.some((m) => m.id === initialAstreId)) {
        astreId = initialAstreId;
      }
      prevBodyOverflow = document.body.style.overflow;
      prevHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';

      stepIdx = 0;
      activeSentIdx = 0;
      const openMed = MEDITATIONS.find((m) => m.id === astreId);
      if (openMed?.defaultRhythm && RHYTHMS[openMed.defaultRhythm]) {
        rhythmKey = openMed.defaultRhythm;
      }
      rhythmUserLocked = false;
      pendingCinemaTxt = '';
      vueMode = 'commandes';
      playing = true;
      mixerOpen = false;
      breathStartMs = performance.now();
      pausedBreathOffsetMs = 0;
      silentElapsedMs = 0;
      lastFrameNowMs = breathStartMs;
      lastChoreoKey = '';
      render();

      pointerHandler = (e) => bumpWakeImmersion(e.type === 'pointerdown');
      modalRoot.addEventListener('pointermove', pointerHandler);
      modalRoot.addEventListener('pointerdown', pointerHandler);

      clickGuardHandler = (e) => {
        if (performance.now() < wakeGuardUntil) {
          e.stopImmediatePropagation();
          e.preventDefault();
        }
      };
      modalRoot.addEventListener('click', clickGuardHandler, true);

      outsideMixerHandler = (e) => {
        if (!mixerOpen) return;
        const pop = modalRoot.querySelector('#med-mixer-pop');
        const btn = modalRoot.querySelector('#med-mixer-toggle');
        if (pop && !pop.contains(e.target) && (!btn || !btn.contains(e.target))) {
          mixerOpen = false;
          render();
        }
      };
      modalRoot.addEventListener('pointerdown', outsideMixerHandler);

      // Calm text-only breath cadence under prefers-reduced-motion: reduce
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
        reducedBreathTimer = setInterval(() => {
          if (playing) handleStageFrame(performance.now());
        }, 1000);
      }

      resizeSkyHandler = () => {
        measureAndSyncSky();
        setTimeout(measureAndSyncSky, 160);
        setTimeout(measureAndSyncSky, 400);
      };
      window.addEventListener('resize', resizeSkyHandler);
      window.addEventListener('orientationchange', resizeSkyHandler);
      window.visualViewport?.addEventListener('resize', resizeSkyHandler);

      keyHandler = (e) => {
        if (modalRoot.classList.contains('hidden')) return;
        if (e.key === 'Escape') {
          if (mixerOpen) {
            e.stopImmediatePropagation();
            e.preventDefault();
            mixerOpen = false;
            render();
            return;
          }
          if (vueMode !== 'commandes') {
            e.stopImmediatePropagation();
            e.preventDefault();
            setVueMode('commandes');
          }
          return;
        }
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
        if (e.key === ' ' || e.code === 'Space') {
          e.preventDefault();
          modalRoot.querySelector('#med-play, #med-imm-play')?.click();
        } else if (e.key === 'ArrowRight') {
          modalRoot.querySelector('#med-next, #med-imm-next')?.click();
        } else if (e.key === 'ArrowLeft') {
          modalRoot.querySelector('#med-prev, #med-imm-prev')?.click();
        } else if (e.key.toLowerCase() === 'f') {
          setVueMode(vueMode === 'phrase' ? 'commandes' : 'phrase');
        } else if (e.key.toLowerCase() === 'c') {
          setVueMode(vueMode === 'image' ? 'commandes' : 'image');
        }
      };
      document.addEventListener('keydown', keyHandler, true);
    },
    destroy: teardown
  };
}
