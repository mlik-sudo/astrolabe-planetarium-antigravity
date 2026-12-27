// ============================================================================
// ON-DEVICE PP-OCR (PaddleOCR ONNX) ENGINE FOR iOS SAFARI & DESKTOP BROWSERS
// - 100% open-source, 100% local on-device AI (ZERO API key, ZERO server!)
// - PP-OCRv3 mobile DBNet detector (2.3 MB) + PP-OCRv5 mobile Latin/French
//   recognizer (7.5 MB, full accents é/è/ê/à/ï/ç) via onnxruntime-web WASM
// - Single-threaded WASM SIMD -> rock-solid on iPhone Safari (no OOM, no COOP/COEP)
// - Persistent CacheStorage (`ppocr-models-v1`) -> instant offline after 1st load
// ============================================================================

const ORT_CDN = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
const MODEL_CACHE = 'ppocr-models-v1';
const MODEL_URLS = {
  det: 'https://huggingface.co/monkt/paddleocr-onnx/resolve/main/detection/v3/det.onnx',
  rec: 'https://huggingface.co/monkt/paddleocr-onnx/resolve/main/languages/latin/rec.onnx',
  dict: 'https://huggingface.co/monkt/paddleocr-onnx/resolve/main/languages/latin/dict.txt'
};

let detSession = null;
let recSession = null;
let vocab = null;
let initPromise = null;

async function ensureOrtLoaded() {
  if (window.ort) return window.ort;
  await new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = `${ORT_CDN}ort.min.js`;
    s.onload = resolve;
    s.onerror = () => reject(new Error('Impossible de charger ONNX Runtime Web'));
    document.head.appendChild(s);
  });
  if (!window.ort) throw new Error('ONNX Runtime Web indisponible');
  return window.ort;
}

async function fetchCachedBuffer(url, onProgress) {
  if ('caches' in window) {
    try {
      const cache = await caches.open(MODEL_CACHE);
      const hit = await cache.match(url);
      if (hit && hit.ok) return await hit.arrayBuffer();
      const res = await fetch(url, { mode: 'cors' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const clone = res.clone();
      const buf = await res.arrayBuffer();
      cache.put(url, clone).catch(() => {});
      onProgress?.(buf.byteLength);
      return buf;
    } catch {
      // Fallback to direct fetch if CacheStorage is blocked in Private Browsing
    }
  }
  const res = await fetch(url, { mode: 'cors' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = await res.arrayBuffer();
  onProgress?.(buf.byteLength);
  return buf;
}

export async function ensurePpOcrReady(onStatus) {
  if (detSession && recSession && vocab) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      onStatus?.('Chargement du moteur IA local (ONNX WASM)…');
      const ort = await ensureOrtLoaded();
      // iOS Safari safe WASM config (single-threaded avoids SharedArrayBuffer / COOP-COEP requirement)
      ort.env.wasm.wasmPaths = ORT_CDN;
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.simd = true;

      onStatus?.('Chargement des modèles PP-OCR français (9,8 Mo, mis en cache hors-ligne)…');
      const [detBuf, recBuf, dictBuf] = await Promise.all([
        fetchCachedBuffer(MODEL_URLS.det),
        fetchCachedBuffer(MODEL_URLS.rec),
        fetchCachedBuffer(MODEL_URLS.dict)
      ]);

      const dictText = new TextDecoder('utf-8').decode(dictBuf);
      const chars = dictText.split(/\r?\n/);
      // Trim trailing empty line if file ends with newline
      while (chars.length && chars[chars.length - 1] === '') chars.pop();
      // PaddleOCR CTC layout: 0 = <blank>, 1..N = dict chars, N+1 = space
      vocab = ['<blank>', ...chars, ' '];

      onStatus?.('Initialisation du détecteur de zones et lecteur PP-OCRv5…');
      const opts = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
      detSession = await ort.InferenceSession.create(new Uint8Array(detBuf), opts);
      recSession = await ort.InferenceSession.create(new Uint8Array(recBuf), opts);
    } catch (err) {
      initPromise = null;
      throw err;
    }
  })();

  return initPromise;
}

async function decodeImageSource(file) {
  try {
    const bmp = await createImageBitmap(file);
    return {
      source: bmp,
      width: bmp.width,
      height: bmp.height,
      close: () => bmp.close?.()
    };
  } catch {
    const img = await new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const el = new Image();
      el.onload = () => {
        URL.revokeObjectURL(url);
        resolve(el);
      };
      el.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Photo illisible'));
      };
      el.src = url;
    });
    return {
      source: img,
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      close: () => {}
    };
  }
}

