// ============================================================================
// AUTHENTIC PLANÉTARIUM DE MONTRÉAL SCHEDULES — ROUND SHOW DURATIONS
// Standard: Voie lactée = 45 min (+ 15 min prépa/entrée), Chaos = 30 min (+ 15 min)
// Exceptions always round numbers: 30, 45 or 60 min (never 24m/32m/42m!)
// + 37-day Winter 2026–2027 real calendar + presets
// ============================================================================

export const SHOW_RUNTIMES_EXCEPTIONS = {
  'Les frontières de l’infini': 45
};

export function resolveOrbitaDuration(title, theaterOrFallback = 30) {
  const defaultMin = theaterOrFallback === 'voie_lactee' || theaterOrFallback === 45 || theaterOrFallback === 60 ? 45 : 30;
  if (!title) return defaultMin;
  const clean = String(title).trim().toLowerCase();
  for (const [key, min] of Object.entries(SHOW_RUNTIMES_EXCEPTIONS)) {
    if (clean.includes(key.toLowerCase())) return min;
  }
  return defaultMin;
}

export const DEFAULT_ORBITS = [
  { id: 'vl_day', name: 'Voie lactée (Jour)', shortName: 'Voie lactée', color: '#78b4ff', kind: 'theater', theater: 'voie_lactee', shiftGroup: 'day', visible: true },
  { id: 'chaos_day', name: 'Chaos (Jour)', shortName: 'Chaos', color: '#ff9666', kind: 'theater', theater: 'chaos', shiftGroup: 'day', visible: true },
  { id: 'vl_eve', name: 'Voie lactée (Soir)', shortName: 'VL Soir', color: '#a594ff', kind: 'theater', theater: 'voie_lactee', shiftGroup: 'evening', visible: true },
  { id: 'chaos_eve', name: 'Chaos (Soir)', shortName: 'Chaos Soir', color: '#f2789f', kind: 'theater', theater: 'chaos', shiftGroup: 'evening', visible: true },
  { id: 'volants', name: 'Volants (Relèves)', shortName: 'Volants', color: '#5be2b4', kind: 'volant', shiftGroup: 'all', visible: true },
  { id: 'multiservices', name: 'Multiservices (Caisses)', shortName: 'Caisses', color: '#f5c767', kind: 'cashier', shiftGroup: 'all', visible: true },
  { id: 'expo', name: 'Exposition (Contact 77)', shortName: 'Exposition', color: '#c09eff', kind: 'station', shiftGroup: 'all', visible: true },
  { id: 'info', name: 'Information', shortName: 'Info', color: '#64d6f5', kind: 'station', shiftGroup: 'all', visible: true },
  { id: 'boutique', name: 'Boutique', shortName: 'Boutique', color: '#f398c8', kind: 'station', shiftGroup: 'all', visible: true },
  { id: 'accueil', name: 'Accueil groupe (100)', shortName: 'Accueil Gr.', color: '#9de06a', kind: 'group', shiftGroup: 'all', visible: true }
];

