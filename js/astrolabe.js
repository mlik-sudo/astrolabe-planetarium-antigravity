// ============================================================================
// ASTROLABE RENDERER V9 — HAUTE HORLOGERIE + 100% VISIBLE NAMES + MON ORBITE
// - Larger photorealistic planets (+45% diameter) with zero overlap
// - Outer perimeter callout ring with iterative repulsion solver -> 100% of active
//   staff names + I/E/☾/⇄ badges ALWAYS visible on the dial (ZERO culled names!)
// - True ORBITA show runtime arcs (42m, 24m, 30m, 25m, 48m) + gold ★ group beacons
// - Individualized Mon Orbite trajectory rescaled to the person's own shift span
// - Museum-lobby Public Mode showing expanded annotated dome rings only
// ============================================================================

import { CELESTIAL_MAP, getPlanetImageUrl } from './celestial.js';
import {
  formatTime,
  getVisibleOrbits,
  isStaffAvailableAt,
  isStaffOnDutyAt,
  getPersonStatusAt,
  getPersonShiftBounds
} from './engine.js';

const CX = 440;
const CY = 440;
const START_DEG = -225;
const SWEEP_DEG = 270;

function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

function polar(r, deg) {
  const rad = degToRad(deg);
  return { x: CX + r * Math.cos(rad), y: CY + r * Math.sin(rad) };
}

function makeTimeToDeg(minStart, minEnd) {
  const span = Math.max(60, minEnd - minStart);
  return (min) => {
    const clamped = Math.max(minStart, Math.min(minEnd, min));
    return START_DEG + ((clamped - minStart) / span) * SWEEP_DEG;
  };
}