// Stage 1: DBNet text-box detection (returns full-res bounding boxes)
async function detectTextBoxes(imgObj, ort) {
  const W0 = imgObj.width;
  const H0 = imgObj.height;
  // Cap detection input at 1280px (multiples of 32) -> fast & zero iPhone Safari OOM
  const targetMax = 1280;
  const scale = targetMax / Math.max(W0, H0);
  const dw = Math.max(64, Math.round((W0 * scale) / 32) * 32);
  const dh = Math.max(64, Math.round((H0 * scale) / 32) * 32);

  const canvas = document.createElement('canvas');
  canvas.width = dw;
  canvas.height = dh;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(imgObj.source, 0, 0, dw, dh);
  const rgba = ctx.getImageData(0, 0, dw, dh).data;

  // BGR ImageNet normalization in NCHW layout [1, 3, dh, dw]
  const hw = dw * dh;
  const tensorData = new Float32Array(3 * hw);
  const m0 = 0.485;
  const m1 = 0.456;
  const m2 = 0.406;
  const s0 = 1 / (255 * 0.229);
  const s1 = 1 / (255 * 0.224);
  const s2 = 1 / (255 * 0.225);
  const c0Off = 0;
  const c1Off = hw;
  const c2Off = 2 * hw;

  for (let i = 0, p = 0; i < hw; i++, p += 4) {
    // Channel 0 = B, Channel 1 = G, Channel 2 = R (PaddleOCR BGR convention)
    tensorData[c0Off + i] = rgba[p + 2] * s0 - m0 / 0.229;
    tensorData[c1Off + i] = rgba[p + 1] * s1 - m1 / 0.224;
    tensorData[c2Off + i] = rgba[p] * s2 - m2 / 0.225;
  }

  const inputName = detSession.inputNames[0];
  const outputName = detSession.outputNames[0];
  const inputTensor = new ort.Tensor('float32', tensorData, [1, 3, dh, dw]);
  const out = await detSession.run({ [inputName]: inputTensor });
  const prob = out[outputName].data;

  // Connected-component BFS on prob > 0.30
  const visited = new Uint8Array(hw);
  const stack = new Int32Array(Math.min(hw, 65536));
  const boxes = [];

  for (let y = 0; y < dh; y++) {
    const rowOff = y * dw;
    for (let x = 0; x < dw; x++) {
      const idx = rowOff + x;
      if (prob[idx] <= 0.30 || visited[idx]) continue;

      let sp = 0;
      stack[sp++] = idx;
      visited[idx] = 1;
      let x0 = x;
      let x1 = x;
      let y0 = y;
      let y1 = y;
      let cnt = 0;
      let psum = 0;

      while (sp > 0) {
        const cur = stack[--sp];
        const cy = (cur / dw) | 0;
        const cx = cur - cy * dw;
        cnt++;
        psum += prob[cur];
        if (cx < x0) x0 = cx;
        if (cx > x1) x1 = cx;
        if (cy < y0) y0 = cy;
        if (cy > y1) y1 = cy;

        if (cx > 0) {
          const n = cur - 1;
          if (!visited[n] && prob[n] > 0.30 && sp < stack.length) { visited[n] = 1; stack[sp++] = n; }
        }
        if (cx + 1 < dw) {
          const n = cur + 1;
          if (!visited[n] && prob[n] > 0.30 && sp < stack.length) { visited[n] = 1; stack[sp++] = n; }
        }
        if (cy > 0) {
          const n = cur - dw;
          if (!visited[n] && prob[n] > 0.30 && sp < stack.length) { visited[n] = 1; stack[sp++] = n; }
        }
        if (cy + 1 < dh) {
          const n = cur + dw;
          if (!visited[n] && prob[n] > 0.30 && sp < stack.length) { visited[n] = 1; stack[sp++] = n; }
        }
      }

      const bw = x1 - x0 + 1;
      const bh = y1 - y0 + 1;
      if (cnt >= 10 && bw >= 4 && bh >= 3 && psum / cnt >= 0.44) {
        // DBNet unclip expansion back to full-res image coordinates
        const padY = Math.max(2, Math.round(bh * 0.42));
        const padX = Math.max(3, Math.round(bh * 0.55));
        const bx0 = Math.max(0, Math.floor(((x0 - padX) * W0) / dw));
        const by0 = Math.max(0, Math.floor(((y0 - padY) * H0) / dh));
        const bx1 = Math.min(W0, Math.ceil(((x1 + 1 + padX) * W0) / dw));
        const by1 = Math.min(H0, Math.ceil(((y1 + 1 + padY) * H0) / dh));
        if (bx1 - bx0 >= 4 && by1 - by0 >= 4) {
          boxes.push({ x0: bx0, y0: by0, x1: bx1, y1: by1 });
        }
      }
    }
  }

  return boxes;
}

