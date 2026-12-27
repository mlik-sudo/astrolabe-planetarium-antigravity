// ============================================================================
// MAIN APPLICATION CONTROLLER — ASTROLABE DU PLANÉTARIUM · V9 (OBSERVATOIRE)
// - Strictly synchronized clock driving Astrolabe + Inspector + Mon Orbite + Chronograph
// - Compact mobile header (iPhone 390px) + desktop observatory workspace
// - Synced quick-select bar + touch disambiguation + "? Clés de lecture" modal
// ============================================================================

import { CELESTIAL_BODIES, CELESTIAL_MAP, DEFAULT_ASTRE_POOL, getPlanetImageUrl } from './celestial.js?v=16.1';
import { DEFAULT_ORBITS, getPresetDay } from './scheduleData.js';
import {
  formatTime,
  formatCountdown,
  getMontrealNowMinutes,
  getVisibleOrbits,
  isStaffAvailableAt,
  computeShowAssignments,
  computeSyzygies,
  computeVolantCircuits,
  computeGroupTimeline,
  computeConflicts,
  getPersonStatusAt,
  generatePersonalBriefing,
  shiftLabel
} from './engine.js';
import { renderAstrolabe, renderReadingGuideHtml } from './astrolabe.js?v=16.1';
import { renderChronograph } from './chronograph.js?v=16.1';
import { renderAtelier } from './atelier.js?v=16.1';
import { createImporterController } from './importer.js?v=16.1';
import { createMeditationController } from './meditate.js?v=16.1';
import { renderPrintSheetHtml, renderPublishQrHtml, QR_ORBIT_IDS, QR_SHIFTS, QR_ASTRE_IDS } from './printSheet.js?v=16.1';

const STORAGE_KEY = 'astrolabe_planetarium_v9_round';

// Register offline iOS-ready Service Worker (`sw.js`) and auto-refresh ONLY on real upgrades (never on first install!)
if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.register('./sw.js?v=16.1').then((reg) => reg.update()).catch(() => {});
  let swReloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || swReloading) return;
    swReloading = true;
    window.location.reload();
  });
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function tryLoadFromUrlHash() {
  try {
    const hash = window.location.hash || '';
    if (!hash.startsWith('#plan=')) return null;
    let b64 = hash.slice(6).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    const base = getPresetDay(parsed.e ? 'exemple_soiree' : 'jour_17h');
    base.id = 'shared_' + Date.now();
    base.dateLabel = parsed.d || base.dateLabel;
    base.modeTag = 'PARTAGÉ';
    base.status = 'confirme';
    base.hasEvening = Boolean(parsed.e);
    base.startMin = Number(parsed.s || 540);
    base.endMin = Number(parsed.n || (base.hasEvening ? 1305 : 1035));
    base.eveCutoffMin = Number(parsed.c || 1020);
    if (Array.isArray(parsed.st)) {
      if (parsed.v === 2) {
        base.staff = parsed.st.map((row, idx) => ({
          id: `s${idx}`,
          name: row[0],
          orbitId: typeof row[1] === 'number' ? (QR_ORBIT_IDS[row[1]] || 'info') : row[1],
          shift: typeof row[2] === 'number' ? (QR_SHIFTS[row[2]] || 'day') : row[2],
          astre: typeof row[3] === 'number' ? (QR_ASTRE_IDS[row[3]] || 'terre') : row[3],
          lunchStart: row[4] >= 0 ? row[4] : null,
          lunchEnd: row[5] >= 0 ? row[5] : null,
          coveredBy: typeof row[6] === 'number' && row[6] >= 0 ? `s${row[6]}` : null,
          active: Boolean(row[7]),
          leftAtMin: row[8] ?? null
        }));
      } else {
        base.staff = parsed.st.map((row) => ({
          id: row[0], name: row[1], orbitId: row[2], shift: row[3], astre: row[4],
          lunchStart: row[5], lunchEnd: row[6], coveredBy: row[7], active: Boolean(row[8]),
          leftAtMin: row[9] ?? null
        }));
      }
    }
    if (parsed.ov && typeof parsed.ov === 'object') {
      if (parsed.v === 2) {
        const ovOut = {};
        Object.entries(parsed.ov).forEach(([sid, o]) => {
          ovOut[sid] = {};
          if (o.i != null) ovOut[sid].insideId = typeof o.i === 'number' ? `s${o.i}` : o.i;
          if (o.o != null) ovOut[sid].outsideId = typeof o.o === 'number' ? `s${o.o}` : o.o;
        });
        base.showOverrides = ovOut;
      } else {
        base.showOverrides = parsed.ov;
      }
    }
    if (parsed.gr && typeof parsed.gr === 'object') {
      ['voie_lactee', 'chaos'].forEach((k) => {
        base.shows[k].forEach((s) => {
          if (parsed.gr[s.id] != null) s.groupSize = Number(parsed.gr[s.id]);
        });
      });
    }
    return base;
  } catch {
    return null;
  }
}

function loadSavedDay() {
  const fromHash = tryLoadFromUrlHash();
  if (fromHash) return { day: fromHash, fromShare: true };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { day: getPresetDay('exemple_soiree'), fromShare: false };
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.orbits) || !Array.isArray(parsed.staff)) {
      return { day: getPresetDay('exemple_soiree'), fromShare: false };
    }
    return { day: parsed, fromShare: false };
  } catch {
    return { day: getPresetDay('exemple_soiree'), fromShare: false };
  }
}

const initialLoad = loadSavedDay();

const state = {
  day: initialLoad.day,
  isLive: false,
  isSimulating: false,
  simSpeed: 1, // 1 = ×60 (1m/s), 5 = ×300 (5m/s)
  nowMin: 810, // 13:30 midday default -> showcases Voie lactée & Chaos shows, Stella eclipse covered by Nova, & zero conflicts!
  viewMode: initialLoad.fromShare ? 'orbite' : 'manager',
  canvasTab: 'astrolabe',
  inspectorTab: 'affectation',
  atelierTab: 'board',
  publicMode: false,
  selectedPersonId: null,
  myOrbiteId: null,
  filigrane: true,
  showDomeWaves: true,
  showExits: true,
  zoomLevel: 1,
  panOffset: { x: 0, y: 0 },
  atelierOpen: false,
  moreMenuOpen: false,
  disambiguateList: null
};

const undoStack = [];
function pushUndo() {
  try {
    undoStack.push(JSON.stringify(state.day));
    if (undoStack.length > 20) undoStack.shift();
  } catch {
    // Ignore
  }
}
function undoLast() {
  if (!undoStack.length) return;
  try {
    state.day = JSON.parse(undoStack.pop());
    ensureSelection();
    saveDay();
    renderAll();
  } catch {
    // Ignore
  }
}

