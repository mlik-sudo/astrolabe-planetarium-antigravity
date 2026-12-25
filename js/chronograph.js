// ============================================================================
// CHRONOGRAPH V9 — TWO-TIER STICKY DOME HEADER + TRUE ORBITA DURATIONS
// - Pinned Voie lactée + Chaos + sticky legend above scrollable staff swimlanes
// - Solid filled I (Intérieur) vs dashed hollow E (Extérieur) bars at TRUE duration
// - Violet lunch eclipse bars with mint coverage indicator + ⇄ volant relief blocks
// - Midday-active staff sorted to top so evening crew doesn't crowd the viewport
// ============================================================================

import { getPlanetImageUrl } from './celestial.js';
import { formatTime, getVisibleOrbits, isStaffAvailableAt, isStaffOnDutyAt, shiftLabel } from './engine.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderChronograph(container, ctx) {
  const {
    day,
    nowMin,
    publicMode,
    selectedPersonId,
    assignments,
    volantCircuits,
    groupTimeline,
    onSelectPerson
  } = ctx;

  const span = Math.max(60, day.endMin - day.startMin);
  const pct = (m) => Math.max(0, Math.min(100, ((m - day.startMin) / span) * 100));
  const nowPct = pct(nowMin);
  const trackMinPx = Math.max(1180, Math.round((span / 60) * 176));
  const byId = new Map(day.staff.map((p) => [p.id, p]));
  container.classList.toggle('is-public-chrono', Boolean(publicMode));

  let rulerHtml = '';
  for (let m = Math.ceil(day.startMin / 60) * 60; m <= day.endMin; m += 60) {
    rulerHtml += `<span class="chrono-tick" style="left:${pct(m).toFixed(2)}%">${Math.floor(m / 60)}h</span>`;
  }

  const renderDomeRow = (label, color, shows) => {
    const blocks = shows
      .map((s) => {
        const left = pct(s.time);
        // TRUE ORBITA runtime width (leaves honest turnover gap before next slot!)
        const width = Math.max(2.6, pct(s.endTime) - left);
        const insideName = !publicMode && s.insideId ? byId.get(s.insideId)?.name : '';
        const outsideName = !publicMode && s.outsideId ? byId.get(s.outsideId)?.name : '';
        const crewTxt =
          !publicMode && (insideName || outsideName)
            ? s.duration < 45
              ? `<div class="chrono-sub"><span class="ci-badge">I</span> ${esc(insideName || '?')}</div>`
              : `<div class="chrono-sub"><span class="ci-badge">I</span> ${esc(insideName || '?')} <span class="ce-badge">E</span> ${esc(outsideName || '—')}</div>`
            : '';
        const grBadge = !publicMode && s.groupSize > 0 ? `<span class="chrono-gr">★${s.groupSize}</span>` : '';
        const titleLabel = !publicMode && s.duration < 45 && s.groupSize > 0 ? formatTime(s.time) : `${formatTime(s.time)} ${esc(s.title)}`;
        return `
          <div class="chrono-block ${s.lang === 'EN' ? 'is-en' : ''}"
            style="left:${left.toFixed(2)}%;width:${width.toFixed(2)}%;--blk-color:${color}"
            title="${formatTime(s.time)}–${formatTime(s.endTime)} (${s.duration}m) · ${esc(s.title)} (${s.lang})${!publicMode && s.groupSize ? ` · ★ Groupe ${s.groupSize}` : ''}${!publicMode && (insideName || outsideName) ? ` · I:${insideName || '—'} / E:${outsideName || '—'}` : ''}">
            <div class="chrono-title"><span class="chrono-title-txt">${titleLabel}</span>${grBadge}</div>
            ${crewTxt}
          </div>
        `;
      })
      .join('');

    return `
      <div class="chrono-row chrono-dome-row">
        <div class="chrono-label" style="color:${color}">${label}</div>
        <div class="chrono-track">
          ${blocks}
          <div class="chrono-now" style="left:${nowPct.toFixed(2)}%"></div>
        </div>
      </div>
    `;
  };

  let staffRowsHtml = '';
  if (!publicMode) {
    const visibleOrbits = getVisibleOrbits(day);
    // Prioritize currently on-duty orbits first so midday viewers don't scroll past blank evening rows!
    const allMembers = visibleOrbits.flatMap((orbit) =>
      day.staff
        .filter((p) => p.orbitId === orbit.id)
        .map((p) => ({ p, orbit, onNow: isStaffOnDutyAt(p, day, nowMin) ? 0 : 1 }))
    );
    allMembers.sort((a, b) => a.onNow - b.onNow);

    allMembers.forEach(({ p, orbit }) => {
      const shiftStart = p.shift === 'evening' && day.hasEvening ? day.eveCutoffMin : day.startMin;
      const shiftEndRaw = p.shift === 'day' && day.hasEvening ? day.eveCutoffMin : day.endMin;
      const shiftEnd = p.leftAtMin != null ? Math.min(shiftEndRaw, p.leftAtMin) : shiftEndRaw;
      const baseLeft = pct(shiftStart);
      const baseWidth = Math.max(2, pct(shiftEnd) - baseLeft);

      const rawShows = [...assignments.voie_lactee, ...assignments.chaos].filter((s) => s.insideId === p.id || s.outsideId === p.id);
      const rawReliefs = (volantCircuits.get(p.id) || []).filter((r) => !r.volantAbsent);

      // Merge any relief overlapping a show on the same track (fixes double-stacking on volants like NOVA!)
      const myShows = rawShows
        .map((s) => {
          const isIn = s.insideId === p.id;
          const col = s.theater === 'voie_lactee' ? '#78b4ff' : '#ff9666';
          const left = pct(s.time);
          const width = Math.max(2.4, pct(s.endTime) - left);
          const ovRel = rawReliefs.find((r) => r.start < s.endTime && s.time < r.end);
          const labelTxt = ovRel ? `⇄ ${esc(ovRel.targetName)} · ${formatTime(s.time)}` : formatTime(s.time);
          const tip = `${formatTime(s.time)}–${formatTime(s.endTime)} (${s.duration}m) · ${esc(s.title)} (${isIn ? 'Intérieur' : 'Extérieur'})${ovRel ? ` · Relève ${esc(ovRel.targetName)}` : ''}`;
          return `
            <div class="chrono-show-pill ${isIn ? 'is-inside' : 'is-outside'} ${ovRel ? 'has-relief' : ''}"
              style="left:${left.toFixed(2)}%;width:${width.toFixed(2)}%;--blk-color:${col}"
              title="${tip}">
              <span class="${isIn ? 'ci-badge' : 'ce-badge'}">${isIn ? 'I' : 'E'}</span>
              <span class="chrono-pill-txt">${labelTxt}</span>
            </div>
          `;
        })
        .join('');

      const reliefs = rawReliefs
        .filter((r) => !rawShows.some((s) => r.start < s.endTime && s.time < r.end))
        .map((r) => {
          const left = pct(r.start);
          const width = Math.max(2.4, pct(r.end) - left);
          return `
            <div class="chrono-relief-pill" style="left:${left.toFixed(2)}%;width:${width.toFixed(2)}%"
              title="Relève ${esc(r.orbitName)} (${esc(r.targetName)}) ${formatTime(r.start)}–${formatTime(r.end)}">
              <span>⇄ ${esc(r.targetName)}</span>
            </div>
          `;
        })
        .join('');

      // Group arrival beacons on Accueil 100 swimlane (stagger simultaneous arrivals cleanly!)
      let groupMarks = '';
      if (orbit.kind === 'group') {
        const seenAt = new Map();
        groupMarks = groupTimeline
          .map((g) => {
            const k = Math.round(g.arrivalTime / 15);
            const idx = seenAt.get(k) || 0;
            seenAt.set(k, idx + 1);
            const left = pct(g.arrivalTime);
            const topPx = idx % 2 === 0 ? 3 : 17;
            return `<div class="chrono-grp-pin" style="left:${left.toFixed(2)}%;top:${topPx}px" title="Accueil ${formatTime(g.arrivalTime)} · ★${g.groupSize} → ${esc(g.theaterLabel)} ${formatTime(g.showTime)}">★${g.groupSize}</div>`;
          })
          .join('');
      }

      let lunchHtml = '';
      if (p.lunchStart != null && p.lunchEnd != null && isStaffAvailableAt(p, p.lunchStart)) {
        const left = pct(p.lunchStart);
        const width = Math.max(2.6, pct(p.lunchEnd) - left);
        const covObj = p.coveredBy ? byId.get(p.coveredBy) : null;
        const cover = covObj && isStaffAvailableAt(covObj, p.lunchStart) ? covObj.name : '';
        lunchHtml = `
          <div class="chrono-lunch" style="left:${left.toFixed(2)}%;width:${width.toFixed(2)}%"
            title="Pause ${formatTime(p.lunchStart)}–${formatTime(p.lunchEnd)}${cover ? ` · Remplacé par ${cover}` : ''}">
            ☾ ${formatTime(p.lunchStart)}${cover ? ` <em class="cov-em">↳ ${esc(cover)}</em>` : ''}
          </div>
        `;
      }

      let depMark = '';
      if (p.leftAtMin != null) {
        depMark = `<div class="chrono-dep-line" style="left:${pct(p.leftAtMin).toFixed(2)}%" title="Départ anticipé à ${formatTime(p.leftAtMin)}">✕ ${formatTime(p.leftAtMin)}</div>`;
      }

      staffRowsHtml += `
        <div class="chrono-row ${selectedPersonId === p.id ? 'is-selected' : ''} ${!p.active ? 'is-absent' : ''}" data-person-id="${esc(p.id)}">
          <div class="chrono-label">
            <img src="${getPlanetImageUrl(p.astre)}" alt="" class="chrono-planet-thumb" />
            <div class="chrono-name-wrap">
              <strong>${esc(p.name)}</strong>
              <small>${esc(orbit.shortName)} · ${shiftLabel(p.shift)}</small>
            </div>
          </div>
          <div class="chrono-track">
            <div class="chrono-duty-bar" style="left:${baseLeft.toFixed(2)}%;width:${baseWidth.toFixed(2)}%;border-color:${orbit.color}"></div>
            ${myShows}
            ${reliefs}
            ${groupMarks}
            ${lunchHtml}
            ${depMark}
            <div class="chrono-now" style="left:${nowPct.toFixed(2)}%"></div>
          </div>
        </div>
      `;
    });
  }

  // Museum-lobby 2-column live Public Board when Mode Public is active!
  let publicBoardHtml = '';
  if (publicMode) {
    const renderPubDomeCol = (title, color, shows, stdDur) => {
      const current = shows.find((s) => nowMin >= s.time && nowMin < s.endTime);
      const upcoming = shows.filter((s) => s.time > nowMin);
      const next = upcoming[0] || null;
      const doorsOpen = !current && next && next.time - nowMin <= 15;
      const listUpcoming = doorsOpen ? upcoming.slice(1, 7) : upcoming.slice(0, 6);
      const pctDone = current ? Math.min(100, Math.max(2, ((nowMin - current.time) / Math.max(1, current.duration)) * 100)) : 0;
      return `
        <div class="pub-dome-col" style="--pub-col:${color}">
          <div class="pub-dome-head">
            <h4>${title}</h4>
            <span class="pub-dur-tag">${stdDur} min</span>
          </div>
          ${current
            ? `<div class="pub-now-card">
                <div class="pub-now-badge">● EN PROJECTION · FIN ${formatTime(current.endTime)}</div>
                <div class="pub-now-title">${esc(current.title)} <span class="pub-lang">${current.lang}</span></div>
                <div class="pub-now-bar"><div class="pub-now-fill" style="width:${pctDone.toFixed(1)}%"></div></div>
                <small>Début ${formatTime(current.time)} · Durée ${current.duration} min</small>
              </div>`
            : doorsOpen
            ? `<div class="pub-now-card is-boarding">
                <div class="pub-now-badge">🚪 OUVERTURE DES PORTES · DÉBUT ${formatTime(next.time)}</div>
                <div class="pub-now-title">${esc(next.title)} <span class="pub-lang">${next.lang}</span></div>
                <small>Entrée en salle dans ${Math.max(1, next.time - nowMin)} min · Durée ${next.duration} min</small>
              </div>`
            : `<div class="pub-now-card is-idle">
                <div class="pub-now-badge">EN ATTENTE</div>
                <div class="pub-now-title">${next ? `Prochain départ à ${formatTime(next.time)}` : 'Fin des représentations pour aujourd’hui'}</div>
              </div>`}
          <div class="pub-upcoming-list">
            <div class="pub-up-title">PROCHAINS DÉPARTS</div>
            ${listUpcoming.length > 0
              ? listUpcoming.map((s) => `
                  <div class="pub-up-row">
                    <strong>${formatTime(s.time)}</strong>
                    <span>${esc(s.title)}</span>
                    <em class="pub-lang">${s.lang} · ${s.duration}m</em>
                  </div>
                `).join('')
              : '<div class="pub-up-empty">Aucune autre représentation prévue.</div>'}
          </div>
        </div>
      `;
    };
    publicBoardHtml = `
      <div class="pub-board">
        <div class="pub-board-title">🌍 PROGRAMMATION PUBLIQUE — EN COURS &amp; PROCHAINS DÉPARTS (${formatTime(nowMin)})</div>
        <div class="pub-board-grid">
          ${renderPubDomeCol('🌌 Théâtre La Voie lactée', '#78b4ff', assignments.voie_lactee, 45)}
          ${renderPubDomeCol('☄️ Théâtre Le Chaos', '#ff9666', assignments.chaos, 30)}
        </div>
      </div>
    `;
  }

  const timelineInnerHtml = `
    <div class="chrono-wrap" style="min-width:${trackMinPx}px">
      <div class="chrono-sticky-top">
        <div class="chrono-header-row">
          <div class="chrono-label">${publicMode ? 'Horaire' : 'Piste'} · <strong style="color:#68d5ff">${formatTime(nowMin)}</strong></div>
          <div class="chrono-ruler">${rulerHtml}</div>
        </div>
        ${renderDomeRow(publicMode ? '🌌 Voie lactée' : '🌌 Voie lactée (45m + 15m)', '#78b4ff', assignments.voie_lactee)}
        ${renderDomeRow(publicMode ? '☄️ Chaos' : '☄️ Chaos (30m + 15m)', '#ff9666', assignments.chaos)}
        ${!publicMode
          ? `<div class="chrono-legend">
              <span><em class="ci-badge">I</em> Intérieur</span>
              <span><em class="ce-badge">E</em> Extérieur</span>
              <span><i class="lg-swatch lg-eclipse"></i> ☾ Pause + relève</span>
              <span><i class="lg-swatch" style="background:#5be2b4"></i> ⇄ Remplace</span>
              <span><strong style="color:#ffe499">★</strong> Groupe</span>
              <span><i class="lg-swatch lg-dashed"></i> Quart</span>
            </div>`
          : ''}
      </div>

      ${!publicMode
        ? `<div class="chrono-scroll-lanes">
            ${staffRowsHtml || '<div class="chrono-public-note">Aucun préposé chargé. Ouvrez le Tableau de bord ou Importer pour démarrer la journée.</div>'}
          </div>`
        : ''}
    </div>
  `;

  container.innerHTML = publicMode
    ? `${publicBoardHtml}<div class="chrono-timeline-scroll">${timelineInnerHtml}</div>`
    : timelineInnerHtml;

  // Auto-center the horizontal timeline around nowMin (13:30) immediately on open!
  const scroller = publicMode ? container.querySelector('.chrono-timeline-scroll') : container;
  if (scroller && !scroller.dataset.scrolledOnce) {
    scroller.dataset.scrolledOnce = '1';
    const centerNow = () => {
      const targetX = (trackMinPx * (nowPct / 100)) - scroller.clientWidth * 0.42;
      scroller.scrollLeft = Math.max(0, targetX);
    };
    centerNow();
    requestAnimationFrame(centerNow);
  }

  container.querySelectorAll('.chrono-row[data-person-id]').forEach((row) => {
    row.addEventListener('click', () => onSelectPerson(row.getAttribute('data-person-id')));
  });
}
