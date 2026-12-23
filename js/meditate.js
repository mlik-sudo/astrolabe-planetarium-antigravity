// ============================================================================
// GUIDED MEDITATION SANCTUARY V9 — FULL-BLEED COSMIC CANVAS + GLASS CARD
// - Animated deep-space starfield & slow nebula canvas filling 100% viewport
// - High-res photorealistic floating planet + Mars Step 4 blue sunset & Pluto Step 4 blue haze
// - Poetic animated line reveal (never breaks click targets!) + collapsible Repère scientifique
// - Multi-source audio: pre-recorded studio MP3 (`/voix/<id>-1.mp3`, cached offline via sw.js HTTP 206),
//   local `.m4a/.mp3` upload, OR enhanced Web Speech API + 3-harmonic breathing space pad
// - Mobile-first (iPhone 390px) sticky bottom controls + 👁 Contempler stillness mode
// ============================================================================

import { MEDITATIONS, getPlanetImageUrl } from './celestial.js';

const RHYTHMS = {
  '5-5': { label: 'Cohérence 5-5', phases: [{ name: 'Inspirez', sec: 5 }, { name: 'Expirez', sec: 5 }] },
  '4-6': { label: 'Calme 4-6', phases: [{ name: 'Inspirez', sec: 4 }, { name: 'Expirez', sec: 6 }] },
  '4-4-4-4': {
    label: 'Carré 4-4-4-4',
    phases: [
      { name: 'Inspirez', sec: 4 },
      { name: 'Retenez', sec: 4 },
      { name: 'Expirez', sec: 4 },
      { name: 'Pause', sec: 4 }
    ]
  }
};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Explicit manifest of pre-recorded studio voice tracks in `./voix/` (avoids 404 console probes!)
// Maps planet ID -> { [stepNumber 1..5]: './voix/<file>' }
const STUDIO_VOICE_MANIFEST = {
  mars: {
    1: './voix/mars-1.m4a',
    2: './voix/mars-2.m4a',
    3: './voix/mars-3.m4a',
    4: './voix/mars-4.m4a',
    5: './voix/mars-5.m4a'
  },
  pluton: {
    1: './voix/pluton-1.m4a',
    2: './voix/pluton-2.m4a',
    3: './voix/pluton-3.m4a',
    4: './voix/pluton-4.m4a',
    5: './voix/pluton-5.m4a'
  },
  terre: {
    1: './voix/terre-1.m4a',
    2: './voix/terre-2.m4a',
    3: './voix/terre-3.m4a',
    4: './voix/terre-4.m4a',
    5: './voix/terre-5.m4a'
  },
  lune: {
    1: './voix/lune-1.m4a',
    2: './voix/lune-2.m4a',
    3: './voix/lune-3.m4a',
    4: './voix/lune-4.m4a',
    5: './voix/lune-5.m4a'
  },
  saturne: {
    1: './voix/saturne-1.m4a',
    2: './voix/saturne-2.m4a',
    3: './voix/saturne-3.m4a',
    4: './voix/saturne-4.m4a',
    5: './voix/saturne-5.m4a'
  },
  jupiter: {
    1: './voix/jupiter-1.m4a',
    2: './voix/jupiter-2.m4a',
    3: './voix/jupiter-3.m4a',
    4: './voix/jupiter-4.m4a',
    5: './voix/jupiter-5.m4a'
  },
  soleil: {
    1: './voix/soleil-1.m4a',
    2: './voix/soleil-2.m4a',
    3: './voix/soleil-3.m4a',
    4: './voix/soleil-4.m4a',
    5: './voix/soleil-5.m4a'
  }
};

function hasStudioPlanet(id) {
  const entry = STUDIO_VOICE_MANIFEST[id];
  return Boolean(entry && Object.keys(entry).length > 0);
}

function getStudioTrackUrl(id, stepNumber) {
  return STUDIO_VOICE_MANIFEST[id]?.[stepNumber] || null;
}

