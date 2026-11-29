/**
 * ISO/IEC 18004 Standard Scannable QR Code Matrix, SVG & Canvas Generator
 *
 * Encodes any couple's personalised `/w/:slug` wedding website URL into a
 * genuinely scannable QR code using Byte Mode (0100) and GF(256) Reed-Solomon
 * error correction. Maintains high contrast and quiet-zone whitespace so
 * QR codes remain scannable across screen, PNG, JPG, PDF, and printed A4/A5 cards.
 */

interface QrVersionSpec {
  version: number;
  size: number;
  totalDataCodewords: number;
  ecCodewordsPerBlock: number;
  numBlocks: number;
  alignmentCoords: number[];
}

const QR_VERSION_SPECS_L: QrVersionSpec[] = [
  { version: 1, size: 21, totalDataCodewords: 19, ecCodewordsPerBlock: 7, numBlocks: 1, alignmentCoords: [] },
  { version: 2, size: 25, totalDataCodewords: 34, ecCodewordsPerBlock: 10, numBlocks: 1, alignmentCoords: [6, 18] },
  { version: 3, size: 29, totalDataCodewords: 55, ecCodewordsPerBlock: 15, numBlocks: 1, alignmentCoords: [6, 22] },
  { version: 4, size: 33, totalDataCodewords: 80, ecCodewordsPerBlock: 20, numBlocks: 1, alignmentCoords: [6, 26] },
  { version: 5, size: 37, totalDataCodewords: 108, ecCodewordsPerBlock: 26, numBlocks: 1, alignmentCoords: [6, 30] },
  { version: 6, size: 41, totalDataCodewords: 136, ecCodewordsPerBlock: 18, numBlocks: 2, alignmentCoords: [6, 34] },
  { version: 7, size: 45, totalDataCodewords: 156, ecCodewordsPerBlock: 20, numBlocks: 2, alignmentCoords: [6, 22, 38] },
  { version: 8, size: 49, totalDataCodewords: 194, ecCodewordsPerBlock: 24, numBlocks: 2, alignmentCoords: [6, 24, 42] },
];

// GF(256) log/exp tables with primitive polynomial 0x11D
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(function initGfTables() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) {
      x ^= 0x11d;
    }
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function gfPolyMul(p1: Uint8Array, p2: Uint8Array): Uint8Array {
  const result = new Uint8Array(p1.length + p2.length - 1);
  for (let i = 0; i < p1.length; i++) {
    for (let j = 0; j < p2.length; j++) {
      result[i + j] ^= gfMul(p1[i], p2[j]);
    }
  }
  return result;
}

function buildGeneratorPoly(degree: number): Uint8Array {
  let poly: Uint8Array = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    poly = gfPolyMul(poly, new Uint8Array([1, GF_EXP[i]]));
  }
  return poly;
}