// Voie lactée: standard 45 min show + 15 min prep/seating = 60 min cadence
const VL_EVENING_SHOWS = [
  { id: 'vl-0930', time: 570, duration: 45, slotCadence: 60, title: 'De la Terre aux étoiles', lang: 'FR', groupSize: 0 },
  { id: 'vl-1030', time: 630, duration: 45, slotCadence: 60, title: 'From Earth to the Stars', lang: 'EN', groupSize: 38 },
  { id: 'vl-1130', time: 690, duration: 45, slotCadence: 60, title: 'De la Terre aux étoiles', lang: 'FR', groupSize: 0 },
  { id: 'vl-1230', time: 750, duration: 45, slotCadence: 60, title: 'De la Terre aux étoiles', lang: 'FR', groupSize: 0 },
  { id: 'vl-1330', time: 810, duration: 45, slotCadence: 60, title: 'From Earth to the Stars', lang: 'EN', groupSize: 45 },
  { id: 'vl-1430', time: 870, duration: 45, slotCadence: 60, title: 'De la Terre aux étoiles', lang: 'FR', groupSize: 0 },
  { id: 'vl-1530', time: 930, duration: 45, slotCadence: 60, title: 'De la Terre aux étoiles', lang: 'FR', groupSize: 18 },
  { id: 'vl-1630', time: 990, duration: 45, slotCadence: 60, title: 'From Earth to the Stars', lang: 'EN', groupSize: 0 },
  { id: 'vl-1730', time: 1050, duration: 45, slotCadence: 60, title: 'De la Terre aux étoiles', lang: 'FR', groupSize: 0 },
  { id: 'vl-1830', time: 1110, duration: 45, slotCadence: 60, title: 'De la Terre aux étoiles', lang: 'FR', groupSize: 0 },
  { id: 'vl-1930', time: 1170, duration: 45, slotCadence: 60, title: 'From Earth to the Stars', lang: 'EN', groupSize: 0 },
  { id: 'vl-2030', time: 1230, duration: 45, slotCadence: 60, title: 'De la Terre aux étoiles', lang: 'FR', groupSize: 0 }
];

// Chaos: standard 30 min show + 15 min prep/seating = 45 min cadence (exception 45 min at 20:00 -> next at 21:00)
const CHAOS_EVENING_SHOWS = [
  { id: 'ch-0930', time: 570, duration: 30, slotCadence: 45, title: 'Hazelnuts', lang: 'EN', groupSize: 0 },
  { id: 'ch-1015', time: 615, duration: 30, slotCadence: 45, title: 'Noisettes', lang: 'FR', groupSize: 32 },
  { id: 'ch-1100', time: 660, duration: 30, slotCadence: 45, title: 'La Grande aventure du Système solaire', lang: 'FR', groupSize: 0 },
  { id: 'ch-1145', time: 705, duration: 30, slotCadence: 45, title: 'Polaris', lang: 'FR', groupSize: 0 },
  { id: 'ch-1230', time: 750, duration: 30, slotCadence: 45, title: 'The Great Solar System Adventure', lang: 'EN', groupSize: 0 },
  { id: 'ch-1315', time: 795, duration: 30, slotCadence: 45, title: 'Rencontres dans la Voie lactée', lang: 'FR', groupSize: 28 },
  { id: 'ch-1400', time: 840, duration: 30, slotCadence: 45, title: 'La Grande aventure du Système solaire', lang: 'FR', groupSize: 0 },
  { id: 'ch-1445', time: 885, duration: 30, slotCadence: 45, title: 'Polaris', lang: 'EN', groupSize: 0 },
  { id: 'ch-1530', time: 930, duration: 30, slotCadence: 45, title: 'Polaris', lang: 'FR', groupSize: 0 },
  { id: 'ch-1615', time: 975, duration: 30, slotCadence: 45, title: 'La Grande aventure du Système solaire', lang: 'FR', groupSize: 0 },
  { id: 'ch-1700', time: 1020, duration: 30, slotCadence: 45, title: 'Rencontres dans la Voie lactée', lang: 'FR', groupSize: 0 },
  { id: 'ch-1745', time: 1065, duration: 30, slotCadence: 45, title: 'The Great Solar System Adventure', lang: 'EN', groupSize: 0 },
  { id: 'ch-1830', time: 1110, duration: 30, slotCadence: 45, title: 'La Grande aventure du Système solaire', lang: 'FR', groupSize: 0 },
  { id: 'ch-1915', time: 1155, duration: 30, slotCadence: 45, title: 'Rencontres dans la Voie lactée', lang: 'FR', groupSize: 0 },
  { id: 'ch-2000', time: 1200, duration: 45, slotCadence: 60, title: 'Les frontières de l’infini', lang: 'FR', groupSize: 0 },
  { id: 'ch-2100', time: 1260, duration: 30, slotCadence: 45, title: 'Encounters in the Milky Way', lang: 'EN', groupSize: 0 }
];

