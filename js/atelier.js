// ============================================================================
// ATELIER MANAGER — TABLEAU DE BORD DYNAMIQUE (Orbites, Astres, Duos, Imprévus)
// ============================================================================

import { DEFAULT_ASTRE_POOL } from './celestial.js';
import { PRESET_LIST, WINTER_CALENDAR } from './scheduleData.js';
import { formatTime, parseTimeStr } from './engine.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderAtelier(container, ctx) {
  const {
    day,
    nowMin,
    atelierTab, // 'board' | 'shows' | 'radar'
    assignments,
    conflicts,
    canUndo,
    undoCount,
    onUndo,
    onMutateDay,
    onLoadPreset,
    onSetAtelierTab,
    onOpenPrint,
    onOpenQR,
    onAutoFillAbsence,
    onClose
  } = ctx;

  const activeCount = day.staff.filter((p) => p.active && p.leftAtMin == null).length;
  const volants = day.staff.filter((p) => p.active && p.leftAtMin == null && day.orbits.find((o) => o.id === p.orbitId)?.kind === 'volant');
  const dangerCount = conflicts.filter((c) => c.severity === 'danger').length;
  const warnCount = conflicts.filter((c) => c.severity === 'warn').length;

  // Editable orbits (hide evening-only orbits when day closes at 17:00)
  const editableOrbits = day.orbits.filter((o) => day.hasEvening || o.shiftGroup !== 'evening');

  // --- TAB 1: TABLEAU DE BORD (Orbites & Astres) ---
  const boardHtml = `
    <div class="atelier-section">
      <div class="atelier-row-between">
        <div>
          <label class="field-lbl">Journée / Calendrier Hiver 2026–2027 (37 jours)</label>
          <select id="at-preset" class="ctrl-select full">
            <optgroup label="Scénarios de démonstration">
              ${PRESET_LIST.map((pr) => `<option value="${pr.id}" ${day.id === pr.id ? 'selected' : ''}>${esc(pr.label)}</option>`).join('')}
            </optgroup>
            <optgroup label="Calendrier réel · Planétarium (21 déc. → 2 févr.)">
              ${WINTER_CALENDAR.map((c) => `<option value="${c.id}" ${day.id === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
            </optgroup>
            ${!PRESET_LIST.some((pr) => pr.id === day.id) && !WINTER_CALENDAR.some((c) => c.id === day.id) ? `<option value="${esc(day.id)}" selected>${esc(day.label || day.dateLabel)}</option>` : ''}
          </select>
        </div>
      </div>

      <div class="atelier-toggles-grid">
        <button class="pill-btn ${!day.hasEvening ? 'is-active' : ''}" id="at-mode-17h">☀️ Fermeture 17 h</button>
        <button class="pill-btn ${day.hasEvening ? 'is-active' : ''}" id="at-mode-eve">🌙 Soirée (relève 17 h)</button>
        <button class="pill-btn ${day.status === 'confirme' ? 'is-ok' : ''}" id="at-status-toggle">
          ${day.status === 'confirme' ? '✓ Plan Confirmé' : '◌ Prévisionnel'}
        </button>
      </div>
      <p class="atelier-hint">
        ${day.hasEvening
          ? 'Mode soirée actif : les orbites du soir apparaissent et chaque préposé peut faire Jour seul, Soir seul ou Jour + Soir.'
          : 'Fermeture à 17 h : aucune équipe du soir — les orbites du soir sont masquées automatiquement.'}
      </p>
      ${day.hasEvening && day.staff.length > 0
        ? (() => {
            const activeStaff = day.staff.filter((p) => p.active);
            const endDay = activeStaff.filter((p) => p.shift === 'day').map((p) => p.name);
            const stayBoth = activeStaff.filter((p) => p.shift === 'double').map((p) => p.name);
            const arriveEve = activeStaff.filter((p) => p.shift === 'evening').map((p) => p.name);
            return `
              <div class="eve-handoff-box">
                <strong>Relève du soir · vers ${formatTime(day.eveCutoffMin || 1020)}</strong>
                ${endDay.length ? `<div><span>Terminent :</span> ${esc(endDay.join(', '))}</div>` : ''}
                ${stayBoth.length ? `<div><span>Continuent (Jour + Soir) :</span> <b>${esc(stayBoth.join(', '))}</b></div>` : ''}
                ${arriveEve.length ? `<div><span>Arrivent :</span> ${esc(arriveEve.join(', '))}</div>` : ''}
              </div>
            `;
          })()
        : ''}
    </div>

    <div class="atelier-section">
      <div class="atelier-row-between">
        <h4>Orbites &amp; Astres (${activeCount}/${day.staff.length} actifs)</h4>
        <button class="btn-xs" id="at-add-orbit-toggle">+ Orbite</button>
      </div>
      <div id="at-new-orbit-form" class="mini-form hidden">
        <input type="text" id="at-new-orbit-name" placeholder="Nom de l’orbite (ex. Télescopes ext.)" class="ctrl-input" />
        <div class="mini-form-row">
          <input type="color" id="at-new-orbit-color" value="#67d5b5" class="ctrl-color" />
          <button class="btn-primary-xs" id="at-new-orbit-save">Créer l’orbite</button>
        </div>
      </div>

      <div class="orbit-cards">
        ${editableOrbits
          .map((orb) => {
            const members = day.staff.filter((p) => p.orbitId === orb.id);
            const alsoHereNames = [];
            if (day.hasEvening && (orb.id === 'vl_eve' || orb.id === 'chaos_eve')) {
              const thKey = orb.id === 'vl_eve' ? 'voie_lactee' : 'chaos';
              const memberIds = new Set(members.map((m) => m.id));
              const eveShows = (day.shows?.[thKey] || []).filter((s) => s.time >= (day.eveCutoffMin || 1020));
              const extraIds = new Set();
              eveShows.forEach((s) => {
                if (s.assignedInsideId && !memberIds.has(s.assignedInsideId)) extraIds.add(s.assignedInsideId);
              });
              day.staff.forEach((p) => {
                if (p.active && !memberIds.has(p.id) && (extraIds.has(p.id) || (p.shift === 'double' && p.orbitId === (orb.id === 'vl_eve' ? 'vl_day' : 'chaos_day')))) {
                  alsoHereNames.push(p.name);
                }
              });
            }
            const isHiddenAuto = members.length === 0 && alsoHereNames.length === 0;
            return `
              <div class="orbit-card ${isHiddenAuto ? 'is-empty' : ''}">
                <div class="orbit-card-head">
                  <div class="orbit-card-title">
                    <span class="orbit-dot" style="background:${orb.color}"></span>
                    <strong>${esc(orb.name)}</strong>
                    <span class="orbit-count">${members.length}</span>
                    ${isHiddenAuto ? '<span class="tag-muted">Masquée (vide)</span>' : ''}
                  </div>
                  <div class="orbit-card-actions">
                    <button class="icon-btn-xs" data-toggle-orb-vis="${esc(orb.id)}" title="${orb.visible ? 'Masquer du cadran' : 'Afficher sur le cadran'}">
                      ${orb.visible ? '👁' : '🙈'}
                    </button>
                    <button class="icon-btn-xs" data-open-add-staff="${esc(orb.id)}" title="Ajouter un astre sur cette orbite">+</button>
                    ${orb.id.startsWith('custom_') && members.length === 0 ? `<button class="icon-btn-xs danger" data-del-orbit="${esc(orb.id)}" title="Supprimer cette orbite personnalisée">🗑</button>` : ''}
                  </div>
                </div>

                <div class="mini-form hidden" id="add-staff-form-${esc(orb.id)}">
                  <div class="mini-form-row">
                    <input type="text" class="ctrl-input" data-new-name="${esc(orb.id)}" placeholder="Prénom (ex. ALEX)" />
                    <select class="ctrl-select" data-new-shift="${esc(orb.id)}">
                      <option value="day" ${orb.shiftGroup !== 'evening' ? 'selected' : ''}>Jour seul</option>
                      ${day.hasEvening ? `<option value="evening" ${orb.shiftGroup === 'evening' ? 'selected' : ''}>Soir seul</option><option value="double">Jour + Soir</option>` : ''}
                    </select>
                  </div>
                  <div class="mini-form-row">
                    <input type="text" class="ctrl-input" data-new-lstart="${esc(orb.id)}" placeholder="Dîner début (12:00)" />
                    <input type="text" class="ctrl-input" data-new-lend="${esc(orb.id)}" placeholder="Fin (12:45)" />
                    <button class="btn-primary-xs" data-save-new-staff="${esc(orb.id)}">Ajouter</button>
                  </div>
                </div>

                ${members.length > 0
                  ? `<div class="staff-rows">
                      ${members
                        .map((p) => {
                          const canNeedVolant = orb.kind !== 'volant';
                          return `
                            <div class="staff-row ${!p.active ? 'is-absent' : ''}">
                              <div class="staff-row-top">
                                <button class="status-chip ${p.active ? 'is-ok' : 'is-danger'}" data-toggle-active="${esc(p.id)}" title="Basculer En poste / Absent (imprévu)">
                                  ${p.active ? '✓' : '✕'}
                                </button>
                                <strong class="staff-row-name">${esc(p.name)}</strong>
                                ${p.leftAtMin != null ? `<span class="tag-xs" style="color:#fca5a5;border:1px solid rgba(248,113,113,0.45);background:rgba(248,113,113,0.14)">⏱ Parti ${formatTime(p.leftAtMin)}</span><button class="btn-xs" data-clear-depart="${esc(p.id)}" title="Annuler ce départ anticipé">↺</button>` : ''}
                                <select class="ctrl-select-xs" data-move-orbit="${esc(p.id)}" title="Déplacer sur une autre orbite">
                                  ${editableOrbits.map((o2) => `<option value="${esc(o2.id)}" ${o2.id === p.orbitId ? 'selected' : ''}>${esc(o2.shortName)}</option>`).join('')}
                                </select>
                                <button class="icon-btn-xs danger" data-del-staff="${esc(p.id)}" title="Retirer">🗑</button>
                              </div>
                              <div class="staff-row-meta">
                                ${day.hasEvening
                                  ? `<select class="ctrl-select-xs" data-edit-shift="${esc(p.id)}">
                                      <option value="day" ${p.shift === 'day' ? 'selected' : ''}>Jour</option>
                                      <option value="evening" ${p.shift === 'evening' ? 'selected' : ''}>Soir</option>
                                      <option value="double" ${p.shift === 'double' ? 'selected' : ''}>Jour+Soir</option>
                                    </select>`
                                  : '<span class="tag-xs">Jour · 17 h</span>'}
                                <input type="text" class="ctrl-time-xs" data-edit-lstart="${esc(p.id)}" value="${p.lunchStart != null ? formatTime(p.lunchStart) : ''}" placeholder="Dîner" title="Début pause-dîner (ex. 12:00)" />
                                <span class="sep-dash">–</span>
                                <input type="text" class="ctrl-time-xs" data-edit-lend="${esc(p.id)}" value="${p.lunchEnd != null ? formatTime(p.lunchEnd) : ''}" placeholder="Fin" title="Fin pause-dîner (ex. 12:45)" />
                                ${canNeedVolant && volants.length > 0
                                  ? `<select class="ctrl-select-xs" data-edit-cover="${esc(p.id)}" title="Volant couvrant cette pause">
                                      <option value="">Sans volant</option>
                                      ${volants.map((v) => `<option value="${esc(v.id)}" ${p.coveredBy === v.id ? 'selected' : ''}>↳ ${esc(v.name)}</option>`).join('')}
                                    </select>`
                                  : ''}
                              </div>
                            </div>
                          `;
                        })
                        .join('')}
                    </div>`
                  : ''}
                ${alsoHereNames.length > 0
                  ? `<div class="also-here-note">Aussi ici (soir) : <strong>${esc(alsoHereNames.join(', '))}</strong></div>`
                  : ''}
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
  `;

  // --- TAB 2: THÉÂTRES & ALTERNANCE INTÉRIEUR / EXTÉRIEUR ---
  const renderTheaterShowsList = (theaterKey, title, color) => {
    const shows = assignments[theaterKey] || [];
    const activePeople = day.staff.filter((p) => p.active && p.leftAtMin == null);
    return `
      <div class="atelier-section">
        <h4 style="color:${color}">${title} · Alternance Intérieur ↔ Extérieur</h4>
        <p class="atelier-hint">Le duo assigné à ce théâtre alterne automatiquement Intérieur / Extérieur à chaque séance. Vous pouvez surcharger un créneau ou indiquer la taille d’un groupe (<code>Gr.</code>).</p>
        <div class="shows-edit-list">
          ${shows
            .map((s) => `
              <div class="show-edit-row ${s.missingInside ? 'is-danger' : ''}">
                <div class="show-edit-head">
                  <strong>${formatTime(s.time)}</strong>
                  <span>${esc(s.title)} <small>(${s.lang})</small></span>
                </div>
                <div class="show-edit-controls">
                  <label class="mini-lbl">◆ Int.
                    <select class="ctrl-select-xs" data-show-inside="${esc(s.id)}">
                      <option value="">—</option>
                      ${activePeople.map((p) => `<option value="${esc(p.id)}" ${s.insideId === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
                    </select>
                  </label>
                  <label class="mini-lbl">◎ Ext.
                    <select class="ctrl-select-xs" data-show-outside="${esc(s.id)}">
                      <option value="">—</option>
                      ${activePeople.map((p) => `<option value="${esc(p.id)}" ${s.outsideId === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
                    </select>
                  </label>
                  <label class="mini-lbl">Durée
                    <select class="ctrl-select-xs" data-show-dur="${esc(s.id)}">
                      ${[30, 45, 60].map((d) => `<option value="${d}" ${s.duration === d ? 'selected' : ''}>${d} min</option>`).join('')}
                    </select>
                  </label>
                  <label class="mini-lbl">Gr.
                    <input type="number" min="0" max="300" class="ctrl-num-xs" data-show-group="${esc(s.id)}" value="${s.groupSize || 0}" />
                  </label>
                </div>
              </div>
            `)
            .join('')}
        </div>
      </div>
    `;
  };

  const showsHtml = `
    ${renderTheaterShowsList('voie_lactee', '🌌 La Voie lactée (45 min + 15 min prépa · exceptions 60m)', '#78b4ff')}
    ${renderTheaterShowsList('chaos', '☄️ Le Chaos (30 min + 15 min prépa · exceptions 45/60m)', '#ff9666')}
  `;

  // --- TAB 3: RADAR CONFLITS, IMPRÉVUS & DÉPART EN COURS DE JOURNÉE ---
  const firstActiveTheaterHost = day.staff.find((p) => p.active && p.leftAtMin == null && (p.orbitId === 'chaos_day' || p.orbitId === 'vl_day'));
  const activeForDep = day.staff.filter((p) => p.active && p.leftAtMin == null);
  const eventLog = day.eventLog || [];
  const radarHtml = `
    <div class="atelier-section">
      <h4>Imprévu &amp; Départ en cours de journée (historique conservé)</h4>
      <p class="atelier-hint">Déclarez un départ anticipé à l’heure actuelle (${formatTime(nowMin)}) : toutes les séances déjà assurées le matin restent intactes et seules les suivantes sont signalées à couvrir.</p>
      <div class="mini-form">
        <div class="mini-form-row">
          <select id="at-dep-person" class="ctrl-select grow">
            ${activeForDep.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}
          </select>
          <input type="text" id="at-dep-time" class="ctrl-time-xs" value="${formatTime(nowMin)}" title="Heure de départ" />
          <button class="btn-primary-xs" id="at-dep-record">⏱ Enregistrer départ</button>
        </div>
      </div>
      <div class="atelier-toggles-grid">
        ${firstActiveTheaterHost
          ? `<button class="pill-btn is-warn" id="at-sim-sick">⚡ Simuler absence 8 h 30 : ${esc(firstActiveTheaterHost.name)}</button>`
          : ''}
        ${conflicts.some((c) => c.type === 'uncovered_show' || c.type === 'uncovered_outside' || c.type === 'volant_absent')
          ? `<button class="pill-btn is-ok" id="at-autofill">⚡ Combler auto</button>`
          : ''}
      </div>
    </div>

    ${eventLog.length > 0
      ? `<div class="atelier-section">
          <h4>Journal des ajustements (${eventLog.length})</h4>
          <div class="conflict-list">
            ${eventLog
              .map(
                (ev) => `<div class="conflict-card sev-info"><strong>${esc(ev.time)} · ${esc(ev.title)}</strong><p>${esc(ev.detail)}</p></div>`
              )
              .join('')}
          </div>
        </div>`
      : ''}

    <div class="atelier-section">
      <h4>Alertes actives (${conflicts.length})</h4>
      ${conflicts.length === 0
        ? '<div class="empty-ok">✓ Aucun conflit détecté (spectacles, dîners, volants, caisses et théâtres sont équilibrés).</div>'
        : `<div class="conflict-list">
            ${conflicts
              .map(
                (c) => `
              <div class="conflict-card sev-${c.severity}">
                <strong>${esc(c.title)}</strong>
                <p>${esc(c.detail)}</p>
              </div>
            `
              )
              .join('')}
          </div>`}
    </div>
  `;

  container.innerHTML = `
    <div class="atelier-header">
      <div>
        <h3>Tableau de bord</h3>
        <small>Orbites, astres &amp; alternances en direct</small>
      </div>
      <div style="display:flex;gap:6px;align-items:center">
        <button class="btn-xs" id="at-undo" ${canUndo ? '' : 'disabled'} title="Annuler la dernière modification (Cmd+Z)">↶ Annuler${undoCount > 0 ? ` (${undoCount})` : ''}</button>
        <button class="icon-btn" id="at-close" aria-label="Fermer">✕</button>
      </div>
    </div>

    <div class="atelier-tabs">
      <button class="tab-btn ${atelierTab === 'board' ? 'is-active' : ''}" data-at-tab="board">Orbites &amp; Astres</button>
      <button class="tab-btn ${atelierTab === 'shows' ? 'is-active' : ''}" data-at-tab="shows">Théâtres</button>
      <button class="tab-btn ${atelierTab === 'radar' ? 'is-active' : ''}" data-at-tab="radar">
        Radar ${dangerCount + warnCount > 0 ? `<span class="badge-count">${dangerCount + warnCount}</span>` : ''}
      </button>
    </div>

    <div class="atelier-body">
      ${atelierTab === 'board' ? boardHtml : atelierTab === 'shows' ? showsHtml : radarHtml}
    </div>

    <div class="atelier-footer">
      <button class="btn-secondary" id="at-open-print">🖨 Feuille 3 col.</button>
      <button class="btn-primary" id="at-open-qr">📡 Publier &amp; QR</button>
    </div>
  `;

  // Event bindings
  container.querySelector('#at-undo')?.addEventListener('click', () => onUndo?.());
  container.querySelector('#at-close')?.addEventListener('click', onClose);
  container.querySelector('#at-open-print')?.addEventListener('click', onOpenPrint);
  container.querySelector('#at-open-qr')?.addEventListener('click', onOpenQR);

  container.querySelectorAll('[data-at-tab]').forEach((btn) => {
    btn.addEventListener('click', () => onSetAtelierTab(btn.getAttribute('data-at-tab')));
  });

  container.querySelector('#at-preset')?.addEventListener('change', (e) => {
    onLoadPreset(e.target.value);
  });

  container.querySelector('#at-mode-17h')?.addEventListener('click', () => {
    onMutateDay((d) => {
      d.hasEvening = false;
      d.endMin = 1035;
      d.minOpenCashiers = 1;
    });
  });

  container.querySelector('#at-mode-eve')?.addEventListener('click', () => {
    onMutateDay((d) => {
      d.hasEvening = true;
      d.endMin = 1305;
      d.minOpenCashiers = 2;
    });
  });

  container.querySelector('#at-status-toggle')?.addEventListener('click', () => {
    onMutateDay((d) => {
      d.status = d.status === 'confirme' ? 'previsionnel' : 'confirme';
    });
  });

  // Add custom orbit
  container.querySelector('#at-add-orbit-toggle')?.addEventListener('click', () => {
    container.querySelector('#at-new-orbit-form')?.classList.toggle('hidden');
  });

  container.querySelector('#at-new-orbit-save')?.addEventListener('click', () => {
    const nameInput = container.querySelector('#at-new-orbit-name');
    const colorInput = container.querySelector('#at-new-orbit-color');
    const name = nameInput?.value.trim();
    if (!name) return;
    const id = 'custom_' + Date.now();
    onMutateDay((d) => {
      d.orbits.push({
        id,
        name,
        shortName: name.slice(0, 12),
        color: colorInput?.value || '#67d5b5',
        kind: 'station',
        shiftGroup: 'all',
        visible: true
      });
    });
  });

  // Toggle orbit visibility
  container.querySelectorAll('[data-toggle-orb-vis]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const oid = btn.getAttribute('data-toggle-orb-vis');
      onMutateDay((d) => {
        const orb = d.orbits.find((o) => o.id === oid);
        if (orb) orb.visible = !orb.visible;
      });
    });
  });

  // Open add-staff mini form per orbit
  container.querySelectorAll('[data-open-add-staff]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const oid = btn.getAttribute('data-open-add-staff');
      container.querySelector(`#add-staff-form-${oid}`)?.classList.toggle('hidden');
    });
  });

  // Save new staff member on orbit
  container.querySelectorAll('[data-save-new-staff]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const oid = btn.getAttribute('data-save-new-staff');
      const name = container.querySelector(`[data-new-name="${oid}"]`)?.value.trim();
      if (!name) return;
      const shift = container.querySelector(`[data-new-shift="${oid}"]`)?.value || 'day';
      const ls = parseTimeStr(container.querySelector(`[data-new-lstart="${oid}"]`)?.value);
      const le = parseTimeStr(container.querySelector(`[data-new-lend="${oid}"]`)?.value);
      onMutateDay((d) => {
        const astre = DEFAULT_ASTRE_POOL[d.staff.length % DEFAULT_ASTRE_POOL.length];
        d.staff.push({
          id: 'p_' + Date.now() + '_' + Math.floor(Math.random() * 100),
          name: name.toUpperCase(),
          orbitId: oid,
          shift,
          astre,
          lunchStart: ls,
          lunchEnd: le ?? (ls != null ? ls + 45 : null),
          coveredBy: null,
          active: true
        });
      });
    });
  });

  // Toggle active / absent
  container.querySelectorAll('[data-toggle-active]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = btn.getAttribute('data-toggle-active');
      onMutateDay((d) => {
        const p = d.staff.find((x) => x.id === pid);
        if (p) p.active = !p.active;
      });
    });
  });

  // Move staff to another orbit
  container.querySelectorAll('[data-move-orbit]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      const pid = sel.getAttribute('data-move-orbit');
      onMutateDay((d) => {
        const p = d.staff.find((x) => x.id === pid);
        if (p) p.orbitId = e.target.value;
      });
    });
  });

  // Edit shift
  container.querySelectorAll('[data-edit-shift]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      const pid = sel.getAttribute('data-edit-shift');
      onMutateDay((d) => {
        const p = d.staff.find((x) => x.id === pid);
        if (p) p.shift = e.target.value;
      });
    });
  });

  // Edit lunch times
  container.querySelectorAll('[data-edit-lstart]').forEach((inp) => {
    inp.addEventListener('change', (e) => {
      const pid = inp.getAttribute('data-edit-lstart');
      const val = parseTimeStr(e.target.value);
      onMutateDay((d) => {
        const p = d.staff.find((x) => x.id === pid);
        if (p) {
          p.lunchStart = val;
          if (val != null && (p.lunchEnd == null || p.lunchEnd <= val)) p.lunchEnd = val + 45;
          if (val == null) p.lunchEnd = null;
        }
      });
    });
  });

  container.querySelectorAll('[data-edit-lend]').forEach((inp) => {
    inp.addEventListener('change', (e) => {
      const pid = inp.getAttribute('data-edit-lend');
      const val = parseTimeStr(e.target.value);
      onMutateDay((d) => {
        const p = d.staff.find((x) => x.id === pid);
        if (p) p.lunchEnd = val;
      });
    });
  });

  // Edit volant coverage
  container.querySelectorAll('[data-edit-cover]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      const pid = sel.getAttribute('data-edit-cover');
      onMutateDay((d) => {
        const p = d.staff.find((x) => x.id === pid);
        if (p) p.coveredBy = e.target.value || null;
      });
    });
  });

  // Clear early departure
  container.querySelectorAll('[data-clear-depart]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = btn.getAttribute('data-clear-depart');
      onMutateDay((d) => {
        const p = d.staff.find((x) => x.id === pid);
        if (p) p.leftAtMin = null;
      });
    });
  });

  // Delete empty custom orbit
  container.querySelectorAll('[data-del-orbit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const oid = btn.getAttribute('data-del-orbit');
      onMutateDay((d) => {
        if (d.staff.some((x) => x.orbitId === oid)) return;
        d.orbits = d.orbits.filter((o) => o.id !== oid);
      });
    });
  });

  // Delete staff
  container.querySelectorAll('[data-del-staff]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = btn.getAttribute('data-del-staff');
      onMutateDay((d) => {
        d.staff = d.staff.filter((x) => x.id !== pid);
        d.staff.forEach((x) => {
          if (x.coveredBy === pid) x.coveredBy = null;
        });
      });
    });
  });

  // Show overrides (Intérieur, Extérieur, Gr.)
  container.querySelectorAll('[data-show-inside]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      const sid = sel.getAttribute('data-show-inside');
      onMutateDay((d) => {
        d.showOverrides = d.showOverrides || {};
        d.showOverrides[sid] = { ...(d.showOverrides[sid] || {}), insideId: e.target.value || null };
      });
    });
  });

  container.querySelectorAll('[data-show-outside]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      const sid = sel.getAttribute('data-show-outside');
      onMutateDay((d) => {
        d.showOverrides = d.showOverrides || {};
        d.showOverrides[sid] = { ...(d.showOverrides[sid] || {}), outsideId: e.target.value || null };
      });
    });
  });

  container.querySelectorAll('[data-show-dur]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      const sid = sel.getAttribute('data-show-dur');
      onMutateDay((d) => {
        d.showOverrides = d.showOverrides || {};
        d.showOverrides[sid] = { ...(d.showOverrides[sid] || {}), duration: Number(e.target.value) };
      });
    });
  });

  container.querySelectorAll('[data-show-group]').forEach((inp) => {
    inp.addEventListener('change', (e) => {
      const sid = inp.getAttribute('data-show-group');
      onMutateDay((d) => {
        d.showOverrides = d.showOverrides || {};
        d.showOverrides[sid] = { ...(d.showOverrides[sid] || {}), groupSize: Math.max(0, Number(e.target.value || 0)) };
      });
    });
  });

  // Mid-day departure with history preservation
  container.querySelector('#at-dep-record')?.addEventListener('click', () => {
    const pid = container.querySelector('#at-dep-person')?.value;
    const tStr = container.querySelector('#at-dep-time')?.value;
    const depMin = parseTimeStr(tStr) ?? nowMin;
    if (!pid) return;
    onMutateDay((d) => {
      const p = d.staff.find((x) => x.id === pid);
      if (!p) return;
      p.leftAtMin = depMin;
      d.eventLog = d.eventLog || [];
      d.eventLog.unshift({
        time: formatTime(depMin),
        title: `Départ anticipé · ${p.name}`,
        detail: `Historique avant ${formatTime(depMin)} conservé. Créneaux dès ${formatTime(depMin)} à couvrir.`
      });
    });
  });

  // Simulate sick call + Auto-fill
  container.querySelector('#at-sim-sick')?.addEventListener('click', () => {
    if (!firstActiveTheaterHost) return;
    onMutateDay((d) => {
      const p = d.staff.find((x) => x.id === firstActiveTheaterHost.id);
      if (p) {
        p.active = false;
        d.eventLog = d.eventLog || [];
        d.eventLog.unshift({
          time: '08:30',
          title: `Absence signalée · ${p.name}`,
          detail: `Remplacement demandé pour la journée.`
        });
      }
    });
  });

  container.querySelector('#at-autofill')?.addEventListener('click', onAutoFillAbsence);
}