function computeReedSolomonEc(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = buildGeneratorPoly(ecCount);
  const msg = new Uint8Array(data.length + ecCount);
  msg.set(data, 0);

  for (let i = 0; i < data.length; i++) {
    const coef = msg[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        msg[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return msg.slice(data.length);
}

// Precomputed BCH(15,5) Format Information strings for ECC Level L (01) and masks 0..7
const FORMAT_BITS_LEVEL_L: number[] = [
  0x77c4, // Mask 0
  0x72f3, // Mask 1
  0x7daa, // Mask 2
  0x789d, // Mask 3
  0x662f, // Mask 4
  0x6318, // Mask 5
  0x6c41, // Mask 6
  0x6976, // Mask 7
];

// Version Information BCH(18,6) for versions 7 and 8
const VERSION_INFO_BITS: Record<number, number> = {
  7: 0x07c94,
  8: 0x085bc,
};

export function generateQrMatrixForUrl(rawUrl: string): boolean[][] {
  const safeUrl = (rawUrl || 'https://shagunshri.in').trim();
  const utf8Bytes = new TextEncoder().encode(safeUrl);

  // Choose appropriate QR version (1..8)
  let spec = QR_VERSION_SPECS_L.find((s) => utf8Bytes.length + 2 <= s.totalDataCodewords);
  let payloadBytes = utf8Bytes;
  if (!spec) {
    spec = QR_VERSION_SPECS_L[QR_VERSION_SPECS_L.length - 1];
    payloadBytes = utf8Bytes.slice(0, spec.totalDataCodewords - 2);
  }

  // Build data bit stream: Mode 0100 (Byte), 8-bit character count, payload bytes, terminator, pad bytes
  const bitBuffer: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bitBuffer.push((val >>> i) & 1);
    }
  };

  // Byte mode indicator (0100)
  pushBits(0b0100, 4);
  // Character count indicator (8 bits for Versions 1..9 in Byte mode)
  pushBits(payloadBytes.length, 8);
  // Payload bytes
  for (let i = 0; i < payloadBytes.length; i++) {
    pushBits(payloadBytes[i], 8);
  }

  const maxDataBits = spec.totalDataCodewords * 8;
  const terminatorLen = Math.min(4, maxDataBits - bitBuffer.length);
  pushBits(0, terminatorLen);

  while (bitBuffer.length % 8 !== 0) {
    bitBuffer.push(0);
  }

  const dataCodewords = new Uint8Array(spec.totalDataCodewords);
  const filledBytes = bitBuffer.length / 8;
  for (let i = 0; i < filledBytes; i++) {
    let byteVal = 0;
    for (let b = 0; b < 8; b++) {
      byteVal = (byteVal << 1) | bitBuffer[i * 8 + b];
    }
    dataCodewords[i] = byteVal;
  }

  const padBytes = [0xec, 0x11];
  for (let i = filledBytes; i < spec.totalDataCodewords; i++) {
    dataCodewords[i] = padBytes[(i - filledBytes) % 2];
  }

  // Split into blocks and compute Reed-Solomon EC codewords
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  const baseBlockSize = Math.floor(spec.totalDataCodewords / spec.numBlocks);
  let offset = 0;

  for (let b = 0; b < spec.numBlocks; b++) {
    const blockLen =
      b === spec.numBlocks - 1 ? spec.totalDataCodewords - offset : baseBlockSize;
    const blockData = dataCodewords.slice(offset, offset + blockLen);
    offset += blockLen;
    dataBlocks.push(blockData);
    ecBlocks.push(computeReedSolomonEc(blockData, spec.ecCodewordsPerBlock));
  }

  // Interleave data codewords and EC codewords
  const finalCodewords: number[] = [];
  const maxBlockDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxBlockDataLen; i++) {
    for (let b = 0; b < spec.numBlocks; b++) {
      if (i < dataBlocks[b].length) {
        finalCodewords.push(dataBlocks[b][i]);
      }
    }
  }
  for (let i = 0; i < spec.ecCodewordsPerBlock; i++) {
    for (let b = 0; b < spec.numBlocks; b++) {
      finalCodewords.push(ecBlocks[b][i]);
    }
  }

  const size = spec.size;
  const matrix: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const isFunction: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  // Helper to place 7x7 finder pattern + 1-module white separator
  const placeFinder = (rowOffset: number, colOffset: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = rowOffset + r;
        const cc = colOffset + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        isFunction[rr][cc] = true;
        if (r >= 0 && r <= 6 && c >= 0 && c <= 6) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          matrix[rr][cc] = isBorder || isInner;
        } else {
          matrix[rr][cc] = false;
        }
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Place timing patterns
  for (let i = 8; i < size - 8; i++) {
    isFunction[6][i] = true;
    isFunction[i][6] = true;
    matrix[6][i] = i % 2 === 0;
    matrix[i][6] = i % 2 === 0;
  }

  // Place 5x5 alignment patterns
  const coords = spec.alignmentCoords;
  for (let i = 0; i < coords.length; i++) {
    for (let j = 0; j < coords.length; j++) {
      const cr = coords[i];
      const cc = coords[j];
      // Skip if overlapping with finder patterns
      if (
        (cr <= 8 && cc <= 8) ||
        (cr <= 8 && cc >= size - 9) ||
        (cr >= size - 9 && cc <= 8)
      ) {
        continue;
      }
      for (let r = -2; r <= 2; r++) {
        for (let c = -2; c <= 2; c++) {
          isFunction[cr + r][cc + c] = true;
          const isBorder = Math.abs(r) === 2 || Math.abs(c) === 2;
          const isCenter = r === 0 && c === 0;
          matrix[cr + r][cc + c] = isBorder || isCenter;
        }
      }
    }
  }

  // Dark module
  isFunction[size - 8][8] = true;
  matrix[size - 8][8] = true;

  // Reserve format information areas
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      isFunction[8][i] = true;
      isFunction[i][8] = true;
    }
  }
  for (let i = 0; i < 8; i++) {
    isFunction[8][size - 1 - i] = true;
  }
  for (let i = 0; i < 7; i++) {
    isFunction[size - 1 - i][8] = true;
  }

  // Reserve version information areas for Version >= 7
  if (spec.version >= 7) {
    const vBits = VERSION_INFO_BITS[spec.version] || 0;
    for (let i = 0; i < 18; i++) {
      const bit = ((vBits >>> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = (i % 3) + size - 11;
      isFunction[a][b] = true;
      matrix[a][b] = bit;
      isFunction[b][a] = true;
      matrix[b][a] = bit;
    }
  }

  // Place data bits in upward/downward 2-column zigzag
  let bitIdx = 0;
  const totalBits = finalCodewords.length * 8;
  let upward = true;

  for (let rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
    if (rightCol === 6) rightCol = 5; // Skip vertical timing pattern column
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = rightCol - dx;
        if (!isFunction[r][c]) {
          let bit = false;
          if (bitIdx < totalBits) {
            const byteVal = finalCodewords[bitIdx >>> 3];
            bit = ((byteVal >>> (7 - (bitIdx & 7))) & 1) === 1;
            bitIdx++;
          }
          // Apply Mask 0: (r + c) % 2 === 0
          if ((r + c) % 2 === 0) {
            bit = !bit;
          }
          matrix[r][c] = bit;
        }
      }
    }
    upward = !upward;
  }

  // Write Format Information bits for ECC Level L + Mask 0
  const formatBits = FORMAT_BITS_LEVEL_L[0];
  for (let i = 0; i <= 5; i++) {
    matrix[8][i] = ((formatBits >>> (14 - i)) & 1) === 1;
  }
  matrix[8][7] = ((formatBits >>> 8) & 1) === 1;
  matrix[8][8] = ((formatBits >>> 7) & 1) === 1;
  matrix[7][8] = ((formatBits >>> 6) & 1) === 1;
  for (let i = 0; i < 6; i++) {
    matrix[5 - i][8] = ((formatBits >>> (5 - i)) & 1) === 1;
  }

  for (let i = 0; i < 7; i++) {
    matrix[size - 1 - i][8] = ((formatBits >>> (14 - i)) & 1) === 1;
  }
  for (let i = 0; i < 8; i++) {
    matrix[8][size - 8 + i] = ((formatBits >>> (7 - i)) & 1) === 1;
  }

  return matrix;
}

