// ============================================================================
// AUTONOMOUS PHOTO / PDF IMPORT ENGINE V9 (ZERO EXTERNAL COPY-PASTE!)
// - Direct In-App Gemini 2.5 Flash Vision extraction (personal API key stored locally)
// - Offline PDF / text schedule parser (extracts Planétarium shows, groups & times)
// - Pinned-photo split-screen rapid entry mode when no Vision key is configured yet
// - Clean 3-tab verification screen applying true ORBITA durations automatically
// ============================================================================

import { DEFAULT_ASTRE_POOL } from './celestial.js?v=15.5';
import { DEFAULT_ORBITS, getPresetDay, getSimulatedImportData, resolveOrbitaDuration } from './scheduleData.js?v=15.5';
import { formatTime, parseTimeStr } from './engine.js?v=15.5';
import { preprocessAndSplitSheet, parsePlanetariumOcr, parsePpOcrBoxes } from './sheetOcr.js?v=15.5';
import { runPpOcrOnFile } from './ppOcr.js?v=15.5';

const VISION_KEY_STORAGE = 'astrolabe_gemini_vision_key';

const INTERNAL_VISION_SCHEMA_PROMPT = `Tu lis la feuille quotidienne à 3 colonnes du Planétarium de Montréal (Voie lactée, Chaos, Dîners/Postes, incluant notes manuscrites et groupes * / (N)).
Retourne UNIQUEMENT un objet JSON valide respectant ce schéma exact :
{
  "dateLabel": "DIM. 27 DÉC. 2026",
  "hasEvening": false,
  "staff": [
    {
      "name": "PRÉNOM",
      "orbitId": "vl_day | chaos_day | vl_eve | chaos_eve | volants | multiservices | expo | info | boutique | accueil",
      "shift": "day | evening | double",
      "lunchStart": "12:00",
      "lunchEnd": "12:45",
      "coveredByName": "PRÉNOM_VOLANT ou null"
    }
  ],
  "shows": {
    "voie_lactee": [
      { "time": "09:30", "title": "De la Terre aux étoiles", "lang": "FR", "groupSize": 0, "assignedName": "FRANCESCA" }
    ],
    "chaos": [
      { "time": "09:30", "title": "Hazelnuts", "lang": "EN", "groupSize": 0, "assignedName": "SAFIYE" }
    ]
  }
}
Règles : Multiservices = "multiservices". Fermeture 17 h => "hasEvening": false. Double quart => "shift": "double". Astérisque * ou (42) => "groupSize": 42.`;

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getSavedVisionKey() {
  try {
    return localStorage.getItem(VISION_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

function saveVisionKey(key) {
  try {
    if (key) localStorage.setItem(VISION_KEY_STORAGE, key.trim());
    else localStorage.removeItem(VISION_KEY_STORAGE);
  } catch {
    // Ignore storage errors
  }
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const str = String(reader.result || '');
      resolve(str.includes(',') ? str.split(',')[1] : str);
    };
    reader.onerror = () => reject(new Error('Impossible de lire le fichier'));
    reader.readAsDataURL(file);
  });
}

// Compress/resize large iPhone photos (>1600px) onto JPEG before direct Vision upload; keep PDFs raw
async function prepareFileForVision(file) {
  const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
  if (isPdf) {
    const b64 = await fileToBase64(file);
    return { b64, mimeType: 'application/pdf' };
  }
  try {
    const bmp = await createImageBitmap(file);
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close?.();
    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    return { b64: dataUrl.split(',')[1], mimeType: 'image/jpeg' };
  } catch {
    const b64 = await fileToBase64(file);
    return { b64, mimeType: file.type || 'image/jpeg' };
  }
}

// Direct autonomous Gemini Vision API extraction from browser / iPhone PWA (supports Photos AND PDFs!)
async function extractViaDirectVision(file, apiKey) {
  const { b64, mimeType } = await prepareFileForVision(file);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: INTERNAL_VISION_SCHEMA_PROMPT },
            { inline_data: { mime_type: mimeType, data: b64 } }
          ]
        }
      ],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
    })
  });
  if (!res.ok) {
    const errTxt = await res.text().catch(() => '');
    throw new Error(`API Vision (${res.status}) : ${errTxt.slice(0, 120) || 'vérifiez votre clé'}`);
  }
  const data = await res.json();
  const rawTxt = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const cleaned = rawTxt.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
  return JSON.parse(cleaned);
}