const VL_SHORT_SHOWS = VL_EVENING_SHOWS.filter((s) => s.time <= 960);
const CHAOS_SHORT_SHOWS = CHAOS_EVENING_SHOWS.filter((s) => s.time <= 975);

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

const DAYS_FR = ['DIM.', 'LUN.', 'MAR.', 'MER.', 'JEU.', 'VEN.', 'SAM.'];
const MONTHS_FR = ['JANV.', 'FÉVR.', 'MARS', 'AVR.', 'MAI', 'JUIN', 'JUIL.', 'AOÛT', 'SEPT.', 'OCT.', 'NOV.', 'DÉC.'];

export const WINTER_CALENDAR = (() => {
  const entries = [];
  const start = new Date(2026, 11, 21);
  for (let i = 0; i < 44; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (iso === '2026-12-25' || iso === '2027-01-01') continue;
    const dow = d.getDay();
    if (d.getMonth() === 0 && dow === 1 && d.getDate() > 4) continue;
    const isHolidayWeek = (d.getMonth() === 11 && d.getDate() >= 26) || (d.getMonth() === 0 && d.getDate() <= 3);
    const hasEvening = dow === 5 || dow === 6 || (isHolidayWeek && dow !== 0 && dow !== 4);
    const isSchoolDay = d.getMonth() === 0 && d.getDate() >= 5 && dow >= 2 && dow <= 5;
    const dateLabel = `${DAYS_FR[dow]} ${d.getDate()} ${MONTHS_FR[d.getMonth()]} ${d.getFullYear()}`;
    entries.push({
      id: `cal_${iso}`,
      iso,
      dateLabel,
      hasEvening,
      isSchoolDay,
      label: `${dateLabel} · ${hasEvening ? 'Soirée (21 h 30)' : isSchoolDay ? 'Fermeture 17 h · Scolaire' : 'Fermeture 17 h'}`
    });
    if (entries.length >= 37) break;
  }
  return entries;
})();

export function getCalendarDay(calId) {
  const entry = WINTER_CALENDAR.find((e) => e.id === calId);
  if (!entry) return getPresetDay('ma_journee');
  const vl = clone(entry.hasEvening ? VL_EVENING_SHOWS : VL_SHORT_SHOWS).map((s) => ({ ...s, groupSize: 0 }));
  const ch = clone(entry.hasEvening ? CHAOS_EVENING_SHOWS : CHAOS_SHORT_SHOWS).map((s) => ({ ...s, groupSize: 0 }));
  if (entry.isSchoolDay && ch.length > 0) {
    ch[0] = { id: 'ch-1000', time: 600, duration: 30, slotCadence: 45, title: 'Scolaire', lang: 'FR', groupSize: 0 };
  }
  return {
    id: entry.id,
    label: entry.label,
    dateLabel: entry.dateLabel,
    modeTag: 'CALENDRIER',
    status: 'previsionnel',
    hasEvening: entry.hasEvening,
    startMin: 540,
    endMin: entry.hasEvening ? 1305 : 1035,
    eveCutoffMin: 1020,
    minOpenCashiers: entry.hasEvening ? 2 : 1,
    orbits: clone(DEFAULT_ORBITS),
    staff: [],
    shows: { voie_lactee: vl, chaos: ch },
    showOverrides: {},
    eventLog: []
  };
}

