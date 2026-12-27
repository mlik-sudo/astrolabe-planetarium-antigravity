// ============================================================================
// PLANÉTARIUM DE MONTRÉAL — 3-COLUMN SHEET PREPROCESSOR & STRUCTURAL OCR PARSER
// Works 100% locally in iPhone Safari / Chrome (ZERO API key required!):
//   1. Integral-image local illumination normalization (erases phone/hand shadows
//      while preserving smooth anti-aliased grayscale for Tesseract 5 LSTM).
//   2. Automatic white-paper detection + 3-banner ("VOIE LACTÉE", "CHAOS",
//      "DÎNERS") column boundary detection (handles desk margins & slight tilt).
//   3. Clean per-column 2x-3x upscaled crops -> Tesseract.js French LSTM.
//   4. Domain-aware 3-column parser with repertoire fuzzy matching, in-sheet
//      Levenshtein majority-vote name clustering, AM/PM/double-shift detection,
//      lunch extraction, per-show inside assignment, and volant coverage linking.
// ============================================================================

import { resolveOrbitaDuration } from './scheduleData.js?v=15.3';

const SHOW_CATALOG = {
  voie_lactee: [
    { match: /from\s+earth|earth\s+to\s+the\s+stars|far?th\s+to\s+the/i, title: 'From Earth to the Stars', lang: 'EN', dur: 45 },
    { match: /terre\s+aux|aux\s+[eé]toiles|de\s+la\s+t[ef]r/i, title: 'De la Terre aux étoiles', lang: 'FR', dur: 45 }
  ],
  chaos: [
    { match: /hazelnut|haipl|haz[ea]l/i, title: 'Hazelnuts', lang: 'EN', dur: 30 },
    { match: /noisett|nowvett|no[il]set/i, title: 'Noisettes', lang: 'FR', dur: 30 },
    { match: /great\s+solar|solar\s+system|adventure/i, title: 'The Great Solar System Adventure', lang: 'EN', dur: 30 },
    { match: /grande\s+aventure|syst[eè]me\s+solaire|aventure\s+du/i, title: 'La Grande aventure du système solaire', lang: 'FR', dur: 30 },
    { match: /polaris|relais/i, title: 'Polaris', lang: null, dur: 30 },
    { match: /encounters|milky\s+way|miley\s+way/i, title: 'Encounters in the Milky Way', lang: 'EN', dur: 30 },
    { match: /rencontres|dans\s+la\s+vo[il]|lact[eé]e/i, title: 'Rencontres dans la Voie lactée', lang: 'FR', dur: 30 },
    { match: /fronti[eè]res|l['’]?infini/i, title: 'Les Frontières de l’infini', lang: 'FR', dur: 30 }
  ]
};

const NON_NAME_WORDS = new Set([
  'de', 'la', 'le', 'les', 'du', 'des', 'aux', 'en', 'fr', 'et', 'ou', 'un', 'une',
  'terre', 'etoiles', 'from', 'earth', 'stars', 'to', 'the', 'voie', 'lactee', 'chaos',
  'diners', 'diner', 'multiservices', 'theatres', 'theatre', 'am', 'pm', 'volants', 'volant',
  'information', 'info', 'expo', 'contact', 'accueil', 'boutique', 'legende', 'groupe',
  'nombre', 'personnes', 'min', 'important', 'respecter', 'horaires', 'partir', 'spectacles',
  'heure', 'svp', 'bonne', 'journee', 'hazelnuts', 'noisettes', 'grande', 'aventure',
  'systeme', 'solaire', 'great', 'solar', 'system', 'adventure', 'polaris', 'rencontres',
  'encounters', 'milky', 'way', 'frontieres', 'infini', 'dans', 'sur', 'avec', 'sans',
  'samedi', 'dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi',
  'janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout',
  'septembre', 'octobre', 'novembre', 'decembre', 'relais'
]);

function stripAccents(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function normKey(s) {
  return stripAccents(s).toLowerCase().replace(/[^a-z]/g, '');
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  const prev = new Array(n + 1);
  const curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }
  return prev[n];
}

function titleCaseName(s) {
  const clean = String(s || '').trim();
  if (!clean) return '';
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
}

// ============================================================================
// 1. NATIVE FULL-RESOLUTION CANVAS 2D PREPROCESSING & 3-COLUMN SPLITTING
// - Detects paper & 3 black banners on a fast 900px proxy (~35ms)
// - Crops Date / Voie lactée / Chaos / Dîners DIRECTLY from full-res 12MP iPhone
//   photo (3x sharper 7pt names & lunches than downsizing the whole sheet!)
// - Erases shadows (integral-image local illumination) + thin table border lines
// ============================================================================
function normalizeAndCleanStrip(canvas, eraseTableLines = false, inkBoost = false) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const imgData = ctx.getImageData(0, 0, w, h);
  const rgba = imgData.data;
  const gray = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    gray[i] = (rgba[p] * 77 + rgba[p + 1] * 150 + rgba[p + 2] * 29) >> 8;
  }

  // O(1) per-pixel local background via integral image (erases shadows, keeps smooth anti-aliasing)
  const stride = w + 1;
  const integral = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let rowSum = 0;
    const yOff = y * w;
    const curOff = (y + 1) * stride;
    const prevOff = y * stride;
    for (let x = 0; x < w; x++) {
      rowSum += gray[yOff + x];
      integral[curOff + x + 1] = integral[prevOff + x + 1] + rowSum;
    }
  }

  const rad = Math.max(28, Math.round(w / 10));
  const norm = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - rad);
    const y1 = Math.min(h - 1, y + rad);
    const r0 = y0 * stride;
    const r1 = (y1 + 1) * stride;
    const dy = y1 - y0 + 1;
    const yOff = y * w;
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - rad);
      const x1 = Math.min(w - 1, x + rad);
      const sum = integral[r1 + x1 + 1] - integral[r0 + x1 + 1] - integral[r1 + x0] + integral[r0 + x0];
      const bg = Math.max(40, sum / (dy * (x1 - x0 + 1)));
      const ratio = (gray[yOff + x] / bg) * 238;
      if (inkBoost) {
        // Ink-boost for Col 3 Dîners: turns faint thin grey 7pt lunch digits (ratio ~205) into crisp dark ink!
        const t = Math.max(0, Math.min(1, (ratio - 136) / 88));
        norm[yOff + x] = Math.round(Math.pow(t, 1.48) * 255);
      } else {
        const val = Math.round(((ratio - 102) * 255) / 132);
        norm[yOff + x] = val < 0 ? 0 : val > 255 ? 255 : val;
      }
    }
  }

  // Erase thin horizontal & vertical black table grid borders so letters never fuse with "|" or "_"
  if (eraseTableLines) {
    const minHRun = Math.round(w * 0.44);
    for (let y = 0; y < h; y++) {
      const yOff = y * w;
      let runStart = -1;
      for (let x = 0; x <= w; x++) {
        const dark = x < w && norm[yOff + x] < 175;
        if (dark && runStart < 0) runStart = x;
        else if (!dark && runStart >= 0) {
          if (x - runStart >= minHRun) {
            for (let xx = runStart; xx < x; xx++) norm[yOff + xx] = 255;
          }
          runStart = -1;
        }
      }
    }
    const minVRun = Math.max(42, Math.round(h * 0.055));
    for (let x = 0; x < w; x++) {
      let runStart = -1;
      for (let y = 0; y <= h; y++) {
        const dark = y < h && norm[y * w + x] < 180;
        if (dark && runStart < 0) runStart = y;
        else if (!dark && runStart >= 0) {
          if (y - runStart >= minVRun) {
            for (let yy = runStart; yy < y; yy++) {
              const row = yy * w;
              norm[row + x] = 255;
              if (x > 0 && norm[row + x - 1] > 110) norm[row + x - 1] = 255;
              if (x + 1 < w && norm[row + x + 1] > 110) norm[row + x + 1] = 255;
            }
          }
          runStart = -1;
        }
      }
    }
  }

  for (let i = 0, p = 0; i < norm.length; i++, p += 4) {
    const v = norm[i];
    rgba[p] = v;
    rgba[p + 1] = v;
    rgba[p + 2] = v;
    rgba[p + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

export async function preprocessAndSplitSheet(file) {
  let bmp = null;
  let imgEl = null;
  let srcW = 0;
  let srcH = 0;

  try {
    bmp = await createImageBitmap(file);
    srcW = bmp.width;
    srcH = bmp.height;
  } catch {
    imgEl = await new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const im = new Image();
      im.onload = () => {
        URL.revokeObjectURL(url);
        resolve(im);
      };
      im.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Image illisible'));
      };
      im.src = url;
    });
    srcW = imgEl.naturalWidth || imgEl.width;
    srcH = imgEl.naturalHeight || imgEl.height;
  }

  const srcObj = bmp || imgEl;

  // Step 1: Fast 900px proxy ONLY for finding paper box & the 3 black header banners
  const proxyScale = Math.min(1, 900 / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * proxyScale));
  const h = Math.max(1, Math.round(srcH * proxyScale));

  const proxyCanvas = document.createElement('canvas');
  proxyCanvas.width = w;
  proxyCanvas.height = h;
  const pctx = proxyCanvas.getContext('2d', { willReadFrequently: true });
  pctx.drawImage(srcObj, 0, 0, w, h);

  const imgData = pctx.getImageData(0, 0, w, h);
  const rgba = imgData.data;
  const gray = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    gray[i] = (rgba[p] * 77 + rgba[p + 1] * 150 + rgba[p + 2] * 29) >> 8;
  }

  // Fast local normalization on proxy to find black banners cleanly even under shadows
  const stride = w + 1;
  const integral = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let rowSum = 0;
    const yOff = y * w;
    const curOff = (y + 1) * stride;
    const prevOff = y * stride;
    for (let x = 0; x < w; x++) {
      rowSum += gray[yOff + x];
      integral[curOff + x + 1] = integral[prevOff + x + 1] + rowSum;
    }
  }
  const rad = Math.max(24, Math.round(Math.min(w, h) / 14));
  const norm = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - rad);
    const y1 = Math.min(h - 1, y + rad);
    const r0 = y0 * stride;
    const r1 = (y1 + 1) * stride;
    const dy = y1 - y0 + 1;
    const yOff = y * w;
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - rad);
      const x1 = Math.min(w - 1, x + rad);
      const sum = integral[r1 + x1 + 1] - integral[r0 + x1 + 1] - integral[r1 + x0] + integral[r0 + x0];
      const bg = Math.max(40, sum / (dy * (x1 - x0 + 1)));
      const ratio = (gray[yOff + x] / bg) * 238;
      const val = Math.round(((ratio - 98) * 255) / 136);
      norm[yOff + x] = val < 0 ? 0 : val > 255 ? 255 : val;
    }
  }

  // Detect bright white paper sheet bounding box
  const rowB = new Int32Array(h);
  const colB = new Int32Array(w);
  for (let y = 0; y < h; y++) {
    const yOff = y * w;
    let cnt = 0;
    for (let x = 0; x < w; x++) {
      if (gray[yOff + x] > 105) {
        cnt++;
        colB[x]++;
      }
    }
    rowB[y] = cnt;
  }
  let maxRB = 1;
  let maxCB = 1;
  for (let y = 0; y < h; y++) if (rowB[y] > maxRB) maxRB = rowB[y];
  for (let x = 0; x < w; x++) if (colB[x] > maxCB) maxCB = colB[x];

  let topY = 0;
  let botY = h - 1;
  let leftX = 0;
  let rightX = w - 1;
  for (let y = 0; y < h; y++) { if (rowB[y] > maxRB * 0.45) { topY = y; break; } }
  for (let y = h - 1; y >= 0; y--) { if (rowB[y] > maxRB * 0.45) { botY = y; break; } }
  for (let x = 0; x < w; x++) { if (colB[x] > maxCB * 0.45) { leftX = x; break; } }
  for (let x = w - 1; x >= 0; x--) { if (colB[x] > maxCB * 0.45) { rightX = x; break; } }

  const pw = Math.max(100, rightX - leftX);
  const ph = Math.max(100, botY - topY);

  // Detect the 3 black header banners ("VOIE LACTÉE", "CHAOS", "DÎNERS")
  let bannerTop = topY + Math.round(ph * 0.08);
  let bannerBot = bannerTop + Math.round(ph * 0.03);
  const scanX0 = leftX + Math.round(pw * 0.08);
  const scanX1 = rightX - Math.round(pw * 0.08);
  const scanW = Math.max(1, scanX1 - scanX0);

  for (let y = topY + Math.round(ph * 0.03); y < topY + Math.round(ph * 0.25); y++) {
    let dark = 0;
    const yOff = y * w;
    for (let x = scanX0; x < scanX1; x++) if (norm[yOff + x] < 95) dark++;
    if (dark / scanW > 0.40) {
      bannerTop = y;
      let y2 = y;
      while (y2 < topY + Math.round(ph * 0.29)) {
        let d2 = 0;
        const off2 = y2 * w;
        for (let x = scanX0; x < scanX1; x++) if (norm[off2 + x] < 95) d2++;
        if (d2 / scanW < 0.26) break;
        y2++;
      }
      bannerBot = Math.max(bannerTop + 4, y2);
      break;
    }
  }

  const bandH = Math.max(1, bannerBot - bannerTop + 1);
  const runs = [];
  let inRun = false;
  let rStart = 0;
  for (let dx = 0; dx < pw; dx++) {
    let dCnt = 0;
    const x = leftX + dx;
    for (let y = bannerTop; y <= bannerBot; y++) if (norm[y * w + x] < 115) dCnt++;
    const isDark = dCnt / bandH >= 0.36;
    if (isDark && !inRun) {
      inRun = true;
      rStart = dx;
    } else if (!isDark && inRun) {
      if (dx - rStart >= pw * 0.14) runs.push([leftX + rStart, leftX + dx]);
      inRun = false;
    }
  }
  if (inRun && pw - rStart >= pw * 0.14) runs.push([leftX + rStart, rightX]);

  let c1;
  let c2;
  let c3;
  if (runs.length >= 3) {
    [c1, c2, c3] = [runs[0], runs[1], runs[2]];
  } else if (runs.length === 2) {
    const [r0, r1] = runs;
    const avgW = Math.round(((r0[1] - r0[0]) + (r1[1] - r1[0])) / 2);
    const gap = Math.max(4, r1[0] - r0[1]);
    if (r0[0] - leftX > avgW * 0.9) {
      c1 = [Math.max(leftX, r0[0] - gap - avgW), r0[0] - gap];
      c2 = r0;
      c3 = r1;
    } else {
      c1 = r0;
      c2 = r1;
      c3 = [r1[1] + gap, Math.min(rightX, r1[1] + gap + avgW)];
    }
  } else {
    c1 = [leftX + Math.round(pw * 0.07), leftX + Math.round(pw * 0.37)];
    c2 = [leftX + Math.round(pw * 0.38), leftX + Math.round(pw * 0.64)];
    c3 = [leftX + Math.round(pw * 0.65), leftX + Math.round(pw * 0.94)];
  }

  // Step 2: Crop DIRECTLY from FULL-RESOLUTION original iPhone photo using exact proxy->src mapping!
  const invX = srcW / w;
  const invY = srcH / h;
  const makeFullResCrop = (px0, py0, px1, py1, targetW = 900, eraseLines = false, inkBoost = false) => {
    const sx0 = Math.max(0, Math.round(px0 * invX));
    const sy0 = Math.max(0, Math.round(py0 * invY));
    const sx1 = Math.min(srcW, Math.round(px1 * invX));
    const sy1 = Math.min(srcH, Math.round(py1 * invY));
    const sw = Math.max(10, sx1 - sx0);
    const sh = Math.max(10, sy1 - sy0);
    // Keep native optical resolution when already >= targetW (up to 1100px wide), upscale gently if smaller
    const outW = Math.round(Math.min(1150, Math.max(targetW, sw)));
    const outH = Math.max(10, Math.round((sh * outW) / sw));
    const c = document.createElement('canvas');
    c.width = outW;
    c.height = outH;
    const cctx = c.getContext('2d');
    cctx.imageSmoothingEnabled = true;
    cctx.imageSmoothingQuality = 'high';
    cctx.drawImage(srcObj, sx0, sy0, sw, sh, 0, 0, outW, outH);
    return normalizeAndCleanStrip(c, eraseLines, inkBoost);
  };

  const tableW = Math.max(100, c3[1] - c1[0]);
  const tableY0 = bannerBot + 2;
  const estTableH = Math.round(tableW * 1.44);
  const outerPad = Math.round(tableW * 0.036);

  const crops = {
    dateCanvas: makeFullResCrop(c1[0], Math.max(0, bannerTop - tableW * 0.12), c3[1], bannerTop + 2, 920, false, false),
    col1Canvas: makeFullResCrop(c1[0] - outerPad, tableY0, c1[1] + 5, Math.min(botY, tableY0 + estTableH * 0.82), 860, true, false),
    col2Canvas: makeFullResCrop(c2[0] - 5, tableY0, c2[1] + 5, Math.min(botY, tableY0 + estTableH), 860, true, false),
    col3Canvas: makeFullResCrop(c3[0] - 5, tableY0, c3[1] + outerPad, botY, 1020, true, true)
  };

  bmp?.close?.();
  return crops;
}

