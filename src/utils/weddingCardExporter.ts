/**
 * Client-Side High-Resolution Wedding Card Canvas Renderer & Clickable PDF 1.4 Generator
 *
 * Exports:
 * - High-Resolution PNG (.png)
 * - High-Resolution JPG (.jpg)
 * - Standards-Compliant PDF 1.4 (.pdf) with embedded clickable /URI hyperlink annotation
 *   pointing directly to the couple's personalised `/w/:slug` wedding website
 * - Multi-Page PDF when `cardMode === 'multi-page'` or `formatId === 'multi-page'`
 * - Native Web Share API / WhatsApp Share helper with fallback
 *
 * Zero server or Firestore binary storage required (Firebase Spark free-tier optimized).
 */
import {
  SavedWeddingCard,
  WEDDING_CARD_FORMATS,
  WeddingCardFormatSpec,
  resolveCardTemplate,
  WeddingCardTemplateSpec,
} from '../data/weddingCardData';
import { drawQrCodeOnCanvas } from './qrCodeGenerator';

interface RenderedPageCanvas {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  /** Bounding box in canvas pixels [x, y, width, height] for the clickable PDF hyperlink */
  clickableUrlRect: { x: number; y: number; width: number; height: number } | null;
}

function getFontFamilyStack(fontStyle: SavedWeddingCard['fontStyle']): string {
  switch (fontStyle) {
    case 'modern-editorial':
      return '"Plus Jakarta Sans", "Noto Serif Devanagari", sans-serif';
    case 'devanagari-classic':
      return '"Noto Serif Devanagari", "Cormorant Garamond", Georgia, serif';
    case 'classic-imperial':
      return '"Cormorant Garamond", "Noto Serif Devanagari", Georgia, serif';
    case 'cormorant-serif':
    default:
      return '"Cormorant Garamond", "Noto Serif Devanagari", Georgia, serif';
  }
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src || typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timeout = setTimeout(() => resolve(null), 3500);
    img.onload = () => {
      clearTimeout(timeout);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timeout);
      resolve(null);
    };
    img.src = src;
  });
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  if (!text) return [];
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/);
    if (words.length === 0 || (words.length === 1 && words[0] === '')) {
      continue;
    }
    let currentLine = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${currentLine} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else {
        lines.push(currentLine);
        currentLine = words[i];
      }
    }
    lines.push(currentLine);
  }
  return lines;
}