export function getPresetDay(presetId) {
  if (presetId && presetId.startsWith('cal_')) {
    return getCalendarDay(presetId);
  }

  if (presetId === 'exemple_soiree') {
    return {
      id: 'exemple_soiree',
      label: 'EXEMPLE · Samedi soirée (16 préposés, relève 17 h)',
      dateLabel: 'SAM. 26 DÉC. 2026',
      modeTag: 'EXEMPLE',
      status: 'previsionnel',
      hasEvening: true,
      startMin: 540,
      endMin: 1305,
      eveCutoffMin: 1020,
      minOpenCashiers: 2,
      orbits: clone(DEFAULT_ORBITS),
      staff: [
        // Duo Voie lactée (Jour) — alternance stricte I/E : Lyra pause 11:30–12:15 (couverte Nova), Stella pause 12:30–13:15 (couverte Nova)
        { id: 'stella', name: 'STELLA', orbitId: 'vl_day', shift: 'double', astre: 'terre', lunchStart: 750, lunchEnd: 795, coveredBy: 'nova', active: true, leftAtMin: null },
        { id: 'lyra', name: 'LYRA', orbitId: 'vl_day', shift: 'day', astre: 'mars', lunchStart: 690, lunchEnd: 735, coveredBy: 'nova', active: true, leftAtMin: null },
        // Duo Chaos (Jour) — Orion pause 11:45–12:30 (Castor I à 11:45), Castor pause 12:30–13:15 (Orion I à 12:30); à 13:30 : Castor I, Orion E!
        { id: 'orion', name: 'ORION', orbitId: 'chaos_day', shift: 'day', astre: 'saturne', lunchStart: 705, lunchEnd: 750, coveredBy: null, active: true, leftAtMin: null },
        { id: 'castor', name: 'CASTOR', orbitId: 'chaos_day', shift: 'day', astre: 'jupiter', lunchStart: 750, lunchEnd: 795, coveredBy: null, active: true, leftAtMin: null },
        // Relève Soir — Aurore rejoint Stella sur Voie lactée ; Altaïr & Maïa prennent Chaos soir
        { id: 'aurore', name: 'AURORE', orbitId: 'vl_eve', shift: 'evening', astre: 'pluton', lunchStart: null, lunchEnd: null, coveredBy: null, active: true, leftAtMin: null },
        { id: 'altair', name: 'ALTAÏR', orbitId: 'chaos_eve', shift: 'evening', astre: 'neptune', lunchStart: null, lunchEnd: null, coveredBy: null, active: true, leftAtMin: null },
        { id: 'maia', name: 'MAÏA', orbitId: 'chaos_eve', shift: 'evening', astre: 'uranus', lunchStart: null, lunchEnd: null, coveredBy: null, active: true, leftAtMin: null },
        // Volant — circuit 0 conflit : Persée (10:45–11:30), Lyra VL Ext (11:30–12:15), Stella VL Ext (12:30–13:15), Iris Info (13:15–14:00), Céleste Expo (14:00–14:45), dîner Nova (14:45–15:30)
        { id: 'nova', name: 'NOVA', orbitId: 'volants', shift: 'day', astre: 'lune', lunchStart: 885, lunchEnd: 930, coveredBy: null, active: true, leftAtMin: null },
        // Exposition (1 préposé) — couvert par Nova 14:00–14:45
        { id: 'celeste', name: 'CÉLESTE', orbitId: 'expo', shift: 'day', astre: 'venus', lunchStart: 840, lunchEnd: 885, coveredBy: 'nova', active: true, leftAtMin: null },
        // Information (2 préposés) — Persée 10:45–11:30, Iris 13:15–14:00 (en pause à 13:30, couvert par Nova!)
        { id: 'iris', name: 'IRIS', orbitId: 'info', shift: 'day', astre: 'titan', lunchStart: 795, lunchEnd: 840, coveredBy: 'nova', active: true, leftAtMin: null },
        { id: 'persee', name: 'PERSÉE', orbitId: 'info', shift: 'day', astre: 'europe', lunchStart: 645, lunchEnd: 690, coveredBy: 'nova', active: true, leftAtMin: null },
        // Multiservices / Caisses (3 caisses échelonnées -> toujours >= 2 caisses ouvertes!)
        { id: 'vega', name: 'VÉGA', orbitId: 'multiservices', shift: 'day', astre: 'soleil', lunchStart: 720, lunchEnd: 765, coveredBy: null, active: true, leftAtMin: null },
        { id: 'pollux', name: 'POLLUX', orbitId: 'multiservices', shift: 'double', astre: 'encelade', lunchStart: 795, lunchEnd: 840, coveredBy: null, active: true, leftAtMin: null },
        { id: 'rigel', name: 'RIGEL', orbitId: 'multiservices', shift: 'day', astre: 'io', lunchStart: 840, lunchEnd: 885, coveredBy: null, active: true, leftAtMin: null },
        // Boutique (1 préposé) — pause 13:15–14:00
        { id: 'electre', name: 'ÉLECTRE', orbitId: 'boutique', shift: 'day', astre: 'mercure', lunchStart: 795, lunchEnd: 840, coveredBy: null, active: true, leftAtMin: null },
        // Accueil groupe (1 préposé)
        { id: 'cassiopee', name: 'CASSIOPÉE', orbitId: 'accueil', shift: 'day', astre: 'jwst', lunchStart: 735, lunchEnd: 780, coveredBy: null, active: true, leftAtMin: null }
      ],
      shows: {
        voie_lactee: clone(VL_EVENING_SHOWS),
        chaos: clone(CHAOS_EVENING_SHOWS)
      },
      showOverrides: {},
      eventLog: []
    };
  }

  if (presetId === 'jour_17h') {
    return {
      id: 'jour_17h',
      label: 'Fermeture 17 h · Journée standard (10 préposés, sans soir)',
      dateLabel: 'MER. 30 DÉC. 2026',
      modeTag: 'EXEMPLE · 17 H',
      status: 'previsionnel',
      hasEvening: false,
      startMin: 540,
      endMin: 1035,
      eveCutoffMin: 1020,
      minOpenCashiers: 1,
      orbits: clone(DEFAULT_ORBITS),
      staff: [
        { id: 'stella', name: 'STELLA', orbitId: 'vl_day', shift: 'day', astre: 'terre', lunchStart: 750, lunchEnd: 795, coveredBy: null, active: true, leftAtMin: null },
        { id: 'lyra', name: 'LYRA', orbitId: 'vl_day', shift: 'day', astre: 'mars', lunchStart: 690, lunchEnd: 735, coveredBy: null, active: true, leftAtMin: null },
        { id: 'orion', name: 'ORION', orbitId: 'chaos_day', shift: 'day', astre: 'saturne', lunchStart: 705, lunchEnd: 750, coveredBy: null, active: true, leftAtMin: null },
        { id: 'castor', name: 'CASTOR', orbitId: 'chaos_day', shift: 'day', astre: 'jupiter', lunchStart: 750, lunchEnd: 795, coveredBy: null, active: true, leftAtMin: null },
        { id: 'nova', name: 'NOVA', orbitId: 'volants', shift: 'day', astre: 'lune', lunchStart: 840, lunchEnd: 885, coveredBy: null, active: true, leftAtMin: null },
        { id: 'celeste', name: 'CÉLESTE', orbitId: 'expo', shift: 'day', astre: 'pluton', lunchStart: 720, lunchEnd: 765, coveredBy: 'nova', active: true, leftAtMin: null },
        { id: 'iris', name: 'IRIS', orbitId: 'info', shift: 'day', astre: 'titan', lunchStart: 780, lunchEnd: 825, coveredBy: 'nova', active: true, leftAtMin: null },
        { id: 'vega', name: 'VÉGA', orbitId: 'multiservices', shift: 'day', astre: 'soleil', lunchStart: 720, lunchEnd: 765, coveredBy: null, active: true, leftAtMin: null },
        { id: 'pollux', name: 'POLLUX', orbitId: 'multiservices', shift: 'day', astre: 'encelade', lunchStart: 780, lunchEnd: 825, coveredBy: null, active: true, leftAtMin: null },
        { id: 'electre', name: 'ÉLECTRE', orbitId: 'boutique', shift: 'day', astre: 'venus', lunchStart: 750, lunchEnd: 795, coveredBy: null, active: true, leftAtMin: null }
      ],
      shows: {
        voie_lactee: clone(VL_SHORT_SHOWS),
        chaos: clone(CHAOS_SHORT_SHOWS)
      },
      showOverrides: {},
      eventLog: []
    };
  }

  if (presetId === 'mardi_calme') {
    return {
      id: 'mardi_calme',
      label: 'Mardi calme d’hiver · 9 préposés, sans volant (17 h)',
      dateLabel: 'MAR. 12 JANV. 2027',
      modeTag: 'EXEMPLE · CALME',
      status: 'previsionnel',
      hasEvening: false,
      startMin: 540,
      endMin: 1035,
      eveCutoffMin: 1020,
      minOpenCashiers: 1,
      orbits: clone(DEFAULT_ORBITS),
      staff: [
        { id: 'stella', name: 'STELLA', orbitId: 'vl_day', shift: 'day', astre: 'terre', lunchStart: 750, lunchEnd: 795, coveredBy: null, active: true, leftAtMin: null },
        { id: 'lyra', name: 'LYRA', orbitId: 'vl_day', shift: 'day', astre: 'mars', lunchStart: 690, lunchEnd: 735, coveredBy: null, active: true, leftAtMin: null },
        { id: 'orion', name: 'ORION', orbitId: 'chaos_day', shift: 'day', astre: 'saturne', lunchStart: 705, lunchEnd: 750, coveredBy: null, active: true, leftAtMin: null },
        { id: 'castor', name: 'CASTOR', orbitId: 'chaos_day', shift: 'day', astre: 'jupiter', lunchStart: 750, lunchEnd: 795, coveredBy: null, active: true, leftAtMin: null },
        { id: 'celeste', name: 'CÉLESTE', orbitId: 'expo', shift: 'day', astre: 'pluton', lunchStart: 720, lunchEnd: 765, coveredBy: null, active: true, leftAtMin: null },
        { id: 'iris', name: 'IRIS', orbitId: 'info', shift: 'day', astre: 'neptune', lunchStart: 780, lunchEnd: 825, coveredBy: null, active: true, leftAtMin: null },
        { id: 'vega', name: 'VÉGA', orbitId: 'multiservices', shift: 'day', astre: 'soleil', lunchStart: 720, lunchEnd: 765, coveredBy: null, active: true, leftAtMin: null },
        { id: 'pollux', name: 'POLLUX', orbitId: 'multiservices', shift: 'day', astre: 'lune', lunchStart: 780, lunchEnd: 825, coveredBy: null, active: true, leftAtMin: null },
        { id: 'electre', name: 'ÉLECTRE', orbitId: 'boutique', shift: 'day', astre: 'venus', lunchStart: 750, lunchEnd: 795, coveredBy: null, active: true, leftAtMin: null }
      ],
      shows: {
        voie_lactee: clone(VL_SHORT_SHOWS),
        chaos: clone(CHAOS_SHORT_SHOWS)
      },
      showOverrides: {},
      eventLog: []
    };
  }

  if (presetId === 'jeudi_scolaire') {
    const schoolChaos = clone(CHAOS_SHORT_SHOWS);
    schoolChaos[0] = { id: 'ch-0930', time: 570, duration: 30, slotCadence: 45, title: 'Scolaire', lang: 'FR', groupSize: 64 };
    schoolChaos[1] = { id: 'ch-1015', time: 615, duration: 30, slotCadence: 45, title: 'Noisettes', lang: 'FR', groupSize: 52 };
    schoolChaos[3].groupSize = 48;
    const schoolVL = clone(VL_SHORT_SHOWS);
    schoolVL[0].groupSize = 58;
    schoolVL[2].groupSize = 44;

    return {
      id: 'jeudi_scolaire',
      label: 'Jeudi groupes scolaires · Accueil 100 (17 h)',
      dateLabel: 'JEU. 14 JANV. 2027',
      modeTag: 'EXEMPLE · SCOLAIRE',
      status: 'previsionnel',
      hasEvening: false,
      startMin: 540,
      endMin: 1035,
      eveCutoffMin: 1020,
      minOpenCashiers: 1,
      orbits: clone(DEFAULT_ORBITS),
      staff: [
        { id: 'stella', name: 'STELLA', orbitId: 'vl_day', shift: 'day', astre: 'terre', lunchStart: 750, lunchEnd: 795, coveredBy: null, active: true, leftAtMin: null },
        { id: 'lyra', name: 'LYRA', orbitId: 'vl_day', shift: 'day', astre: 'mars', lunchStart: 690, lunchEnd: 735, coveredBy: null, active: true, leftAtMin: null },
        { id: 'orion', name: 'ORION', orbitId: 'chaos_day', shift: 'day', astre: 'saturne', lunchStart: 705, lunchEnd: 750, coveredBy: null, active: true, leftAtMin: null },
        { id: 'castor', name: 'CASTOR', orbitId: 'chaos_day', shift: 'day', astre: 'jupiter', lunchStart: 750, lunchEnd: 795, coveredBy: null, active: true, leftAtMin: null },
        { id: 'nova', name: 'NOVA', orbitId: 'volants', shift: 'day', astre: 'lune', lunchStart: 840, lunchEnd: 885, coveredBy: null, active: true, leftAtMin: null },
        { id: 'celeste', name: 'CÉLESTE', orbitId: 'expo', shift: 'day', astre: 'pluton', lunchStart: 720, lunchEnd: 765, coveredBy: 'nova', active: true, leftAtMin: null },
        { id: 'iris', name: 'IRIS', orbitId: 'info', shift: 'day', astre: 'titan', lunchStart: 780, lunchEnd: 825, coveredBy: 'nova', active: true, leftAtMin: null },
        { id: 'vega', name: 'VÉGA', orbitId: 'multiservices', shift: 'day', astre: 'soleil', lunchStart: 720, lunchEnd: 765, coveredBy: null, active: true, leftAtMin: null },
        { id: 'pollux', name: 'POLLUX', orbitId: 'multiservices', shift: 'day', astre: 'encelade', lunchStart: 780, lunchEnd: 825, coveredBy: null, active: true, leftAtMin: null },
        { id: 'electre', name: 'ÉLECTRE', orbitId: 'boutique', shift: 'day', astre: 'venus', lunchStart: 750, lunchEnd: 795, coveredBy: null, active: true, leftAtMin: null },
        { id: 'cassiopee', name: 'CASSIOPÉE', orbitId: 'accueil', shift: 'day', astre: 'jwst', lunchStart: 735, lunchEnd: 780, coveredBy: null, active: true, leftAtMin: null },
        { id: 'andromede', name: 'ANDROMÈDE', orbitId: 'accueil', shift: 'day', astre: 'voyager1', lunchStart: 810, lunchEnd: 855, coveredBy: null, active: true, leftAtMin: null }
      ],
      shows: {
        voie_lactee: schoolVL,
        chaos: schoolChaos
      },
      showOverrides: {},
      eventLog: []
    };
  }

  const now = new Date();
  const fmt = new Intl.DateTimeFormat('fr-CA', {
    timeZone: 'America/Toronto',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(now).toUpperCase();

  return {
    id: 'ma_journee',
    label: `Ma vraie journée · ${fmt}`,
    dateLabel: fmt,
    modeTag: 'MA JOURNÉE',
    status: 'previsionnel',
    hasEvening: false,
    startMin: 540,
    endMin: 1035,
    eveCutoffMin: 1020,
    minOpenCashiers: 1,
    orbits: clone(DEFAULT_ORBITS),
    staff: [],
    shows: {
      voie_lactee: clone(VL_SHORT_SHOWS),
      chaos: clone(CHAOS_SHORT_SHOWS)
    },
    showOverrides: {},
    eventLog: []
  };
}

export const PRESET_LIST = [
  { id: 'exemple_soiree', label: 'Exemple · Samedi soirée (16 préposés, relève 17 h)' },
  { id: 'jour_17h', label: 'Exemple · Journée fermant à 17 h (10 préposés, sans soir)' },
  { id: 'mardi_calme', label: 'Exemple · Mardi calme d’hiver (9 préposés, sans volant)' },
  { id: 'jeudi_scolaire', label: 'Exemple · Jeudi groupes scolaires (12 préposés, Accueil 100)' },
  { id: 'ma_journee', label: 'Ma vraie journée (vierge · prête pour photo / PDF)' }
];

export function getSimulatedImportData() {
  return {
    dateLabel: 'DIM. 27 DÉC. 2026',
    hasEvening: false,
    startMin: 540,
    endMin: 1035,
    eveCutoffMin: 1020,
    staff: [
      { id: 'sim01', name: 'CAMILLE', orbitId: 'vl_day', shift: 'day', astre: 'terre', lunchStart: 750, lunchEnd: 795, coveredBy: null, active: true, leftAtMin: null },
      { id: 'sim02', name: 'NIELS', orbitId: 'vl_day', shift: 'day', astre: 'mars', lunchStart: 690, lunchEnd: 735, coveredBy: null, active: true, leftAtMin: null },
      { id: 'sim03', name: 'AUDREY', orbitId: 'chaos_day', shift: 'day', astre: 'saturne', lunchStart: 705, lunchEnd: 750, coveredBy: null, active: true, leftAtMin: null },
      { id: 'sim04', name: 'DANIEL', orbitId: 'chaos_day', shift: 'day', astre: 'jupiter', lunchStart: 750, lunchEnd: 795, coveredBy: null, active: true, leftAtMin: null },
      { id: 'sim05', name: 'SAHEB', orbitId: 'volants', shift: 'day', astre: 'pluton', lunchStart: 840, lunchEnd: 885, coveredBy: null, active: true, leftAtMin: null },
      { id: 'sim06', name: 'JULIETTE', orbitId: 'expo', shift: 'day', astre: 'venus', lunchStart: 720, lunchEnd: 765, coveredBy: 'sim05', active: true, leftAtMin: null },
      { id: 'sim07', name: 'AMÉLIE', orbitId: 'info', shift: 'day', astre: 'titan', lunchStart: 780, lunchEnd: 825, coveredBy: 'sim05', active: true, leftAtMin: null },
      { id: 'sim08', name: 'MAX', orbitId: 'multiservices', shift: 'day', astre: 'soleil', lunchStart: 720, lunchEnd: 765, coveredBy: null, active: true, leftAtMin: null },
      { id: 'sim09', name: 'KELLY', orbitId: 'multiservices', shift: 'day', astre: 'encelade', lunchStart: 780, lunchEnd: 825, coveredBy: null, active: true, leftAtMin: null },
      { id: 'sim10', name: 'DIANE', orbitId: 'boutique', shift: 'day', astre: 'lune', lunchStart: 750, lunchEnd: 795, coveredBy: null, active: true, leftAtMin: null },
      { id: 'sim11', name: 'JUDITH', orbitId: 'accueil', shift: 'day', astre: 'jwst', lunchStart: 735, lunchEnd: 780, coveredBy: null, active: true, leftAtMin: null }
    ],
    shows: {
      voie_lactee: clone(VL_SHORT_SHOWS).map((s, idx) => (idx === 1 ? { ...s, groupSize: 42 } : s)),
      chaos: clone(CHAOS_SHORT_SHOWS).map((s, idx) => (idx === 2 ? { ...s, groupSize: 36 } : s))
    }
  };
}
