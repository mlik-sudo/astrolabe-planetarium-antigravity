// ============================================================================
// ZERO-DEPENDENCY ISO/IEC 18004 QR CODE SVG GENERATOR (Byte Mode, ECC Level L)
// Supports Versions 1..25 (up to 1,273 UTF-8 bytes) — scannable on iOS Camera!
// ============================================================================

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(ecLen) {
  let poly = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsCompute(data, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const rem = new Uint8Array(ecLen);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecLen - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecLen; j++) {
        rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return rem;
}

// [version, totalCodewords, ecPerBlock, blocksG1, dataPerG1, blocksG2, dataPerG2] for ECC Level L
const VERSION_TABLE = [
  null,
  [1, 26, 7, 1, 19, 0, 0],
  [2, 44, 10, 1, 34, 0, 0],
  [3, 70, 15, 1, 55, 0, 0],
  [4, 100, 20, 1, 80, 0, 0],
  [5, 134, 26, 1, 108, 0, 0],
  [6, 172, 18, 2, 68, 0, 0],
  [7, 196, 20, 2, 78, 0, 0],
  [8, 242, 24, 2, 97, 0, 0],
  [9, 292, 30, 2, 116, 0, 0],
  [10, 346, 18, 2, 68, 2, 69],
  [11, 404, 20, 4, 81, 0, 0],
  [12, 466, 24, 2, 92, 2, 93],
  [13, 532, 26, 4, 107, 0, 0],
  [14, 581, 30, 3, 115, 1, 116],
  [15, 655, 22, 5, 87, 1, 88],
  [16, 733, 24, 5, 98, 1, 99],
  [17, 815, 28, 1, 107, 5, 108],
  [18, 901, 30, 5, 120, 1, 121],
  [19, 991, 28, 3, 113, 4, 114],
  [20, 1085, 28, 3, 107, 5, 108],
  [21, 1156, 28, 4, 116, 4, 117],
  [22, 1258, 28, 2, 111, 7, 112],
  [23, 1364, 30, 4, 121, 5, 122],
  [24, 1474, 30, 6, 117, 4, 118],
  [25, 1588, 26, 8, 106, 4, 107]
];

const ALIGN_POS = [
  [], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
  [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50],
  [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66],
  [6, 26, 48, 70], [6, 26, 50, 74], [6, 30, 54, 78],
  [6, 30, 56, 82], [6, 30, 58, 86], [6, 34, 62, 90],
  [6, 28, 50, 72, 94], [6, 26, 50, 74, 98], [6, 30, 54, 78, 102],
  [6, 28, 54, 80, 106], [6, 32, 58, 84, 110]
];

function bchFormatBits(mask) {
  // ECC Level L = 01
  const data = (0b01 << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  return ((data << 10) | rem) ^ 0x5412;
}

function bchVersionBits(ver) {
  let rem = ver;
  for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
  return (ver << 12) | rem;
}

export function generateQrMatrix(text) {
  const bytes = new TextEncoder().encode(String(text || ''));
  let ver = 0;
  let spec = null;
  for (let v = 1; v < VERSION_TABLE.length; v++) {
    const s = VERSION_TABLE[v];
    const capBytes = s[3] * s[4] + s[5] * s[6];
    const headerBits = 4 + (v < 10 ? 8 : 16);
    if (Math.ceil((headerBits + bytes.length * 8) / 8) <= capBytes) {
      ver = v;
      spec = s;
      break;
    }
  }
  if (!spec) return null; // Too long for Version 20

  const [, , ecPerBlock, b1, d1, b2, d2] = spec;
  const totalDataBytes = b1 * d1 + b2 * d2;

  // Build bit buffer (Byte mode = 0100)
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, ver < 10 ? 8 : 16);
  for (const b of bytes) pushBits(b, 8);
  const maxBits = totalDataBytes * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = new Uint8Array(totalDataBytes);
  for (let i = 0; i < bits.length / 8; i++) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i * 8 + j];
    dataBytes[i] = v;
  }
  let padIdx = 0;
  for (let i = bits.length / 8; i < totalDataBytes; i++) {
    dataBytes[i] = padIdx++ % 2 === 0 ? 0xec : 0x11;
  }

  // Split into blocks + compute Reed-Solomon ECC
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (let i = 0; i < b1; i++) {
    const blk = dataBytes.slice(offset, offset + d1);
    dataBlocks.push(blk);
    ecBlocks.push(rsCompute(blk, ecPerBlock));
    offset += d1;
  }
  for (let i = 0; i < b2; i++) {
    const blk = dataBytes.slice(offset, offset + d2);
    dataBlocks.push(blk);
    ecBlocks.push(rsCompute(blk, ecPerBlock));
    offset += d2;
  }

  // Interleave codewords
  const interleaved = [];
  const maxDataLen = Math.max(d1, d2);
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) if (i < blk.length) interleaved.push(blk[i]);
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const ec of ecBlocks) interleaved.push(ec[i]);
  }

  const size = ver * 4 + 17;
  const grid = Array.from({ length: size }, () => new Uint8Array(size));
  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

  const setFunc = (r, c, val) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    grid[r][c] = val ? 1 : 0;
    isFunc[r][c] = 1;
  };

  // Finder patterns + separators
  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || c < 0 || r >= size || c >= size) continue;
        const on =
          dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFunc(r, c, on ? 1 : 0);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Alignment patterns (MUST be drawn before timing patterns so row/col 6 alignments are never skipped in V7..V20!)
  const align = ALIGN_POS[ver];
  for (const ar of align) {
    for (const ac of align) {
      if (isFunc[ar][ac]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const on = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFunc(ar + dr, ac + dc, on ? 1 : 0);
        }
      }
    }
  }

  // Timing patterns (fill remaining non-alignment modules on row/col 6)
  for (let i = 8; i < size - 8; i++) {
    if (!isFunc[6][i]) setFunc(6, i, i % 2 === 0 ? 1 : 0);
    if (!isFunc[i][6]) setFunc(i, 6, i % 2 === 0 ? 1 : 0);
  }

  // Reserve format & dark module
  for (let i = 0; i < 9; i++) {
    setFunc(8, i, 0);
    setFunc(i, 8, 0);
  }
  for (let i = size - 8; i < size; i++) {
    setFunc(8, i, 0);
    setFunc(i, 8, 0);
  }
  setFunc(size - 8, 8, 1);

  // Version info for ver >= 7
  if (ver >= 7) {
    const vbits = bchVersionBits(ver);
    for (let i = 0; i < 18; i++) {
      const bit = (vbits >>> i) & 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFunc(a, b, bit);
      setFunc(b, a, bit);
    }
  }

  // Place data bits in upward/downward zigzag
  let bitIdx = 0;
  const totalBits = interleaved.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      const upward = ((right + 1) & 2) === 0;
      const r = upward ? size - 1 - vert : vert;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (isFunc[r][c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (interleaved[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        grid[r][c] = bit;
      }
    }
  }

  // Evaluate all 8 ISO/IEC 18004 masks (0..7) and select lowest-penalty pattern for fast iPhone scanning
  const maskFn = (m, r, c) => {
    switch (m) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  };

  const scoreGrid = (g) => {
    let pen = 0;
    let dark = 0;
    for (let r = 0; r < size; r++) {
      let runR = 1;
      let runC = 1;
      for (let c = 0; c < size; c++) {
        dark += g[r][c];
        if (c > 0) {
          if (g[r][c] === g[r][c - 1]) runR++;
          else { if (runR >= 5) pen += 3 + (runR - 5); runR = 1; }
          if (g[c][r] === g[c - 1][r]) runC++;
          else { if (runC >= 5) pen += 3 + (runC - 5); runC = 1; }
        }
        if (r < size - 1 && c < size - 1) {
          const s = g[r][c] + g[r][c + 1] + g[r + 1][c] + g[r + 1][c + 1];
          if (s === 0 || s === 4) pen += 3;
        }
      }
      if (runR >= 5) pen += 3 + (runR - 5);
      if (runC >= 5) pen += 3 + (runC - 5);
    }
    const k = Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5);
    return pen + k * 10;
  };

  let bestMask = 0;
  let bestScore = Infinity;
  let bestGrid = null;
  for (let m = 0; m < 8; m++) {
    const cand = grid.map((row, r) => {
      const copy = new Uint8Array(row);
      for (let c = 0; c < size; c++) {
        if (!isFunc[r][c] && maskFn(m, r, c)) copy[c] ^= 1;
      }
      return copy;
    });
    const sc = scoreGrid(cand);
    if (sc < bestScore) {
      bestScore = sc;
      bestMask = m;
      bestGrid = cand;
    }
  }
  for (let r = 0; r < size; r++) grid[r] = bestGrid[r];

  // Write format bits for bestMask
  const fbits = bchFormatBits(bestMask);
  for (let i = 0; i < 6; i++) setFunc(8, i, (fbits >>> (14 - i)) & 1);
  setFunc(8, 7, (fbits >>> 8) & 1);
  setFunc(8, 8, (fbits >>> 7) & 1);
  setFunc(7, 8, (fbits >>> 6) & 1);
  for (let i = 0; i < 6; i++) setFunc(5 - i, 8, (fbits >>> (5 - i)) & 1);
  for (let i = 0; i < 8; i++) setFunc(8, size - 1 - i, (fbits >>> i) & 1);
  for (let i = 0; i < 7; i++) setFunc(size - 7 + i, 8, (fbits >>> (8 + i)) & 1);

  return { size, grid, version: ver };
}

export function renderQrSvg(text, px = 236) {
  const qr = generateQrMatrix(text);
  if (!qr) return null;
  const { size, grid } = qr;
  let d = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c]) d += `M${c},${r}h1v1h-1z`;
    }
  }
  return `<svg viewBox="-4 -4 ${size + 8} ${size + 8}" width="${px}" height="${px}" role="img" aria-label="QR Code scannable du plan" style="background:#ffffff;border-radius:10px;display:block;max-width:100%;height:auto" shape-rendering="crispEdges"><path d="${d}" fill="#0b1124"/></svg>`;
}
