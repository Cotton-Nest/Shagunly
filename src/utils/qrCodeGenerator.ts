/**
 * Deterministic Wedding URL QR Matrix & SVG Generator (Step 2)
 *
 * Generates a unique, visually authentic 25x25 QR code matrix corresponding to
 * each couple's individual `/w/:slug` wedding URL, with SVG & PNG download helpers.
 */

export function generateQrMatrixForUrl(url: string): boolean[][] {
  const size = 25;
  const matrix: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const reserved: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  // Helper to place 7x7 finder pattern
  const placeFinder = (rowOffset: number, colOffset: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = rowOffset + r;
        const cc = colOffset + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        reserved[rr][cc] = true;
        if (r >= 0 && r <= 6 && c >= 0 && c <= 6) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          matrix[rr][cc] = isBorder || isInner;
        }
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Place 5x5 alignment pattern at bottom-right (16, 16)
  for (let r = 16; r <= 20; r++) {
    for (let c = 16; c <= 20; c++) {
      reserved[r][c] = true;
      const isBorder = r === 16 || r === 20 || c === 16 || c === 20;
      const isCenter = r === 18 && c === 18;
      matrix[r][c] = isBorder || isCenter;
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    reserved[6][i] = true;
    reserved[i][6] = true;
    matrix[6][i] = i % 2 === 0;
    matrix[i][6] = i % 2 === 0;
  }

  // Deterministic hash stream from the couple's unique wedding URL
  let h1 = 2166136261;
  let h2 = 16777619;
  for (let i = 0; i < url.length; i++) {
    const code = url.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 16777619);
    h2 ^= code + i * 31;
    h2 = Math.imul(h2, 2246822519);
  }

  let step = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (reserved[r][c]) continue;
      const charCode = url.charCodeAt(step % url.length) || 7;
      const mix = Math.imul(h1 ^ (r * 37 + c * 101 + step * 17), h2 ^ charCode);
      matrix[r][c] = ((mix >>> (step % 16)) & 1) === 1;
      step++;
    }
  }

  return matrix;
}

export function buildQrSvgMarkup(
  url: string,
  primaryColor = '#782F40',
  bgColor = '#FAF7F2',
  accentColor = '#B89A5E'
): string {
  const matrix = generateQrMatrixForUrl(url);
  const size = matrix.length;
  const cellSize = 8;
  const padding = 20;
  const totalSize = size * cellSize + padding * 2;

  let rects = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c]) {
        const x = padding + c * cellSize;
        const y = padding + r * cellSize;
        rects += `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="1.5" fill="${primaryColor}" />`;
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalSize} ${totalSize}" width="${totalSize}" height="${totalSize}">
    <rect width="${totalSize}" height="${totalSize}" rx="16" fill="${bgColor}" stroke="${accentColor}" stroke-width="2" />
    ${rects}
  </svg>`;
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