// Lightweight offline PDF/TXT text schedule extractor (no API key needed)
async function parseOfflineTextDocument(file) {
  const buf = await file.arrayBuffer();
  const raw = new TextDecoder('latin1').decode(buf);
  const lines = raw.split(/[\r\n]+/).map((l) => l.replace(/[^\x20-\x7EÀ-ÿ]/g, ' ').trim()).filter(Boolean);
  const vl = [];
  const ch = [];
  const timeRegex = /(\d{1,2})\s*[hH:]\s*(\d{2})\s+(.+)/;
  const knownVL = /terre aux|earth to the stars/i;
  const knownChaos = /hazelnuts|noisettes|syst[eè]me solaire|solar system|polaris|rencontres|encounters|fronti[eè]res|scolaire/i;

  lines.forEach((line) => {
    const m = line.match(timeRegex);
    if (!m) return;
    const min = Number(m[1]) * 60 + Number(m[2]);
    if (min < 510 || min > 1320) return;
    const rest = m[3];
    const grMatch = rest.match(/\((\d{1,3})\)/);
    const groupSize = grMatch ? Number(grMatch[1]) : 0;
    const lang = /\(EN\)|English|From Earth|Hazelnuts|Great Solar|Encounters/i.test(rest) ? 'EN' : 'FR';
    if (knownVL.test(rest)) {
      const title = lang === 'EN' ? 'From Earth to the Stars' : 'De la Terre aux étoiles';
      vl.push({ time: min, title, lang, groupSize, duration: resolveOrbitaDuration(title, 45) });
    } else if (knownChaos.test(rest)) {
      const title = rest.replace(/\((FR|EN|\d+)\)/gi, '').replace(/\*/g, '').trim().slice(0, 40) || 'Spectacle Chaos';
      ch.push({ time: min, title, lang, groupSize, duration: resolveOrbitaDuration(title, 30) });
    }
  });

  const base = getPresetDay('jour_17h');
  const extractedCount = vl.length + ch.length;
  return {
    extractedCount,
    dateLabel: file.name.replace(/\.[^.]+$/, '').toUpperCase().slice(0, 24) || 'IMPORT PDF',
    hasEvening: vl.some((s) => s.time >= 1020) || ch.some((s) => s.time >= 1020),
    staff: [],
    shows: {
      voie_lactee: vl.length ? vl : base.shows.voie_lactee,
      chaos: ch.length ? ch : base.shows.chaos
    }
  };
}

function normalizeImportedPayload(raw) {
  const staffRaw = Array.isArray(raw.staff) ? raw.staff : [];
  const staff = staffRaw.map((p, i) => {
    const ls = typeof p.lunchStart === 'number' ? p.lunchStart : parseTimeStr(p.lunchStart);
    const le = typeof p.lunchEnd === 'number' ? p.lunchEnd : parseTimeStr(p.lunchEnd);
    return {
      id: p.id || `imp_${i + 1}`,
      name: String(p.name || `PRÉPOSÉ ${i + 1}`).toUpperCase(),
      orbitId: DEFAULT_ORBITS.some((o) => o.id === p.orbitId) ? p.orbitId : 'info',
      shift: ['day', 'evening', 'double'].includes(p.shift) ? p.shift : 'day',
      astre: p.astre || DEFAULT_ASTRE_POOL[i % DEFAULT_ASTRE_POOL.length],
      lunchStart: ls,
      lunchEnd: le ?? (ls != null ? ls + 45 : null),
      coveredBy: p.coveredBy || null,
      coveredByName: p.coveredByName || null,
      active: p.active !== false,
      leftAtMin: null
    };
  });

  staff.forEach((p) => {
    if (!p.coveredBy && p.coveredByName) {
      const target = staff.find((v) => v.name.toUpperCase() === String(p.coveredByName).toUpperCase());
      if (target) p.coveredBy = target.id;
    }
    delete p.coveredByName;
  });

  const normShows = (arr, prefix, defCadence) =>
    (Array.isArray(arr) ? arr : []).map((s, i) => {
      const title = s.title || 'Spectacle';
      let assignedInsideId = s.assignedInsideId || null;
      if (!assignedInsideId && s.assignedName) {
        const targetName = String(s.assignedName).trim().toUpperCase();
        const found = staff.find((p) => p.name.toUpperCase() === targetName);
        if (found) assignedInsideId = found.id;
      }
      return {
        id: s.id || `${prefix}-${i}`,
        time: typeof s.time === 'number' ? s.time : parseTimeStr(s.time) ?? 570 + i * defCadence,
        duration: Number(s.duration || resolveOrbitaDuration(title, defCadence === 60 ? 'voie_lactee' : 'chaos')),
        slotCadence: defCadence,
        title,
        lang: s.lang === 'EN' ? 'EN' : 'FR',
        groupSize: Number(s.groupSize || 0),
        assignedInsideId
      };
    });

  const hasEvening = Boolean(raw.hasEvening);
  return {
    dateLabel: raw.dateLabel || 'JOURNÉE IMPORTÉE',
    hasEvening,
    startMin: Number(raw.startMin || 540),
    endMin: Number(raw.endMin || (hasEvening ? 1305 : 1035)),
    eveCutoffMin: Number(raw.eveCutoffMin || 1020),
    staff,
    shows: {
      voie_lactee: normShows(raw.shows?.voie_lactee, 'vl', 60),
      chaos: normShows(raw.shows?.chaos, 'ch', 45)
    }
  };
}