// Map all 18 celestial bodies/moons/probes to their matching Tova studio meditation world
const MEDITATION_BODY_MAP = {
  mars: 'mars',
  pluton: 'pluton',
  terre: 'terre',
  lune: 'lune',
  saturne: 'saturne',
  jupiter: 'jupiter',
  soleil: 'soleil',
  europe: 'jupiter',
  io: 'jupiter',
  titan: 'saturne',
  encelade: 'saturne',
  venus: 'venus',
  mercure: 'mercure',
  uranus: 'saturne',
  neptune: 'neptune',
  ceres: 'lune',
  voyager1: 'pluton',
  jwst: 'pluton'
};
function resolveMeditationId(astreId) {
  return MEDITATION_BODY_MAP[astreId] || 'mars';
}

// Ensure initial selection is valid
function ensureSelection() {
  if (!state.day.staff.length) {
    state.selectedPersonId = null;
    state.myOrbiteId = null;
    return;
  }
  if (!state.day.staff.some((p) => p.id === state.selectedPersonId)) {
    state.selectedPersonId = state.day.staff[0].id;
  }
  if (!state.day.staff.some((p) => p.id === state.myOrbiteId)) {
    state.myOrbiteId = state.day.staff[0].id;
  }
}
ensureSelection();

function saveDay() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.day));
  } catch {
    // Ignore storage quota issues
  }
}

// DOM refs
const elAstrolabe = document.getElementById('astrolabe-stage');
const elChrono = document.getElementById('chrono-stage');
const elInspector = document.getElementById('inspector-panel');
const elAtelier = document.getElementById('atelier-drawer');
const elAtelierBackdrop = document.getElementById('atelier-backdrop');
const elQuickBar = document.getElementById('quick-select-bar');
const elMonOrbiteBar = document.getElementById('mon-orbite-bar');
const elDisambig = document.getElementById('disambig-bar');
const elTimeSlider = document.getElementById('time-slider');
const elTimeReadout = document.getElementById('time-readout');
const elModeTag = document.getElementById('header-mode-tag');
const elDaySubtitle = document.getElementById('header-day-sub');
const elRadarBadge = document.getElementById('header-radar-badge');
const elModalOverlay = document.getElementById('modal-overlay');
const elModalTitle = document.getElementById('modal-title');
const elModalBody = document.getElementById('modal-body');
const elMedOverlay = document.getElementById('med-overlay');
const elMoreMenu = document.getElementById('mobile-more-menu');
const elHoverTip = document.getElementById('astrolabe-hover-tip');
const elLiveTicker = document.getElementById('live-ops-ticker');

