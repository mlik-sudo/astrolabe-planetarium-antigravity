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
            <strong>LÉGENDE :</strong> ◆ = Intérieur · ◎ = Extérieur · * (N) = Groupe (N personnes) · ↳ = Relève volant · (J+S) = Double quart
          </div>
        </div>
      </div>
    </div>
  `;
}

export function encodeDayToHash(day) {
  try {
    const gr = {};
    ['voie_lactee', 'chaos'].forEach((k) => {
      (day.shows?.[k] || []).forEach((s) => {
        if (s.groupSize > 0) gr[s.id] = s.groupSize;
      });
    });
    const compact = {
      d: day.dateLabel,
      e: day.hasEvening ? 1 : 0,
      s: day.startMin,
      n: day.endMin,
      c: day.eveCutoffMin,
      st: day.staff.map((p) => [p.id, p.name, p.orbitId, p.shift, p.astre, p.lunchStart, p.lunchEnd, p.coveredBy, p.active ? 1 : 0, p.leftAtMin ?? null]),
      ov: day.showOverrides || {},
      gr
    };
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
  const qrFull = renderQrSvg(shareUrl, 196);
  const qrFallback = qrFull || renderQrSvg(baseUrl, 196);
  const isFullQr = Boolean(qrFull);
  return `
    <div class="qr-modal-box">
      <div class="qr-svg-wrap">
        ${qrFallback}
        <div style="text-align:center;margin-top:6px;font-size:11px;color:#5be2b4;font-weight:700">
          ${isFullQr ? '✓ QR Code réel scannable (plan complet inclus)' : '✓ QR Code vers l’application (copiez le lien complet ci-contre)'}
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