function arcPath(r, degA, degB) {
  if (Math.abs(degB - degA) < 0.2) return '';
  const p1 = polar(r, degA);
  const p2 = polar(r, degB);
  const diff = degB - degA;
  const large = Math.abs(diff) > 180 ? 1 : 0;
  const sweep = diff >= 0 ? 1 : 0;
  return `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} A ${r} ${r} 0 ${large} ${sweep} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Iterative angular repulsion so EVERY outer callout pill has clear breathing room!
function relaxCalloutAngles(items, minGapDeg = 9.8, minDeg = -234, maxDeg = 54) {
  const sorted = items.map((it) => ({ ...it, labelDeg: it.deg })).sort((a, b) => a.labelDeg - b.labelDeg);
  const n = sorted.length;
  if (n <= 1) return sorted;

  for (let iter = 0; iter < 48; iter++) {
    for (let i = 0; i < n - 1; i++) {
      const gap = sorted[i + 1].labelDeg - sorted[i].labelDeg;
      if (gap < minGapDeg) {
        const push = (minGapDeg - gap) * 0.52;
        sorted[i].labelDeg -= push;
        sorted[i + 1].labelDeg += push;
      }
    }
    // Gently pull back toward anchor & clamp within arc
    for (let i = 0; i < n; i++) {
      sorted[i].labelDeg += (sorted[i].deg - sorted[i].labelDeg) * 0.04;
      sorted[i].labelDeg = Math.max(minDeg, Math.min(maxDeg, sorted[i].labelDeg));
    }
  }
  // Final monotonic forward pass to guarantee strict non-overlap
  for (let i = 1; i < n; i++) {
    if (sorted[i].labelDeg < sorted[i - 1].labelDeg + minGapDeg * 0.92) {
      sorted[i].labelDeg = sorted[i - 1].labelDeg + minGapDeg * 0.92;
    }
  }
  if (sorted[n - 1].labelDeg > maxDeg) {
    const excess = sorted[n - 1].labelDeg - maxDeg;
    for (let i = 0; i < n; i++) sorted[i].labelDeg -= excess;
    for (let i = n - 2; i >= 0; i--) {
      if (sorted[i].labelDeg > sorted[i + 1].labelDeg - minGapDeg * 0.92) {
        sorted[i].labelDeg = sorted[i + 1].labelDeg - minGapDeg * 0.92;
      }
    }
  }
  return sorted;
}

export function renderAstrolabe(container, ctx) {
  const {
    day,
    nowMin,
    isLive,
    viewMode,
    publicMode,
    selectedPersonId,
    myOrbiteId,
    filigrane,
    showDomeWaves,
    showExits,
    zoomLevel,
    panOffset,
    assignments,
    syzygies,
    volantCircuits,
    groupTimeline,
    onSelectPerson,
    onDisambiguate,
    onHoverInfo
  } = ctx;

  const byId = new Map(day.staff.map((p) => [p.id, p]));
  const isPersonalOrbite = !publicMode && viewMode === 'orbite' && myOrbiteId && byId.has(myOrbiteId);
  const me = isPersonalOrbite ? byId.get(myOrbiteId) : null;

  // Individualized time bounds in Mon Orbite vs shared day clock in Manager/Public!
  const bounds = isPersonalOrbite
    ? getPersonShiftBounds(me, day)
    : { start: day.startMin, end: day.endMin };
  const timeToDeg = makeTimeToDeg(bounds.start, bounds.end);
  const clampedNow = Math.max(bounds.start, Math.min(bounds.end, nowMin));
  const nowDeg = timeToDeg(clampedNow);
  const isOutOfHours = nowMin < bounds.start || nowMin > bounds.end;

  // Tight 880×756 viewBox eliminates ~124 SVG units of empty bottom margin -> +20% larger planets & text on desktop & iPhone!
  const VB_W = 880;
  const VB_H = 756;
  const vbW = VB_W / (zoomLevel || 1);
  const vbH = VB_H / (zoomLevel || 1);
  const panX = panOffset?.x || 0;
  const panY = panOffset?.y || 0;
  const vbMinX = Math.max(-30, Math.min(VB_W - vbW + 30, CX - vbW / 2 - panX));
  const vbMinY = Math.max(0, Math.min(VB_H - vbH + 20, 396 - vbH / 2 - panY));

  const R_CLOCK = 58;
  const R_VL = publicMode ? 148 : 88;
  const R_CHAOS = publicMode ? 228 : 118;
  const R_BEZEL = 312;
  const R_HOUR_LBL = 329;
  const R_LABEL_RING = 374;

  // Background stars & engraved Montréal 45,5° N celestial tympan filigree
  let filigreeSvg = `
    <circle cx="${CX}" cy="${CY}" r="332" fill="none" stroke="rgba(231,196,114,0.22)" stroke-width="1" />
    <circle cx="${CX}" cy="${CY}" r="316" fill="none" stroke="rgba(231,196,114,0.11)" stroke-width="0.8" stroke-dasharray="2 6" />
    <ellipse cx="${CX}" cy="${CY - 22}" rx="252" ry="188" fill="none" stroke="rgba(231,196,114,0.065)" stroke-width="0.9" />
    <ellipse cx="${CX}" cy="${CY - 52}" rx="176" ry="128" fill="none" stroke="rgba(231,196,114,0.055)" stroke-width="0.8" stroke-dasharray="4 6" />
    <path d="M ${CX - 285} ${CY + 70} Q ${CX} ${CY - 82} ${CX + 285} ${CY + 70}" fill="none" stroke="rgba(231,196,114,0.075)" stroke-width="0.9" />
    <line x1="${CX}" y1="106" x2="${CX}" y2="740" stroke="rgba(231,196,114,0.05)" stroke-width="0.8" />
    <line x1="106" y1="${CY}" x2="774" y2="${CY}" stroke="rgba(231,196,114,0.05)" stroke-width="0.8" />
    <text x="${CX}" y="${CY + 302}" text-anchor="middle" fill="rgba(231,196,114,0.34)" font-size="8.5" font-weight="700" letter-spacing="0.2em">45,5° N · MONTRÉAL · OBSERVATOIRE</text>
  `;
  for (let i = 0; i < 68; i++) {
    const sx = ((i * 157 + 43) % 640) + 120;
    const sy = ((i * 263 + 89) % 640) + 120;
    const dist = Math.hypot(sx - CX, sy - CY);
    if (dist < 66 || dist > 322) continue;
    const sr = i % 7 === 0 ? 1.5 : 0.85;
    const op = (0.14 + (i % 5) * 0.1).toFixed(2);
    filigreeSvg += `<circle cx="${sx}" cy="${sy}" r="${sr}" fill="${i % 9 === 0 ? '#ffe5b0' : '#d8e8ff'}" opacity="${op}" />`;
  }

  // Engraved brass bezel with 15m, 30m, 1h graduations
  let ticksSvg = `
    <path d="${arcPath(R_BEZEL, START_DEG, START_DEG + SWEEP_DEG)}" fill="none" stroke="rgba(231,196,114,0.42)" stroke-width="1.4" />
    <path d="${arcPath(R_VL, START_DEG, START_DEG + SWEEP_DEG)}" fill="none" stroke="rgba(120,180,255,0.34)" stroke-width="1.5" />
    <path d="${arcPath(R_CHAOS, START_DEG, START_DEG + SWEEP_DEG)}" fill="none" stroke="rgba(255,150,102,0.34)" stroke-width="1.5" />
  `;

  for (let m = bounds.start; m <= bounds.end; m += 15) {
    const deg = timeToDeg(m);
    const isHour = m % 60 === 0;
    const isHalf = m % 30 === 0 && !isHour;
    if (!isHour) {
      const p1 = polar(R_BEZEL - (isHalf ? 5 : 3), deg);
      const p2 = polar(R_BEZEL + (isHalf ? 4 : 2), deg);
      ticksSvg += `<line x1="${p1.x.toFixed(1)}" y1="${p1.y.toFixed(1)}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}" stroke="rgba(231,196,114,${isHalf ? 0.3 : 0.14})" stroke-width="0.8" />`;
    }
  }

  const firstHour = Math.ceil(bounds.start / 60) * 60;
  const stepHours = bounds.end - bounds.start > 540 ? 120 : 60;
  for (let m = firstHour; m <= bounds.end; m += 60) {
    const deg = timeToDeg(m);
    const isMajor = (m - firstHour) % stepHours === 0 || m === firstHour || m === day.eveCutoffMin;
    const p1 = polar(R_BEZEL - 6, deg);
    const p2 = polar(R_BEZEL + (isMajor ? 6 : 4), deg);
    const isRel = day.hasEvening && m === day.eveCutoffMin && !isPersonalOrbite;
    ticksSvg += `<line x1="${p1.x.toFixed(1)}" y1="${p1.y.toFixed(1)}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}" stroke="${isRel ? '#c79dff' : isMajor ? 'rgba(235,204,132,0.85)' : 'rgba(180,198,230,0.3)'}" stroke-width="${isRel ? 2 : isMajor ? 1.4 : 0.9}" />`;
    if (isMajor || isRel) {
      const lp = polar(R_HOUR_LBL, deg);
      ticksSvg += `<text x="${lp.x.toFixed(1)}" y="${lp.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="${isRel ? '#dbbfff' : '#bdd0ec'}" font-size="${isRel ? 11.5 : 10.5}" font-weight="${isRel ? 700 : 600}">${Math.floor(m / 60)}h</text>`;
    }
  }

  // Evening handover dashed line at 17:00
  let eveLineSvg = '';
  if (day.hasEvening && day.eveCutoffMin > bounds.start && day.eveCutoffMin < bounds.end) {
    const eveDeg = timeToDeg(day.eveCutoffMin);
    const ep1 = polar(R_VL - 10, eveDeg);
    const ep2 = polar(R_BEZEL - 4, eveDeg);
    eveLineSvg = `<line x1="${ep1.x.toFixed(1)}" y1="${ep1.y.toFixed(1)}" x2="${ep2.x.toFixed(1)}" y2="${ep2.y.toFixed(1)}" stroke="rgba(182,140,255,0.45)" stroke-width="1.3" stroke-dasharray="4 4" />`;
  }

  // Syzygies
  let syzygySvg = '';
  if (showDomeWaves) {
    syzygies
      .filter((syz) => syz.time >= bounds.start && syz.time <= bounds.end)
      .forEach((syz) => {
        const d = timeToDeg(syz.time);
        const p1 = polar(R_VL, d);
        const p2 = polar(R_CHAOS, d);
        const mid = polar((R_VL + R_CHAOS) / 2, d);
        syzygySvg += `
          <line x1="${p1.x.toFixed(1)}" y1="${p1.y.toFixed(1)}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}" stroke="rgba(247,210,119,0.6)" stroke-width="1.6" />
          <circle cx="${mid.x.toFixed(1)}" cy="${mid.y.toFixed(1)}" r="7.5" fill="rgba(247,210,119,0.18)" />
          <text x="${mid.x.toFixed(1)}" y="${mid.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#ffe18c" font-size="12">✦</text>
        `;
      });
  }

  // Dome shows with TRUE ORBITA duration arcs + non-colliding ★ group pill beacons + relaxed Public Mode labels
  let domesSvg = '';
  const publicLabelQueue = [];
  const drawDomeShows = (shows, ringR, color, theaterLabel) => {
    shows
      .filter((s) => s.time >= bounds.start && s.time <= bounds.end)
      .forEach((s) => {
        const d = timeToDeg(s.time);
        const endD = timeToDeg(Math.min(bounds.end, s.endTime));
        const pos = polar(ringR, d);
        const isNow = nowMin >= s.time && nowMin < s.endTime;
        const isMine = isPersonalOrbite && (s.insideId === myOrbiteId || s.outsideId === myOrbiteId);
        const myRole = s.insideId === myOrbiteId ? 'inside' : s.outsideId === myOrbiteId ? 'outside' : null;
        const dimShow = isPersonalOrbite && !isMine && !showDomeWaves;

        domesSvg += `<path d="${arcPath(ringR, d, endD)}" fill="none" stroke="${color}" stroke-width="${isNow ? 6 : 2.6}" stroke-linecap="round" opacity="${isNow ? 0.88 : dimShow ? 0.14 : 0.36}" ${isNow ? 'filter="url(#softGlow)"' : ''} />`;

        const op = dimShow ? 0.24 : isMine || isNow ? 1 : 0.92;
        const rDot = publicMode ? 6.5 : isMine ? 6.2 : isNow ? 5.8 : 4.5;
        const inName = !publicMode && s.insideId ? byId.get(s.insideId)?.name : '';
        const outName = !publicMode && s.outsideId ? byId.get(s.outsideId)?.name : '';
        const tip = `${theaterLabel} ${formatTime(s.time)}–${formatTime(s.endTime)} (${s.duration}m) · ${s.title} (${s.lang})${!publicMode && s.groupSize > 0 ? ` · ★ Groupe ${s.groupSize}` : ''}${!publicMode && (inName || outName) ? ` · I:${inName || '—'} / E:${outName || '—'}` : ''}`;

        let shape = '';
        if (isMine && myRole === 'inside') {
          shape = `<polygon points="${pos.x},${pos.y - 7} ${pos.x + 7},${pos.y} ${pos.x},${pos.y + 7} ${pos.x - 7},${pos.y}" fill="${color}" stroke="#ffffff" stroke-width="1.6" />`;
        } else if (isMine && myRole === 'outside') {
          shape = `<circle cx="${pos.x.toFixed(1)}" cy="${pos.y.toFixed(1)}" r="6.4" fill="#080d1d" stroke="${color}" stroke-width="2.2" /><circle cx="${pos.x.toFixed(1)}" cy="${pos.y.toFixed(1)}" r="2.4" fill="#ffffff" />`;
        } else if (s.lang === 'EN') {
          shape = `<circle cx="${pos.x.toFixed(1)}" cy="${pos.y.toFixed(1)}" r="${rDot}" fill="#080d1d" stroke="${color}" stroke-width="2" />`;
        } else {
          shape = `<circle cx="${pos.x.toFixed(1)}" cy="${pos.y.toFixed(1)}" r="${rDot}" fill="${color}" stroke="#080d1d" stroke-width="1" />`;
        }

        // Crisp pill ★ group beacon: VL inside inner gap (R_VL - 15), Chaos outside ring (R_CHAOS + 13) -> ZERO ★28/★45 collision!
        if (!publicMode && s.groupSize > 0) {
          const isChaosRing = ringR === R_CHAOS;
          const gp = polar(isChaosRing ? ringR + 13 : ringR - 15, d + (isChaosRing ? 2.5 : -2.5));
          const gTxt = `★${s.groupSize}`;
          const gw = Math.max(24, gTxt.length * 6.2 + 8);
          shape += `
            <rect x="${(gp.x - gw / 2).toFixed(1)}" y="${(gp.y - 7).toFixed(1)}" width="${gw.toFixed(1)}" height="14" rx="7"
              fill="rgba(14,20,42,0.95)" stroke="#f5c767" stroke-width="1.15" />
            <text x="${gp.x.toFixed(1)}" y="${(gp.y + 0.5).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#ffe499" font-size="8.4" font-weight="800">${gTxt}</text>
          `;
        }

        if (publicMode && (isNow || (s.time > nowMin && s.time - nowMin <= 65))) {
          const cleanTitle = s.title.length > 40 ? s.title.slice(0, 39) + '…' : s.title;
          publicLabelQueue.push({
            deg: d,
            px: pos.x,
            py: pos.y,
            meta: `${formatTime(s.time)}–${formatTime(s.endTime)} · ${s.lang} · ${theaterLabel}`,
            title: cleanTitle,
            color,
            isNow
          });
        }

        domesSvg += `
          <g class="astro-show-node" data-tip="${esc(tip)}" opacity="${op}" style="cursor:pointer">
            <circle cx="${pos.x.toFixed(1)}" cy="${pos.y.toFixed(1)}" r="12" fill="transparent" />
            ${shape}
          </g>
        `;
      });
  };
  drawDomeShows(assignments.voie_lactee, R_VL, '#78b4ff', 'Voie lactée');
  drawDomeShows(assignments.chaos, R_CHAOS, '#ff9666', 'Chaos');

  if (publicMode && publicLabelQueue.length > 0) {
    const relaxedPub = relaxCalloutAngles(publicLabelQueue, 24, -225, 45);
    const pubBoxes = [];
    relaxedPub.forEach((p) => {
      const lp = polar(352, p.labelDeg);
      const pw = Math.min(278, Math.max(152, Math.max(p.meta.length * 6.0, p.title.length * 6.6) + 22));
      const ph = 34;
      const isRight = Math.cos(degToRad(p.labelDeg)) >= 0;
      let rx = Math.max(8, Math.min(872 - pw, isRight ? lp.x - 14 : lp.x - pw + 14));
      let ly = Math.max(24, Math.min(730, lp.y));
      for (let tries = 0; tries < 8; tries++) {
        const hit = pubBoxes.find((b) => rx < b.rx + b.pw + 6 && rx + pw + 6 > b.rx && Math.abs(ly - b.ly) < ph + 4);
        if (!hit) break;
        ly = Math.max(24, Math.min(730, ly + (ly >= hit.ly ? ph + 5 : -(ph + 5))));
      }
      pubBoxes.push({ rx, pw, ly });
      const tx = rx + pw / 2;
      const anchorX = isRight ? rx : rx + pw;
      domesSvg += `
        <line x1="${p.px.toFixed(1)}" y1="${p.py.toFixed(1)}" x2="${anchorX.toFixed(1)}" y2="${ly.toFixed(1)}" stroke="${p.color}" stroke-width="1.1" stroke-dasharray="2 2" opacity="0.65" />
        <rect x="${rx.toFixed(1)}" y="${(ly - ph / 2).toFixed(1)}" width="${pw.toFixed(1)}" height="${ph}" rx="12"
          fill="${p.isNow ? 'rgba(20,38,78,0.97)' : 'rgba(8,13,28,0.94)'}" stroke="${p.color}" stroke-width="${p.isNow ? 1.7 : 1.1}" />
        <text x="${tx.toFixed(1)}" y="${(ly - 5.5).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="${p.color}" font-size="9.5" font-weight="700">${esc(p.meta)}</text>
        <text x="${tx.toFixed(1)}" y="${(ly + 7.5).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#f5f9ff" font-size="11.2" font-weight="700">${esc(p.title)}</text>
      `;
    });
  }

  domesSvg += `
    <text x="${CX}" y="${CY + R_VL + 3}" text-anchor="middle" fill="#8dc0ff" font-size="${publicMode ? 11 : 9.5}" font-weight="700" letter-spacing="0.09em">VOIE LACTÉE</text>
    <text x="${CX}" y="${CY + R_CHAOS + 3}" text-anchor="middle" fill="#ffab82" font-size="${publicMode ? 11 : 9.5}" font-weight="700" letter-spacing="0.09em">CHAOS</text>
  `;

  let orbitsSvg = '';
  let planetsSvg = '';
  let calloutsSvg = '';
  const placedNodes = [];

  // ========================================================================
  // MODE A: INDIVIDUALIZED PERSONAL TRAJECTORY ("MON ORBITE")
  // ========================================================================
  if (isPersonalOrbite && me) {
    const myOrbit = day.orbits.find((o) => o.id === me.orbitId);
    const myBody = CELESTIAL_MAP[me.astre] || CELESTIAL_MAP.terre;
    const st = getPersonStatusAt(me, day, nowMin, assignments, volantCircuits, groupTimeline);
    const R_ME = 214;

    // Personal shift arc (full glow across your individual shift!)
    orbitsSvg += `
      <path d="${arcPath(R_ME, START_DEG, START_DEG + SWEEP_DEG)}" fill="none" stroke="${myOrbit?.color || '#78b4ff'}" stroke-width="3" opacity="0.45" />
      <text x="${CX}" y="${CY + R_ME + 4}" text-anchor="middle" fill="${myOrbit?.color || '#78b4ff'}" font-size="10.5" font-weight="700" letter-spacing="0.08em">
        MON ORBITE · ${esc(me.name)} (${formatTime(bounds.start)} → ${formatTime(bounds.end)})
      </text>
    `;

    // Render every phase of YOUR personal shift along R_ME with collision-free perimeter pills!
    const personalLabels = [];

    st.shows.forEach((s) => {
      if (s.time < bounds.start || s.time > bounds.end) return;
      const a = timeToDeg(s.time);
      const b = timeToDeg(Math.min(bounds.end, s.endTime));
      const col = s.theater === 'voie_lactee' ? '#78b4ff' : '#ff9666';
      const isIn = s.roleInShow === 'Intérieur';
      orbitsSvg += `<path d="${arcPath(R_ME, a, b)}" fill="none" stroke="${col}" stroke-width="${isIn ? 11 : 7}" stroke-dasharray="${isIn ? '' : '6 4'}" stroke-linecap="round" opacity="0.88" />`;
      const midDeg = (a + b) / 2;
      const anchor = polar(R_ME, midDeg);
      personalLabels.push({ deg: midDeg, px: anchor.x, py: anchor.y, txt: `${isIn ? '●I' : '○E'} ${formatTime(s.time)}`, col });
      if (showExits && s.endTime <= bounds.end) {
        const ep = polar(R_ME, b);
        orbitsSvg += `
          <circle cx="${ep.x.toFixed(1)}" cy="${ep.y.toFixed(1)}" r="5" fill="#081326" stroke="#fde047" stroke-width="1.6" />
          <text x="${ep.x.toFixed(1)}" y="${(ep.y + 0.5).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#fde047" font-size="7" font-weight="800">S</text>
        `;
      }
    });

    if (me.lunchStart != null && me.lunchEnd != null && me.lunchStart < bounds.end) {
      const a = timeToDeg(me.lunchStart);
      const b = timeToDeg(Math.min(bounds.end, me.lunchEnd));
      const midDeg = (a + b) / 2;
      const anchor = polar(R_ME, midDeg);
      const covObj = me.coveredBy ? byId.get(me.coveredBy) : null;
      const cov = covObj && isStaffAvailableAt(covObj, me.lunchStart) ? covObj.name : '';
      orbitsSvg += `
        <path d="${arcPath(R_ME, a, b)}" fill="none" stroke="#080e24" stroke-width="14" stroke-linecap="round" />
        <path d="${arcPath(R_ME, a, b)}" fill="none" stroke="#b59cff" stroke-width="5" stroke-linecap="round" />
      `;
      personalLabels.push({ deg: midDeg, px: anchor.x, py: anchor.y, txt: `☾ ${formatTime(me.lunchStart)}${cov ? ` ↳ ${cov}` : ''}`, col: '#b59cff' });
    }

    st.reliefs.filter((r) => r.start < bounds.end).forEach((r) => {
      const a = timeToDeg(r.start);
      const b = timeToDeg(Math.min(bounds.end, r.end));
      const midDeg = (a + b) / 2;
      const anchor = polar(R_ME, midDeg);
      orbitsSvg += `<path d="${arcPath(R_ME, a, b)}" fill="none" stroke="#5be2b4" stroke-width="9" stroke-linecap="round" opacity="0.85" />`;
      personalLabels.push({ deg: midDeg, px: anchor.x, py: anchor.y, txt: `⇄ ${r.orbitName} (${r.targetName})`, col: '#5be2b4' });
    });

    if (myOrbit?.kind === 'group') {
      groupTimeline.forEach((g) => {
        if (g.arrivalTime < bounds.start || g.arrivalTime > bounds.end) return;
        const gd = timeToDeg(g.arrivalTime);
        const gp = polar(R_ME, gd);
        orbitsSvg += `<circle cx="${gp.x.toFixed(1)}" cy="${gp.y.toFixed(1)}" r="6" fill="#f5c767" stroke="#060914" stroke-width="1.5" />`;
        personalLabels.push({ deg: gd, px: gp.x, py: gp.y, txt: `★${g.groupSize} · ${formatTime(g.arrivalTime)}`, col: '#f5c767' });
      });
    }

    if (me.leftAtMin != null) {
      const dd = timeToDeg(me.leftAtMin);
      const dp = polar(R_ME, dd);
      orbitsSvg += `<circle cx="${dp.x.toFixed(1)}" cy="${dp.y.toFixed(1)}" r="6" fill="#f87171" stroke="#fff" stroke-width="1.4" />`;
      personalLabels.push({ deg: dd, px: dp.x, py: dp.y, txt: `✕ Départ ${formatTime(me.leftAtMin)}`, col: '#f87171' });
    }

    if (personalLabels.length > 0) {
      const relaxedMe = relaxCalloutAngles(personalLabels, 15, -230, 50);
      const meBoxes = [];
      relaxedMe.forEach((lb) => {
        const nearHero = Math.abs(lb.labelDeg - nowDeg) < 16;
        const lp = polar(R_ME + (nearHero ? 78 : 62), lb.labelDeg);
        const pw = Math.max(66, lb.txt.length * 7.0 + 16);
        const ph = 22;
        let rx = Math.max(8, Math.min(872 - pw, lp.x - pw / 2));
        let ly = Math.max(20, Math.min(736, lp.y));
        for (let tries = 0; tries < 8; tries++) {
          const hit = meBoxes.find((b) => rx < b.rx + b.pw + 5 && rx + pw + 5 > b.rx && Math.abs(ly - b.ly) < ph + 3);
          if (!hit) break;
          ly = Math.max(20, Math.min(736, ly + (ly >= hit.ly ? ph + 3 : -(ph + 3))));
        }
        meBoxes.push({ rx, pw, ly });
        orbitsSvg += `
          <line x1="${lb.px.toFixed(1)}" y1="${lb.py.toFixed(1)}" x2="${(rx + pw / 2).toFixed(1)}" y2="${ly.toFixed(1)}" stroke="${lb.col}" stroke-width="0.95" opacity="0.55" />
          <rect x="${rx.toFixed(1)}" y="${(ly - ph / 2).toFixed(1)}" width="${pw.toFixed(1)}" height="${ph}" rx="11" fill="rgba(7,12,28,0.95)" stroke="${lb.col}" stroke-width="1.2" />
          <text x="${(rx + pw / 2).toFixed(1)}" y="${(ly + 0.5).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#eef5ff" font-size="11.5" font-weight="700">${esc(lb.txt)}</text>
        `;
      });
    }

    if (filigrane) {
      const R_ALLY = 166;
      const allies = day.staff.filter(
        (p) => p.active && p.id !== me.id && (p.orbitId === me.orbitId || p.id === me.coveredBy || st.reliefs.some((r) => r.targetId === p.id))
      );
      if (allies.length > 0) {
        orbitsSvg += `<path d="${arcPath(R_ALLY, START_DEG, START_DEG + SWEEP_DEG)}" fill="none" stroke="rgba(160,188,235,0.18)" stroke-width="1" stroke-dasharray="2 4" />`;
        allies.forEach((ally, idx) => {
          const spread = (idx - (allies.length - 1) / 2) * 18;
          const aDeg = Math.max(START_DEG + 10, Math.min(START_DEG + SWEEP_DEG - 10, nowDeg + (spread === 0 ? 14 : spread)));
          const ap = polar(R_ALLY, aDeg);
          planetsSvg += `
            <g class="astro-node" data-person-id="${esc(ally.id)}" opacity="0.78" style="cursor:pointer">
              <image href="${getPlanetImageUrl(ally.astre)}" x="${(ap.x - 13).toFixed(1)}" y="${(ap.y - 13).toFixed(1)}" width="26" height="26" />
              <text x="${ap.x.toFixed(1)}" y="${(ap.y + 19).toFixed(1)}" text-anchor="middle" fill="#b7ccf0" font-size="9.8" font-weight="600">${esc(ally.name)}</text>
            </g>
          `;
        });
      }
    }

    // 5. YOUR large hero planet gliding along YOUR orbit!
    const myPos = polar(R_ME, nowDeg);
    const heroSize = myBody.hasRings ? 78 : 62;
    planetsSvg += `
      <g class="astro-node" data-person-id="${esc(me.id)}" style="cursor:pointer">
        ${st.state === 'lunch'
          ? `<circle cx="${myPos.x.toFixed(1)}" cy="${myPos.y.toFixed(1)}" r="26" fill="#050814" stroke="#a68cff" stroke-width="2.5" filter="url(#softGlow)" />
             <text x="${myPos.x.toFixed(1)}" y="${(myPos.y + 1).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#c7b5ff" font-size="18">☾</text>`
          : `<circle cx="${myPos.x.toFixed(1)}" cy="${myPos.y.toFixed(1)}" r="29" fill="none" stroke="#ffe18c" stroke-width="1.8" opacity="0.85" filter="url(#softGlow)" />
             <image href="${getPlanetImageUrl(me.astre)}" x="${(myPos.x - heroSize / 2).toFixed(1)}" y="${(myPos.y - heroSize / 2).toFixed(1)}" width="${heroSize}" height="${heroSize}" />`}
      </g>
    `;
    placedNodes.push({ id: me.id, name: me.name, orbitShort: myOrbit?.shortName || '', x: myPos.x, y: myPos.y });
  }

  // ========================================================================
  // MODE B: SHARED MANAGER ASTROLABE (BIG PLANETS + 100% VISIBLE CALLOUTS!)
  // ========================================================================
  if (!publicMode && !isPersonalOrbite) {
    const visibleOrbits = getVisibleOrbits(day);
    const R_OUTER_MIN = 152;
    const R_OUTER_MAX = 292;
    const orbitCount = Math.max(1, visibleOrbits.length);
    const radialStep = orbitCount > 1 ? (R_OUTER_MAX - R_OUTER_MIN) / (orbitCount - 1) : 0;
    const planetR = Math.min(15.5, Math.max(10.5, orbitCount >= 8 ? radialStep * 0.43 : radialStep * 0.50));

    const calloutItems = [];

    visibleOrbits.forEach((orbit, ringIdx) => {
      const r = orbitCount === 1 ? (R_OUTER_MIN + R_OUTER_MAX) / 2 : R_OUTER_MIN + ringIdx * radialStep;
      const members = day.staff.filter((p) => p.orbitId === orbit.id);
      const isLeftCol = ringIdx % 2 === 0;
      const lblX = orbitCount > 6 ? (isLeftCol ? CX - 10 : CX + 10) : CX;
      const lblAnchor = orbitCount > 6 ? (isLeftCol ? 'end' : 'start') : 'middle';
      const rowIdx = Math.floor(ringIdx / 2);
      const lblY = orbitCount > 6 ? (CY + 162 + rowIdx * 21) : (CY + r + 3.5);

      orbitsSvg += `
        <path d="${arcPath(r, START_DEG, START_DEG + SWEEP_DEG)}" fill="none" stroke="${orbit.color}" stroke-width="1.05" opacity="0.32" />
        <text x="${lblX}" y="${lblY.toFixed(1)}" text-anchor="${lblAnchor}" fill="${orbit.color}" opacity="0.94" font-size="${orbitCount > 8 ? 9.6 : 10.0}" font-weight="700" letter-spacing="0.05em">
          ${esc(orbit.shortName.toUpperCase())}
        </text>
      `;

      const activeOnDuty = [];
      const inEclipse = [];
      const waitingEve = [];
      const otherStaff = [];

      members.forEach((p) => {
        const st = getPersonStatusAt(p, day, nowMin, assignments, volantCircuits, groupTimeline);
        const item = { p, st };
        if (!p.active || st.state === 'departed') otherStaff.push(item);
        else if (st.state === 'lunch') inEclipse.push(item);
        else if (st.state === 'waiting_evening') waitingEve.push(item);
        else if (isStaffOnDutyAt(p, day, nowMin)) activeOnDuty.push(item);
        else otherStaff.push(item);
      });

      const minArcPx = planetR * 2.55;
      const minFanDeg = Math.max(8.5, (minArcPx / r) * (180 / Math.PI));
      const quinconceMult = [-1, 0, 1][ringIdx % 3];
      const quinconceOffset = quinconceMult * Math.min(7.8, minFanDeg * 0.68);

      const placeGroup = (group, baseDeg, mode) => {
        const n = group.length;
        group.forEach(({ p, st }, idx) => {
          const fan = n > 1 ? (idx - (n - 1) / 2) * minFanDeg : 0;
          const rawDeg = baseDeg + fan + (mode === 'active' ? quinconceOffset : 0);
          const deg = Math.max(START_DEG + 5, Math.min(START_DEG + SWEEP_DEG - 5, rawDeg));
          const pos = polar(r, deg);

          const isSelected = selectedPersonId === p.id;
          const body = CELESTIAL_MAP[p.astre] || CELESTIAL_MAP.terre;
          const pr = (isSelected ? planetR * 1.2 : planetR) * (body.radiusScale || 1);
          const opacity = mode === 'waiting' ? 0.62 : mode === 'other' ? 0.42 : 1;

          if (mode === 'active' && Math.abs(deg - nowDeg) > 1.2) {
            planetsSvg += `<path d="${arcPath(r, nowDeg, deg)}" fill="none" stroke="${orbit.color}" stroke-width="1.15" stroke-dasharray="2 2.5" opacity="0.52" />`;
          }

          // Purple eclipse lunch window arc on orbit
          if (p.lunchStart != null && p.lunchEnd != null && p.active) {
            const lA = timeToDeg(p.lunchStart);
            const lB = timeToDeg(p.lunchEnd);
            planetsSvg += `<path d="${arcPath(r, lA, lB)}" fill="none" stroke="rgba(166,140,255,0.42)" stroke-width="4.5" stroke-linecap="round" />`;
          }

          let nodeInner = '';
          if (mode === 'eclipse') {
            nodeInner += `
              <circle cx="${pos.x.toFixed(1)}" cy="${pos.y.toFixed(1)}" r="${(pr + 3).toFixed(1)}" fill="none" stroke="#b59cff" stroke-width="2" opacity="0.95" filter="url(#softGlow)" />
              <circle cx="${pos.x.toFixed(1)}" cy="${pos.y.toFixed(1)}" r="${pr.toFixed(1)}" fill="#050814" stroke="#f5d27a" stroke-width="1.3" />
              <text x="${pos.x.toFixed(1)}" y="${(pos.y + 0.5).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#cbbaff" font-size="11.5">☾</text>
            `;
          } else {
            const imgSize = body.hasRings ? pr * 3.1 : body.isProbe ? pr * 2.85 : pr * 2.5;
            const imgUrl = getPlanetImageUrl(p.astre);
            if (p.shift === 'double' && day.hasEvening) {
              nodeInner += `<circle cx="${pos.x.toFixed(1)}" cy="${pos.y.toFixed(1)}" r="${(pr + 3.5).toFixed(1)}" fill="none" stroke="#f5c767" stroke-width="1.4" stroke-dasharray="3 2" opacity="0.9" />`;
            }
            if (isSelected) {
              nodeInner += `<circle cx="${pos.x.toFixed(1)}" cy="${pos.y.toFixed(1)}" r="${(pr + 6).toFixed(1)}" fill="none" stroke="#ffffff" stroke-width="1.9" opacity="0.95" filter="url(#softGlow)" />`;
            }
            nodeInner += `<image href="${imgUrl}" x="${(pos.x - imgSize / 2).toFixed(1)}" y="${(pos.y - imgSize / 2).toFixed(1)}" width="${imgSize.toFixed(1)}" height="${imgSize.toFixed(1)}" preserveAspectRatio="xMidYMid meet" />`;

            // Crisp I / E / ⇄ micro-badge directly on the planet
            if (st.state === 'in_show') {
              const isInside = st.currentShow?.roleInShow === 'Intérieur';
              const bx = pos.x + pr * 0.78;
              const by = pos.y - pr * 0.78;
              nodeInner += isInside
                ? `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="6.5" fill="#ffffff" stroke="#060914" stroke-width="1.2" /><text x="${bx.toFixed(1)}" y="${(by + 0.5).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#060914" font-size="8.2" font-weight="800">I</text>`
                : `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="6.5" fill="#070c1c" stroke="#ffd27d" stroke-width="1.8" /><text x="${bx.toFixed(1)}" y="${(by + 0.5).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#ffd27d" font-size="8" font-weight="800">E</text>`;
            } else if (st.state === 'covering') {
              const bx = pos.x + pr * 0.78;
              const by = pos.y - pr * 0.78;
              nodeInner += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="6.2" fill="#5be2b4" stroke="#060914" stroke-width="1.2" /><text x="${bx.toFixed(1)}" y="${(by + 0.5).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#041510" font-size="8" font-weight="800">⇄</text>`;
            }
          }

          const hitR = Math.max(19, pr + 5);
          const tip = `${p.name} (${orbit.shortName} · ${body.name}) — ${st.label} · ${st.detail}`;
          planetsSvg += `
            <g class="astro-node" data-person-id="${esc(p.id)}" data-tip="${esc(tip)}" opacity="${opacity}" style="cursor:pointer">
              <circle cx="${pos.x.toFixed(1)}" cy="${pos.y.toFixed(1)}" r="${hitR.toFixed(1)}" fill="transparent" />
              ${nodeInner}
            </g>
          `;

          placedNodes.push({ id: p.id, name: p.name, orbitShort: orbit.shortName, x: pos.x, y: pos.y });

          // Register EVERY staff member in the outer callout ring so 0 names ever disappear!
          const coverPerson = mode === 'eclipse' && p.coveredBy ? byId.get(p.coveredBy) : null;
          let badgePrefix = '';
          let strokeCol = isSelected ? '#ffe18c' : orbit.color;
          if (!p.active || st.state === 'departed') {
            badgePrefix = '✕ ';
            strokeCol = '#f87171';
          } else if (mode === 'eclipse') {
            badgePrefix = '☾ ';
            strokeCol = '#b59cff';
          } else if (st.state === 'in_show') {
            badgePrefix = st.currentShow?.roleInShow === 'Intérieur' ? '●I ' : '○E ';
          } else if (st.state === 'covering') {
            badgePrefix = '⇄ ';
            strokeCol = '#5be2b4';
          }

          const labelTxt =
            mode === 'eclipse' && coverPerson && isStaffAvailableAt(coverPerson, nowMin)
              ? `${badgePrefix}${p.name} ↳ ${coverPerson.name}`
              : `${badgePrefix}${p.name}`;

          calloutItems.push({
            id: p.id,
            deg,
            px: pos.x,
            py: pos.y,
            labelTxt,
            strokeCol,
            isSelected,
            dim: mode === 'waiting' || mode === 'other',
            tip
          });
        });
      };

      placeGroup(activeOnDuty, nowDeg, 'active');
      placeGroup(inEclipse, nowDeg + (activeOnDuty.length ? minFanDeg * 0.95 : 0), 'eclipse');
      if (day.hasEvening && waitingEve.length) {
        placeGroup(waitingEve, timeToDeg(day.eveCutoffMin), 'waiting');
      }
      if (otherStaff.length) {
        const parkDeg = nowMin < day.startMin ? START_DEG + 12 : START_DEG + SWEEP_DEG - 12;
        placeGroup(otherStaff, parkDeg, 'other');
      }
    });

    // Relax ALL callouts along outer perimeter ring AND strictly clamp inside [6, 874] × [18, 738] -> LARGER 12.2px text, ZERO clipping, ZERO overlap!
    const minGap = Math.max(10.8, Math.min(15.5, 265 / Math.max(1, calloutItems.length)));
    const relaxed = relaxCalloutAngles(calloutItems, minGap, -234, 54);
    const placedBoxes = [];
    relaxed.forEach((c) => {
      const lp = polar(R_LABEL_RING, c.labelDeg);
      const pw = Math.max(66, c.labelTxt.length * 7.4 + 18);
      const ph = 23;
      const isRightSide = Math.cos(degToRad(c.labelDeg)) >= 0;
      let rx = isRightSide ? lp.x - 18 : lp.x - pw + 18;
      rx = Math.max(6, Math.min(874 - pw, rx));
      let ly = Math.max(18, Math.min(738, lp.y));

      for (let tries = 0; tries < 8; tries++) {
        const hit = placedBoxes.find(
          (b) => rx < b.rx + b.pw + 4 && rx + pw + 4 > b.rx && Math.abs(ly - b.ly) < ph + 2
        );
        if (!hit) break;
        ly = Math.max(18, Math.min(738, ly + (ly >= hit.ly ? ph + 2 : -(ph + 2))));
      }
      placedBoxes.push({ rx, pw, ly });

      const tx = rx + pw / 2;
      const anchorX = isRightSide ? rx : rx + pw;

      calloutsSvg += `
        <g class="astro-node" data-person-id="${esc(c.id)}" data-tip="${esc(c.tip)}" opacity="${c.dim ? 0.62 : 1}" style="cursor:pointer">
          <line x1="${c.px.toFixed(1)}" y1="${c.py.toFixed(1)}" x2="${anchorX.toFixed(1)}" y2="${ly.toFixed(1)}"
            stroke="${c.strokeCol}" stroke-width="${c.isSelected ? 1.5 : 0.9}" stroke-dasharray="${c.isSelected ? '' : '2 2'}" opacity="${c.isSelected ? 0.92 : 0.48}" />
          <rect x="${rx.toFixed(1)}" y="${(ly - ph / 2).toFixed(1)}" width="${pw.toFixed(1)}" height="${ph}" rx="11.5"
            fill="${c.isSelected ? '#1a3160' : 'rgba(7, 12, 27, 0.95)'}"
            stroke="${c.strokeCol}" stroke-width="${c.isSelected ? 1.7 : 1.05}" />
          <text x="${tx.toFixed(1)}" y="${(ly + 0.5).toFixed(1)}" text-anchor="middle" dominant-baseline="middle"
            fill="${c.isSelected ? '#ffffff' : '#eef5ff'}" font-size="12.2" font-weight="700">${esc(c.labelTxt)}</text>
        </g>
      `;
    });
  }

  // Luminous present meridian needle
  const needleStart = polar(R_CLOCK + 2, nowDeg);
  const needleEnd = polar(R_BEZEL - 1, nowDeg);
  const needleColor = isLive ? '#68d5ff' : '#f5c767';
  const needleSvg = `
    <line x1="${needleStart.x.toFixed(1)}" y1="${needleStart.y.toFixed(1)}"
      x2="${needleEnd.x.toFixed(1)}" y2="${needleEnd.y.toFixed(1)}"
      stroke="${needleColor}" stroke-width="2.1" opacity="${isOutOfHours ? 0.35 : 0.92}" filter="url(#softGlow)" />
    <circle cx="${needleEnd.x.toFixed(1)}" cy="${needleEnd.y.toFixed(1)}" r="4.2" fill="${needleColor}" />
  `;

  // Center horology hub
  const centerSub = publicMode
    ? 'MODE PUBLIC'
    : isPersonalOrbite && me
    ? me.name
    : `${day.staff.filter((p) => p.active && p.leftAtMin == null).length}/${day.staff.length} ACTIFS`;

  const centerHubSvg = `
    <circle cx="${CX}" cy="${CY}" r="${R_CLOCK + 2.5}" fill="none" stroke="rgba(231,196,114,0.22)" stroke-width="4" />
    <circle cx="${CX}" cy="${CY}" r="${R_CLOCK}" fill="url(#clockGrad)" stroke="rgba(231,196,114,0.75)" stroke-width="1.6" />
    <circle cx="${CX}" cy="${CY}" r="${R_CLOCK - 5.5}" fill="none" stroke="rgba(120,180,255,0.24)" stroke-width="1" stroke-dasharray="2.5 3.5" />
    <text x="${CX}" y="${CY - 20}" text-anchor="middle" fill="${isLive ? '#75d8ff' : '#f5c767'}" font-size="8.2" font-weight="700" letter-spacing="0.12em">
      ${isLive ? 'LIVE MTL' : 'SIMULATION'}
    </text>
    <text x="${CX}" y="${CY + 4}" text-anchor="middle" fill="#f8fbff" font-size="23" font-weight="700" font-variant-numeric="tabular-nums">
      ${formatTime(nowMin)}
    </text>
    <text x="${CX}" y="${CY + 22}" text-anchor="middle" fill="#a8bddc" font-size="8.6" font-weight="700" letter-spacing="0.08em">
      ${esc(centerSub)}
    </text>
  `;

  container.innerHTML = `
    <svg class="astrolabe-svg" viewBox="${vbMinX.toFixed(1)} ${vbMinY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}" role="img" aria-label="Astrolabe du Planétarium">
      <defs>
        <radialGradient id="dialBg" cx="48%" cy="42%" r="54%">
          <stop offset="0%" stop-color="#162752" />
          <stop offset="56%" stop-color="#0a1228" />
          <stop offset="100%" stop-color="#050814" />
        </radialGradient>
        <radialGradient id="clockGrad" cx="42%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#1e3264" />
          <stop offset="100%" stop-color="#070c1c" />
        </radialGradient>
        <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <circle cx="${CX}" cy="${CY}" r="330" fill="url(#dialBg)" stroke="rgba(231,196,114,0.3)" stroke-width="1.3" />
      ${filigreeSvg}
      ${ticksSvg}
      ${eveLineSvg}
      ${orbitsSvg}
      ${syzygySvg}
      ${domesSvg}
      ${needleSvg}
      ${planetsSvg}
      ${calloutsSvg}
      ${centerHubSvg}
    </svg>
  `;

  container.querySelectorAll('.astro-node').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const pid = el.getAttribute('data-person-id');
      const clicked = placedNodes.find((n) => n.id === pid);
      if (!clicked || el.querySelector('rect')) {
        onSelectPerson(pid);
        return;
      }
      const nearby = placedNodes.filter((n) => Math.hypot(n.x - clicked.x, n.y - clicked.y) < 22);
      if (nearby.length > 1 && onDisambiguate) onDisambiguate(nearby, pid);
      else onSelectPerson(pid);
    });
    if (onHoverInfo) {
      el.addEventListener('mouseenter', () => onHoverInfo(el.getAttribute('data-tip')));
      el.addEventListener('mouseleave', () => onHoverInfo(null));
    }
  });

  if (onHoverInfo) {
    container.querySelectorAll('.astro-show-node').forEach((el) => {
      el.addEventListener('mouseenter', () => onHoverInfo(el.getAttribute('data-tip')));
      el.addEventListener('mouseleave', () => onHoverInfo(null));
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        onHoverInfo(el.getAttribute('data-tip'));
      });
    });
  }
}

export function renderReadingGuideHtml() {
  return `
    <div class="guide-grid">
      <div class="guide-card">
        <div class="guide-icon">🧭</div>
        <h4>L’angle = L’heure exacte</h4>
        <p>En vue <strong>Manager</strong>, le cadran couvre toute la journée. En mode <strong>Mon Orbite</strong>, l’arc s’adapte à la durée réelle de <em>votre</em> quart avec vos propres phases.</p>
      </div>
      <div class="guide-card">
        <div class="guide-icon">⏱️</div>
        <h4>Durées &amp; Préparation (+15 min)</h4>
        <p>En règle générale : <strong>45 min</strong> dans <em>La Voie lactée</em> et <strong>30 min</strong> dans <em>Le Chaos</em>, suivis de <strong>15 min</strong> de préparation et d’entrée du public (exceptions possibles en 45 ou 60 min).</p>
      </div>
      <div class="guide-card">
        <div class="guide-icon">●I / ○E</div>
        <h4>Intérieur vs Extérieur</h4>
        <p>Pastille blanche pleine <strong>I</strong> = à l’intérieur du dôme ; cercle doré creux <strong>E</strong> = à l’extérieur. Tous les prénoms actifs sont lisibles autour du cadran.</p>
      </div>
      <div class="guide-card">
        <div class="guide-icon">☾ / ⇄</div>
        <h4>Éclipses &amp; Relèves Volant</h4>
        <p>Un disque noir cerclé de violet signale une pause-dîner (<code>☾ NOM ↳ VOLANT</code>). Le volant actif affiche le repère vert <strong>⇄</strong>.</p>
      </div>
      <div class="guide-card">
        <div class="guide-icon">✦ / ★</div>
        <h4>Syzygies &amp; Groupes attendus</h4>
        <p>L’étoile <strong>✦</strong> signale un départ simultané des deux dômes. Les pastilles dorées <strong>★45</strong> indiquent la taille des groupes attendus.</p>
      </div>
      <div class="guide-card">
        <div class="guide-icon">🌆</div>
        <h4>Fermeture 17 h &amp; Double quart</h4>
        <p>Les jours fermant à 17 h, les orbites du soir s’effacent automatiquement. En soirée, un halo doré pointillé identifie un <strong>double quart (Jour + Soir)</strong>.</p>
      </div>
    </div>
  `;
}