// Studio-rendered wide-stereo planetary ambient loops in `./voix/amb-<id>.m4a`
const SOUNDSCAPES = {
  mars: { label: 'Crépuscule martien · nappe chaude & souffle doux', file: './voix/amb-mars.m4a' },
  pluton: { label: 'Horizon bleu de Pluton · velours cristallin', file: './voix/amb-pluton.m4a' },
  terre: { label: 'Oasis terrestre · houle d’océan apaisante', file: './voix/amb-terre.m4a' },
  saturne: { label: 'Anneaux de Saturne · harmoniques dorées', file: './voix/amb-saturne.m4a' },
  lune: { label: 'Silence lunaire · calme profond et feutré', file: './voix/amb-lune.m4a' },
  jupiter: { label: 'Cathédrale jovienne · souffle ample et grave', file: './voix/amb-jupiter.m4a' },
  soleil: { label: 'Chaleur solaire · résonance dorée', file: './voix/amb-soleil.m4a' }
};

export function createMeditationController({ modalRoot, onClose }) {
  let astreId = 'mars';
  let stepIdx = 0;
  let durationMin = 3;
  let rhythmKey = '5-5';
  let playing = true;
  let voiceOn = false;
  let soundOn = false;
  let voiceVol = 0.95;
  let soundVol = 0.38;
  let contemplation = false;
  let factOpen = true;
  let elapsedSec = 0;
  let breathSec = 0;

  let timerHandle = null;
  let rafHandle = null;
  let resizeHandler = null;
  let audioCtx = null;
  let ambAudio = null;
  let ambAstreId = null;
  let ambFadeHandle = null;
  let studioAudio = null;
  let studioAudioKey = '';
  let customAudio = null;
  let customAudioUrl = null;
  let customAudioName = '';

  function getCurrentMed() {
    return MEDITATIONS.find((m) => m.id === astreId) || MEDITATIONS[0];
  }

  function syncElapsedToStep(idx) {
    const med = getCurrentMed();
    const totalSec = durationMin * 60;
    elapsedSec = Math.floor((idx / med.steps.length) * totalSec);
  }

  function stopVoice() {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (customAudio) customAudio.pause();
    if (studioAudio) studioAudio.pause();
  }

  function fmtAudioSec(s) {
    if (!Number.isFinite(s) || s < 0) return '0:00';
    const m = Math.floor(s / 60);
    const r = Math.floor(s % 60);
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  function updateTeleprompter() {
    const activeAudio = customAudio || studioAudio;
    const lines = modalRoot.querySelectorAll('.med-narrative .poetic-line');
    const fill = modalRoot.querySelector('#med-audio-prog-fill');
    const lbl = modalRoot.querySelector('#med-audio-time');
    if (!activeAudio || !Number.isFinite(activeAudio.duration) || activeAudio.duration <= 0) {
      if (fill) fill.style.width = '0%';
      if (lbl) lbl.textContent = voiceOn ? 'Prêt · Tova Studio' : 'Voix en pause';
      lines.forEach((el) => el.classList.remove('is-speaking', 'is-spoken'));
      return;
    }
    const dur = activeAudio.duration;
    const cur = Math.min(dur, activeAudio.currentTime || 0);
    const pct = Math.max(0, Math.min(100, (cur / dur) * 100));
    if (fill) fill.style.width = `${pct.toFixed(1)}%`;
    if (lbl) lbl.textContent = `${fmtAudioSec(cur)} / ${fmtAudioSec(dur)} · Tova Studio`;

    if (!lines.length) return;
    // Weight each line proportionally to character length + breathing margin (excluding lead-in 0.9s & tail 4.5s)
    const leadIn = 0.85;
    const speakSpan = Math.max(1, dur - leadIn - 4.2);
    const weights = Array.from(lines).map((el) => Math.max(18, (el.textContent || '').trim().length + 22));
    const totalW = weights.reduce((a, b) => a + b, 0);
    let acc = leadIn;
    let activeIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      const segDur = (weights[i] / totalW) * speakSpan;
      if (cur >= acc && cur < acc + segDur) activeIdx = i;
      acc += segDur;
    }
    if (cur >= acc) activeIdx = lines.length - 1;
    lines.forEach((el, idx) => {
      el.classList.toggle('is-speaking', voiceOn && !activeAudio.paused && idx === activeIdx);
      el.classList.toggle('is-spoken', voiceOn && activeIdx > idx);
    });
  }

  function speakCurrentStep() {
    stopVoice();
    if (!voiceOn || !playing) return;
    if (customAudio) {
      customAudio.volume = voiceVol;
      customAudio.ontimeupdate = updateTeleprompter;
      customAudio.play().catch(() => {});
      return;
    }
    const studioUrl = getStudioTrackUrl(astreId, stepIdx + 1);
    if (studioUrl) {
      const nextKey = `${astreId}:${stepIdx + 1}`;
      if (studioAudio && studioAudioKey === nextKey && !studioAudio.ended) {
        studioAudio.volume = voiceVol;
        studioAudio.play().catch(() => {});
        return;
      }
      studioAudioKey = nextKey;
      studioAudio = new Audio(studioUrl);
      studioAudio.volume = voiceVol;
      studioAudio.addEventListener('timeupdate', updateTeleprompter);
      studioAudio.addEventListener('loadedmetadata', updateTeleprompter);
      studioAudio.addEventListener('ended', () => {
        if (!playing || !voiceOn) return;
        const med = getCurrentMed();
        if (stepIdx < med.steps.length - 1) {
          stepIdx += 1;
          syncElapsedToStep(stepIdx);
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
    if (!('speechSynthesis' in window)) return;
    const med = getCurrentMed();
    const st = med.steps[stepIdx];
    const u = new SpeechSynthesisUtterance(`${st.title}. ${st.text}`);
    u.lang = 'fr-CA';
    u.rate = 0.86;
    u.pitch = 0.95;
    u.volume = voiceVol;
    const voices = window.speechSynthesis.getVoices();
    const fr = voices.find((v) => v.lang.startsWith('fr-CA')) || voices.find((v) => v.lang.startsWith('fr'));
    if (fr) u.voice = fr;
    window.speechSynthesis.speak(u);
  }

  function playStepChime() {
    if (!soundOn) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.018 * Math.max(0.2, soundVol), now + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 2.5);
    } catch {
      // Ignore audio errors
    }
  }

  function fadeAmbVolume(targetVol, pauseOnZero = false) {
    if (!ambAudio) return;
    if (ambFadeHandle) {
      clearInterval(ambFadeHandle);
      ambFadeHandle = null;
    }
    const startVol = ambAudio.volume;
    const steps = 16;
    let step = 0;
    ambFadeHandle = setInterval(() => {
      step += 1;
      if (!ambAudio) {
        clearInterval(ambFadeHandle);
        ambFadeHandle = null;
        return;
      }
      const ratio = step / steps;
      const v = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * ratio));
      ambAudio.volume = v;
      if (step >= steps) {
        clearInterval(ambFadeHandle);
        ambFadeHandle = null;
        if (pauseOnZero && targetVol <= 0.001) {
          ambAudio.pause();
        }
      }
    }, 35);
  }

  function syncAudioPad() {
    if (!soundOn || !playing) {
      if (ambAudio) fadeAmbVolume(0, true);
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
      ambAudio.volume = 0.001;
      ambAstreId = astreId;
    }
    if (ambAudio.paused) {
      ambAudio.play().catch(() => {});
    }
    fadeAmbVolume(Math.max(0.04, Math.min(1, soundVol)), false);
  }

  function startBackdropCanvas() {
    if (rafHandle) cancelAnimationFrame(rafHandle);
    const canvas = modalRoot.querySelector('#med-cosmos-bg');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    if (resizeHandler) window.removeEventListener('resize', resizeHandler);
    resizeHandler = resize;
    window.addEventListener('resize', resizeHandler);
    const stars = Array.from({ length: 120 }, (_, i) => ({
      x: ((i * 197.3) % 1),
      y: ((i * 313.7) % 1),
      r: i % 8 === 0 ? 1.8 : i % 3 === 0 ? 1.1 : 0.7,
      phase: i * 0.63,
      speed: 0.012 + (i % 5) * 0.005
    }));
    let tick = 0;
    const draw = () => {
      tick += 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const med = getCurrentMed();
      const st = med.steps[stepIdx] || med.steps[0];
      const isBlueFx = st.visualEffect === 'marsBlueHalo' || st.visualEffect === 'plutoBacklit';
      const nebula = ctx.createRadialGradient(
        w * (0.5 + (reducedMotion ? 0 : 0.04 * Math.sin(tick * 0.004))),
        h * 0.28,
        30,
        w * 0.5,
        h * 0.35,
        Math.max(w, h) * 0.72
      );
      if (isBlueFx) {
        nebula.addColorStop(0, 'rgba(92, 178, 255, 0.28)');
        nebula.addColorStop(0.5, 'rgba(20, 42, 92, 0.22)');
        nebula.addColorStop(1, 'rgba(4, 7, 18, 0)');
      } else {
        nebula.addColorStop(0, 'rgba(104, 130, 210, 0.22)');
        nebula.addColorStop(0.5, 'rgba(28, 34, 78, 0.18)');
        nebula.addColorStop(1, 'rgba(4, 7, 18, 0)');
      }
      ctx.fillStyle = nebula;
      ctx.fillRect(0, 0, w, h);

      for (const s of stars) {
        const a = reducedMotion ? 0.42 : 0.15 + 0.5 * (0.5 + 0.5 * Math.sin(tick * s.speed + s.phase));
        ctx.fillStyle = `rgba(220, 236, 255, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reducedMotion) rafHandle = requestAnimationFrame(draw);
    };
    rafHandle = requestAnimationFrame(draw);
  }

  function teardownAudio() {
    stopVoice();
    if (customAudioUrl) {
      URL.revokeObjectURL(customAudioUrl);
      customAudioUrl = null;
    }
    if (timerHandle) {
      clearInterval(timerHandle);
      timerHandle = null;
    }
    if (resizeHandler) {
      window.removeEventListener('resize', resizeHandler);
      resizeHandler = null;
    }
    if (rafHandle) {
      cancelAnimationFrame(rafHandle);
      rafHandle = null;
    }
    if (ambFadeHandle) {
      clearInterval(ambFadeHandle);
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
    }
  }

  function getBreathState() {
    const phases = RHYTHMS[rhythmKey].phases;
    const totalCycle = phases.reduce((acc, p) => acc + p.sec, 0);
    let pos = breathSec % totalCycle;
    for (const ph of phases) {
      if (pos < ph.sec) {
        return { name: ph.name, left: ph.sec - pos, expanding: ph.name === 'Inspirez' || ph.name === 'Retenez' };
      }
      pos -= ph.sec;
    }
    return { name: 'Inspirez', left: 5, expanding: true };
  }

  function updateVisualsOnly() {
    const totalSec = durationMin * 60;
    const pct = Math.min(100, (elapsedSec / totalSec) * 100);
    const bar = modalRoot.querySelector('#med-progress-fill');
    if (bar) bar.style.width = `${pct.toFixed(1)}%`;

    const rem = Math.max(0, totalSec - elapsedSec);
    const remEl = modalRoot.querySelector('#med-timer-lbl');
    if (remEl) remEl.textContent = `${Math.floor(rem / 60)}:${String(rem % 60).padStart(2, '0')}`;

    const b = getBreathState();
    const bLbl = modalRoot.querySelector('#med-breath-lbl');
    const bRing = modalRoot.querySelector('#med-breath-ring');
    if (bLbl) bLbl.textContent = `${b.name} · ${b.left} s`;
    if (bRing) bRing.classList.toggle('is-expanding', b.expanding && playing);
  }

  function render() {
    const med = getCurrentMed();
    const st = med.steps[stepIdx] || med.steps[0];
    const totalSec = durationMin * 60;
    const rem = Math.max(0, totalSec - elapsedSec);
    const imgUrl = getPlanetImageUrl(astreId, st.visualEffect || null);
    const hasStudioStep = Boolean(getStudioTrackUrl(astreId, stepIdx + 1));
    const hasStudio = hasStudioPlanet(astreId);

    // Mount backdrop canvas once so switching steps never flickers the starfield
    if (!modalRoot.querySelector('#med-cosmos-bg')) {
      modalRoot.innerHTML = `<canvas id="med-cosmos-bg" class="med-cosmos-bg"></canvas><div id="med-ui-layer" class="med-ui-layer"></div>`;
      startBackdropCanvas();
    }

    const sc = SOUNDSCAPES[astreId] || SOUNDSCAPES.mars;
    const uiLayer = modalRoot.querySelector('#med-ui-layer');
    uiLayer.innerHTML = `
      <div class="med-shell ${contemplation ? 'is-contemplation' : ''} ${st.visualEffect === 'marsBlueHalo' ? 'fx-mars-blue' : ''} ${st.visualEffect === 'plutoBacklit' ? 'fx-pluto-blue' : ''}">
        <div class="med-top">
          <div class="med-top-row">
            <div>
              <h3>✨ Méditer avec les astres</h3>
              <small>${esc(sc.label)} · ${hasStudioStep ? '♪ Voix studio Tova (hors-ligne)' : hasStudio ? '♪ Voix studio partielle' : 'Pause-dîner'}</small>
            </div>
            <div class="med-top-actions">
              <button class="pill-btn ${contemplation ? 'is-active' : ''}" id="med-contemp">👁 ${contemplation ? 'Afficher texte' : 'Contempler'}</button>
              <button class="icon-btn" id="med-close" aria-label="Fermer">✕</button>
            </div>
          </div>

          <div class="med-astre-strip" role="tablist">
            ${MEDITATIONS.map(
              (m) => `
              <button role="tab" aria-selected="${m.id === astreId ? 'true' : 'false'}" class="med-chip ${m.id === astreId ? 'is-active' : ''}" data-med-astre="${m.id}">
                <img src="${getPlanetImageUrl(m.id)}" alt="" class="med-chip-img" />
                <span>${esc(m.name)}${m.featured ? ' ★' : ''}${hasStudioPlanet(m.id) ? ' ♪' : ''}</span>
              </button>
            `
            ).join('')}
          </div>
        </div>

        <div class="med-scroll-body">
          <div class="med-planet-stage">
            <div class="med-breath-ring" id="med-breath-ring">
              <img src="${imgUrl}" alt="${esc(med.name)}" class="med-planet-img" />
            </div>
            <div class="med-stage-meta">
              <div class="med-astre-heading">${esc(med.subtitle)}</div>
              <div class="med-breath-pill" id="med-breath-lbl">Inspirez · 5 s</div>
            </div>
          </div>

          ${!contemplation
            ? `<div class="med-glass-card">
                <div class="med-step-nav">
                  <button class="btn-xs" id="med-prev" ${stepIdx === 0 ? 'disabled' : ''}>← Précédente</button>
                  <span class="med-step-count">Étape ${stepIdx + 1} / ${med.steps.length} · <strong>${esc(st.title)}</strong></span>
                  <button class="btn-xs" id="med-next" ${stepIdx === med.steps.length - 1 ? 'disabled' : ''}>Suivante →</button>
                </div>

                ${hasStudioStep || customAudio
                  ? `<div class="med-audio-scrubber" id="med-audio-scrubber" title="Cliquer pour avancer dans cette étape">
                      <div class="med-audio-prog-track"><div class="med-audio-prog-fill" id="med-audio-prog-fill"></div></div>
                      <span class="med-audio-time" id="med-audio-time">${voiceOn ? 'Prêt · Tova Studio' : 'Activez 🎙️ Voix'}</span>
                    </div>`
                  : ''}

                <div class="med-narrative">
                  ${st.text
                    .split('\n')
                    .map((line, idx) => `<p class="poetic-line" style="animation-delay:${(idx * 0.16).toFixed(2)}s">${esc(line)}</p>`)
                    .join('')}
                </div>

                <div class="med-fact">
                  <button class="fact-toggle" id="med-fact-toggle">
                    <span class="fact-tag">✦ Repère scientifique</span>
                    <span>${factOpen ? '▾' : '▸'}</span>
                  </button>
                  ${factOpen ? `<p>${esc(st.fact)}</p>` : ''}
                </div>

                <div class="med-audio-slot">
                  <label class="btn-xs" for="med-audio-file">🎧 Piste vocale (.m4a / .mp3)</label>
                  <input type="file" id="med-audio-file" accept="audio/*" class="hidden" />
                  <small>${customAudioName ? `Active : ${esc(customAudioName)}` : hasStudioStep ? 'Voix studio Tova (espaces silencieux calibrés) prête hors-ligne.' : 'Optionnel : chargez votre enregistrement studio.'}</small>
                </div>
              </div>`
            : `<div class="med-contemp-nav">
                <button class="btn-xs" id="med-prev" ${stepIdx === 0 ? 'disabled' : ''}>←</button>
                <div class="med-contemp-caption">${stepIdx + 1}/${med.steps.length} · ${esc(st.title)}</div>
                <button class="btn-xs" id="med-next" ${stepIdx === med.steps.length - 1 ? 'disabled' : ''}>→</button>
              </div>`}
        </div>

        <div class="med-sticky-footer">
          <div class="med-progress-track">
            <div class="med-progress-fill" id="med-progress-fill" style="width:${Math.min(100, (elapsedSec / totalSec) * 100).toFixed(1)}%"></div>
          </div>
          <div class="med-controls-row">
            <button class="btn-primary med-btn-main" id="med-play">${playing ? '⏸ Pause' : '▶ Reprendre'}</button>
            <button class="pill-btn ${voiceOn ? 'is-active' : ''}" id="med-voice">🎙️ ${voiceOn ? 'Voix ON' : 'Voix'}</button>
            <button class="pill-btn ${soundOn ? 'is-active' : ''}" id="med-sound">🔊 ${soundOn ? 'Son ON' : 'Son'}</button>
            <select class="ctrl-select-xs" id="med-rhythm" title="Rythme respiratoire">
              ${Object.entries(RHYTHMS)
                .map(([k, r]) => `<option value="${k}" ${k === rhythmKey ? 'selected' : ''}>${r.label}</option>`)
                .join('')}
            </select>
            <div class="med-dur-group">
              ${[1, 3, 5]
                .map((d) => `<button class="dur-btn ${durationMin === d ? 'is-active' : ''}" data-med-dur="${d}">${d}m</button>`)
                .join('')}
            </div>
            <span class="med-timer" id="med-timer-lbl">${Math.floor(rem / 60)}:${String(rem % 60).padStart(2, '0')}</span>
          </div>
          <div class="med-mixer-row">
            <label class="mixer-lbl">🎙️ Voix <input type="range" id="med-vol-voice" min="0" max="1" step="0.05" value="${voiceVol}" /></label>
            <label class="mixer-lbl">🔊 Ambiance (${esc(med.name)}) <input type="range" id="med-vol-sound" min="0" max="1" step="0.05" value="${soundVol}" /></label>
          </div>
        </div>
      </div>
    `;

    uiLayer.querySelector('#med-close')?.addEventListener('click', () => {
      teardownAudio();
      onClose();
    });

    uiLayer.querySelector('#med-contemp')?.addEventListener('click', () => {
      contemplation = !contemplation;
      render();
    });

    uiLayer.querySelector('#med-fact-toggle')?.addEventListener('click', () => {
      factOpen = !factOpen;
      render();
    });

    uiLayer.querySelectorAll('[data-med-astre]').forEach((b) => {
      b.addEventListener('click', () => {
        astreId = b.getAttribute('data-med-astre');
        stepIdx = 0;
        elapsedSec = 0;
        // Preserve pause state cleanly (do NOT auto-restart if paused!)
        stopVoice();
        render();
        if (playing) {
          syncAudioPad(true);
          if (voiceOn) speakCurrentStep();
        }
      });
    });

    uiLayer.querySelector('#med-prev')?.addEventListener('click', () => {
      if (stepIdx > 0) {
        stepIdx -= 1;
        syncElapsedToStep(stepIdx);
        render();
        playStepChime();
        if (playing && voiceOn) speakCurrentStep();
      }
    });

    uiLayer.querySelector('#med-next')?.addEventListener('click', () => {
      if (stepIdx < med.steps.length - 1) {
        stepIdx += 1;
        syncElapsedToStep(stepIdx);
        render();
        playStepChime();
        if (playing && voiceOn) speakCurrentStep();
      }
    });

    uiLayer.querySelector('#med-play')?.addEventListener('click', () => {
      if (!playing && elapsedSec >= durationMin * 60) {
        elapsedSec = 0;
        stepIdx = 0;
      }
      playing = !playing;
      syncAudioPad(true);
      if (playing && voiceOn) speakCurrentStep();
      else stopVoice();
      render();
    });

    uiLayer.querySelector('#med-voice')?.addEventListener('click', () => {
      voiceOn = !voiceOn;
      if (playing && voiceOn) speakCurrentStep();
      else stopVoice();
      render();
    });

    uiLayer.querySelector('#med-sound')?.addEventListener('click', () => {
      soundOn = !soundOn;
      syncAudioPad(true);
      if (soundOn) playStepChime();
      render();
    });

    uiLayer.querySelector('#med-vol-voice')?.addEventListener('input', (e) => {
      voiceVol = Number(e.target.value);
      if (customAudio) customAudio.volume = voiceVol;
      if (studioAudio) studioAudio.volume = voiceVol;
    });

    uiLayer.querySelector('#med-vol-sound')?.addEventListener('input', (e) => {
      soundVol = Number(e.target.value);
      if (soundOn && playing) syncAudioPad(getBreathState().expanding);
    });

    uiLayer.querySelector('#med-rhythm')?.addEventListener('change', (e) => {
      rhythmKey = e.target.value;
      breathSec = 0;
      updateVisualsOnly();
    });

    uiLayer.querySelectorAll('[data-med-dur]').forEach((b) => {
      b.addEventListener('click', () => {
        durationMin = Number(b.getAttribute('data-med-dur'));
        syncElapsedToStep(stepIdx);
        render();
      });
    });

    uiLayer.querySelector('#med-audio-file')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (customAudio) customAudio.pause();
      if (customAudioUrl) URL.revokeObjectURL(customAudioUrl);
      customAudioUrl = URL.createObjectURL(file);
      customAudio = new Audio(customAudioUrl);
      customAudioName = file.name;
      voiceOn = true;
      if (playing) customAudio.play().catch(() => {});
      render();
    });

    uiLayer.querySelector('#med-audio-scrubber')?.addEventListener('click', (e) => {
      const activeAudio = customAudio || studioAudio;
      if (!activeAudio || !Number.isFinite(activeAudio.duration) || activeAudio.duration <= 0) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      activeAudio.currentTime = ratio * activeAudio.duration;
      updateTeleprompter();
    });

    updateVisualsOnly();
    updateTeleprompter();
  }

  return {
    open(initialAstreId) {
      if (initialAstreId && MEDITATIONS.some((m) => m.id === initialAstreId)) {
        astreId = initialAstreId;
      }
      stepIdx = 0;
      elapsedSec = 0;
      breathSec = 0;
      playing = true;
      render();
      if (timerHandle) clearInterval(timerHandle);
      timerHandle = setInterval(() => {
        if (!playing) return;
        elapsedSec += 1;
        breathSec += 1;
        const med = getCurrentMed();
        const totalSec = durationMin * 60;
        const studioActive = Boolean(voiceOn && studioAudio && !studioAudio.paused && !studioAudio.ended);
        const expectedStep = Math.min(med.steps.length - 1, Math.floor((elapsedSec / totalSec) * med.steps.length));
        if (!studioActive && expectedStep !== stepIdx && elapsedSec < totalSec) {
          stepIdx = expectedStep;
          render();
          playStepChime();
          if (voiceOn) speakCurrentStep();
        } else {
          updateVisualsOnly();
          updateTeleprompter();
        }
        if (!studioActive && elapsedSec >= totalSec) {
          playing = false;
          syncAudioPad(false);
          render();
        }
      }, 1000);
    },
    destroy: teardownAudio
  };
}