// ============================================================================
// 2. DOMAIN PARSERS (DATE, SHOW COLUMNS, DINERS/POSTS, FUZZY NAME CLUSTERING)
// ============================================================================

function parseTimeToken(str) {
  const s = String(str || '').replace(/[oO]/g, '0');
  // Match 9H30, 10H15, 14:00, #H30 (9H30 OCR quirk), 10H15, etc.
  const m = s.match(/(?:^|\D)(\d{1,2})\s*[hH:]\s*(\d{2})(?:\D|$)/);
  if (m) {
    let hh = Number(m[1]);
    const mm = Number(m[2]);
    if (hh >= 8 && hh <= 22 && mm >= 0 && mm <= 59) return hh * 60 + mm;
  }
  return null;
}

function parseLunchRange(line) {
  const cleaned = String(line || '')
    .replace(/[oO]/g, '0')
    .replace(/[lI](?=\d)/g, '1')
    .replace(/(\d{2})[:.,; ]?(\d{2})\s*[-–—~]\s*(\d{2})[:.,; ]?(\d{2})/, '$1:$2-$3:$4');

  const validateAndRepair = (h1, m1, h2, m2) => {
    // Common single-digit OCR misreads on small 7pt lunch tables
    if (h1 === 17 && h2 === 13) h1 = 12;
    if (h1 === 13 && h2 === 12 && m2 === 45) h2 = 13;
    if (h1 === 14 && h2 === 18) h2 = 15;
    if (h1 === 15 && h2 === 14) h1 = 13;
    if (h1 === 12 && h2 === 17 && m2 === 45) h2 = 12;
    if (h1 >= 10 && h1 <= 19 && h2 >= 10 && h2 <= 20 && m1 <= 59 && m2 <= 59) {
      const start = h1 * 60 + m1;
      const end = h2 * 60 + m2;
      if (end > start && end - start >= 30 && end - start <= 90) return { start, end };
    }
    return null;
  };

  const m = cleaned.match(/(\d{1,2})\s*[:.hH]\s*(\d{2})\s*[-–—~]?\s*(\d{1,2})\s*[:.hH]\s*(\d{2})/);
  if (m) {
    const r = validateAndRepair(Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4]));
    if (r) return r;
  }
  const m8 = cleaned.match(/(1\d)([0-5]\d)\s*[-–—]?\s*(1\d)([0-5]\d)/);
  if (m8) {
    const r = validateAndRepair(Number(m8[1]), Number(m8[2]), Number(m8[3]), Number(m8[4]));
    if (r) return r;
  }
  return null;
}

