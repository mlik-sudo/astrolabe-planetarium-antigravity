// ============================================================================
// CLASSIC 3-COLUMN PRINT SHEET (Feuille classique) + HONEST PUBLIER & QR MODAL
// ============================================================================

import { formatTime, getVisibleOrbits, shiftLabel } from './engine.js';
import { renderQrSvg } from './qr.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderPrintSheetHtml(day, assignments) {
  const byId = new Map(day.staff.map((p) => [p.id, p]));
  const orbits = getVisibleOrbits(day);

  const renderShowCol = (shows) =>
    shows
      .map((s) => {
        const inName = s.insideId ? byId.get(s.insideId)?.name : '—';
        const outName = s.outsideId ? byId.get(s.outsideId)?.name : '—';
        const gr = s.groupSize > 0 ? `<span class="sheet-gr">★ (${s.groupSize})</span>` : '';
        return `
          <tr>
            <td class="t-time">${formatTime(s.time)}–${formatTime(s.endTime || s.time + s.duration)}</td>
            <td class="t-title">${esc(s.title)} <small>(${s.lang} · ${s.duration}m)</small> ${gr}</td>
            <td class="t-crew"><strong>I · ${esc(inName)}</strong><br/><small>E · ${esc(outName)}</small></td>
          </tr>
        `;
      })
      .join('');

  const stationsHtml = orbits
    .map((orb) => {
      const members = day.staff.filter((p) => p.orbitId === orb.id);
      return `
        <div class="sheet-group">
          <div class="sheet-group-title">${esc(orb.name.toUpperCase())}</div>
          ${members
            .map((p) => {
              const lunch = p.lunchStart != null ? `${formatTime(p.lunchStart)}–${formatTime(p.lunchEnd)}` : '—';
              const cov = p.coveredBy ? byId.get(p.coveredBy)?.name : '';
              return `
                <div class="sheet-person ${!p.active ? 'is-absent' : ''}">
                  <span><strong>${esc(p.name)}</strong> ${p.shift === 'double' ? '<small>(J+S)</small>' : ''}${p.leftAtMin != null ? ` <small style="color:#b91c1c">(Départ ${formatTime(p.leftAtMin)})</small>` : ''}</span>
                  <span>${lunch}${cov ? ` <em>↳ ${esc(cov)}</em>` : ''}</span>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    })
    .join('');

  return `
    <div class="print-sheet" id="printable-sheet">
      <div class="sheet-head">
        <div>
          <h3>PLAN DE LA JOURNÉE · PLANÉTARIUM DE MONTRÉAL</h3>
          <small>${esc(day.dateLabel)} · ${day.hasEvening ? 'Avec soirée' : 'Fermeture 17 h'} · ${day.status === 'confirme' ? 'CONFIRMÉ' : 'PRÉVISIONNEL'}</small>
        </div>
        <button class="btn-primary no-print" id="sheet-print-btn">🖨 Imprimer / PDF</button>
      </div>

      <div class="sheet-cols">
        <div class="sheet-col">
          <h4>VOIE LACTÉE (45 MIN + 15 MIN PRÉPA)</h4>
          <table class="sheet-table">
            <thead><tr><th>Horaire</th><th>Spectacle</th><th>Int. / Ext.</th></tr></thead>
            <tbody>${renderShowCol(assignments.voie_lactee)}</tbody>
          </table>
        </div>

        <div class="sheet-col">
          <h4>CHAOS (30 MIN + 15 MIN PRÉPA)</h4>
          <table class="sheet-table">
            <thead><tr><th>Horaire</th><th>Spectacle</th><th>Int. / Ext.</th></tr></thead>
            <tbody>${renderShowCol(assignments.chaos)}</tbody>
          </table>
        </div>

        <div class="sheet-col">
          <h4>DÎNERS &amp; POSTES</h4>
          ${stationsHtml}
          <div class="sheet-legend">
            <strong>LÉGENDE :</strong> I = Intérieur · E = Extérieur · ★ (N) = Groupe (N pers.) · ↳ = Relève volant · (J+S) = Double quart
          </div>
        </div>
      </div>
    </div>
  `;
}