export function createImporterController({ modalBody, currentDay, onLoadImportedDay, onClose }) {
  let step = 'source'; // 'source' | 'scanning' | 'verify'
  let sourceTab = 'photo'; // 'photo' | 'backup'
  let verifyTab = 'staff'; // 'staff' | 'vl' | 'chaos'
  let settingsOpen = false;
  let draft = null;
  let photoPreviewUrl = null;
  let lastPhotoFile = null;
  let scanStatus = 'Extraction des 3 colonnes (Voie lactée 45 min, Chaos 30 min, Dîners/Postes) et des groupes ★.';
  let notice = '';

  async function runLocalOcrOnPhoto(file) {
    step = 'scanning';
    scanStatus = 'Démarrage de l’IA locale PP-OCRv5 (sur votre appareil, sans clé API)…';
    render();
    const setStatus = (txt) => {
      scanStatus = txt;
      const hintEl = modalBody.querySelector('.scan-stage .atelier-hint');
      if (hintEl) hintEl.textContent = txt;
    };

    const finishWithParsed = (parsed, engineTag) => {
      const base = getPresetDay('jour_17h');
      const payload = {
        dateLabel: parsed.dateLabel,
        hasEvening: parsed.hasEvening,
        staff: parsed.staff,
        shows: {
          voie_lactee: parsed.shows.voie_lactee.length ? parsed.shows.voie_lactee : base.shows.voie_lactee,
          chaos: parsed.shows.chaos.length ? parsed.shows.chaos : base.shows.chaos
        }
      };
      draft = normalizeImportedPayload(payload);
      step = 'verify';
      verifyTab = 'staff';
      const lunchCnt = draft.staff.filter((p) => p.lunchStart != null).length;
      notice =
        parsed.stats.staffCount > 0 || parsed.stats.vlCount > 0 || parsed.stats.chaosCount > 0
          ? `✓ ${engineTag} : ${parsed.stats.staffCount} préposé(s) (${lunchCnt} dîners) · ${parsed.stats.vlCount} Voie lactée · ${parsed.stats.chaosCount} Chaos extraits ! Vérifiez puis cliquez « Charger cette journée ».`
          : 'Feuille peu contrastée : complétez rapidement les prénoms à côté de votre photo, ou activez Vision IA.';
      render();
    };

    // PRIMARY ENGINE: On-Device PP-OCRv5 Latin (PaddleOCR ONNX via WASM — 100% open-source & local!)
    try {
      const ppRes = await runPpOcrOnFile(file, setStatus);
      if (ppRes.boxes && ppRes.boxes.length >= 12) {
        setStatus('Structuration des données en informations (postes, dîners, théâtres)…');
        const parsed = parsePpOcrBoxes(ppRes.boxes, ppRes.width, ppRes.height);
        if (parsed.stats.staffCount > 0 || parsed.stats.vlCount > 0 || parsed.stats.chaosCount > 0) {
          finishWithParsed(parsed, 'IA locale PP-OCR');
          return;
        }
      }
    } catch (ppErr) {
      console.warn('PP-OCR fallback to Tesseract:', ppErr);
      setStatus('Bascule sur le lecteur OCR de secours (Tesseract)…');
    }

    // FALLBACK ENGINE: 3-column Tesseract.js (if offline before 1st PP-OCR model cache)
    try {
      const crops = await preprocessAndSplitSheet(file);
      setStatus('Chargement du moteur OCR de secours…');
      if (!window.Tesseract) {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
          s.onload = resolve;
          s.onerror = () => reject(new Error('Impossible de charger le moteur OCR (vérifiez la connexion réseau)'));
          document.head.appendChild(s);
        });
      }

      const worker = await window.Tesseract.createWorker('fra');
      try {
        await worker.setParameters({ tessedit_pageseg_mode: '6' });
        setStatus('1/4 · Lecture de la date du jour…');
        const rDate = await worker.recognize(crops.dateCanvas);
        setStatus('2/4 · Lecture de la colonne Voie lactée…');
        const rCol1 = await worker.recognize(crops.col1Canvas);
        setStatus('3/4 · Lecture de la colonne Chaos…');
        const rCol2 = await worker.recognize(crops.col2Canvas);
        setStatus('4/4 · Lecture des Dîners, Postes et Volants…');
        const rCol3 = await worker.recognize(crops.col3Canvas);

        const parsed = parsePlanetariumOcr({
          dateText: rDate?.data?.text || '',
          col1Text: rCol1?.data?.text || '',
          col2Text: rCol2?.data?.text || '',
          col3Text: rCol3?.data?.text || '',
          col3Words: rCol3?.data?.words || null,
          col3Width: crops.col3Canvas.width,
          col3Height: crops.col3Canvas.height
        });
        finishWithParsed(parsed, 'OCR de secours');
      } finally {
        await worker.terminate().catch(() => {});
      }
    } catch (err) {
      step = 'source';
      notice = `Lecture OCR interrompue (${err.message}). Vous pouvez ouvrir la grille à côté de la photo ou activer Vision IA.`;
      render();
    }
  }

  function openSplitPhotoDraft() {
    const base = getPresetDay('jour_17h');
    draft = normalizeImportedPayload({
      dateLabel: 'FEUILLE DU JOUR',
      hasEvening: false,
      staff: [
        { name: '', orbitId: 'vl_day', shift: 'day', lunchStart: '12:30', lunchEnd: '13:15' },
        { name: '', orbitId: 'vl_day', shift: 'day', lunchStart: '14:30', lunchEnd: '15:15' },
        { name: '', orbitId: 'chaos_day', shift: 'day', lunchStart: '11:45', lunchEnd: '12:30' },
        { name: '', orbitId: 'chaos_day', shift: 'day', lunchStart: '12:30', lunchEnd: '13:15' },
        { name: '', orbitId: 'volants', shift: 'day', lunchStart: '14:00', lunchEnd: '14:45' },
        { name: '', orbitId: 'expo', shift: 'day', lunchStart: '12:00', lunchEnd: '12:45' },
        { name: '', orbitId: 'info', shift: 'day', lunchStart: '13:00', lunchEnd: '13:45' },
        { name: '', orbitId: 'multiservices', shift: 'day', lunchStart: '12:00', lunchEnd: '12:45' },
        { name: '', orbitId: 'multiservices', shift: 'day', lunchStart: '13:00', lunchEnd: '13:45' },
        { name: '', orbitId: 'boutique', shift: 'day', lunchStart: '12:30', lunchEnd: '13:15' }
      ],
      shows: base.shows
    });
    // Keep names clean empty strings for rapid transcription beside the pinned photo
    draft.staff.forEach((p) => (p.name = ''));
    step = 'verify';
    verifyTab = 'staff';
    render();
  }

  function render() {
    const savedKey = getSavedVisionKey();

    if (step === 'scanning') {
      modalBody.innerHTML = `
        <div class="scan-stage">
          ${photoPreviewUrl ? `<img src="${photoPreviewUrl}" alt="Feuille en analyse" class="scan-thumb" />` : ''}
          <div class="scan-pulse"></div>
          <h4>Lecture optique de la feuille du Planétarium…</h4>
          <p class="atelier-hint">${esc(scanStatus)}</p>
        </div>
      `;
      return;
    }

    if (step === 'source') {
      modalBody.innerHTML = `
        <div class="atelier-tabs">
          <button class="tab-btn ${sourceTab === 'photo' ? 'is-active' : ''}" data-stab="photo">📷 Photo / PDF du matin</button>
          <button class="tab-btn ${sourceTab === 'backup' ? 'is-active' : ''}" data-stab="backup">📁 Fichier JSON &amp; Démo</button>
        </div>

        ${sourceTab === 'photo'
          ? `<div class="import-single">
              <div class="vision-status-bar">
                <div>
                  <strong>${savedKey ? '✓ Vision IA Gemini directe active' : '✓ IA locale PP-OCRv5 intégrée (sans clé API · hors-ligne)'}</strong>
                  <small>${savedKey ? 'Votre photo est analysée par Gemini 2.5 Flash en ~4 s.' : 'PP-OCR lit chaque cellule directement sur votre iPhone, puis nos règles rangent noms, postes, dîners, volants et spectacles automatiquement.'}</small>
                </div>
                <button class="btn-xs" id="imp-toggle-key">⚙️ ${savedKey ? 'Clé Vision' : 'Vision IA (option)'}</button>
              </div>

              <div class="mini-form ${settingsOpen ? '' : 'hidden'}" id="imp-key-panel">
                <label class="field-lbl">Clé API Gemini gratuite (<a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" style="color:var(--gold);text-decoration:underline">créer sur Google AI Studio ↗</a>) — stockée uniquement sur votre téléphone pour une lecture <strong>100 % exacte</strong> en 3 s</label>
                <div class="mini-form-row">
                  <input type="password" id="imp-key-input" class="ctrl-input grow" value="${esc(savedKey)}" placeholder="AIzaSy…" />
                  <button class="btn-primary-xs" id="imp-key-save">Enregistrer</button>
                  ${savedKey ? '<button class="btn-xs" id="imp-key-clear">Effacer</button>' : ''}
                </div>
              </div>

              <div class="import-capture-grid">
                <label class="import-cam-btn is-primary" for="imp-camera">
                  <input type="file" id="imp-camera" accept="image/*" capture="environment" class="sr-file-input" />
                  <span class="cam-ico" aria-hidden="true">📷</span>
                  <span class="cam-txt">
                    <strong>Prendre une photo</strong>
                    <small>Ouvre l’appareil photo iPhone</small>
                  </span>
                </label>

                <label class="import-cam-btn" for="imp-gallery">
                  <input type="file" id="imp-gallery" accept="image/*" class="sr-file-input" />
                  <span class="cam-ico" aria-hidden="true">🖼️</span>
                  <span class="cam-txt">
                    <strong>Photothèque</strong>
                    <small>Photo déjà enregistrée</small>
                  </span>
                </label>

                <label class="import-cam-btn" for="imp-pdf">
                  <input type="file" id="imp-pdf" accept=".pdf,application/pdf,.txt,text/plain" class="sr-file-input" />
                  <span class="cam-ico" aria-hidden="true">📄</span>
                  <span class="cam-txt">
                    <strong>Fichier PDF</strong>
                    <small>Plan officiel (Fichiers)</small>
                  </span>
                </label>
              </div>

              ${photoPreviewUrl
                ? `<div class="photo-captured-card">
                    <img src="${photoPreviewUrl}" alt="Aperçu de la feuille du jour" class="photo-preview" />
                    <div class="import-actions-row">
                      <button class="btn-primary" id="imp-local-ocr">🔍 Analyser la photo (OCR local)</button>
                      <button class="btn-secondary" id="imp-open-split">📋 Grille à côté de la photo →</button>
                    </div>
                  </div>`
                : ''}

              <div class="import-actions-row">
                <button class="btn-secondary" id="imp-demo">✨ Tester avec une journée complète</button>
              </div>
            </div>`
          : `<div class="import-single">
              <div class="import-box">
                <h4>Sauvegarder ou restaurer un plan (.json)</h4>
                <p class="atelier-hint">Exportez la journée actuelle en fichier <code>.json</code> ou importez une sauvegarde précédemment enregistrée depuis Astrolabe.</p>
                <div class="import-actions-row">
                  <button class="btn-primary" id="imp-export-json">💾 Exporter la journée actuelle (.json)</button>
                  <label class="btn-secondary" for="imp-json-file">📂 Importer un fichier .json<input type="file" id="imp-json-file" accept=".json,application/json" class="sr-file-input" /></label>
                  <button class="btn-secondary" id="imp-demo">✨ Charger un exemple</button>
                </div>
              </div>
            </div>`}
        ${notice ? `<div class="import-notice">${esc(notice)}</div>` : ''}
      `;

      modalBody.querySelectorAll('[data-stab]').forEach((b) => {
        b.addEventListener('click', () => {
          sourceTab = b.getAttribute('data-stab');
          render();
        });
      });

      modalBody.querySelector('#imp-toggle-key')?.addEventListener('click', () => {
        settingsOpen = !settingsOpen;
        render();
      });

      modalBody.querySelector('#imp-key-save')?.addEventListener('click', () => {
        const val = modalBody.querySelector('#imp-key-input')?.value.trim();
        saveVisionKey(val);
        settingsOpen = false;
        notice = val ? '✓ Moteur Vision IA activé sur cet appareil. Prenez maintenant une photo du plan !' : 'Clé effacée.';
        render();
      });

      modalBody.querySelector('#imp-key-clear')?.addEventListener('click', () => {
        saveVisionKey('');
        settingsOpen = false;
        notice = 'Clé Vision retirée de cet appareil.';
        render();
      });

      const handleSelectedFile = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const isPdfOrTxt = /\.pdf$|\.txt$/i.test(file.name) || file.type === 'application/pdf' || file.type === 'text/plain';
        if (!isPdfOrTxt) {
          lastPhotoFile = file;
          if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
          photoPreviewUrl = URL.createObjectURL(file);
        }

        // Send BOTH Photos AND PDFs to Gemini Vision directly when API key is saved!
        const key = getSavedVisionKey();
        if (key && (/\.pdf$/i.test(file.name) || file.type === 'application/pdf' || !isPdfOrTxt)) {
          step = 'scanning';
          notice = '';
          render();
          try {
            const extracted = await extractViaDirectVision(file, key);
            draft = normalizeImportedPayload(extracted);
            step = 'verify';
            verifyTab = 'staff';
            render();
            return;
          } catch (err) {
            step = 'source';
            notice = `Lecture automatique interrompue (${err.message}). Vous pouvez lancer l’OCR local ou ouvrir la grille à côté de la photo.`;
            render();
            return;
          }
        }

        if (isPdfOrTxt) {
          step = 'scanning';
          render();
          try {
            const parsed = await parseOfflineTextDocument(file);
            draft = normalizeImportedPayload(parsed);
            step = 'verify';
            verifyTab = parsed.extractedCount > 0 ? 'vl' : 'staff';
            notice =
              parsed.extractedCount > 0
                ? `✓ ${parsed.extractedCount} séance(s) extraite(s) localement. Ajoutez les prénoms puis chargez la journée.`
                : 'Ce PDF est compressé (flux binaire) : activez la clé Vision gratuite pour une lecture optique automatique, ou complétez la grille pré-remplie ci-dessous.';
            render();
            return;
          } catch {
            step = 'source';
            notice = 'Document non lisible hors-ligne — activez Vision auto ou importez une photo.';
            render();
            return;
          }
        }

        // Automatically launch our 3-column local OCR engine immediately after taking/choosing a photo!
        await runLocalOcrOnPhoto(file);
      };

      modalBody.querySelector('#imp-camera')?.addEventListener('change', handleSelectedFile);
      modalBody.querySelector('#imp-gallery')?.addEventListener('change', handleSelectedFile);
      modalBody.querySelector('#imp-pdf')?.addEventListener('change', handleSelectedFile);

      modalBody.querySelector('#imp-open-split')?.addEventListener('click', openSplitPhotoDraft);
      modalBody.querySelector('#imp-local-ocr')?.addEventListener('click', () => {
        if (lastPhotoFile) runLocalOcrOnPhoto(lastPhotoFile);
      });

      modalBody.querySelector('#imp-export-json')?.addEventListener('click', () => {
        const dayObj = typeof currentDay === 'function' ? currentDay() : null;
        if (!dayObj) return;
        const slug = String(dayObj.dateLabel || 'journee')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
        const blob = new Blob([JSON.stringify(dayObj, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `astrolabe-${slug || 'plan'}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        notice = `✓ Sauvegarde téléchargée (astrolabe-${slug || 'plan'}.json).`;
        render();
      });

      modalBody.querySelector('#imp-json-file')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const text = await file.text();
          draft = normalizeImportedPayload(JSON.parse(text));
          step = 'verify';
          verifyTab = 'staff';
          notice = '';
          render();
        } catch (err) {
          notice = `Fichier JSON invalide : ${err.message}`;
          render();
        }
      });

      modalBody.querySelector('#imp-demo')?.addEventListener('click', () => {
        draft = normalizeImportedPayload(getSimulatedImportData());
        step = 'verify';
        verifyTab = 'staff';
        notice = '';
        render();
      });
      return;
    }

    // STEP 2: 3-TAB VERIFICATION (with optional PINNED PHOTO SIDE-BY-SIDE!)
    const volants = draft.staff.filter((p) => p.orbitId === 'volants' && p.name.trim());
    const staffTable = `
      <div class="verify-meta-bar">
        <input type="text" id="ver-date" class="ctrl-input" value="${esc(draft.dateLabel)}" />
        <label class="chk-inline"><input type="checkbox" id="ver-eve" ${draft.hasEvening ? 'checked' : ''} /> Soirée (après 17 h)</label>
        <button class="btn-xs" id="ver-add-row">+ Préposé</button>
      </div>
      <div class="verify-list">
        ${draft.staff
          .map(
            (p, idx) => `
          <div class="verify-row">
            <input type="text" class="ctrl-input-xs" data-v-name="${idx}" value="${esc(p.name)}" placeholder="Prénom…" />
            <select class="ctrl-select-xs" data-v-orb="${idx}">
              ${DEFAULT_ORBITS.map((o) => `<option value="${o.id}" ${o.id === p.orbitId ? 'selected' : ''}>${esc(o.shortName)}</option>`).join('')}
            </select>
            <select class="ctrl-select-xs" data-v-shift="${idx}">
              <option value="day" ${p.shift === 'day' ? 'selected' : ''}>Jour</option>
              <option value="evening" ${p.shift === 'evening' ? 'selected' : ''}>Soir</option>
              <option value="double" ${p.shift === 'double' ? 'selected' : ''}>Jour+Soir</option>
            </select>
            <input type="text" class="ctrl-time-xs" data-v-ls="${idx}" value="${p.lunchStart != null ? formatTime(p.lunchStart) : ''}" placeholder="Dîner" />
            <input type="text" class="ctrl-time-xs" data-v-le="${idx}" value="${p.lunchEnd != null ? formatTime(p.lunchEnd) : ''}" placeholder="Fin" />
            <select class="ctrl-select-xs" data-v-cov="${idx}">
              <option value="">Volant : —</option>
              ${volants.map((v) => `<option value="${v.id}" ${p.coveredBy === v.id ? 'selected' : ''}>↳ ${esc(v.name)}</option>`).join('')}
            </select>
            <button class="icon-btn-xs danger" data-v-del="${idx}" title="Retirer cette ligne">✕</button>
          </div>
        `
          )
          .join('')}
      </div>
    `;

    const renderShowsVerify = (key) => `
      <div class="verify-list">
        ${draft.shows[key]
          .map(
            (s, idx) => `
          <div class="verify-row">
            <input type="text" class="ctrl-time-xs" data-vs-time="${key}:${idx}" value="${formatTime(s.time)}" />
            <input type="text" class="ctrl-input-xs grow" data-vs-title="${key}:${idx}" value="${esc(s.title)}" />
            <select class="ctrl-select-xs" data-vs-dur="${key}:${idx}" title="Durée ronde du spectacle">
              ${[30, 45, 60].map((d) => `<option value="${d}" ${s.duration === d ? 'selected' : ''}>${d}m</option>`).join('')}
            </select>
            <select class="ctrl-select-xs" data-vs-lang="${key}:${idx}">
              <option value="FR" ${s.lang === 'FR' ? 'selected' : ''}>FR</option>
              <option value="EN" ${s.lang === 'EN' ? 'selected' : ''}>EN</option>
            </select>
            <label class="mini-lbl">★
              <input type="number" min="0" max="300" class="ctrl-num-xs" data-vs-gr="${key}:${idx}" value="${s.groupSize || 0}" />
            </label>
          </div>
        `
          )
          .join('')}
      </div>
    `;

    modalBody.innerHTML = `
      <div class="verify-layout ${photoPreviewUrl ? 'has-pinned-photo' : ''}">
        ${photoPreviewUrl
          ? `<div class="pinned-photo-pane">
              <div class="pinned-photo-head">
                <strong>📷 Feuille épinglée</strong>
                ${lastPhotoFile ? '<button class="btn-xs" id="ver-local-ocr" title="Lancer la reconnaissance de texte locale sans clé API">🔍 Lecture OCR locale (sans clé)</button>' : '<small>Lisez votre plan ici</small>'}
              </div>
              <img src="${photoPreviewUrl}" alt="Feuille du jour" class="pinned-photo-img" />
            </div>`
          : ''}
        <div class="verify-main-pane">
          <div class="verify-header">
            <strong>Vérification avant chargement (45m Voie lactée · 30m Chaos)</strong>
            <small>Ajustez un prénom, un dîner, un volant ou un groupe ★ avant d’injecter.</small>
          </div>
          ${notice ? `<div class="import-notice">${esc(notice)}</div>` : ''}
          <div class="atelier-tabs">
            <button class="tab-btn ${verifyTab === 'staff' ? 'is-active' : ''}" data-vtab="staff">Postes &amp; Dîners (${draft.staff.length})</button>
            <button class="tab-btn ${verifyTab === 'vl' ? 'is-active' : ''}" data-vtab="vl">Voie lactée (${draft.shows.voie_lactee.length})</button>
            <button class="tab-btn ${verifyTab === 'chaos' ? 'is-active' : ''}" data-vtab="chaos">Chaos (${draft.shows.chaos.length})</button>
          </div>
          <div class="verify-body">
            ${verifyTab === 'staff' ? staffTable : verifyTab === 'vl' ? renderShowsVerify('voie_lactee') : renderShowsVerify('chaos')}
          </div>
          <div class="import-actions-row end">
            <button class="btn-secondary" id="ver-back">← Retour</button>
            <button class="btn-primary" id="ver-commit">✓ Charger cette journée</button>
          </div>
        </div>
      </div>
    `;

    modalBody.querySelector('#ver-local-ocr')?.addEventListener('click', () => {
      if (lastPhotoFile) runLocalOcrOnPhoto(lastPhotoFile);
    });

    modalBody.querySelectorAll('[data-vtab]').forEach((b) => {
      b.addEventListener('click', () => {
        verifyTab = b.getAttribute('data-vtab');
        render();
      });
    });

    modalBody.querySelector('#ver-add-row')?.addEventListener('click', () => {
      draft.staff.push({
        id: 'imp_' + Date.now(),
        name: '',
        orbitId: 'info',
        shift: 'day',
        astre: DEFAULT_ASTRE_POOL[draft.staff.length % DEFAULT_ASTRE_POOL.length],
        lunchStart: 750,
        lunchEnd: 795,
        coveredBy: null,
        active: true,
        leftAtMin: null
      });
      render();
    });

    modalBody.querySelector('#ver-date')?.addEventListener('change', (e) => (draft.dateLabel = e.target.value));
    modalBody.querySelector('#ver-eve')?.addEventListener('change', (e) => {
      draft.hasEvening = e.target.checked;
      draft.endMin = draft.hasEvening ? 1305 : 1035;
    });

    modalBody.querySelectorAll('[data-v-name]').forEach((el) => {
      el.addEventListener('change', (e) => {
        const idx = Number(el.getAttribute('data-v-name'));
        draft.staff[idx].name = e.target.value.trim().toUpperCase();
        if (draft.staff[idx].orbitId === 'volants') render();
      });
    });
    modalBody.querySelectorAll('[data-v-del]').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = Number(el.getAttribute('data-v-del'));
        const removedId = draft.staff[idx]?.id;
        draft.staff.splice(idx, 1);
        draft.staff.forEach((p) => {
          if (p.coveredBy === removedId) p.coveredBy = null;
        });
        render();
      });
    });
    modalBody.querySelectorAll('[data-v-orb]').forEach((el) => {
      el.addEventListener('change', (e) => {
        draft.staff[Number(el.getAttribute('data-v-orb'))].orbitId = e.target.value;
        render();
      });
    });
    modalBody.querySelectorAll('[data-v-shift]').forEach((el) => {
      el.addEventListener('change', (e) => (draft.staff[Number(el.getAttribute('data-v-shift'))].shift = e.target.value));
    });
    modalBody.querySelectorAll('[data-v-ls]').forEach((el) => {
      el.addEventListener('change', (e) => (draft.staff[Number(el.getAttribute('data-v-ls'))].lunchStart = parseTimeStr(e.target.value)));
    });
    modalBody.querySelectorAll('[data-v-le]').forEach((el) => {
      el.addEventListener('change', (e) => (draft.staff[Number(el.getAttribute('data-v-le'))].lunchEnd = parseTimeStr(e.target.value)));
    });
    modalBody.querySelectorAll('[data-v-cov]').forEach((el) => {
      el.addEventListener('change', (e) => (draft.staff[Number(el.getAttribute('data-v-cov'))].coveredBy = e.target.value || null));
    });

    modalBody.querySelectorAll('[data-vs-time]').forEach((el) => {
      el.addEventListener('change', (e) => {
        const [k, i] = el.getAttribute('data-vs-time').split(':');
        const m = parseTimeStr(e.target.value);
        if (m != null) draft.shows[k][Number(i)].time = m;
      });
    });
    modalBody.querySelectorAll('[data-vs-title]').forEach((el) => {
      el.addEventListener('change', (e) => {
        const [k, i] = el.getAttribute('data-vs-title').split(':');
        draft.shows[k][Number(i)].title = e.target.value;
        draft.shows[k][Number(i)].duration = resolveOrbitaDuration(e.target.value, k);
        render();
      });
    });
    modalBody.querySelectorAll('[data-vs-dur]').forEach((el) => {
      el.addEventListener('change', (e) => {
        const [k, i] = el.getAttribute('data-vs-dur').split(':');
        draft.shows[k][Number(i)].duration = Number(e.target.value);
      });
    });
    modalBody.querySelectorAll('[data-vs-lang]').forEach((el) => {
      el.addEventListener('change', (e) => {
        const [k, i] = el.getAttribute('data-vs-lang').split(':');
        draft.shows[k][Number(i)].lang = e.target.value;
      });
    });
    modalBody.querySelectorAll('[data-vs-gr]').forEach((el) => {
      el.addEventListener('change', (e) => {
        const [k, i] = el.getAttribute('data-vs-gr').split(':');
        draft.shows[k][Number(i)].groupSize = Math.max(0, Number(e.target.value || 0));
      });
    });

    modalBody.querySelector('#ver-back')?.addEventListener('click', () => {
      step = 'source';
      render();
    });

    modalBody.querySelector('#ver-commit')?.addEventListener('click', () => {
      draft.staff = draft.staff.filter((p) => p.name && p.name.trim().length > 0);
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
        photoPreviewUrl = null;
      }
      onLoadImportedDay(draft);
      onClose();
    });
  }

  render();
}