function extractCandidateName(line) {
  let clean = String(line || '')
    .replace(/\((?:AM|PM|FR|EN|\d+)\)/gi, ' ')
    .replace(/\d{1,2}\s*[:.hH]?\s*\d{2}/g, ' ')
    .replace(/\b\d+\s*min\b/gi, ' ')
    .replace(/[|_—–\-=•*+~"'`{}\[\]()<>\\/:;.,?!0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return null;
  const words = clean.split(' ').filter((w) => w.length >= 3 && !NON_NAME_WORDS.has(normKey(w)));
  if (!words.length) return null;
  const best = words[0];
  if (!/^[A-Za-zÀ-ÿ]{3,16}$/.test(best)) return null;
  // Reject all-caps noise or words with 4+ identical/consonant-only garbage
  if (best === best.toUpperCase() && best.length > 4) return null;
  if (!/[aeiouyàâäéèêëïîôöùûü]/i.test(best)) return null;
  if (/(.)\1\1/.test(best)) return null;
  return titleCaseName(best);
}

function matchShowTitle(textBlock, theater) {
  const catalog = SHOW_CATALOG[theater] || [];
  const hasEN = /\(EN\)|\[EN\]|\{EN\}|FROM\s+EARTH|HAZELNUT|GREAT\s+SOLAR|ENCOUNTERS|MILKY/i.test(textBlock);
  const hasFR = /\(FR\)|\[FR\]|\{FR\}|TERRE\s+AUX|NOISETT|GRANDE\s+AVENTURE|RENCONTRES|FRONTI/i.test(textBlock);

  for (const item of catalog) {
    if (item.match.test(textBlock)) {
      const lang = item.lang || (hasEN && !hasFR ? 'EN' : 'FR');
      return {
        title: item.title,
        lang,
        duration: resolveOrbitaDuration(item.title, theater)
      };
    }
  }
  return null;
}

function parseShowColumn(rawText, theater) {
  const lines = String(rawText || '')
    .split(/[\r\n]+/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 2);

  // Split into show blocks triggered whenever a time token OR a recognizable show title starts a new block
  const blocks = [];
  let cur = null;

  for (const line of lines) {
    // Stop Column 1 when reaching the black footer box ("IMPORTANT DE RESPECTER...")
    if (theater === 'voie_lactee' && /important|respecter|bonne\s+journ/i.test(line)) break;
    const t = parseTimeToken(line);
    const titleHit = matchShowTitle(line, theater);

    // Common OCR quirk on first row: 9H30 read as #H30 or +H30 or 2430
    const firstRow930 =
      blocks.length === 0 &&
      (!cur || cur.time == null) &&
      /[#+*92]\s*[hH4]\s*[23][0oO]/.test(line);

    if (t != null || firstRow930) {
      const effTime = t != null ? t : 570; // 09:30
      if (cur && cur.time == null && cur.lines.length <= 2) {
        // Title appeared on the line right above the time token (very common in 2-row merged cells!)
        cur.time = effTime;
        cur.lines.push(line);
      } else {
        if (cur) blocks.push(cur);
        cur = { time: effTime, lines: [line] };
      }
    } else if (titleHit && cur && cur.time != null && cur.lines.length >= 2) {
      // New show title started before its time line (merged left cell)
      blocks.push(cur);
      cur = { time: null, lines: [line] };
    } else {
      if (!cur) cur = { time: null, lines: [] };
      cur.lines.push(line);
    }
  }
  if (cur) blocks.push(cur);

  // Repair sequential times when a single row's time was garbled (VL cadence = 60m, Chaos cadence = 45m)
  const cadence = theater === 'voie_lactee' ? 60 : 45;
  for (let i = 0; i < blocks.length; i++) {
    const prev = blocks[i - 1];
    const next = blocks[i + 1];
    if (blocks[i].time != null) {
      // Snap stray 1-digit minute OCR typos (e.g. 10:18 -> 10:15) to nearest 5-min boundary
      blocks[i].time = Math.round(blocks[i].time / 5) * 5;
      // Repair dropped leading "1" or "2" in evening rows (e.g. 18H30 -> 8H30, 19H30 -> 9H30)
      if (prev?.time != null && prev.time >= 960 && blocks[i].time < 660) {
        blocks[i].time += 600;
      }
    }
    if (blocks[i].time == null) {
      if (prev?.time != null) blocks[i].time = prev.time + cadence;
      else if (next?.time != null) blocks[i].time = next.time - cadence;
    } else if (prev?.time != null && blocks[i].time <= prev.time) {
      if (next?.time != null && next.time - prev.time === cadence * 2) {
        blocks[i].time = prev.time + cadence;
      } else if (Math.abs(blocks[i].time + 120 - (prev.time + cadence)) <= 5) {
        blocks[i].time = prev.time + cadence;
      } else {
        blocks[i].time = prev.time + cadence;
      }
    }
  }

  const shows = [];
  for (const blk of blocks) {
    if (blk.time == null || blk.time < 510 || blk.time > 1320) continue;
    const joined = blk.lines.join(' ');
    const matched = matchShowTitle(joined, theater);
    const title = matched
      ? matched.title
      : theater === 'voie_lactee'
        ? 'De la Terre aux étoiles'
        : 'Spectacle Chaos';
    const lang = matched ? matched.lang : /\(EN\)/i.test(joined) ? 'EN' : 'FR';
    const grMatch = joined.match(/\((\d{1,3})\)/);
    const groupSize = grMatch ? Number(grMatch[1]) : 0;

    // Look from the bottom line upward for the assigned person's name
    let assignedName = null;
    for (let k = blk.lines.length - 1; k >= 0; k--) {
      const cand = extractCandidateName(blk.lines[k]);
      if (cand) {
        assignedName = cand;
        break;
      }
    }

    shows.push({
      time: blk.time,
      title,
      lang,
      groupSize,
      duration: matched ? matched.duration : resolveOrbitaDuration(title, theater),
      assignedName
    });
  }

  // Deduplicate by time
  const byTime = new Map();
  shows.forEach((s) => {
    if (!byTime.has(s.time) || (!byTime.get(s.time).assignedName && s.assignedName)) {
      byTime.set(s.time, s);
    }
  });
  return Array.from(byTime.values()).sort((a, b) => a.time - b.time);
}

function detectSectionHeader(line) {
  const k = normKey(line);
  if (!k || k.length < 4) return null;
  if (/multiservice|mservice|envic/.test(k) && k.length <= 18) return 'multiservices';
  if (/theatr.*am|t[ek]i.*am/.test(k) || (/am$/.test(k) && /theat|teat|thek/.test(k))) return 'theatres_am';
  if (/theatr.*pm|t[ek]i.*pm/.test(k) || (/pm$/.test(k) && /theat|teat|thek/.test(k))) return 'theatres_pm';
  if (/volant/.test(k)) return 'volants';
  if (/informat|infosmat/.test(k)) return 'info';
  if (/exp[o0c]|c[o0]ntact/.test(k)) return 'expo';
  if (/accueil/.test(k)) return 'accueil';
  if (/boutiqu/.test(k)) return 'boutique';
  if (/legende|groupe/.test(k)) return 'STOP';
  return null;
}

// Reconstruct geometric horizontal rows from Tesseract word bounding boxes so
// left sub-column (Name) and middle sub-column (14:30-15:30) NEVER separate across lines!
function buildGeometricRowsFromWords(words, colW, colH) {
  if (!Array.isArray(words) || !words.length) return null;
  const items = words
    .filter((wd) => wd && wd.text && wd.text.trim() && wd.bbox)
    .map((wd) => ({
      text: wd.text.trim(),
      x0: wd.bbox.x0,
      x1: wd.bbox.x1,
      yc: (wd.bbox.y0 + wd.bbox.y1) / 2,
      h: Math.max(4, wd.bbox.y1 - wd.bbox.y0)
    }))
    .sort((a, b) => a.yc - b.yc || a.x0 - b.x0);

  const yTol = Math.max(10, colH * 0.011);
  const rows = [];
  for (const it of items) {
    const last = rows[rows.length - 1];
    if (last && Math.abs(it.yc - last.yc) <= yTol) {
      last.words.push(it);
      last.yc = (last.yc * (last.words.length - 1) + it.yc) / last.words.length;
    } else {
      rows.push({ yc: it.yc, words: [it] });
    }
  }
  return rows.map((r) => {
    r.words.sort((a, b) => a.x0 - b.x0);
    const fullLine = r.words.map((w) => w.text).join(' ');
    const leftText = r.words.filter((w) => ((w.x0 + w.x1) / 2) < colW * 0.48).map((w) => w.text).join(' ');
    const midText = r.words.filter((w) => ((w.x0 + w.x1) / 2) >= colW * 0.36 && ((w.x0 + w.x1) / 2) <= colW * 0.86).map((w) => w.text).join(' ');
    return { fullLine, leftText, midText };
  });
}

function parseDinersColumn(rawText, col3Words = null, colW = 1000, colH = 1400) {
  const geoRows = buildGeometricRowsFromWords(col3Words, colW, colH);
  const rowItems = geoRows
    ? geoRows
    : String(rawText || '')
        .split(/[\r\n]+/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((fullLine) => ({ fullLine, leftText: fullLine, midText: fullLine }));

  let section = null;
  const entries = [];

  for (const row of rowItems) {
    const line = row.fullLine;
    const sec = detectSectionHeader(line);
    if (sec === 'STOP') break;
    if (sec) {
      section = sec;
      continue;
    }
    if (!section) continue;
    if (/^[xX*|\s\\\/._-]+$/.test(line)) continue;

    const name = extractCandidateName(row.leftText || line);
    const lunch = parseLunchRange(row.midText || line) || parseLunchRange(line);
    if (!name && !lunch) continue;

    const shiftHint = /\(\s*PM\s*\)/i.test(line)
      ? 'evening'
      : /\(\s*AM\s*\)/i.test(line)
        ? 'day'
        : section === 'theatres_pm'
          ? 'evening'
          : 'day';

    if (name) {
      entries.push({
        name,
        section,
        shiftHint,
        lunchStart: lunch ? lunch.start : null,
        lunchEnd: lunch ? lunch.end : null
      });
    } else if (lunch && entries.length && entries[entries.length - 1].section === section && entries[entries.length - 1].lunchStart == null) {
      entries[entries.length - 1].lunchStart = lunch.start;
      entries[entries.length - 1].lunchEnd = lunch.end;
    }
  }
  return entries;
}

function consonantSkeleton(k) {
  return k.replace(/[aeiou]/g, '');
}

// In-sheet majority-vote fuzzy name clustering (snaps OCR typos like "Forida" -> "Farida", "Sefve" -> "Safiye")
function buildNameResolver(allRawNames) {
  const freq = new Map();
  allRawNames.forEach((raw) => {
    const clean = titleCaseName(raw);
    if (!clean || clean.length < 3) return;
    freq.set(clean, (freq.get(clean) || 0) + 1);
  });

  const sorted = Array.from(freq.entries()).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length);
  const clusters = [];

  for (const [name, count] of sorted) {
    const k = normKey(name);
    const sk = consonantSkeleton(k);
    let matchedCluster = null;
    for (const cl of clusters) {
      const ck = cl.key;
      const dist = levenshtein(k, ck);
      const maxDist = Math.min(k.length, ck.length) >= 5 ? 2 : 1;
      const skelMatch =
        k[0] === ck[0] &&
        sk.length >= 3 &&
        cl.skel.length >= 3 &&
        Math.abs(k.length - ck.length) <= 2 &&
        levenshtein(sk, cl.skel) <= 1 &&
        dist <= 3;
      if (dist <= maxDist || skelMatch) {
        matchedCluster = cl;
        break;
      }
    }
    if (matchedCluster) {
      matchedCluster.members.push({ name, count });
      matchedCluster.total += count;
    } else {
      clusters.push({ key: k, skel: sk, canonical: name, total: count, members: [{ name, count }] });
    }
  }

  const map = new Map();
  clusters.forEach((cl) => {
    cl.members.forEach((m) => map.set(normKey(m.name), cl.canonical));
  });

  return (raw) => {
    if (!raw) return null;
    const k = normKey(raw);
    return map.get(k) || titleCaseName(raw);
  };
}

function parseDateLabel(rawDateText) {
  const clean = String(rawDateText || '')
    .toUpperCase()
    .replace(/\s+/g, ' ');
  const m = clean.match(
    /(LUNDI|MARDI|MERCREDI|JEUDI|VENDREDI|SAMEDI|DIMANCHE)\s+(\d{1,2})\s+(JANVIER|F[EÉ]VRIER|MARS|AVRIL|MAI|JUIN|JUILLET|AO[UÛ]T|SEPTEMBRE|OCTOBRE|NOVEMBRE|D[EÉ]CEMBRE)(?:\s+(20\d{2}))?/
  );
  if (m) {
    const dayShort = m[1].slice(0, 3) + '.';
    const monthShort = m[3].slice(0, 3) + (m[3].length > 4 ? '.' : '');
    const yr = m[4] || String(new Date().getFullYear());
    return `${dayShort} ${m[2]} ${monthShort} ${yr}`;
  }
  return 'FEUILLE DU JOUR';
}

export function parsePlanetariumOcr({ dateText = '', col1Text = '', col2Text = '', col3Text = '', col3Words = null, col3Width = 1000, col3Height = 1400 }) {
  const vlShows = parseShowColumn(col1Text, 'voie_lactee');
  const chShows = parseShowColumn(col2Text, 'chaos');
  const dinerEntries = parseDinersColumn(col3Text, col3Words, col3Width, col3Height);

  // Build fuzzy name resolver across ALL 3 columns so frequent occurrences fix typos!
  const allNames = [
    ...vlShows.map((s) => s.assignedName).filter(Boolean),
    ...chShows.map((s) => s.assignedName).filter(Boolean),
    ...dinerEntries.map((e) => e.name).filter(Boolean)
  ];
  const resolveName = buildNameResolver(allNames);

  vlShows.forEach((s) => { if (s.assignedName) s.assignedName = resolveName(s.assignedName); });
  chShows.forEach((s) => { if (s.assignedName) s.assignedName = resolveName(s.assignedName); });
  dinerEntries.forEach((e) => { e.name = resolveName(e.name); });

  const hasEvening =
    vlShows.some((s) => s.time >= 1020) ||
    chShows.some((s) => s.time >= 1020) ||
    dinerEntries.some((e) => e.section === 'theatres_pm' || e.shiftHint === 'evening');

  // Count how many AM/PM shows each person ran in VL vs Chaos
  const theaterCounts = new Map();
  const bump = (name, bucket) => {
    if (!name) return;
    if (!theaterCounts.has(name)) theaterCounts.set(name, { vlAM: 0, vlPM: 0, chAM: 0, chPM: 0 });
    theaterCounts.get(name)[bucket]++;
  };
  vlShows.forEach((s) => bump(s.assignedName, s.time >= 1020 ? 'vlPM' : 'vlAM'));
  chShows.forEach((s) => bump(s.assignedName, s.time >= 1020 ? 'chPM' : 'chAM'));

  // Build unified staff list merging Dîners entries + confirmed multi-occurrence theatre staff
  const staffByName = new Map();
  const ensureStaff = (name, defaults) => {
    if (!name) return null;
    if (!staffByName.has(name)) {
      staffByName.set(name, {
        name,
        orbitId: defaults.orbitId || 'info',
        shift: defaults.shift || 'day',
        lunchStart: defaults.lunchStart ?? null,
        lunchEnd: defaults.lunchEnd ?? null,
        coveredByName: null
      });
    }
    return staffByName.get(name);
  };

  const sectionToOrbit = (entry) => {
    const tc = theaterCounts.get(entry.name) || { vlAM: 0, vlPM: 0, chAM: 0, chPM: 0 };
    const totalTheatreAM = tc.vlAM + tc.chAM;
    if (entry.section === 'theatres_am') {
      return tc.vlAM >= tc.chAM && tc.vlAM > 0 ? 'vl_day' : 'chaos_day';
    }
    if (entry.section === 'theatres_pm') {
      return tc.vlPM > tc.chPM ? 'vl_eve' : 'chaos_eve';
    }
    // Cross-column self-healing: if OCR missed the "THÉÂTRES AM" subheader banner,
    // anyone appearing >= 2 times in AM shows belongs in vl_day / chaos_day (not multiservices)!
    if (entry.section === 'multiservices' && totalTheatreAM >= 2) {
      return tc.vlAM >= tc.chAM ? 'vl_day' : 'chaos_day';
    }
    return entry.section;
  };

  for (const e of dinerEntries) {
    const orbitId = sectionToOrbit(e);
    const existing = staffByName.get(e.name);
    if (!existing) {
      ensureStaff(e.name, {
        orbitId,
        shift: e.shiftHint,
        lunchStart: e.lunchStart,
        lunchEnd: e.lunchEnd
      });
    } else {
      if (existing.shift !== e.shiftHint) existing.shift = 'double';
      if (existing.lunchStart == null && e.lunchStart != null) {
        existing.lunchStart = e.lunchStart;
        existing.lunchEnd = e.lunchEnd;
      }
    }
  }

  // Add anyone seen >= 2 times in VL/Chaos show columns (filters out 1-off OCR noise words like "Tre", "Rer", "Gear")
  theaterCounts.forEach((tc, name) => {
    const total = tc.vlAM + tc.vlPM + tc.chAM + tc.chPM;
    if (staffByName.has(name)) {
      const st = staffByName.get(name);
      if ((tc.vlAM + tc.chAM > 0) && (tc.vlPM + tc.chPM > 0)) st.shift = 'double';
      return;
    }
    if (total < 2) return;
    const isAM = tc.vlAM + tc.chAM > 0;
    const isPM = tc.vlPM + tc.chPM > 0;
    let orbitId = 'chaos_day';
    if (tc.vlAM >= tc.chAM && tc.vlAM > 0) orbitId = 'vl_day';
    else if (tc.chAM > 0) orbitId = 'chaos_day';
    else if (tc.vlPM >= tc.chPM) orbitId = 'vl_eve';
    else orbitId = 'chaos_eve';
    ensureStaff(name, {
      orbitId,
      shift: isAM && isPM ? 'double' : isPM ? 'evening' : 'day'
    });
  });

  // Clean up any show.assignedName that isn't a recognized staff member (eliminates 1-off noise)
  const validStaffSet = new Set(staffByName.keys());
  [...vlShows, ...chShows].forEach((s) => {
    if (s.assignedName && !validStaffSet.has(s.assignedName)) {
      // Try one last fuzzy snap against validStaffSet (distance <= 2)
      const k = normKey(s.assignedName);
      let snap = null;
      let bestD = 3;
      for (const vn of validStaffSet) {
        const d = levenshtein(k, normKey(vn));
        if (d < bestD) { bestD = d; snap = vn; }
      }
      s.assignedName = snap;
    }
  });

  // Auto-detect Volant coverage: if a volant appears as assignedName on a show during a theatre staff member's lunch
  const staffArr = Array.from(staffByName.values());
  const volantNames = new Set(staffArr.filter((p) => p.orbitId === 'volants').map((p) => p.name));
  [...vlShows, ...chShows].forEach((show) => {
    if (!show.assignedName || !volantNames.has(show.assignedName)) return;
    const target = staffArr.find(
      (p) =>
        (p.orbitId === 'vl_day' || p.orbitId === 'chaos_day') &&
        p.lunchStart != null &&
        p.lunchEnd != null &&
        show.time >= p.lunchStart &&
        show.time < p.lunchEnd
    );
    if (target && !target.coveredByName) target.coveredByName = show.assignedName;
  });

  return {
    dateLabel: parseDateLabel(dateText),
    hasEvening,
    staff: staffArr,
    shows: {
      voie_lactee: vlShows,
      chaos: chShows
    },
    stats: {
      staffCount: staffArr.length,
      vlCount: vlShows.length,
      chaosCount: chShows.length
    }
  };
}

// ============================================================================
// 3. SPATIAL PP-OCR BOX PARSER (ON-DEVICE AI BOXES + CLASSICAL RULES)
// Takes exact (text, x0, y0, x1, y1, xc, yc) detections from PP-OCRv5 Latin,
// anchors the 3 columns directly on "VOIE LACTÉE" / "CHAOS" / "DÎNERS",
// and applies exact Planétarium structural rules!
// ============================================================================

function parseShowColumnBoxes(boxes, theater) {
  const sorted = [...boxes].sort((a, b) => a.yc - b.yc || a.x0 - b.x0);
  // Stop Voie lactée column at the black footer box ("IMPORTANT DE RESPECTER...")
  const filtered = [];
  for (const b of sorted) {
    if (theater === 'voie_lactee' && /important|respecter|bonne\s+journ/i.test(b.text)) break;
    filtered.push(b);
  }
  if (!filtered.length) return [];

  // Identify every time anchor box (9H30, 10H15, 17H45, etc.)
  const timeBoxes = [];
  const otherBoxes = [];
  for (const b of filtered) {
    const t = parseTimeToken(b.text);
    // Pure time cell (short string, e.g. "9H30", "14H00", "20H45")
    if (t != null && b.text.replace(/\s+/g, '').length <= 7) {
      timeBoxes.push({ ...b, time: Math.round(t / 5) * 5 });
    } else {
      otherBoxes.push(b);
    }
  }
  if (!timeBoxes.length) {
    // Fallback to text parser if time tokens were merged with titles
    return parseShowColumn(filtered.map((b) => b.text).join('\n'), theater);
  }

  timeBoxes.sort((a, b) => a.yc - b.yc);
  // Repair any dropped leading digit on evening rows (e.g. 18H30 -> 8H30)
  const cadence = theater === 'voie_lactee' ? 60 : 45;
  for (let i = 0; i < timeBoxes.length; i++) {
    const prev = timeBoxes[i - 1];
    if (prev && prev.time >= 960 && timeBoxes[i].time < 660) timeBoxes[i].time += 600;
    if (prev && timeBoxes[i].time <= prev.time) timeBoxes[i].time = prev.time + cadence;
  }

  // Compute median vertical spacing between consecutive show rows
  const gaps = [];
  for (let i = 1; i < timeBoxes.length; i++) {
    const dy = timeBoxes[i].yc - timeBoxes[i - 1].yc;
    if (dy > 5) gaps.push(dy);
  }
  gaps.sort((a, b) => a - b);
  const rowPitch = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 36;

  // Assign each non-time box to its closest show row by Y!
  // On the Planétarium sheet, each show row has:
  //   - title line(s) slightly ABOVE/LEVEL with the time box (`yc - time.yc` in [-0.55*pitch, +0.15*pitch])
  //   - assigned préposé name slightly BELOW the time box (`yc - time.yc` in [+0.05*pitch, +0.52*pitch])
  const rowMap = timeBoxes.map((tb) => ({ time: tb.time, yc: tb.yc, items: [] }));

  for (const ob of otherBoxes) {
    let bestRow = null;
    let bestDist = Infinity;
    for (const r of rowMap) {
      const d = Math.abs(ob.yc - r.yc);
      if (d < bestDist && d <= rowPitch * 0.62) {
        bestDist = d;
        bestRow = r;
      }
    }
    if (bestRow) bestRow.items.push(ob);
  }

  const shows = [];
  for (const r of rowMap) {
    r.items.sort((a, b) => a.yc - b.yc || a.x0 - b.x0);
    const joined = r.items.map((x) => x.text).join(' ');
    const matched = matchShowTitle(joined, theater);
    const title = matched
      ? matched.title
      : theater === 'voie_lactee'
        ? 'De la Terre aux étoiles'
        : 'Spectacle Chaos';
    const lang = matched ? matched.lang : /\(EN\)/i.test(joined) ? 'EN' : 'FR';
    const grMatch = joined.match(/\((\d{1,3})\)/);
    const groupSize = grMatch ? Number(grMatch[1]) : 0;

    // The person's name is ALWAYS the bottom-most non-title box in the show cell (below the time center!)
    let assignedName = null;
    for (let k = r.items.length - 1; k >= 0; k--) {
      const it = r.items[k];
      if (matchShowTitle(it.text, theater)) continue;
      if (/^\((?:FR|EN|\d+)\)$/i.test(it.text.trim())) continue;
      const cand = extractCandidateName(it.text);
      if (cand) {
        assignedName = cand;
        break;
      }
    }

    shows.push({
      time: r.time,
      title,
      lang,
      groupSize,
      duration: matched ? matched.duration : resolveOrbitaDuration(title, theater),
      assignedName
    });
  }

  const byTime = new Map();
  shows.forEach((s) => {
    if (!byTime.has(s.time) || (!byTime.get(s.time).assignedName && s.assignedName)) byTime.set(s.time, s);
  });
  return Array.from(byTime.values()).sort((a, b) => a.time - b.time);
}

export function parsePpOcrBoxes(boxes, imgW = 1000, imgH = 1400) {
  const cleanBoxes = (boxes || []).filter((b) => b && b.text && b.text.trim());
  if (!cleanBoxes.length) {
    return parsePlanetariumOcr({ dateText: '', col1Text: '', col2Text: '', col3Text: '' });
  }

  // 1. Anchor directly on the 3 official black column banners detected by PP-OCR!
  const upperBoxes = cleanBoxes.filter((b) => b.yc < imgH * 0.36);
  const vlHdr = upperBoxes.find((b) => /voie\s*lact/i.test(b.text));
  const chHdr = upperBoxes.find((b) => /^cha[o0]s$/i.test(b.text.trim()));
  const diHdr = upperBoxes.find((b) => /^d[iî1l]ners?$/i.test(b.text.trim()));

  const hdrY = Math.max(vlHdr?.y1 || 0, chHdr?.y1 || 0, diHdr?.y1 || 0) || imgH * 0.12;
  const hdrTop = Math.min(vlHdr?.y0 || imgH, chHdr?.y0 || imgH, diHdr?.y0 || imgH);

  // Date boxes sit strictly above the 3 banners
  const dateBoxes = cleanBoxes
    .filter((b) => b.yc < (hdrTop < imgH ? hdrTop : hdrY))
    .sort((a, b) => a.yc - b.yc || a.x0 - b.x0);
  const dateText = dateBoxes.map((b) => b.text).join(' ');

  // Tilt-immune column center dividers (xc)!
  // Remember: VL centers sit around ~0.22*tableW, Chaos around ~0.50*tableW, Dîners around ~0.78*tableW
  let split1;
  let split2;
  if (vlHdr && chHdr && diHdr) {
    split1 = (vlHdr.x1 + chHdr.x0) / 2;
    split2 = (chHdr.x1 + diHdr.x0) / 2;
    // Refine split1 & split2 slightly toward the right side of Chaos (since Chaos titles are wider than the word "CHAOS")
    split1 = vlHdr.x1 + (chHdr.x0 - vlHdr.x1) * 0.35;
    split2 = chHdr.x1 + (diHdr.x0 - chHdr.x1) * 0.52;
  } else {
    const xs = cleanBoxes.filter((b) => b.yc > hdrY).map((b) => b.xc);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const span = Math.max(100, maxX - minX);
    split1 = minX + span * 0.36;
    split2 = minX + span * 0.68;
  }

  // Refine split1 using actual Chaos time boxes (left edge of Col 2) and split2 using Col 3 section headers
  const bodyBoxes = cleanBoxes.filter((b) => b.yc > hdrY + 2);
  const col3Headers = bodyBoxes.filter(
    (b) => b.xc > split2 - imgW * 0.06 && /^(multiservices|th[eé][aâ]tres|volants|information|expo|accueil|boutique)/i.test(b.text.trim())
  );
  if (col3Headers.length) {
    const leftMostC3 = Math.min(...col3Headers.map((b) => b.x0));
    // Dîners names sit just inside Col 3's left edge (~15px left of centered headers), while Chaos names sit ~100px left!
    const chaosNameAnchor = chHdr ? chHdr.xc : (split1 + split2) / 2;
    split2 = (chaosNameAnchor + leftMostC3) / 2 + imgW * 0.025;
  }

  const col1Boxes = bodyBoxes.filter((b) => b.xc < split1);
  const col2Boxes = bodyBoxes.filter((b) => b.xc >= split1 && b.xc < split2);
  const col3Boxes = bodyBoxes.filter((b) => b.xc >= split2);

  // Convert col3Boxes into Tesseract-compatible word objects so parseDinersColumn's geometric row grouper pairs Name + Lunch by exact Y!
  const col3MinX = col3Boxes.length ? Math.min(...col3Boxes.map((b) => b.x0)) : split2;
  const col3MaxX = col3Boxes.length ? Math.max(...col3Boxes.map((b) => b.x1)) : imgW;
  const col3MinY = col3Boxes.length ? Math.min(...col3Boxes.map((b) => b.y0)) : hdrY;
  const col3MaxY = col3Boxes.length ? Math.max(...col3Boxes.map((b) => b.y1)) : imgH;
  const c3W = Math.max(100, col3MaxX - col3MinX);
  const c3H = Math.max(100, col3MaxY - col3MinY);
  const col3Words = col3Boxes.map((b) => ({
    text: b.text,
    bbox: {
      x0: b.x0 - col3MinX,
      y0: b.y0 - col3MinY,
      x1: b.x1 - col3MinX,
      y1: b.y1 - col3MinY
    }
  }));

  const vlShows = parseShowColumnBoxes(col1Boxes, 'voie_lactee');
  const chShows = parseShowColumnBoxes(col2Boxes, 'chaos');
  const dinerEntries = parseDinersColumn('', col3Words, c3W, c3H);

  // Merge using the exact same fuzzy majority-vote clustering + double-shift + volant coverage resolver!
  const allNames = [
    ...vlShows.map((s) => s.assignedName).filter(Boolean),
    ...chShows.map((s) => s.assignedName).filter(Boolean),
    ...dinerEntries.map((e) => e.name).filter(Boolean)
  ];
  const resolveName = buildNameResolver(allNames);

  vlShows.forEach((s) => { if (s.assignedName) s.assignedName = resolveName(s.assignedName); });
  chShows.forEach((s) => { if (s.assignedName) s.assignedName = resolveName(s.assignedName); });
  dinerEntries.forEach((e) => { e.name = resolveName(e.name); });

  const hasEvening =
    vlShows.some((s) => s.time >= 1020) ||
    chShows.some((s) => s.time >= 1020) ||
    dinerEntries.some((e) => e.section === 'theatres_pm' || e.shiftHint === 'evening');

  const theaterCounts = new Map();
  const bump = (name, bucket) => {
    if (!name) return;
    if (!theaterCounts.has(name)) theaterCounts.set(name, { vlAM: 0, vlPM: 0, chAM: 0, chPM: 0 });
    theaterCounts.get(name)[bucket]++;
  };
  vlShows.forEach((s) => bump(s.assignedName, s.time >= 1020 ? 'vlPM' : 'vlAM'));
  chShows.forEach((s) => bump(s.assignedName, s.time >= 1020 ? 'chPM' : 'chAM'));

  const staffByName = new Map();
  const ensureStaff = (name, defaults) => {
    if (!name) return null;
    if (!staffByName.has(name)) {
      staffByName.set(name, {
        name,
        orbitId: defaults.orbitId || 'info',
        shift: defaults.shift || 'day',
        lunchStart: defaults.lunchStart ?? null,
        lunchEnd: defaults.lunchEnd ?? null,
        coveredByName: null
      });
    }
    return staffByName.get(name);
  };

  const sectionToOrbit = (entry) => {
    const tc = theaterCounts.get(entry.name) || { vlAM: 0, vlPM: 0, chAM: 0, chPM: 0 };
    if (entry.section === 'theatres_am') return tc.vlAM >= tc.chAM && tc.vlAM > 0 ? 'vl_day' : 'chaos_day';
    if (entry.section === 'theatres_pm') return tc.vlPM > tc.chPM ? 'vl_eve' : 'chaos_eve';
    return entry.section;
  };

  for (const e of dinerEntries) {
    const orbitId = sectionToOrbit(e);
    const existing = staffByName.get(e.name);
    if (!existing) {
      ensureStaff(e.name, {
        orbitId,
        shift: e.shiftHint,
        lunchStart: e.lunchStart,
        lunchEnd: e.lunchEnd
      });
    } else {
      if (existing.shift !== e.shiftHint) existing.shift = 'double';
      if (existing.lunchStart == null && e.lunchStart != null) {
        existing.lunchStart = e.lunchStart;
        existing.lunchEnd = e.lunchEnd;
      }
    }
  }

  theaterCounts.forEach((tc, name) => {
    const total = tc.vlAM + tc.vlPM + tc.chAM + tc.chPM;
    if (staffByName.has(name)) {
      const st = staffByName.get(name);
      if ((tc.vlAM + tc.chAM > 0) && (tc.vlPM + tc.chPM > 0)) st.shift = 'double';
      return;
    }
    if (total < 2) return;
    const isAM = tc.vlAM + tc.chAM > 0;
    const isPM = tc.vlPM + tc.chPM > 0;
    let orbitId = 'chaos_day';
    if (tc.vlAM >= tc.chAM && tc.vlAM > 0) orbitId = 'vl_day';
    else if (tc.chAM > 0) orbitId = 'chaos_day';
    else if (tc.vlPM >= tc.chPM) orbitId = 'vl_eve';
    else orbitId = 'chaos_eve';
    ensureStaff(name, {
      orbitId,
      shift: isAM && isPM ? 'double' : isPM ? 'evening' : 'day'
    });
  });

  const staffArr = Array.from(staffByName.values());
  const volantNames = new Set(staffArr.filter((p) => p.orbitId === 'volants').map((p) => p.name));
  [...vlShows, ...chShows].forEach((show) => {
    if (!show.assignedName || !volantNames.has(show.assignedName)) return;
    const target = staffArr.find(
      (p) =>
        (p.orbitId === 'vl_day' || p.orbitId === 'chaos_day') &&
        p.lunchStart != null &&
        p.lunchEnd != null &&
        show.time >= p.lunchStart &&
        show.time < p.lunchEnd
    );
    if (target && !target.coveredByName) target.coveredByName = show.assignedName;
  });

  return {
    dateLabel: parseDateLabel(dateText),
    hasEvening,
    staff: staffArr,
    shows: {
      voie_lactee: vlShows,
      chaos: chShows
    },
    stats: {
      staffCount: staffArr.length,
      vlCount: vlShows.length,
      chaosCount: chShows.length
    }
  };
}