// Subtle animated deep-space starfield background (DPR-aware + reduced-motion friendly)
(function initStarfield() {
  const canvas = document.getElementById('starfield-bg');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  let stars = [];
  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = Array.from({ length: 110 }, (_, i) => ({
      x: ((i * 197.3) % 1) * window.innerWidth,
      y: ((i * 313.7) % 1) * window.innerHeight,
      r: i % 9 === 0 ? 1.5 : i % 3 === 0 ? 1.0 : 0.65,
      phase: i * 0.7,
      speed: 0.008 + (i % 5) * 0.004,
      warm: i % 8 === 0
    }));
  };
  resize();
  window.addEventListener('resize', resize);
  let t = 0;
  const draw = () => {
    t += 1;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const s of stars) {
      const a = reducedMotion ? 0.34 : 0.16 + 0.34 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      ctx.fillStyle = s.warm ? `rgba(255,228,176,${a.toFixed(2)})` : `rgba(210,230,255,${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!reducedMotion) requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
})();

let medController = null;

function openModal(title, htmlContent, wide = false) {
  elModalTitle.textContent = title;
  elModalBody.innerHTML = htmlContent;
  elModalOverlay.querySelector('.modal-dialog').classList.toggle('is-wide', wide);
  elModalOverlay.classList.remove('hidden');
}

function closeModal() {
  elModalOverlay.classList.add('hidden');
  elModalBody.innerHTML = '';
}

function openMeditation(astreId) {
  elMedOverlay.classList.remove('hidden');
  if (medController) medController.destroy();
  medController = createMeditationController({
    modalRoot: elMedOverlay,
    onClose: () => {
      elMedOverlay.classList.add('hidden');
      elMedOverlay.innerHTML = '';
    }
  });
  medController.open(resolveMeditationId(astreId));
}

// Compute derived data once per render (single source of truth -> ZERO desync!)
function computeDerived() {
  const assignments = computeShowAssignments(state.day);
  const syzygies = computeSyzygies(assignments);
  const volantCircuits = computeVolantCircuits(state.day);
  const groupTimeline = computeGroupTimeline(assignments);
  const conflicts = computeConflicts(state.day, assignments, volantCircuits);
  return { assignments, syzygies, volantCircuits, groupTimeline, conflicts };
}

function renderAll() {
  ensureSelection();
  const { assignments, syzygies, volantCircuits, groupTimeline, conflicts } = computeDerived();
  const dangerCount = conflicts.filter((c) => c.severity === 'danger' || c.severity === 'warn').length;

  // 1. Header tags & active pills
  elModeTag.textContent = state.publicMode ? 'PUBLIC' : (state.day.modeTag || (state.day.status === 'confirme' ? 'CONFIRMÉ' : 'PRÉVISIONNEL'));
  elModeTag.className = `mode-badge ${state.publicMode ? 'is-ok' : state.day.status === 'confirme' ? 'is-ok' : ''}`;
  elDaySubtitle.textContent = `${state.day.dateLabel} · ${state.day.hasEvening ? 'Soirée' : '17 h'}`;

  if (dangerCount > 0) {
    elRadarBadge.textContent = String(dangerCount);
    elRadarBadge.classList.remove('hidden');
  } else {
    elRadarBadge.classList.add('hidden');
  }

  // Toggle buttons active classes + strict Museum-Lobby Mode Public isolation!
  document.body.classList.toggle('is-public-mode', state.publicMode);
  document.getElementById('btn-mode-manager').classList.toggle('is-active', state.viewMode === 'manager');
  document.getElementById('btn-mode-orbite').classList.toggle('is-active', state.viewMode === 'orbite');
  document.getElementById('btn-tab-astrolabe').classList.toggle('is-active', state.canvasTab === 'astrolabe');
  document.getElementById('btn-tab-chrono').classList.toggle('is-active', state.canvasTab === 'chrono');
  const pubBtn = document.getElementById('btn-public');
  pubBtn.classList.toggle('is-active', state.publicMode);
  pubBtn.textContent = state.publicMode ? '👁 Coulisses' : '🌍 Public';
  document.getElementById('btn-public-mob')?.classList.toggle('is-active', state.publicMode);
  document.getElementById('btn-live').classList.toggle('is-active', state.isLive);
  const simBtn = document.getElementById('btn-sim');
  simBtn.classList.toggle('is-active', state.isSimulating);
  simBtn.textContent = state.isSimulating ? '⏸' : '▶';
  simBtn.setAttribute('aria-label', state.isSimulating ? 'Mettre en pause la simulation' : 'Lancer la simulation');
  const speedTag = state.simSpeed === 5 ? '×300' : '×60';
  const speedBtn = document.getElementById('btn-sim-speed');
  if (speedBtn) {
    speedBtn.textContent = speedTag;
    speedBtn.classList.toggle('is-active', state.simSpeed === 5);
  }
  document.getElementById('btn-my-real-day').classList.toggle('hidden', state.publicMode || state.day.id === 'ma_journee');
  document.getElementById('btn-atelier').classList.toggle('hidden', state.publicMode);
  document.getElementById('btn-import').classList.toggle('hidden', state.publicMode);
  document.getElementById('btn-camera-mob')?.classList.toggle('hidden', state.publicMode);
  document.getElementById('btn-guide').classList.toggle('hidden', state.publicMode);
  document.getElementById('btn-guide-inline').classList.toggle('hidden', state.publicMode);
  document.getElementById('btn-more-menu').classList.toggle('hidden', state.publicMode);
  document.getElementById('btn-exit-public-mob')?.classList.toggle('hidden', !state.publicMode);
  document.querySelectorAll('.staff-only-legend, .staff-only-preset').forEach((el) => el.classList.toggle('hidden', state.publicMode));
  if (state.publicMode && state.atelierOpen) state.atelierOpen = false;

  // Hide manager/orbite switch in Public mode
  document.getElementById('seg-perspective').classList.toggle('hidden', state.publicMode);

  // Slider bounds & readout
  elTimeSlider.min = String(state.day.startMin);
  elTimeSlider.max = String(state.day.endMin);
  elTimeSlider.value = String(Math.max(state.day.startMin, Math.min(state.day.endMin, Math.round(state.nowMin))));
  elTimeReadout.textContent = `${state.isLive ? 'LIVE' : 'SIM'} · ${formatTime(state.nowMin)}`;

  // Hide evening preset buttons on 17h short days (and ALWAYS keep 17:00 Relève soir hidden in Public Mode!)
  document.getElementById('preset-1700')?.classList.toggle('hidden', state.publicMode || !state.day.hasEvening);
  document.getElementById('preset-1830')?.classList.toggle('hidden', !state.day.hasEvening);

  // 1b. Live Operational Ticker right above Astrolabe (instant manager situational awareness!)
  if (elLiveTicker) {
    const byIdNow = new Map(state.day.staff.map((p) => [p.id, p]));
    const vlNow = assignments.voie_lactee.find((s) => state.nowMin >= s.time && state.nowMin < s.endTime);
    const chNow = assignments.chaos.find((s) => state.nowMin >= s.time && state.nowMin < s.endTime);
    const nextAny = [...assignments.voie_lactee, ...assignments.chaos]
      .filter((s) => s.time > state.nowMin)
      .sort((a, b) => a.time - b.time)[0];
    const pauseCount = state.day.staff.filter((p) => {
      const st = getPersonStatusAt(p, state.day, state.nowMin, assignments, volantCircuits, groupTimeline);
      return st.state === 'lunch';
    }).length;
    const upcomingGroups = groupTimeline.filter((g) => g.showTime >= state.nowMin).length;

    if (state.publicMode) {
      elLiveTicker.innerHTML = `
        <span class="tick-pill is-blue">🌌 Voie lactée : ${vlNow ? `${esc(vlNow.title)} (fin ${formatTime(vlNow.endTime)})` : 'Prochain départ bientôt'}</span>
        <span class="tick-pill is-coral">☄️ Chaos : ${chNow ? `${esc(chNow.title)} (fin ${formatTime(chNow.endTime)})` : 'Prochain départ bientôt'}</span>
      `;
    } else {
      const vlHost = vlNow?.insideId ? byIdNow.get(vlNow.insideId)?.name : null;
      const chHost = chNow?.insideId ? byIdNow.get(chNow.insideId)?.name : null;
      elLiveTicker.innerHTML = `
        <span class="tick-pill is-blue">🌌 VL : ${vlNow ? `<strong>I·${esc(vlHost || '?')}</strong> (fin ${formatTime(vlNow.endTime)})` : 'En transition'}</span>
        <span class="tick-pill is-coral">☄️ Chaos : ${chNow ? `<strong>I·${esc(chHost || '?')}</strong> (fin ${formatTime(chNow.endTime)})` : 'En transition'}</span>
        ${pauseCount > 0 ? `<span class="tick-pill is-violet">☾ ${pauseCount} en pause</span>` : ''}
        ${upcomingGroups > 0 ? `<span class="tick-pill is-gold">★ ${upcomingGroups} groupe${upcomingGroups > 1 ? 's' : ''}</span>` : ''}
        ${nextAny ? `<span class="tick-pill">Prochain : ${nextAny.theater === 'voie_lactee' ? 'VL' : 'Chaos'} ${formatTime(nextAny.time)}</span>` : ''}
      `;
    }
  }

  // 2. Mon Orbite banner
  if (!state.publicMode && state.viewMode === 'orbite' && state.myOrbiteId) {
    const me = state.day.staff.find((p) => p.id === state.myOrbiteId);
    if (me) {
      const st = getPersonStatusAt(me, state.day, state.nowMin, assignments, volantCircuits, groupTimeline);
      elMonOrbiteBar.classList.remove('hidden');
      elMonOrbiteBar.innerHTML = `
        <div class="mo-row">
          <select id="mo-person-sel" class="ctrl-select-xs">
            ${state.day.staff
              .map((p) => {
                const orb = state.day.orbits.find((o) => o.id === p.orbitId);
                return `<option value="${esc(p.id)}" ${p.id === state.myOrbiteId ? 'selected' : ''}>${esc(p.name)} (${esc(orb?.shortName || '')})</option>`;
              })
              .join('')}
          </select>
          <button class="pill-btn-xs ${state.filigrane ? 'is-active' : ''}" id="mo-filigrane">Filigrane</button>
          <button class="pill-btn-xs ${state.showDomeWaves ? 'is-active' : ''}" id="mo-waves">Syzygies</button>
          <button class="pill-btn-xs ${state.showExits ? 'is-active' : ''}" id="mo-exits">🚪 Sorties</button>
          <button class="pill-btn-xs" id="mo-briefing">📋 Briefing</button>
        </div>
        <div class="mo-next">
          <span class="mo-badge ${st.badgeClass}">${esc(st.label)}</span>
          <span class="mo-next-txt">
            ${st.nextEvent ? `✦ Prochain : <strong>${esc(st.nextEvent.text)}</strong> · ${esc(st.nextEvent.countdown)}` : esc(st.detail)}
          </span>
        </div>
      `;
      elMonOrbiteBar.querySelector('#mo-person-sel')?.addEventListener('change', (e) => {
        state.myOrbiteId = e.target.value;
        state.selectedPersonId = e.target.value;
        renderAll();
      });
      elMonOrbiteBar.querySelector('#mo-filigrane')?.addEventListener('click', () => {
        state.filigrane = !state.filigrane;
        renderAll();
      });
      elMonOrbiteBar.querySelector('#mo-waves')?.addEventListener('click', () => {
        state.showDomeWaves = !state.showDomeWaves;
        renderAll();
      });
      elMonOrbiteBar.querySelector('#mo-exits')?.addEventListener('click', () => {
        state.showExits = !state.showExits;
        renderAll();
      });
      elMonOrbiteBar.querySelector('#mo-briefing')?.addEventListener('click', () => {
        const txt = generatePersonalBriefing(me, state.day, assignments, volantCircuits, groupTimeline);
        openModal(
          `Briefing personnel · ${me.name}`,
          `<pre class="briefing-pre">${esc(txt)}</pre><div class="import-actions-row end"><button class="btn-primary" id="copy-brief-btn">📋 Copier ce briefing</button></div>`,
          false
        );
        elModalBody.querySelector('#copy-brief-btn')?.addEventListener('click', () => {
          navigator.clipboard?.writeText(txt).catch(() => {});
          const btn = elModalBody.querySelector('#copy-brief-btn');
          if (btn) btn.textContent = '✓ Briefing copié !';
        });
      });
    }
  } else if (state.publicMode) {
    elMonOrbiteBar.classList.add('hidden');
  } else {
    elMonOrbiteBar.classList.add('hidden');
  }

  // 3. Touch Disambiguation Banner (strictly disabled in Public Mode!)
  if (!state.publicMode && state.disambiguateList && state.disambiguateList.length > 1) {
    elDisambig.classList.remove('hidden');
    elDisambig.innerHTML = `
      <span>Astres proches · Choisir :</span>
      ${state.disambiguateList
        .map(
          (n) => `<button class="pill-btn-xs ${state.selectedPersonId === n.id ? 'is-active' : ''}" data-dis-id="${esc(n.id)}">${esc(n.name)} <small>(${esc(n.orbitShort)})</small></button>`
        )
        .join('')}
      <button class="icon-btn-xs" id="dis-close">✕</button>
    `;
    elDisambig.querySelectorAll('[data-dis-id]').forEach((b) => {
      b.addEventListener('click', () => {
        state.selectedPersonId = b.getAttribute('data-dis-id');
        state.disambiguateList = null;
        renderAll();
      });
    });
    elDisambig.querySelector('#dis-close')?.addEventListener('click', () => {
      state.disambiguateList = null;
      renderAll();
    });
  } else {
    elDisambig.classList.add('hidden');
  }

  // 4. Astrolabe OR Chronograph
  if (state.canvasTab === 'astrolabe') {
    document.getElementById('astrolabe-card').classList.remove('hidden');
    elChrono.classList.add('hidden');
    renderAstrolabe(elAstrolabe, {
      day: state.day,
      nowMin: state.nowMin,
      isLive: state.isLive,
      viewMode: state.viewMode,
      publicMode: state.publicMode,
      selectedPersonId: state.selectedPersonId,
      myOrbiteId: state.myOrbiteId,
      filigrane: state.filigrane,
      showDomeWaves: state.showDomeWaves,
      showExits: state.showExits,
      zoomLevel: state.zoomLevel,
      panOffset: state.panOffset,
      assignments,
      syzygies,
      volantCircuits,
      groupTimeline,
      onSelectPerson: (pid) => {
        state.selectedPersonId = pid;
        state.disambiguateList = null;
        renderAll();
      },
      onDisambiguate: (nearby, primaryId) => {
        state.selectedPersonId = primaryId;
        state.disambiguateList = nearby;
        renderAll();
      },
      onHoverInfo: (tip) => {
        if (!elHoverTip) return;
        if (tip) {
          elHoverTip.textContent = tip;
          elHoverTip.classList.remove('hidden');
        } else {
          elHoverTip.classList.add('hidden');
        }
      }
    });
  } else {
    document.getElementById('astrolabe-card').classList.add('hidden');
    elChrono.classList.remove('hidden');
    renderChronograph(elChrono, {
      day: state.day,
      nowMin: state.nowMin,
      publicMode: state.publicMode,
      selectedPersonId: state.selectedPersonId,
      assignments,
      volantCircuits,
      groupTimeline,
      onSelectPerson: (pid) => {
        state.selectedPersonId = pid;
        renderAll();
      }
    });
  }

  // 5. Synced Quick-Select Bar below the dial (zero-friction tap selection on iPhone!)
  if (!state.publicMode && state.day.staff.length > 0) {
    elQuickBar.classList.remove('hidden');
    const visibleOrbits = getVisibleOrbits(state.day);
    const orderedStaff = visibleOrbits.flatMap((o) => state.day.staff.filter((p) => p.orbitId === o.id));
    elQuickBar.innerHTML = orderedStaff
      .map((p) => {
        const orb = state.day.orbits.find((o) => o.id === p.orbitId);
        const st = getPersonStatusAt(p, state.day, state.nowMin, assignments, volantCircuits, groupTimeline);
        const icon = st.state === 'lunch' ? '☾ ' : st.state === 'in_show' ? (st.currentShow?.roleInShow === 'Intérieur' ? '◆ ' : '◎ ') : !p.active ? '✕ ' : '';
        return `
          <button class="quick-chip ${state.selectedPersonId === p.id ? 'is-selected' : ''} ${!p.active ? 'is-absent' : ''}"
            style="--orb-col:${orb?.color || '#78b4ff'}" data-q-id="${esc(p.id)}">
            <img src="${getPlanetImageUrl(p.astre)}" alt="" class="q-planet-thumb" />
            <span>${icon}${esc(p.name)}</span>
          </button>
        `;
      })
      .join('');
    elQuickBar.querySelectorAll('[data-q-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedPersonId = btn.getAttribute('data-q-id');
        state.disambiguateList = null;
        renderAll();
      });
    });
  } else {
    elQuickBar.classList.add('hidden');
  }

  // 6. Strictly Synchronized Right/Bottom Inspector
  renderInspector(assignments, volantCircuits, groupTimeline);

  // 7. Atelier Drawer (if open)
  elAtelier.classList.toggle('is-open', state.atelierOpen);
  elAtelierBackdrop.classList.toggle('hidden', !state.atelierOpen);
  if (state.atelierOpen) {
    renderAtelier(elAtelier, {
      day: state.day,
      nowMin: state.nowMin,
      atelierTab: state.atelierTab,
      assignments,
      conflicts,
      canUndo: undoStack.length > 0,
      undoCount: undoStack.length,
      onUndo: undoLast,
      onMutateDay: (mutator) => {
        pushUndo();
        mutator(state.day);
        if (state.nowMin > state.day.endMin) state.nowMin = state.day.endMin - 30;
        saveDay();
        renderAll();
      },
      onLoadPreset: (presetId) => {
        pushUndo();
        state.day = getPresetDay(presetId);
        state.nowMin = state.day.hasEvening ? 810 : 750;
        state.isLive = false;
        state.isSimulating = false;
        ensureSelection();
        saveDay();
        renderAll();
      },
      onSetAtelierTab: (tab) => {
        state.atelierTab = tab;
        renderAll();
      },
      onOpenPrint: () => {
        const { assignments: asg } = computeDerived();
        openModal('Feuille classique · 3 colonnes', renderPrintSheetHtml(state.day, asg), true);
        elModalBody.querySelector('#sheet-print-btn')?.addEventListener('click', () => window.print());
      },
      onOpenQR: () => {
        state.day.status = 'confirme';
        saveDay();
        openModal('Publier & QR · Mon Orbite', renderPublishQrHtml(state.day), false);
        elModalBody.querySelector('#qr-copy-btn')?.addEventListener('click', () => {
          const inp = elModalBody.querySelector('#qr-url-input');
          const btn = elModalBody.querySelector('#qr-copy-btn');
          if (inp) navigator.clipboard?.writeText(inp.value).catch(() => {});
          if (btn) btn.textContent = '✓ Copié !';
        });
        renderAll();
      },
      onAutoFillAbsence: () => {
        // Pick non-overlapping active staff (volants first, then other active non-departed staff)
        const pool = state.day.staff
          .filter((p) => p.active && p.leftAtMin == null)
          .sort((a, b) => {
            const aVol = state.day.orbits.find((o) => o.id === a.orbitId)?.kind === 'volant' ? 0 : 1;
            const bVol = state.day.orbits.find((o) => o.id === b.orbitId)?.kind === 'volant' ? 0 : 1;
            return aVol - bVol;
          });
        if (!pool.length) return;
        pushUndo();
        const { assignments: asg } = computeDerived();
        state.day.showOverrides = state.day.showOverrides || {};
        const busyIntervals = new Map();
        const isFreeFor = (pid, s) => {
          const arr = busyIntervals.get(pid) || [];
          return !arr.some(([a, b]) => a < s.endTime && s.time < b);
        };
        const markBusy = (pid, s) => {
          if (!busyIntervals.has(pid)) busyIntervals.set(pid, []);
          busyIntervals.get(pid).push([s.time, s.endTime]);
        };
        const allShows = [...asg.voie_lactee, ...asg.chaos].sort((a, b) => a.time - b.time);
        allShows.forEach((s) => {
          if (s.insideId && !s.missingInside) markBusy(s.insideId, s);
          if (s.outsideId && !s.missingOutside) markBusy(s.outsideId, s);
        });
        const usedNames = new Set();
        allShows.forEach((s) => {
          if (s.missingInside) {
            const cand = pool.find((p) => p.id !== s.outsideId && isFreeFor(p.id, s)) || pool.find((p) => p.id !== s.outsideId) || pool[0];
            state.day.showOverrides[s.id] = { ...(state.day.showOverrides[s.id] || {}), insideId: cand.id };
            markBusy(cand.id, s);
            usedNames.add(cand.name);
          } else if (s.missingOutside) {
            const cand = pool.find((p) => p.id !== s.insideId && isFreeFor(p.id, s)) || pool.find((p) => p.id !== s.insideId) || pool[0];
            state.day.showOverrides[s.id] = { ...(state.day.showOverrides[s.id] || {}), outsideId: cand.id };
            markBusy(cand.id, s);
            usedNames.add(cand.name);
          }
        });
        const primaryVolant = pool[0];
        state.day.staff.forEach((p) => {
          if (p.coveredBy && !state.day.staff.some((v) => v.id === p.coveredBy && v.active && v.leftAtMin == null)) {
            p.coveredBy = primaryVolant.id !== p.id ? primaryVolant.id : (pool[1]?.id || null);
          }
        });
        state.day.eventLog = state.day.eventLog || [];
        state.day.eventLog.unshift({
          time: formatTime(state.nowMin),
          title: `Réaffectation auto · ${[...usedNames].join(', ') || primaryVolant.name}`,
          detail: `Créneaux découverts repris sans chevauchement par ${[...usedNames].join(', ') || primaryVolant.name}.`
        });
        saveDay();
        renderAll();
      },
      onClose: () => {
        state.atelierOpen = false;
        renderAll();
      }
    });
  }
}

function renderInspector(assignments, volantCircuits, groupTimeline) {
  const byId = new Map(state.day.staff.map((p) => [p.id, p]));

  // Live Domes section (strictly locked to state.nowMin!)
  const renderLiveDomesBlock = () => {
    const renderDomeStatus = (key, title, color) => {
      const shows = assignments[key] || [];
      const current = shows.find((s) => state.nowMin >= s.time && state.nowMin < s.endTime);
      const justFinished = !current ? [...shows].reverse().find((s) => s.endTime <= state.nowMin && state.nowMin - s.endTime <= 15) : null;
      const next = shows.find((s) => s.time > state.nowMin);
      const currCrew =
        !state.publicMode && current
          ? `<div class="dome-crew"><span class="ci-badge">I</span> ${esc(byId.get(current.insideId)?.name || '—')} · <span class="ce-badge">E</span> ${esc(byId.get(current.outsideId)?.name || '—')}</div>`
          : '';
      return `
        <div class="dome-live-card" style="--dome-col:${color}">
          <div class="dome-live-head">
            <strong>${title}</strong>
            <span class="dome-state">${current ? `EN PROJECTION · FIN ${formatTime(current.endTime)}` : justFinished ? (state.publicMode ? 'OUVERTURE DES PORTES' : `PRÉPA / ENTRÉE (15m · FIN ${formatTime(justFinished.endTime)})`) : 'EN ATTENTE'}</span>
          </div>
          ${current
            ? `<div class="dome-show-now">${formatTime(current.time)}–${formatTime(current.endTime)} · ${esc(current.title)} <small>(${current.lang} · ${current.duration}m)</small>${!state.publicMode && current.groupSize ? ` <span class="gr-tag">★${current.groupSize}</span>` : ''}</div>${currCrew}`
            : justFinished
            ? `<div class="dome-show-now muted">Terminé à ${formatTime(justFinished.endTime)} (${esc(justFinished.title)})</div>`
            : '<div class="dome-show-now muted">Aucune séance en cours</div>'}
          ${next
            ? `<div class="dome-show-next">Suite : ${formatTime(next.time)}–${formatTime(next.endTime)} · ${esc(next.title)} (${next.lang}) · <strong>${formatCountdown(next.time - state.nowMin, next.time)}</strong></div>`
            : '<div class="dome-show-next muted">Fin de programmation</div>'}
        </div>
      `;
    };

    return `
      <div class="insp-section">
        <div class="insp-sec-title">📡 Dômes en direct &amp; suite (${formatTime(state.nowMin)})</div>
        ${renderDomeStatus('voie_lactee', '🌌 Voie lactée', '#78b4ff')}
        ${renderDomeStatus('chaos', '☄️ Chaos', '#ff9666')}
      </div>
    `;
  };

  if (state.publicMode) {
    const pubBody = CELESTIAL_MAP.terre;
    elInspector.innerHTML = `
      <div class="insp-header">
        <div>
          <h3>🌍 Programmation du jour</h3>
          <small>Planétarium de Montréal · Espace pour la vie · ${formatTime(state.nowMin)}</small>
        </div>
      </div>
      <div class="insp-body">
        ${renderLiveDomesBlock()}
        <div class="astro-showcase" style="--astro-glow:${pubBody.color}">
          <img src="${getPlanetImageUrl('terre')}" alt="Terre" class="astro-portrait-img" style="width:110px;height:110px" />
          <div class="astro-showcase-meta">
            <span class="orb-pill" style="--orb-col:${pubBody.color}">Astre du jour · Astrophysique</span>
            <h3>${esc(pubBody.name)}</h3>
            <small>${esc(pubBody.summary)}</small>
          </div>
          <button class="btn-primary-xs" id="pub-meditate">✨ Méditer avec la Terre</button>
        </div>
      </div>
    `;
    elInspector.querySelector('#pub-meditate')?.addEventListener('click', () => openMeditation('terre'));
    return;
  }

  const person = state.day.staff.find((p) => p.id === state.selectedPersonId);
  if (!person) {
    elInspector.innerHTML = `
      <div class="insp-header">
        <div>
          <h3>Aucune équipe chargée</h3>
          <small>${esc(state.day.dateLabel)}</small>
        </div>
      </div>
      <div class="insp-body">
        <div class="empty-box">
          <p>Cette journée est prête à recevoir votre équipe.</p>
          <div class="empty-actions">
            <button class="btn-primary" id="insp-open-import">📥 Importer photo / JSON</button>
            <button class="btn-secondary" id="insp-open-atelier">⚙️ Ouvrir le Tableau de bord</button>
          </div>
        </div>
        ${renderLiveDomesBlock()}
      </div>
    `;
    elInspector.querySelector('#insp-open-import')?.addEventListener('click', openImportModal);
    elInspector.querySelector('#insp-open-atelier')?.addEventListener('click', () => {
      state.atelierOpen = true;
      renderAll();
    });
    return;
  }

  const orbit = state.day.orbits.find((o) => o.id === person.orbitId);
  const body = CELESTIAL_MAP[person.astre] || CELESTIAL_MAP.terre;
  const st = getPersonStatusAt(person, state.day, state.nowMin, assignments, volantCircuits, groupTimeline);
  const coverObj = person.coveredBy ? byId.get(person.coveredBy) : null;
  const coverPerson = coverObj && (person.lunchStart == null || isStaffAvailableAt(coverObj, person.lunchStart)) ? coverObj : null;

  // TAB: AFFECTATION
  const affHtml = `
    <div class="person-hero">
      <div class="person-hero-top">
        <div class="person-hero-id">
          <img src="${getPlanetImageUrl(person.astre)}" alt="${esc(body.name)}" class="hero-planet-img" />
          <div>
            <span class="orb-pill" style="--orb-col:${orbit?.color || '#78b4ff'}">${esc(orbit?.name || 'Poste')}</span>
            <h3>${esc(person.name)}</h3>
            <small>✦ ${esc(body.name)} · ${shiftLabel(person.shift)}</small>
          </div>
        </div>
        <span class="mo-badge ${st.badgeClass}">${esc(st.label)}</span>
      </div>

      <div class="person-meta-grid">
        <div class="meta-item">
          <small>À son poste</small>
          <strong>${esc(st.shiftWindow)}</strong>
        </div>
        <div class="meta-item">
          <small>Pause-dîner (éclipse)</small>
          <strong>
            ${person.lunchStart != null ? `${formatTime(person.lunchStart)}–${formatTime(person.lunchEnd)} (${person.lunchEnd - person.lunchStart} min)` : 'Non indiquée'}
          </strong>
          ${coverPerson ? `<div class="cover-tag">↳ Remplacé par ${esc(coverPerson.name)}</div>` : ''}
        </div>
      </div>

      <div class="hero-actions">
        <button class="btn-primary-xs" id="insp-isolate">🎯 Mon Orbite</button>
        <button class="btn-xs" id="insp-briefing">📋 Briefing</button>
        <button class="btn-xs" id="insp-meditate">✨ Méditer (${esc(body.name)})</button>
      </div>
    </div>

    ${st.shows.length > 0
      ? `<div class="insp-section">
          <div class="insp-sec-title">🎭 Séances &amp; Alternance (${st.shows.length})</div>
          <div class="mini-timeline">
            ${st.shows
              .map((s) => {
                const isNow = state.nowMin >= s.time && state.nowMin < s.endTime;
                const partnerName = s.partnerId ? byId.get(s.partnerId)?.name : null;
                return `
                  <div class="mini-tl-item ${isNow ? 'is-now' : ''}">
                    <span class="tl-time">${formatTime(s.time)}–${formatTime(s.endTime)}</span>
                    <div class="tl-main">
                      <strong>${esc(s.title)}</strong> <small style="white-space:nowrap">(${s.lang} · ${s.duration}m)</small>
                      ${s.groupSize > 0 ? `<span class="gr-tag">★${s.groupSize}</span>` : ''}
                      <div class="tl-sub">${partnerName ? `Binôme : ${esc(partnerName)}` : ''}</div>
                    </div>
                    <span class="role-tag ${s.roleInShow === 'Intérieur' ? 'is-in' : 'is-out'}">
                      ${s.roleInShow === 'Intérieur' ? '●I Intérieur' : '○E Extérieur'}
                    </span>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>`
      : ''}

    ${st.reliefs.length > 0
      ? `<div class="insp-section">
          <div class="insp-sec-title">🔄 Circuit de relèves Volant (${st.reliefs.length})</div>
          <div class="mini-timeline">
            ${st.reliefs
              .map((r) => {
                const isNow = state.nowMin >= r.start && state.nowMin < r.end;
                return `
                  <div class="mini-tl-item ${isNow ? 'is-now' : ''}">
                    <span class="tl-time">${formatTime(r.start)}–${formatTime(r.end)}</span>
                    <div class="tl-main">
                      <strong>${esc(r.orbitName)}</strong>
                      <div class="tl-sub">Remplace ${esc(r.targetName)}</div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>`
      : ''}

    ${orbit?.kind === 'group' && groupTimeline.length > 0
      ? `<div class="insp-section">
          <div class="insp-sec-title">🚌 Accueil groupe · Arrivées (-15 min)</div>
          <div class="mini-timeline">
            ${groupTimeline
              .map(
                (g) => `
              <div class="mini-tl-item">
                <span class="tl-time">${formatTime(g.arrivalTime)}</span>
                <div class="tl-main">
                  <strong>${g.groupSize} pers. → ${esc(g.theaterLabel)} ${formatTime(g.showTime)}</strong>
                  <div class="tl-sub">${esc(g.title)} (${g.lang})</div>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>`
      : ''}

    ${renderLiveDomesBlock()}
  `;

  // TAB: ASTROPHYSIQUE (18 astres & sondes — photorealistic portrait showcase!)
  const astroHtml = `
    <div class="astro-card">
      <div class="astro-showcase" style="--astro-glow:${body.color}">
        <img src="${getPlanetImageUrl(person.astre)}" alt="${esc(body.name)}" class="astro-portrait-img" />
        <div class="astro-showcase-meta">
          <span class="orb-pill" style="--orb-col:${body.color}">${esc(body.category)}</span>
          <h3>${esc(body.name)}</h3>
          <small>Astre associé à ${esc(person.name)}</small>
        </div>
      </div>

      <div class="astro-picker-row">
        <select id="insp-astre-sel" class="ctrl-select grow">
          ${CELESTIAL_BODIES.map((b) => `<option value="${b.id}" ${b.id === person.astre ? 'selected' : ''}>${esc(b.name)} · ${esc(b.category)}</option>`).join('')}
        </select>
        <button class="btn-xs" id="insp-rand-one" title="Tirage aléatoire">🎲</button>
        <button class="btn-xs" id="insp-rand-all" title="Retirer les astres de toute l’équipe">🎲 Équipe</button>
      </div>

      <p class="astro-summary">${esc(body.summary)}</p>

      <div class="astro-stats">
        <div><small>Distance</small><strong>${esc(body.distance)}</strong></div>
        <div><small>Gravité</small><strong>${esc(body.gravity)}</strong></div>
        <div><small>Rotation</small><strong>${esc(body.dayLength)}</strong></div>
      </div>

      <div class="astro-bridge">
        <strong>🎬 Pont programmation</strong>
        <p>${esc(body.bridge)}</p>
      </div>

      <div class="astro-footer">
        <button class="btn-primary" id="insp-astro-med">✨ Méditer avec ${esc(body.name)}</button>
        <small class="astro-credit">${esc(body.credit)}</small>
      </div>
    </div>
  `;

  elInspector.innerHTML = `
    <div class="insp-tabs">
      <button class="tab-btn ${state.inspectorTab === 'affectation' ? 'is-active' : ''}" data-it="affectation">Affectation</button>
      <button class="tab-btn ${state.inspectorTab === 'astro' ? 'is-active' : ''}" data-it="astro">Astrophysique</button>
    </div>
    <div class="insp-body">
      ${state.inspectorTab === 'affectation' ? affHtml : astroHtml}
    </div>
  `;

  elInspector.querySelectorAll('[data-it]').forEach((b) => {
    b.addEventListener('click', () => {
      state.inspectorTab = b.getAttribute('data-it');
      renderAll();
    });
  });

  if (state.inspectorTab === 'affectation') {
    elInspector.querySelector('#insp-isolate')?.addEventListener('click', () => {
      state.viewMode = 'orbite';
      state.myOrbiteId = person.id;
      renderAll();
    });
    elInspector.querySelector('#insp-briefing')?.addEventListener('click', () => {
      const txt = generatePersonalBriefing(person, state.day, assignments, volantCircuits, groupTimeline);
      openModal(
        `Briefing personnel · ${person.name}`,
        `<pre class="briefing-pre">${esc(txt)}</pre><div class="import-actions-row end"><button class="btn-primary" id="copy-brief-btn">📋 Copier ce briefing</button></div>`,
        false
      );
      elModalBody.querySelector('#copy-brief-btn')?.addEventListener('click', () => {
        navigator.clipboard?.writeText(txt).catch(() => {});
        const btn = elModalBody.querySelector('#copy-brief-btn');
        if (btn) btn.textContent = '✓ Briefing copié !';
      });
    });
    elInspector.querySelector('#insp-meditate')?.addEventListener('click', () => openMeditation(person.astre));
  } else {
    elInspector.querySelector('#insp-astre-sel')?.addEventListener('change', (e) => {
      pushUndo();
      person.astre = e.target.value;
      saveDay();
      renderAll();
    });
    elInspector.querySelector('#insp-rand-one')?.addEventListener('click', () => {
      pushUndo();
      const rand = CELESTIAL_BODIES[Math.floor(Math.random() * CELESTIAL_BODIES.length)];
      person.astre = rand.id;
      saveDay();
      renderAll();
    });
    elInspector.querySelector('#insp-rand-all')?.addEventListener('click', () => {
      pushUndo();
      const pool = [...DEFAULT_ASTRE_POOL].sort(() => Math.random() - 0.5);
      state.day.staff.forEach((p, idx) => {
        p.astre = pool[idx % pool.length];
      });
      saveDay();
      renderAll();
    });
    elInspector.querySelector('#insp-astro-med')?.addEventListener('click', () => openMeditation(person.astre));
  }
}

function openImportModal() {
  openModal('Importer le plan du jour (Photo / JSON)', '', true);
  createImporterController({
    modalBody: elModalBody,
    currentDay: () => state.day,
    onLoadImportedDay: (imported) => {
      pushUndo();
      state.day = {
        id: 'imported_' + Date.now(),
        label: `Import · ${imported.dateLabel}`,
        dateLabel: imported.dateLabel,
        modeTag: 'IMPORTÉ',
        status: 'previsionnel',
        hasEvening: imported.hasEvening,
        startMin: imported.startMin,
        endMin: imported.endMin,
        eveCutoffMin: imported.eveCutoffMin,
        minOpenCashiers: imported.hasEvening ? 2 : 1,
        orbits: JSON.parse(JSON.stringify(DEFAULT_ORBITS)),
        staff: imported.staff,
        shows: imported.shows,
        showOverrides: {},
        eventLog: []
      };
      state.nowMin = 750;
      state.isLive = false;
      state.isSimulating = false;
      ensureSelection();
      saveDay();
      renderAll();
    },
    onClose: closeModal
  });
}

// ============================================================================
// GLOBAL CONTROLS & UNIFIED CLOCK LOOP
// ============================================================================

document.getElementById('btn-atelier').addEventListener('click', () => {
  state.atelierOpen = !state.atelierOpen;
  renderAll();
});

elAtelierBackdrop.addEventListener('click', () => {
  state.atelierOpen = false;
  renderAll();
});

document.getElementById('btn-mode-manager').addEventListener('click', () => {
  state.viewMode = 'manager';
  renderAll();
});

document.getElementById('btn-mode-orbite').addEventListener('click', () => {
  state.viewMode = 'orbite';
  if (state.selectedPersonId) state.myOrbiteId = state.selectedPersonId;
  renderAll();
});

document.getElementById('btn-tab-astrolabe').addEventListener('click', () => {
  state.canvasTab = 'astrolabe';
  renderAll();
});

document.getElementById('btn-tab-chrono').addEventListener('click', () => {
  state.canvasTab = 'chrono';
  renderAll();
});

document.getElementById('btn-meditate').addEventListener('click', () => {
  const person = state.day.staff.find((p) => p.id === state.selectedPersonId);
  openMeditation(person?.astre || 'mars');
});

const togglePublic = () => {
  state.publicMode = !state.publicMode;
  state.moreMenuOpen = false;
  state.disambiguateList = null;
  elMoreMenu.classList.add('hidden');
  renderAll();
};
document.getElementById('btn-public').addEventListener('click', togglePublic);
document.getElementById('btn-public-mob').addEventListener('click', togglePublic);
document.getElementById('btn-exit-public-mob')?.addEventListener('click', togglePublic);

document.getElementById('btn-import').addEventListener('click', openImportModal);
document.getElementById('btn-camera-mob')?.addEventListener('click', openImportModal);
document.getElementById('btn-import-mob').addEventListener('click', () => {
  elMoreMenu.classList.add('hidden');
  openImportModal();
});

const openGuide = () => {
  elMoreMenu.classList.add('hidden');
  openModal('Clés de lecture · Astrolabe du Planétarium', renderReadingGuideHtml(), true);
};
document.getElementById('btn-guide').addEventListener('click', openGuide);
document.getElementById('btn-guide-mob').addEventListener('click', openGuide);
document.getElementById('btn-guide-inline').addEventListener('click', openGuide);

document.getElementById('btn-print-mob').addEventListener('click', () => {
  elMoreMenu.classList.add('hidden');
  const { assignments } = computeDerived();
  openModal('Feuille classique · 3 colonnes', renderPrintSheetHtml(state.day, assignments), true);
  elModalBody.querySelector('#sheet-print-btn')?.addEventListener('click', () => window.print());
});

const openMyRealDay = () => {
  elMoreMenu.classList.add('hidden');
  state.day = getPresetDay('ma_journee');
  state.isLive = true;
  state.isSimulating = false;
  state.nowMin = getMontrealNowMinutes();
  ensureSelection();
  saveDay();
  renderAll();
};
document.getElementById('btn-my-real-day').addEventListener('click', openMyRealDay);
document.getElementById('btn-my-real-day-mob').addEventListener('click', openMyRealDay);

document.getElementById('btn-more-menu').addEventListener('click', (e) => {
  e.stopPropagation();
  elMoreMenu.classList.toggle('hidden');
});

document.addEventListener('click', () => {
  if (!elMoreMenu.classList.contains('hidden')) elMoreMenu.classList.add('hidden');
});

// Clean Escape dismissal & Cmd/Ctrl+Z undo
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (tag !== 'input' && tag !== 'textarea' && undoStack.length > 0) {
      e.preventDefault();
      undoLast();
      return;
    }
  }
  if (e.key !== 'Escape') return;
  elMoreMenu.classList.add('hidden');
  if (!elMedOverlay.classList.contains('hidden')) {
    if (medController) {
      medController.destroy();
      medController = null;
    }
    elMedOverlay.classList.add('hidden');
    elMedOverlay.innerHTML = '';
  } else if (!elModalOverlay.classList.contains('hidden')) {
    closeModal();
  } else if (state.atelierOpen) {
    state.atelierOpen = false;
    renderAll();
  }
});

document.getElementById('modal-close').addEventListener('click', closeModal);
elModalOverlay.addEventListener('click', (e) => {
  if (e.target === elModalOverlay) closeModal();
});

// Zoom + Drag-to-Pan controls on Astrolabe
document.getElementById('zoom-in').addEventListener('click', () => {
  state.zoomLevel = Math.min(2.0, +(state.zoomLevel + 0.25).toFixed(2));
  renderAll();
});
document.getElementById('zoom-out').addEventListener('click', () => {
  state.zoomLevel = Math.max(1, +(state.zoomLevel - 0.25).toFixed(2));
  if (state.zoomLevel === 1) state.panOffset = { x: 0, y: 0 };
  renderAll();
});
document.getElementById('zoom-reset').addEventListener('click', () => {
  state.zoomLevel = 1;
  state.panOffset = { x: 0, y: 0 };
  renderAll();
});

let panDrag = null;
elAstrolabe.addEventListener('pointerdown', (e) => {
  if (state.zoomLevel <= 1) return;
  panDrag = { x: e.clientX, y: e.clientY, ox: state.panOffset.x, oy: state.panOffset.y };
});
window.addEventListener('pointermove', (e) => {
  if (!panDrag) return;
  const dx = (e.clientX - panDrag.x) * (1.2 / state.zoomLevel);
  const dy = (e.clientY - panDrag.y) * (1.2 / state.zoomLevel);
  if (Math.hypot(dx, dy) > 4) {
    state.panOffset = {
      x: Math.max(-240, Math.min(240, panDrag.ox + dx)),
      y: Math.max(-240, Math.min(240, panDrag.oy + dy))
    };
    renderAll();
  }
});
window.addEventListener('pointerup', () => {
  panDrag = null;
});

// Clock & Time presets
document.getElementById('btn-live').addEventListener('click', () => {
  state.isLive = true;
  state.isSimulating = false;
  state.nowMin = getMontrealNowMinutes();
  renderAll();
});

document.getElementById('btn-sim').addEventListener('click', () => {
  state.isLive = false;
  state.isSimulating = !state.isSimulating;
  if (state.nowMin < state.day.startMin || state.nowMin >= state.day.endMin) {
    state.nowMin = state.day.startMin;
  }
  renderAll();
});

document.getElementById('btn-sim-speed')?.addEventListener('click', () => {
  state.simSpeed = state.simSpeed === 1 ? 5 : 1;
  renderAll();
});

elTimeSlider.addEventListener('input', (e) => {
  state.isLive = false;
  state.isSimulating = false;
  state.nowMin = Number(e.target.value);
  renderAll();
});

document.querySelectorAll('[data-preset-min]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.isLive = false;
    state.isSimulating = false;
    state.nowMin = Number(btn.getAttribute('data-preset-min'));
    renderAll();
  });
});

// Single unified clock tick: advances 1 simulated minute per second (×60) OR tracks real Montreal clock!
setInterval(() => {
  if (state.isLive) {
    const liveMin = getMontrealNowMinutes();
    if (liveMin !== state.nowMin) {
      state.nowMin = liveMin;
      renderAll();
    }
  } else if (state.isSimulating) {
    state.nowMin += state.simSpeed;
    if (state.nowMin > state.day.endMin) state.nowMin = state.day.startMin;
    renderAll();
  }
}, 1000);

// Initial render
renderAll();