// Stage 2: Mini-batched PP-OCRv5 Latin recognition (H=48, BGR, (x/255 - 0.5)/0.5)
async function recognizeBoxes(imgObj, boxes, ort, onProgress) {
  const REC_H = 48;
  const MAX_W = 640;
  const BATCH = 8;

  // Sort by aspect-ratio width so mini-batches have minimal right-padding waste
  const items = boxes.map((b, origIdx) => {
    const cw = Math.max(1, b.x1 - b.x0);
    const ch = Math.max(1, b.y1 - b.y0);
    const rw = Math.min(MAX_W, Math.max(16, Math.round((cw * REC_H) / ch)));
    return { ...b, origIdx, rw };
  });
  items.sort((a, b) => a.rw - b.rw);

  const cropCanvas = document.createElement('canvas');
  cropCanvas.height = REC_H;
  const cctx = cropCanvas.getContext('2d', { willReadFrequently: true });
  cctx.imageSmoothingEnabled = true;
  cctx.imageSmoothingQuality = 'high';

  const inputName = recSession.inputNames[0];
  const outputName = recSession.outputNames[0];
  const results = [];
  let done = 0;

  for (let start = 0; start < items.length; start += BATCH) {
    const batch = items.slice(start, start + BATCH);
    const batchN = batch.length;
    // Pad batch width to multiple of 4 (max width in this sorted mini-batch)
    const maxW = Math.ceil(batch[batchN - 1].rw / 4) * 4;
    const planeSize = REC_H * maxW;
    const sampleSize = 3 * planeSize;
    const data = new Float32Array(batchN * sampleSize);
    // Fill padding with 0.0 (equivalent to mid-gray; standard PaddleOCR right-pad)

    if (cropCanvas.width < maxW) cropCanvas.width = maxW;

    for (let bi = 0; bi < batchN; bi++) {
      const it = batch[bi];
      const rw = it.rw;
      cctx.clearRect(0, 0, rw, REC_H);
      cctx.drawImage(imgObj.source, it.x0, it.y0, it.x1 - it.x0, it.y1 - it.y0, 0, 0, rw, REC_H);
      const rgba = cctx.getImageData(0, 0, rw, REC_H).data;

      const base = bi * sampleSize;
      const bOff = base;
      const gOff = base + planeSize;
      const rOff = base + 2 * planeSize;

      for (let y = 0; y < REC_H; y++) {
        const dstRow = y * maxW;
        const srcRow = y * rw * 4;
        for (let x = 0; x < rw; x++) {
          const p = srcRow + x * 4;
          // BGR order, normalized to [-1, 1]
          data[bOff + dstRow + x] = rgba[p + 2] / 127.5 - 1.0;
          data[gOff + dstRow + x] = rgba[p + 1] / 127.5 - 1.0;
          data[rOff + dstRow + x] = rgba[p] / 127.5 - 1.0;
        }
      }
    }

    const tensor = new ort.Tensor('float32', data, [batchN, 3, REC_H, maxW]);
    const out = await recSession.run({ [inputName]: tensor });
    const outTensor = out[outputName];
    const dims = outTensor.dims; // [batchN, seqLen, numClasses]
    const seqLen = dims[1];
    const numClasses = dims[2];
    const logits = outTensor.data;

    for (let bi = 0; bi < batchN; bi++) {
      const it = batch[bi];
      const bBase = bi * seqLen * numClasses;
      let prev = -1;
      let str = '';
      let confSum = 0;
      let confCnt = 0;

      for (let t = 0; t < seqLen; t++) {
        const off = bBase + t * numClasses;
        let bestIdx = 0;
        let bestVal = logits[off];
        for (let c = 1; c < numClasses; c++) {
          const v = logits[off + c];
          if (v > bestVal) {
            bestVal = v;
            bestIdx = c;
          }
        }
        if (bestIdx !== 0 && bestIdx !== prev && bestIdx < vocab.length) {
          str += vocab[bestIdx];
          confSum += bestVal;
          confCnt++;
        }
        prev = bestIdx;
      }

      const clean = str.trim();
      if (clean) {
        results.push({
          text: clean,
          score: confCnt ? confSum / confCnt : 0,
          x0: it.x0,
          y0: it.y0,
          x1: it.x1,
          y1: it.y1,
          xc: (it.x0 + it.x1) / 2,
          yc: (it.y0 + it.y1) / 2
        });
      }
    }

    done += batchN;
    onProgress?.(done, items.length);
    // Yield to browser UI thread so iPhone Safari stays responsive & updates progress cleanly
    await new Promise((r) => setTimeout(r, 0));
  }

  results.sort((a, b) => a.yc - b.yc || a.x0 - b.x0);
  return results;
}

export async function runPpOcrOnFile(file, onStatus) {
  await ensurePpOcrReady(onStatus);
  const ort = window.ort;
  const imgObj = await decodeImageSource(file);
  try {
    onStatus?.('Détection des zones de texte (PP-OCR)…');
    const boxes = await detectTextBoxes(imgObj, ort);
    if (!boxes.length) {
      return { boxes: [], width: imgObj.width, height: imgObj.height };
    }
    const recognized = await recognizeBoxes(imgObj, boxes, ort, (done, total) => {
      onStatus?.(`Lecture IA locale PP-OCR… ${done} / ${total} zones`);
    });
    return { boxes: recognized, width: imgObj.width, height: imgObj.height };
  } finally {
    imgObj.close();
  }
}