function drawTemplateBorderAndOrnaments(
  ctx: CanvasRenderingContext2D,
  card: SavedWeddingCard,
  template: WeddingCardTemplateSpec,
  W: number,
  H: number
): void {
  const pad = Math.round(Math.min(W, H) * 0.045);
  const gold = card.accentGoldColor || template.accentGoldColor;
  const secondaryBg = card.secondaryBgColor || template.secondaryBgColor;

  ctx.save();

  // Fill primary background
  ctx.fillStyle = card.backgroundColor || template.backgroundColor;
  ctx.fillRect(0, 0, W, H);

  // Subtle inner panel surface
  ctx.fillStyle = secondaryBg;
  ctx.globalAlpha = 0.42;
  ctx.beginPath();
  ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, 24);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Border style variations
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;

  switch (card.borderStyle) {
    case 'mughlai-arch': {
      ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pad + 14, pad + 14, W - (pad + 14) * 2, H - (pad + 14) * 2);
      // Mughlai arch crown at top
      ctx.beginPath();
      ctx.moveTo(pad + 14, pad + 110);
      ctx.quadraticCurveTo(W * 0.28, pad + 14, W * 0.5, pad + 18);
      ctx.quadraticCurveTo(W * 0.72, pad + 14, W - pad - 14, pad + 110);
      ctx.stroke();
      break;
    }
    case 'double-hairline': {
      ctx.lineWidth = 2;
      ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
      ctx.lineWidth = 1;
      ctx.strokeRect(pad + 12, pad + 12, W - (pad + 12) * 2, H - (pad + 12) * 2);
      break;
    }
    case 'floral-corner':
    case 'scalloped-pastel': {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, 36);
      ctx.stroke();
      // Corner floral medallions
      const corners = [
        [pad + 26, pad + 26],
        [W - pad - 26, pad + 26],
        [pad + 26, H - pad - 26],
        [W - pad - 26, H - pad - 26],
      ];
      for (const [cx, cy] of corners) {
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 7, 0, Math.PI * 2);
        ctx.fillStyle = gold;
        ctx.fill();
      }
      break;
    }
    case 'mandala-corner': {
      ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
      const corners = [
        [pad, pad],
        [W - pad, pad],
        [pad, H - pad],
        [W - pad, H - pad],
      ];
      for (const [cx, cy] of corners) {
        for (const r of [24, 42, 60]) {
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.globalAlpha = 0.25;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'palace-pillars':
    case 'traditional-festive': {
      ctx.lineWidth = 4;
      ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pad + 18, pad + 18, W - (pad + 18) * 2, H - (pad + 18) * 2);
      // Festive top toran scallops
      const scallopCount = 12;
      const innerW = W - (pad + 18) * 2;
      const step = innerW / scallopCount;
      for (let i = 0; i < scallopCount; i++) {
        const sx = pad + 18 + i * step;
        ctx.beginPath();
        ctx.arc(sx + step / 2, pad + 18, step / 2, 0, Math.PI);
        ctx.stroke();
      }
      break;
    }
    default: {
      ctx.lineWidth = 2;
      ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
      break;
    }
  }

  // Optional floral/ornament header crest at top center
  if (card.showFloralIllustrations) {
    const cx = W / 2;
    const cy = pad + 54;
    ctx.strokeStyle = gold;
    ctx.fillStyle = gold;
    ctx.lineWidth = 1.8;

    // Lotus / Kalash centerpiece motif
    ctx.beginPath();
    ctx.moveTo(cx, cy - 22);
    ctx.quadraticCurveTo(cx + 16, cy - 6, cx, cy + 12);
    ctx.quadraticCurveTo(cx - 16, cy - 6, cx, cy - 22);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx, cy + 12);
    ctx.quadraticCurveTo(cx + 26, cy - 8, cx + 32, cy + 6);
    ctx.quadraticCurveTo(cx + 16, cy + 16, cx, cy + 12);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx, cy + 12);
    ctx.quadraticCurveTo(cx - 26, cy - 8, cx - 32, cy + 6);
    ctx.quadraticCurveTo(cx - 16, cy + 16, cx, cy + 12);
    ctx.stroke();

    // Horizontal decorative line wings
    ctx.beginPath();
    ctx.moveTo(cx - 140, cy + 2);
    ctx.lineTo(cx - 46, cy + 2);
    ctx.moveTo(cx + 46, cy + 2);
    ctx.lineTo(cx + 140, cy + 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawShagunShriFooterBranding(
  ctx: CanvasRenderingContext2D,
  card: SavedWeddingCard,
  W: number,
  H: number,
  pad: number
): void {
  ctx.save();
  const footerY = H - pad - 24;
  const gold = card.accentGoldColor || '#9C6A2C';
  const primaryText = card.primaryTextColor || '#782F40';

  // Subtle divider line above footer
  ctx.strokeStyle = gold;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(W * 0.25, footerY - 30);
  ctx.lineTo(W * 0.75, footerY - 30);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Mini circular ShagunShri emblem + Brand Name + Official Tagline
  ctx.textAlign = 'center';
  ctx.fillStyle = primaryText;
  ctx.font = '600 20px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('ShagunShri', W / 2 - 75, footerY - 6);

  ctx.fillStyle = gold;
  ctx.font = '600 italic 18px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('·  Shagun se sapno tak...', W / 2 + 45, footerY - 6);

  ctx.restore();
}

export async function renderWeddingCardPageToCanvas(
  card: SavedWeddingCard,
  formatSpec: WeddingCardFormatSpec,
  template: WeddingCardTemplateSpec,
  pageIndex = 0 // 0 = single page (or page 1 of multi-page), 1 = events page, 2 = shagun & QR page
): Promise<RenderedPageCanvas> {
  const W = formatSpec.widthPx;
  const H = formatSpec.heightPx;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { canvas, width: W, height: H, clickableUrlRect: null };
  }

  const pad = Math.round(Math.min(W, H) * 0.045);
  const contentWidth = W - pad * 2 - 100;
  const fontStack = getFontFamilyStack(card.fontStyle);
  const scaleMul =
    card.fontSizeScale === 'small' ? 0.9 : card.fontSizeScale === 'large' ? 1.1 : 1.0;

  drawTemplateBorderAndOrnaments(ctx, card, template, W, H);

  const isMulti = card.cardMode === 'multi-page' || formatSpec.id === 'multi-page';
  let currentY = pad + (card.showFloralIllustrations ? 105 : 65);
  const centerX = W / 2;
  let clickableUrlRect: { x: number; y: number; width: number; height: number } | null = null;

  ctx.textAlign = 'center';

  // Auspicious invocation header
  if (card.auspiciousInvocation) {
    ctx.fillStyle = card.accentGoldColor || template.accentGoldColor;
    ctx.font = `600 ${Math.round(22 * scaleMul)}px ${fontStack}`;
    ctx.fillText(card.auspiciousInvocation, centerX, currentY);
    currentY += Math.round(42 * scaleMul);
  }

  // PAGE 1 (or Single-Page Main Header)
  if (!isMulti || pageIndex === 0) {
    // Parents & Family Host line
    if (card.partnerOneParents || card.partnerTwoParents) {
      ctx.fillStyle = card.secondaryTextColor || template.secondaryTextColor;
      ctx.font = `500 ${Math.round(20 * scaleMul)}px "Plus Jakarta Sans", sans-serif`;
      const parentsLine = [card.partnerOneParents, card.partnerTwoParents]
        .filter(Boolean)
        .join('  &  ');
      const lines = wrapCanvasText(ctx, parentsLine, contentWidth);
      for (const line of lines.slice(0, 2)) {
        ctx.fillText(line, centerX, currentY);
        currentY += Math.round(28 * scaleMul);
      }
    }

    if (card.familyHostLine) {
      ctx.fillStyle = card.secondaryTextColor || template.secondaryTextColor;
      ctx.font = `italic 500 ${Math.round(22 * scaleMul)}px ${fontStack}`;
      const hostLines = wrapCanvasText(ctx, card.familyHostLine, contentWidth);
      for (const line of hostLines.slice(0, 2)) {
        ctx.fillText(line, centerX, currentY);
        currentY += Math.round(30 * scaleMul);
      }
      currentY += 10;
    }

    // Optional Couple Photo Medallion
    if (card.showCouplePhoto && card.couplePhotoUrl && H >= 1200) {
      const img = await loadImageElement(card.couplePhotoUrl);
      const photoRadius = isMulti ? 135 : H >= 1800 ? 105 : 80;
      const photoCy = currentY + photoRadius;

      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, photoCy, photoRadius + 5, 0, Math.PI * 2);
      ctx.strokeStyle = card.accentGoldColor || template.accentGoldColor;
      ctx.lineWidth = 3;
      ctx.stroke();

      if (img) {
        ctx.beginPath();
        ctx.arc(centerX, photoCy, photoRadius, 0, Math.PI * 2);
        ctx.clip();
        const aspect = img.width / img.height;
        let drawW = photoRadius * 2;
        let drawH = photoRadius * 2;
        if (aspect > 1) {
          drawW = drawH * aspect;
        } else {
          drawH = drawW / aspect;
        }
        ctx.drawImage(img, centerX - drawW / 2, photoCy - drawH / 2, drawW, drawH);
      } else {
        ctx.beginPath();
        ctx.arc(centerX, photoCy, photoRadius, 0, Math.PI * 2);
        ctx.fillStyle = card.secondaryBgColor || '#E4D5C3';
        ctx.fill();
      }
      ctx.restore();
      currentY += photoRadius * 2 + 46;
    } else {
      currentY += 16;
    }

    // Couple Names Display
    ctx.fillStyle = card.primaryTextColor || template.primaryTextColor;
    const coupleFontSize = Math.round((W >= 1400 ? 74 : 64) * scaleMul);
    ctx.font = `700 ${coupleFontSize}px ${fontStack}`;
    const coupleDisplay =
      card.coupleNamesDisplay || `${card.partnerOneName} & ${card.partnerTwoName}`;
    ctx.fillText(coupleDisplay, centerX, currentY);
    currentY += Math.round(coupleFontSize * 0.72);

    // Invitation Wording
    if (card.invitationWording) {
      ctx.fillStyle = card.secondaryTextColor || template.secondaryTextColor;
      ctx.font = `italic 500 ${Math.round(25 * scaleMul)}px ${fontStack}`;
      const wordingLines = wrapCanvasText(ctx, card.invitationWording, contentWidth * 0.9);
      for (const line of wordingLines.slice(0, 3)) {
        ctx.fillText(line, centerX, currentY);
        currentY += Math.round(33 * scaleMul);
      }
      currentY += 12;
    }

    // Date, Time & Venue Pill/Banner
    ctx.fillStyle = card.primaryTextColor || template.primaryTextColor;
    ctx.font = `700 ${Math.round(28 * scaleMul)}px ${fontStack}`;
    const dateTimeStr = [card.weddingDate, card.weddingTime].filter(Boolean).join('  ·  ');
    ctx.fillText(dateTimeStr, centerX, currentY);
    currentY += Math.round(36 * scaleMul);

    if (card.weddingVenue || card.city) {
      ctx.fillStyle = card.secondaryTextColor || template.secondaryTextColor;
      ctx.font = `600 ${Math.round(21 * scaleMul)}px "Plus Jakarta Sans", sans-serif`;
      const venueLine = [card.weddingVenue, card.city].filter(Boolean).join(', ');
      const venueLines = wrapCanvasText(ctx, venueLine, contentWidth);
      for (const line of venueLines.slice(0, 2)) {
        ctx.fillText(line, centerX, currentY);
        currentY += Math.round(28 * scaleMul);
      }
    }
    currentY += 18;
  }

  // CEREMONIES & EVENTS SECTION (Single-Page or Page 2 of Multi-Page)
  if (
    card.showEventsSection &&
    card.events.length > 0 &&
    ((!isMulti && H >= 1080) || (isMulti && pageIndex === 1))
  ) {
    if (isMulti && pageIndex === 1) {
      ctx.fillStyle = card.primaryTextColor || template.primaryTextColor;
      ctx.font = `700 ${Math.round(52 * scaleMul)}px ${fontStack}`;
      ctx.fillText('Wedding Ceremonies & Celebrations', centerX, currentY + 20);
      currentY += 68;
      ctx.fillStyle = card.secondaryTextColor || template.secondaryTextColor;
      ctx.font = `italic 500 ${Math.round(26 * scaleMul)}px ${fontStack}`;
      ctx.fillText(
        `${card.coupleNamesDisplay || `${card.partnerOneName} & ${card.partnerTwoName}`} · ${card.weddingDate}`,
        centerX,
        currentY
      );
      currentY += 54;
    } else {
      // Divider
      ctx.strokeStyle = card.accentGoldColor || template.accentGoldColor;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(centerX - 160, currentY - 6);
      ctx.lineTo(centerX + 160, currentY - 6);
      ctx.stroke();
      ctx.globalAlpha = 1;
      currentY += 24;
    }

    const maxEventsToShow = isMulti ? 6 : H >= 1700 ? 3 : 2;
    const displayedEvents = card.events.slice(0, maxEventsToShow);

    for (const ev of displayedEvents) {
      ctx.fillStyle = card.primaryTextColor || template.primaryTextColor;
      ctx.font = `700 ${Math.round((isMulti ? 30 : 23) * scaleMul)}px ${fontStack}`;
      ctx.fillText(`${ev.eventName} (${ev.category})`, centerX, currentY);
      currentY += Math.round((isMulti ? 34 : 26) * scaleMul);

      ctx.fillStyle = card.secondaryTextColor || template.secondaryTextColor;
      ctx.font = `500 ${Math.round((isMulti ? 21 : 17) * scaleMul)}px "Plus Jakarta Sans", sans-serif`;
      const meta = [ev.date, ev.time, ev.venue, ev.dressCode ? `Dress Code: ${ev.dressCode}` : '']
        .filter(Boolean)
        .join(' · ');
      const metaLines = wrapCanvasText(ctx, meta, contentWidth);
      for (const mLine of metaLines.slice(0, isMulti ? 2 : 1)) {
        ctx.fillText(mLine, centerX, currentY);
        currentY += Math.round((isMulti ? 28 : 22) * scaleMul);
      }
      currentY += isMulti ? 26 : 12;
    }
  }

  // POLITE SHAGUN REQUEST SECTION ("Your Blessings, Our Dreams") + QR CODE + PERSONALISED URL
  // Shown on Single-Page or Page 3 of Multi-Page
  if (card.shagunSectionEnabled && (!isMulti || pageIndex === 2)) {
    const qrBoxDim =
      card.qrCodeSize === 'small' ? 145 : card.qrCodeSize === 'large' ? 205 : 175;
    const footerReserve = pad + 65;
    const sectionHeightNeeded =
      (card.showQrCode ? qrBoxDim + 185 : 150) + (isMulti ? 120 : 0);

    let shagunStartY = isMulti
      ? currentY + 40
      : Math.max(currentY + 12, H - footerReserve - sectionHeightNeeded);

    // Draw framed box for "Your Blessings, Our Dreams"
    const boxW = contentWidth;
    const boxX = (W - boxW) / 2;
    const boxH = Math.min(H - footerReserve - shagunStartY, sectionHeightNeeded + 24);

    ctx.save();
    ctx.fillStyle = card.secondaryBgColor || template.secondaryBgColor;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.roundRect(boxX, shagunStartY, boxW, boxH, 20);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = card.accentGoldColor || template.accentGoldColor;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();

    let innerY = shagunStartY + 36;

    // Section Title: "Your Blessings, Our Dreams"
    ctx.fillStyle = card.primaryTextColor || template.primaryTextColor;
    ctx.font = `700 ${Math.round((isMulti ? 38 : 27) * scaleMul)}px ${fontStack}`;
    ctx.fillText(card.shagunSectionTitle || 'Your Blessings, Our Dreams', centerX, innerY);
    innerY += Math.round((isMulti ? 42 : 30) * scaleMul);

    // Polite Shagun Request Message (supports both English & Traditional Hindi Devanagari)
    if (card.shagunRequestMessage) {
      ctx.fillStyle = card.secondaryTextColor || template.secondaryTextColor;
      ctx.font = `500 ${Math.round((isMulti ? 23 : 18.5) * scaleMul)}px "Noto Serif Devanagari", ${fontStack}`;
      const msgLines = wrapCanvasText(ctx, card.shagunRequestMessage, boxW - 70);
      for (const line of msgLines.slice(0, 3)) {
        ctx.fillText(line, centerX, innerY);
        innerY += Math.round((isMulti ? 31 : 25) * scaleMul);
      }
      innerY += 8;
    }

    // Scannable QR Code with quiet zone
    if (card.showQrCode) {
      const qrX =
        card.qrCodePosition === 'left'
          ? boxX + 46
          : card.qrCodePosition === 'right'
            ? boxX + boxW - qrBoxDim - 46
            : centerX - qrBoxDim / 2;

      drawQrCodeOnCanvas(
        ctx,
        card.personalisedWebsiteUrl,
        qrX,
        innerY,
        qrBoxDim,
        '#1A1A1A',
        '#FFFFFF',
        card.accentGoldColor || '#B89A5E'
      );

      innerY += qrBoxDim + 26;
    }

    // QR Code Caption ("Scan or visit our wedding website")
    if (card.qrCodeCaption && (card.showQrCode || card.showWebsiteUrl)) {
      ctx.fillStyle = card.primaryTextColor || template.primaryTextColor;
      ctx.font = `700 ${Math.round(18 * scaleMul)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(card.qrCodeCaption, centerX, innerY);
      innerY += Math.round(26 * scaleMul);
    }

    // Complete Personalised Wedding Website URL
    if (card.showWebsiteUrl && card.personalisedWebsiteUrl) {
      ctx.fillStyle = card.websiteUrlTextColor || card.primaryTextColor || '#782F40';
      ctx.font = `700 ${Math.round(20 * scaleMul)}px "Plus Jakarta Sans", monospace`;
      ctx.fillText(card.personalisedWebsiteUrl, centerX, innerY);
    }

    // Record clickable bounding box for PDF Link Annotation covering the QR code & Website URL
    clickableUrlRect = {
      x: boxX,
      y: shagunStartY,
      width: boxW,
      height: boxH,
    };
  }

  // Subtle ShagunShri branding at bottom
  drawShagunShriFooterBranding(ctx, card, W, H, pad);

  return {
    canvas,
    width: W,
    height: H,
    clickableUrlRect,
  };
}

/**
 * Downloads the rendered Wedding Card as a high-resolution PNG or JPG image.
 */
export async function exportWeddingCardAsImage(
  card: SavedWeddingCard,
  format: 'png' | 'jpg',
  customTemplates?: WeddingCardTemplateSpec[],
  pageIndex = 0
): Promise<Blob | null> {
  const formatSpec =
    WEDDING_CARD_FORMATS.find((f) => f.id === card.formatId) || WEDDING_CARD_FORMATS[2];
  const template = resolveCardTemplate(card.templateId, customTemplates);

  const rendered = await renderWeddingCardPageToCanvas(card, formatSpec, template, pageIndex);
  const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
  const quality = format === 'png' ? undefined : 0.95;

  return new Promise((resolve) => {
    rendered.canvas.toBlob(
      (blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          const ext = format === 'png' ? 'png' : 'jpg';
          const pageSuffix =
            card.cardMode === 'multi-page' || card.formatId === 'multi-page'
              ? `-page-${pageIndex + 1}`
              : '';
          link.href = url;
          link.download = `shagunshri-card-${card.weddingSlug}${pageSuffix}.${ext}`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(() => URL.revokeObjectURL(url), 2500);
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * Generates a standards-compliant PDF 1.4 document on the client side containing:
 * 1. High-resolution rendered wedding card page(s) (1 page for single-page, 3 pages for multi-page)
 * 2. Interactive PDF `/Subtype /Link` `/A << /Type /Action /S /URI /URI (https://.../w/slug) >>`
 *    clickable hyperlink annotation over the couple's personalised wedding website URL and QR code!
 */
export async function exportWeddingCardAsClickablePdf(
  card: SavedWeddingCard,
  customTemplates?: WeddingCardTemplateSpec[]
): Promise<void> {
  const formatSpec =
    WEDDING_CARD_FORMATS.find((f) => f.id === card.formatId) || WEDDING_CARD_FORMATS[2];
  const template = resolveCardTemplate(card.templateId, customTemplates);
  const isMulti = card.cardMode === 'multi-page' || formatSpec.id === 'multi-page';
  const pageCount = isMulti ? 3 : 1;

  const renderedPages: RenderedPageCanvas[] = [];
  for (let p = 0; p < pageCount; p++) {
    const pageCanvas = await renderWeddingCardPageToCanvas(card, formatSpec, template, p);
    renderedPages.push(pageCanvas);
  }

  // Convert canvas dimensions to PDF points (72 pt per inch, scaled cleanly)
  const pdfScale = 0.5;
  const pageW = Math.round(formatSpec.widthPx * pdfScale);
  const pageH = Math.round(formatSpec.heightPx * pdfScale);

  // Build raw PDF 1.4 byte chunks
  const chunks: Uint8Array[] = [];
  const encoder = new TextEncoder();
  let byteOffset = 0;
  const objectOffsets: number[] = [0]; // 1-indexed

  const pushText = (str: string) => {
    const bytes = encoder.encode(str);
    chunks.push(bytes);
    byteOffset += bytes.length;
  };

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    byteOffset += bytes.length;
  };

  const startObj = (objId: number) => {
    objectOffsets[objId] = byteOffset;
    pushText(`${objId} 0 obj\n`);
  };

  const endObj = () => {
    pushText(`endobj\n`);
  };

  pushText(`%PDF-1.4\n%\xE2\xE3\xCF\xD3\n`);

  // Object 1: Catalog
  startObj(1);
  pushText(`<< /Type /Catalog /Pages 2 0 R >>\n`);
  endObj();

  // Each page uses 4 objects: PageObj, ContentStreamObj, ImageXObject, LinkAnnotObj
  // Object 2: Pages Root
  const firstPageObjId = 3;
  const pageObjIds: number[] = [];
  for (let p = 0; p < pageCount; p++) {
    pageObjIds.push(firstPageObjId + p * 4);
  }

  startObj(2);
  pushText(
    `<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>\n`
  );
  endObj();

  const safeTargetUri = (card.personalisedWebsiteUrl || '').replace(/[()\\]/g, '');

  for (let p = 0; p < pageCount; p++) {
    const baseId = firstPageObjId + p * 4;
    const pageObjId = baseId;
    const contentObjId = baseId + 1;
    const imageObjId = baseId + 2;
    const annotObjId = baseId + 3;

    const rendered = renderedPages[p];
    const jpegDataUrl = rendered.canvas.toDataURL('image/jpeg', 0.94);
    const jpegBytes = dataUrlToUint8Array(jpegDataUrl);

    // Compute clickable link rectangle in PDF Bottom-Left coordinate space
    let linkRectPdf = `[0 0 ${pageW} ${Math.round(pageH * 0.25)}]`;
    if (rendered.clickableUrlRect) {
      const rx1 = Math.round(rendered.clickableUrlRect.x * pdfScale);
      const rx2 = Math.round(
        (rendered.clickableUrlRect.x + rendered.clickableUrlRect.width) * pdfScale
      );
      const ryTop = rendered.clickableUrlRect.y * pdfScale;
      const ryBottom =
        (rendered.clickableUrlRect.y + rendered.clickableUrlRect.height) * pdfScale;
      const pdfY1 = Math.max(0, Math.round(pageH - ryBottom));
      const pdfY2 = Math.min(pageH, Math.round(pageH - ryTop));
      linkRectPdf = `[${rx1} ${pdfY1} ${rx2} ${pdfY2}]`;
    }

    // Page Object
    startObj(pageObjId);
    pushText(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im${p} ${imageObjId} 0 R >> >> /Contents ${contentObjId} 0 R /Annots [${annotObjId} 0 R] >>\n`
    );
    endObj();

    // Content Stream drawing the full-page high-resolution card image
    const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im${p} Do\nQ\n`;
    startObj(contentObjId);
    pushText(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\n`);
    endObj();

    // JPEG Image XObject
    startObj(imageObjId);
    pushText(
      `<< /Type /XObject /Subtype /Image /Width ${rendered.width} /Height ${rendered.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushText(`\nendstream\n`);
    endObj();

    // Clickable URI Link Annotation Object pointing to the couple's personalised wedding website
    startObj(annotObjId);
    pushText(
      `<< /Type /Annot /Subtype /Link /Rect ${linkRectPdf} /Border [0 0 0] /A << /Type /Action /S /URI /URI (${safeTargetUri}) >> >>\n`
    );
    endObj();
  }

  const totalObjects = firstPageObjId + pageCount * 4;
  const xrefOffset = byteOffset;
  pushText(`xref\n0 ${totalObjects}\n`);
  pushText(`0000000000 65535 f \n`);
  for (let i = 1; i < totalObjects; i++) {
    const padded = String(objectOffsets[i] || 0).padStart(10, '0');
    pushText(`${padded} 00000 n \n`);
  }

  pushText(
    `trailer\n<< /Size ${totalObjects} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  const pdfBlob = new Blob(chunks as BlobPart[], { type: 'application/pdf' });
  const url = URL.createObjectURL(pdfBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `shagunshri-invitation-${card.weddingSlug}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