export const QR_ORBIT_IDS = ['vl_day', 'chaos_day', 'vl_eve', 'chaos_eve', 'volants', 'multiservices', 'expo', 'info', 'boutique', 'accueil'];
export const QR_SHIFTS = ['day', 'evening', 'double'];
export const QR_ASTRE_IDS = ['terre', 'mars', 'saturne', 'jupiter', 'lune', 'venus', 'mercure', 'uranus', 'neptune', 'pluton', 'soleil', 'europe', 'titan', 'io', 'encelade', 'ceres', 'voyager1', 'jwst'];

export function encodeDayToHash(day) {
  try {
    const gr = {};
    ['voie_lactee', 'chaos'].forEach((k) => {
      (day.shows?.[k] || []).forEach((s) => {
        if (s.groupSize > 0) gr[s.id] = s.groupSize;
      });
    });
    const staffIdxById = new Map(day.staff.map((p, i) => [p.id, i]));
    const compactSt = day.staff.map((p) => {
      const oi = QR_ORBIT_IDS.indexOf(p.orbitId);
      const si = Math.max(0, QR_SHIFTS.indexOf(p.shift));
      const ai = QR_ASTRE_IDS.indexOf(p.astre);
      const ci = p.coveredBy && staffIdxById.has(p.coveredBy) ? staffIdxById.get(p.coveredBy) : -1;
      const row = [
        p.name,
        oi >= 0 ? oi : p.orbitId,
        si,
        ai >= 0 ? ai : p.astre,
        p.lunchStart ?? -1,
        p.lunchEnd ?? -1,
        ci,
        p.active ? 1 : 0
      ];
      if (p.leftAtMin != null) row.push(p.leftAtMin);
      return row;
    });
    const compactOv = {};
    Object.entries(day.showOverrides || {}).forEach(([sid, ov]) => {
      if (!ov) return;
      const e = {};
      if (ov.insideId) e.i = staffIdxById.has(ov.insideId) ? staffIdxById.get(ov.insideId) : ov.insideId;
      if (ov.outsideId) e.o = staffIdxById.has(ov.outsideId) ? staffIdxById.get(ov.outsideId) : ov.outsideId;
      if (Object.keys(e).length) compactOv[sid] = e;
    });
    const compact = { v: 2, d: day.dateLabel, e: day.hasEvening ? 1 : 0, st: compactSt };
    if (day.startMin !== 540) compact.s = day.startMin;
    if (day.endMin !== (day.hasEvening ? 1305 : 1035)) compact.n = day.endMin;
    if (day.eveCutoffMin !== 1020) compact.c = day.eveCutoffMin;
    if (Object.keys(compactOv).length) compact.ov = compactOv;
    if (Object.keys(gr).length) compact.gr = gr;

    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return '';
  }
}

export function renderPublishQrHtml(day) {
  const encoded = encodeDayToHash(day);
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const shareUrl = `${baseUrl}#plan=${encoded}`;
  const qrFull = renderQrSvg(shareUrl, 236);
  const qrFallback = qrFull || renderQrSvg(baseUrl, 236);
  const isFullQr = Boolean(qrFull);
  return `
    <div class="qr-modal-box">
      <div class="qr-svg-wrap">
        ${qrFallback}
        <div style="text-align:center;margin-top:8px;font-size:11.5px;color:${isFullQr ? '#5be2b4' : '#fbbf24'};font-weight:700">
          ${isFullQr ? `✓ QR Code scannable — plan complet inclus (${day.staff.length} préposés)` : '⚠ Plan trop volumineux pour QR — utilisez le lien direct ci-dessous'}
        </div>
      </div>
      <div class="qr-info">
        <h4>Partage « Mon Orbite » — ${esc(day.dateLabel)}</h4>
        <div class="qr-url-row">
          <input type="text" readonly class="ctrl-input" id="qr-url-input" value="${esc(shareUrl)}" />
          <button class="btn-primary-xs" id="qr-copy-btn">Copier</button>
        </div>
        <div class="qr-honest-note">
          <strong>Partage direct sans serveur (zéro stockage en ligne) :</strong> ce QR Code et ce lien encodent directement le plan dans l’adresse (<code>#plan=…</code>). Un collègue qui scanne ce code ou ouvre ce lien charge instantanément cette journée sur son iPhone, sans qu’aucune donnée ne transite par un serveur externe.
        </div>
      </div>
    </div>
  `;
}
