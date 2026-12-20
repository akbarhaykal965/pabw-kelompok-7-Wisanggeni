/**
 * Generator QR Code Pure-JS (ISO/IEC 18004, Byte Mode, EC Level M)
 * Tanpa dependensi eksternal — bekerja offline maupun via file://
 */
(function (global) {
  'use strict';

  // GF(256) dengan polinomial primitif 0x11d (285)
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) {
      EXP[i] = EXP[i - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeEC(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const res = new Uint8Array(data.length + ecCount);
    res.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  // Tabel kapasitas Level M (Version 1..10):
  // [totalCodewords, ecPerBlock, g1Blocks, g1DataCW, g2Blocks, g2DataCW]
  const VERSION_TABLE_M = {
    1:  [26,  10, 1, 16, 0, 0],
    2:  [44,  16, 1, 28, 0, 0],
    3:  [70,  26, 1, 44, 0, 0],
    4:  [100, 18, 2, 32, 0, 0],
    5:  [134, 24, 2, 43, 0, 0],
    6:  [172, 16, 4, 27, 0, 0],
    7:  [196, 18, 4, 31, 0, 0],
    8:  [242, 22, 2, 38, 2, 39],
    9:  [292, 22, 3, 36, 2, 37],
    10: [346, 26, 4, 43, 1, 44]
  };

  const ALIGNMENT_POS = {
    1: [],
    2: [6, 18],
    3: [6, 22],
    4: [6, 26],
    5: [6, 30],
    6: [6, 34],
    7: [6, 22, 38],
    8: [6, 24, 42],
    9: [6, 26, 46],
    10: [6, 28, 50]
  };

  function encodeUtf8(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(str));
    }
    const bytes = [];
    for (let i = 0; i < str.length; i++) {
      bytes.push(str.charCodeAt(i) & 0xff);
    }
    return bytes;
  }

  function chooseVersion(byteLen) {
    for (let v = 1; v <= 10; v++) {
      const [, , g1b, g1d, g2b, g2d] = VERSION_TABLE_M[v];
      const totalDataCW = g1b * g1d + g2b * g2d;
      const charCountBits = v <= 9 ? 8 : 16;
      const neededBits = 4 + charCountBits + byteLen * 8;
      if (neededBits <= totalDataCW * 8) {
        return v;
      }
    }
    throw new Error('Data QR terlalu panjang (maksimal versi 10 Level M).');
  }

  function buildDataCodewords(bytes, version) {
    const [, , g1b, g1d, g2b, g2d] = VERSION_TABLE_M[version];
    const totalDataCW = g1b * g1d + g2b * g2d;
    const totalBits = totalDataCW * 8;
    const bits = [];

    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) {
        bits.push((val >> i) & 1);
      }
    };

    // Mode Byte = 0100
    pushBits(0b0100, 4);
    pushBits(bytes.length, version <= 9 ? 8 : 16);
    for (const b of bytes) pushBits(b, 8);

    // Terminator (maks 4 bit 0)
    const termLen = Math.min(4, totalBits - bits.length);
    for (let i = 0; i < termLen; i++) bits.push(0);

    // Padding ke kelipatan 8
    while (bits.length % 8 !== 0) bits.push(0);

    // Pad codewords 0xEC, 0x11
    const padBytes = [0xec, 0x11];
    let pi = 0;
    while (bits.length < totalBits) {
      pushBits(padBytes[pi % 2], 8);
      pi++;
    }

    const cw = new Uint8Array(totalDataCW);
    for (let i = 0; i < totalDataCW; i++) {
      let val = 0;
      for (let b = 0; b < 8; b++) {
        val = (val << 1) | bits[i * 8 + b];
      }
      cw[i] = val;
    }
    return cw;
  }

  function interleaveBlocks(dataCW, version) {
    const [, ecPerBlock, g1b, g1d, g2b, g2d] = VERSION_TABLE_M[version];
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;

    for (let i = 0; i < g1b; i++) {
      const slice = dataCW.slice(offset, offset + g1d);
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeEC(slice, ecPerBlock));
      offset += g1d;
    }
    for (let i = 0; i < g2b; i++) {
      const slice = dataCW.slice(offset, offset + g2d);
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeEC(slice, ecPerBlock));
      offset += g2d;
    }

    const out = [];
    const maxDataLen = Math.max(g1d, g2d);
    for (let i = 0; i < maxDataLen; i++) {
      for (const blk of dataBlocks) {
        if (i < blk.length) out.push(blk[i]);
      }
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (const ec of ecBlocks) {
        out.push(ec[i]);
      }
    }
    return out;
  }

  function createMatrix(version) {
    const size = version * 4 + 17;
    const modules = Array.from({ length: size }, () => new Int8Array(size).fill(0));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size).fill(0));

    const setFunc = (r, c, val) => {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        modules[r][c] = val ? 1 : 0;
        isFunc[r][c] = 1;
      }
    };

    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr;
          const c = c0 + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const isDark =
            inOuter &&
            (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setFunc(r, c, isDark);
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    const pos = ALIGNMENT_POS[version];
    for (const r of pos) {
      for (const c of pos) {
        if (isFunc[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const isDark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            setFunc(r + dr, c + dc, isDark);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      if (!isFunc[6][i]) setFunc(6, i, i % 2 === 0);
      if (!isFunc[i][6]) setFunc(i, 6, i % 2 === 0);
    }

    // Dark module
    setFunc(size - 8, 8, true);

    // Reserve format info areas
    for (let i = 0; i < 9; i++) {
      if (!isFunc[8][i]) setFunc(8, i, false);
      if (!isFunc[i][8]) setFunc(i, 8, false);
    }
    for (let i = 0; i < 8; i++) {
      if (!isFunc[8][size - 1 - i]) setFunc(8, size - 1 - i, false);
      if (!isFunc[size - 1 - i][8]) setFunc(size - 1 - i, 8, false);
    }

    // Reserve version info if version >= 7
    if (version >= 7) {
      for (let i = 0; i < 6; i++) {
        for (let j = 0; j < 3; j++) {
          setFunc(i, size - 11 + j, false);
          setFunc(size - 11 + j, i, false);
        }
      }
    }

    return { size, modules, isFunc };
  }

  function placeDataAndMask(base, codewords, maskPattern) {
    const size = base.size;
    const modules = base.modules.map((row) => new Int8Array(row));
    const isFunc = base.isFunc;

    const maskFn = (r, c) => {
      switch (maskPattern) {
        case 0: return (r + c) % 2 === 0;
        case 1: return r % 2 === 0;
        case 2: return c % 3 === 0;
        case 3: return (r + c) % 3 === 0;
        case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
        case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
        case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
        case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
        default: return false;
      }
    };

    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    let upward = true;

    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < size; step++) {
        const r = upward ? size - 1 - step : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = right - dx;
          if (isFunc[r][c]) continue;
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          if (maskFn(r, c)) bit ^= 1;
          modules[r][c] = bit;
        }
      }
      upward = !upward;
    }

    return modules;
  }

  function applyFormatInfo(modules, size, maskPattern) {
    // Format bits: EC Level M = 00, maskPattern (3 bits) -> 5 bits data
    const data = (0b00 << 3) | maskPattern;
    let rem = data << 10;
    const poly = 0b10100110111;
    for (let i = 14; i >= 10; i--) {
      if ((rem >> i) & 1) rem ^= poly << (i - 10);
    }
    const format = ((data << 10) | rem) ^ 0b101010000010010;

    for (let i = 0; i < 6; i++) modules[8][i] = (format >> (14 - i)) & 1;
    modules[8][7] = (format >> 8) & 1;
    modules[8][8] = (format >> 7) & 1;
    modules[7][8] = (format >> 6) & 1;
    for (let i = 9; i < 15; i++) modules[14 - i][8] = (format >> (14 - i)) & 1;

    for (let i = 0; i < 8; i++) modules[8][size - 1 - i] = (format >> i) & 1;
    for (let i = 8; i < 15; i++) modules[size - 15 + i][8] = (format >> i) & 1;
  }

  function applyVersionInfo(modules, size, version) {
    if (version < 7) return;
    let rem = version << 12;
    const poly = 0b1111100100101;
    for (let i = 17; i >= 12; i--) {
      if ((rem >> i) & 1) rem ^= poly << (i - 12);
    }
    const info = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const bit = (info >> i) & 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      modules[a][b] = bit;
      modules[b][a] = bit;
    }
  }

  function penaltyScore(modules, size) {
    let score = 0;
    // Rule 1: 5+ consecutive same-color modules
    for (let r = 0; r < size; r++) {
      let run = 1;
      for (let c = 1; c < size; c++) {
        if (modules[r][c] === modules[r][c - 1]) run++;
        else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (let c = 0; c < size; c++) {
      let run = 1;
      for (let r = 1; r < size; r++) {
        if (modules[r][c] === modules[r - 1][c]) run++;
        else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    // Rule 2: 2x2 blocks
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = modules[r][c];
        if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
          score += 3;
        }
      }
    }
    // Rule 4: dark ratio
    let dark = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) dark += modules[r][c];
    }
    const pct = (dark * 100) / (size * size);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  function generateMatrix(text) {
    const bytes = encodeUtf8(String(text));
    const version = chooseVersion(bytes.length);
    const dataCW = buildDataCodewords(bytes, version);
    const interleaved = interleaveBlocks(dataCW, version);
    const base = createMatrix(version);

    let bestModules = null;
    let bestScore = Infinity;

    for (let mask = 0; mask < 8; mask++) {
      const m = placeDataAndMask(base, interleaved, mask);
      applyFormatInfo(m, base.size, mask);
      applyVersionInfo(m, base.size, version);
      const s = penaltyScore(m, base.size);
      if (s < bestScore) {
        bestScore = s;
        bestModules = m;
      }
    }

    return { version, size: base.size, modules: bestModules };
  }

  function toSvg(text, opts = {}) {
    const { sizePx = 160, quiet = 2, fg = '#1b251e', bg = '#ffffff', className = 'qr-svg' } = opts;
    const { size, modules } = generateMatrix(text);
    const total = size + quiet * 2;
    let path = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (modules[r][c]) {
          path += `M${c + quiet},${r + quiet}h1v1h-1z`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${sizePx}" height="${sizePx}" class="${className}" shape-rendering="crispEdges" role="img" aria-label="QR Code ${String(text).replace(/"/g, '')}"><rect width="${total}" height="${total}" fill="${bg}"/><path d="${path}" fill="${fg}"/></svg>`;
  }

  global.ThriftHubQR = {
    generateMatrix,
    toSvg
  };
})(window);