export function buildQrSvgMarkup(
  url: string,
  primaryColor = '#000000',
  bgColor = '#FFFFFF',
  accentColor = '#D4AF37'
): string {
  const matrix = generateQrMatrixForUrl(url);
  const size = matrix.length;
  const cellSize = 8;
  // Minimum 4-module quiet zone for reliable camera scanning after WhatsApp compression
  const quietZone = cellSize * 4;
  const totalSize = size * cellSize + quietZone * 2;

  let rects = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c]) {
        const x = quietZone + c * cellSize;
        const y = quietZone + r * cellSize;
        rects += `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" fill="${primaryColor}" />`;
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalSize} ${totalSize}" width="${totalSize}" height="${totalSize}" shape-rendering="crispEdges">
    <rect width="${totalSize}" height="${totalSize}" rx="18" fill="${bgColor}" stroke="${accentColor}" stroke-width="3" />
    ${rects}
  </svg>`;
}

export function drawQrCodeOnCanvas(
  ctx: CanvasRenderingContext2D,
  url: string,
  x: number,
  y: number,
  boxSize: number,
  fgColor = '#000000',
  bgColor = '#FFFFFF',
  borderColor = '#D4AF37'
): void {
  const matrix = generateQrMatrixForUrl(url);
  const modules = matrix.length;
  const quietModules = 4;
  const totalModules = modules + quietModules * 2;
  const cellSize = boxSize / totalModules;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  // Solid white background with 4-module quiet zone and subtle rounded outer frame
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = Math.max(2.5, boxSize * 0.014);
  ctx.beginPath();
  ctx.roundRect(x, y, boxSize, boxSize, Math.max(12, Math.round(boxSize * 0.06)));
  ctx.fill();
  ctx.stroke();

  // Pure black modules (#000000) without gradients or decorative overlays
  ctx.fillStyle = fgColor === '#1A1A1A' ? '#000000' : fgColor;
  for (let r = 0; r < modules; r++) {
    for (let c = 0; c < modules; c++) {
      if (matrix[r][c]) {
        const rx = Math.round(x + (quietModules + c) * cellSize);
        const ry = Math.round(y + (quietModules + r) * cellSize);
        const nextRx = Math.round(x + (quietModules + c + 1) * cellSize);
        const nextRy = Math.round(y + (quietModules + r + 1) * cellSize);
        ctx.fillRect(rx, ry, Math.max(1, nextRx - rx), Math.max(1, nextRy - ry));
      }
    }
  }
  ctx.restore();
}

export function generateSvgQrCodeDataUrl(
  url: string,
  primaryColor = '#782F40',
  bgColor = '#FFFFFF',
  accentColor = '#B89A5E'
): string {
  const svg = buildQrSvgMarkup(url, primaryColor, bgColor, accentColor);
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function downloadSvgFile(svgMarkup: string, filename: string): void {
  if (typeof window === 'undefined') return;
  const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

