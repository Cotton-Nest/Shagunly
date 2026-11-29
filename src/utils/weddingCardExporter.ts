/**
 * Client-Side High-Resolution Wedding Card Canvas Renderer & Clickable PDF 1.4 Generator
 *
 * Mobile & WhatsApp Optimised (Default 9:16 — 1080 × 1920 px):
 * - Follows Section A (Traditional Opening) -> Section B (Couple Introduction) ->
 *   Section C (Wedding Details with Calendar & Location icons) -> Section D (Wedding Events) ->
 *   Section E (Your Blessings, Our Dreams + 220-280px Black-on-White QR + Highlighted URL Pill) ->
 *   Section F (ShagunShri | Shagun se sapno tak...)
 * - Content-aware vertical spacing: zero excessive blank space between wedding details and Shagun section.
 * - Mobile-first typography scale (Couple names 90-100px, Headings 46-54px, Date 42-48px,
 *   Venue/Events 36-42px, Messages 34-40px, URL 32-38px, Footer 28-32px on 1080×1920).
 * - Standards-compliant PDF 1.4 with clickable /Subtype /Link /URI annotation over the QR & URL pill.
 */
import {
  SavedWeddingCard,
  WEDDING_CARD_FORMATS,
  WeddingCardFormatSpec,
  resolveCardTemplate,
  WeddingCardTemplateSpec,
  formatCleanVenueAndCity,
  formatCleanCeremonyTitle,
  isValidDesignatedCouplePhoto,
} from '../data/weddingCardData';
import { drawQrCodeOnCanvas } from './qrCodeGenerator';
import { formatDisplayWeddingUrl } from './slugEngine';
import {
  containsDevanagariText,
  normalizeCardMultiPages,
  resolveInvitationQrPayload,
  type PersonalisedGuestInvitationItem,
} from './advancedInvitationEngine';

export interface RenderedPageCanvas {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  /** Bounding box in canvas pixels [x, y, width, height] for the clickable PDF hyperlink */
  clickableUrlRect: { x: number; y: number; width: number; height: number } | null;
}

function getHeadingFontStack(fontStyle: SavedWeddingCard['fontStyle']): string {
  switch (fontStyle) {
    case 'modern-editorial':
      return '"Poppins", "Plus Jakarta Sans", "Noto Serif Devanagari", sans-serif';
    case 'devanagari-classic':
      return '"Noto Serif Devanagari", "Cormorant Garamond", Georgia, serif';
    case 'classic-imperial':
    case 'cormorant-serif':
    default:
      return '"Cormorant Garamond", "Noto Serif Devanagari", Georgia, serif';
  }
}

const BODY_FONT_STACK = '"Poppins", "Plus Jakarta Sans", "Noto Serif Devanagari", sans-serif';

function isDarkTemplateBg(bg: string): boolean {
  const clean = (bg || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{3,6}$/.test(clean)) return false;
  const norm =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.slice(0, 6);
  const r = parseInt(norm.slice(0, 2), 16) / 255;
  const g = parseInt(norm.slice(2, 4), 16) / 255;
  const b = parseInt(norm.slice(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum < 0.36;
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

/**
 * Wraps text onto multiple lines within maxWidth, breaking overly long tokens (such as URLs)
 * cleanly at `/` or `-` so text never overflows or clips.
 */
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
    let currentLine = '';

    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          lines.push(currentLine);
          currentLine = '';
        }
        // If single word (e.g. long URL) exceeds maxWidth, break cleanly on '/' or '-' or characters
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk.length > 0) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          currentLine = chunk;
        } else {
          currentLine = word;
        }
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }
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
  const pad = Math.round(Math.min(W, H) * 0.042);
  const gold = card.accentGoldColor || template.accentGoldColor;
  const secondaryBg = card.secondaryBgColor || template.secondaryBgColor;

  ctx.save();

  // Primary background fill
  ctx.fillStyle = card.backgroundColor || template.backgroundColor;
  ctx.fillRect(0, 0, W, H);

  // Subtle inner panel surface
  ctx.fillStyle = secondaryBg;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, 24);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Double gold border & corner flourishes
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, 22);
  ctx.stroke();

  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(pad + 14, pad + 14, W - (pad + 14) * 2, H - (pad + 14) * 2, 16);
  ctx.stroke();

  // Elegant corner flourishes
  const corners = [
    [pad + 26, pad + 26],
    [W - pad - 26, pad + 26],
    [pad + 26, H - pad - 26],
    [W - pad - 26, H - pad - 26],
  ];
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = gold;
    ctx.fill();
  }

  ctx.restore();
}

function drawTopTraditionalSymbol(
  ctx: CanvasRenderingContext2D,
  gold: string,
  cx: number,
  cy: number,
  scale: number
): void {
  ctx.save();
  ctx.strokeStyle = gold;
  ctx.fillStyle = gold;
  ctx.lineWidth = 2.2 * scale;

  // Center auspicious lotus / kalash crest
  ctx.beginPath();
  ctx.moveTo(cx, cy - 22 * scale);
  ctx.quadraticCurveTo(cx + 18 * scale, cy - 4 * scale, cx, cy + 14 * scale);
  ctx.quadraticCurveTo(cx - 18 * scale, cy - 4 * scale, cx, cy - 22 * scale);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx, cy + 14 * scale);
  ctx.quadraticCurveTo(cx + 28 * scale, cy - 8 * scale, cx + 36 * scale, cy + 8 * scale);
  ctx.quadraticCurveTo(cx + 18 * scale, cy + 18 * scale, cx, cy + 14 * scale);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx, cy + 14 * scale);
  ctx.quadraticCurveTo(cx - 28 * scale, cy - 8 * scale, cx - 36 * scale, cy + 8 * scale);
  ctx.quadraticCurveTo(cx - 18 * scale, cy + 18 * scale, cx, cy + 14 * scale);
  ctx.stroke();

  // Wing lines + dots
  ctx.beginPath();
  ctx.moveTo(cx - 170 * scale, cy + 2 * scale);
  ctx.lineTo(cx - 52 * scale, cy + 2 * scale);
  ctx.moveTo(cx + 52 * scale, cy + 2 * scale);
  ctx.lineTo(cx + 170 * scale, cy + 2 * scale);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx - 44 * scale, cy + 2 * scale, 3.5 * scale, 0, Math.PI * 2);
  ctx.arc(cx + 44 * scale, cy + 2 * scale, 3.5 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGoldDiamondDivider(
  ctx: CanvasRenderingContext2D,
  gold: string,
  cx: number,
  y: number,
  halfSpan: number
): void {
  ctx.save();
  ctx.strokeStyle = gold;
  ctx.fillStyle = gold;
  ctx.lineWidth = 1.8;

  ctx.beginPath();
  ctx.moveTo(cx - halfSpan, y);
  ctx.lineTo(cx - 16, y);
  ctx.moveTo(cx + 16, y);
  ctx.lineTo(cx + halfSpan, y);
  ctx.stroke();

  // Center diamond
  ctx.beginPath();
  ctx.moveTo(cx, y - 7);
  ctx.lineTo(cx + 7, y);
  ctx.lineTo(cx, y + 7);
  ctx.lineTo(cx - 7, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCalendarIcon(
  ctx: CanvasRenderingContext2D,
  gold: string,
  x: number,
  y: number,
  size: number
): void {
  ctx.save();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2.4;
  const r = size / 2;
  ctx.beginPath();
  ctx.roundRect(x - r, y - r, size, size, 5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - r, y - r * 0.25);
  ctx.lineTo(x + r, y - r * 0.25);
  ctx.moveTo(x - r * 0.45, y - r - 4);
  ctx.lineTo(x - r * 0.45, y - r + 4);
  ctx.moveTo(x + r * 0.45, y - r - 4);
  ctx.lineTo(x + r * 0.45, y - r + 4);
  ctx.stroke();
  ctx.restore();
}

function drawLocationPinIcon(
  ctx: CanvasRenderingContext2D,
  gold: string,
  x: number,
  y: number,
  size: number
): void {
  ctx.save();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2.4;
  const r = size * 0.38;
  ctx.beginPath();
  ctx.arc(x, y - r * 0.3, r, Math.PI, 0, false);
  ctx.quadraticCurveTo(x + r, y + r * 0.6, x, y + r * 1.45);
  ctx.quadraticCurveTo(x - r, y + r * 0.6, x - r, y - r * 0.3);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x, y - r * 0.3, r * 0.38, 0, Math.PI * 2);
  ctx.fillStyle = gold;
  ctx.fill();
  ctx.restore();
}

function drawShagunShriFooterBranding(
  ctx: CanvasRenderingContext2D,
  card: SavedWeddingCard,
  template: WeddingCardTemplateSpec,
  W: number,
  footerY: number,
  scale: number,
  allowBrandingRemoval = false
): void {
  if (card.hideShagunShriBranding && allowBrandingRemoval) {
    return;
  }
  ctx.save();
  const gold = card.accentGoldColor || template.accentGoldColor || '#D4AF37';
  const bg = card.backgroundColor || template.backgroundColor;
  const isDark = isDarkTemplateBg(bg);
  const brandColor = isDark ? '#FAF7F2' : '#782F40';
  const taglineColor = isDark ? '#EEDCC7' : '#9C6A2C';

  // Subtle divider line above footer
  ctx.strokeStyle = gold;
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(W * 0.18, footerY - 36 * scale);
  ctx.lineTo(W * 0.82, footerY - 36 * scale);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Section F — ShagunShri | Shagun se sapno tak... (28–32px on 1080×1920)
  const fontSize = Math.round(30 * scale);
  ctx.font = `700 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  const brandText = 'ShagunShri';
  const sepText = '  |  ';
  const taglineText = 'Shagun se sapno tak...';

  const brandW = ctx.measureText(brandText).width;
  const sepW = ctx.measureText(sepText).width;
  ctx.font = `600 italic ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  const tagW = ctx.measureText(taglineText).width;

  const totalW = brandW + sepW + tagW;
  let startX = (W - totalW) / 2;

  ctx.textAlign = 'left';
  ctx.font = `700 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillStyle = brandColor;
  ctx.fillText(brandText, startX, footerY);
  startX += brandW;

  ctx.fillStyle = gold;
  ctx.fillText(sepText, startX, footerY);
  startX += sepW;

  ctx.font = `600 italic ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillStyle = taglineColor;
  ctx.fillText(taglineText, startX, footerY);

  ctx.restore();
}

export async function renderWeddingCardPageToCanvas(
  card: SavedWeddingCard,
  formatSpec: WeddingCardFormatSpec,
  template: WeddingCardTemplateSpec,
  pageIndex = 0, // 0 = single page (or page 1 of multi-page), 1..7 = multi-page deck pages
  options?: { allowBrandingRemoval?: boolean }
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

  // Base scale relative to 1080px width and aspect ratio
  const widthScale = W / 1080;
  const heightRatio = H / W; // 1.777 for 9:16, 1.25 for 4:5, 1.0 for 1:1
  const aspectDensityScale =
    heightRatio >= 1.65 ? 1.0 : heightRatio >= 1.2 ? 0.84 : heightRatio >= 0.95 ? 0.72 : 0.65;
  const userScale =
    card.fontSizeScale === 'small' ? 0.93 : card.fontSizeScale === 'large' ? 1.07 : 1.0;
  const S = widthScale * aspectDensityScale * userScale;

  const pad = Math.round(Math.min(W, H) * 0.042);
  const innerPadX = pad + Math.round(48 * widthScale);
  const contentWidth = W - innerPadX * 2;
  const centerX = W / 2;

  const headingFont = getHeadingFontStack(card.fontStyle);
  const bg = card.backgroundColor || template.backgroundColor;
  const isDark = isDarkTemplateBg(bg);
  const primaryText = card.primaryTextColor || template.primaryTextColor;
  const secondaryText = card.secondaryTextColor || template.secondaryTextColor;
  const gold = card.accentGoldColor || template.accentGoldColor;

  drawTemplateBorderAndOrnaments(ctx, card, template, W, H);

  const effectiveLayoutMode =
    card.layoutMode ||
    (card.cardMode === 'multi-page' || formatSpec.id === 'multi-page'
      ? 'multi-page'
      : 'detailed');
  const isMulti =
    effectiveLayoutMode === 'multi-page' ||
    card.cardMode === 'multi-page' ||
    formatSpec.id === 'multi-page';
  const isCompactMode = effectiveLayoutMode === 'compact' && !isMulti;

  // Typography Scale (Section 4 specification for 1080×1920):
  // Couple names: 90–100px
  // Section headings: 46–54px
  // Wedding date: 42–48px
  // Venue and event details: 36–42px
  // Invitation message: 34–40px
  // Shagun request message: 34–38px
  // Website URL: 32–38px
  // Footer branding: 28–32px
  const fInvocation = Math.round(34 * S);
  const fParents = Math.round(32 * S);
  const fHostMsg = Math.round(34 * S);
  let fCoupleNames = Math.round(92 * S);
  const fInviteMsg = Math.round(35 * S);
  const fSectionHead = Math.round(48 * S);
  const fWeddingDate = Math.round(43 * S);
  const fVenue = Math.round(36 * S);
  const fEventTitle = Math.round(38 * S);
  const fEventMeta = Math.round(31 * S);
  const fShagunMsg = Math.round(34 * S);
  const fQrCaption = Math.round(31 * S);
  const fWebsiteUrl = Math.round(33 * S);

  // Pre-load designated couple photo if enabled (never load wishlist product images!)
  const hasValidPhoto =
    card.showCouplePhoto &&
    !isCompactMode &&
    isValidDesignatedCouplePhoto(card.couplePhotoUrl);
  const loadedCoupleImg =
    hasValidPhoto && (!isMulti || pageIndex === 0)
      ? await loadImageElement(card.couplePhotoUrl)
      : null;

  const photoRadius = Math.round(105 * S);

  // Deduplicated venue & city
  const { venueLine, cityLine, combinedLine } = formatCleanVenueAndCity(
    card.weddingVenue,
    card.city
  );

  // Clean display URL without https:// prefix + safe validated QR destination
  const resolvedQr = resolveInvitationQrPayload({ card });
  const qrPayloadUrl = resolvedQr.resolvedUrl;
  const displayUrl = formatDisplayWeddingUrl(card.personalisedWebsiteUrl);
  const hasHindiText = containsDevanagariText(
    `${card.coupleNamesDisplay} ${card.invitationWording} ${card.shagunRequestMessage} ${card.auspiciousInvocation}`
  );
  const devanagariPadFactor = hasHindiText ? 1.12 : 1.0;

  // QR Code size: 220–280px on 1080px-wide card (Section 7)
  const baseQrPx =
    card.qrCodeSize === 'small' ? 220 : card.qrCodeSize === 'large' ? 275 : 245;
  const qrBoxDim = Math.round(baseQrPx * S);

  let clickableUrlRect: { x: number; y: number; width: number; height: number } | null = null;
  const footerBaselineY = H - pad - Math.round(34 * widthScale);
  const availableTopY = pad + Math.round(44 * widthScale);
  const availableBottomY = footerBaselineY - Math.round(58 * S);

  ctx.textAlign = 'center';

  const customMultiPages = isMulti ? normalizeCardMultiPages(card, 8) : [];
  const activeMultiPage = isMulti ? customMultiPages[pageIndex] : undefined;

  // =========================================================================
  // MULTI-PAGE CUSTOM DECK PAGES (PAGES 2..8 WITH CEREMONY, SHAGUN & RSVP)
  // =========================================================================
  if (isMulti && pageIndex >= 1 && activeMultiPage) {
    if (activeMultiPage.kind === 'shagun_wishlist' || activeMultiPage.kind === 'rsvp_directions') {
      let y = availableTopY + Math.round(42 * S);
      if (card.showFloralIllustrations) {
        drawTopTraditionalSymbol(ctx, gold, centerX, y, S);
        y += Math.round(54 * S);
      }
      if (card.showAuspiciousInvocation !== false && card.auspiciousInvocation) {
        ctx.fillStyle = gold;
        ctx.font = `600 ${fInvocation}px "Noto Serif Devanagari", ${headingFont}`;
        ctx.fillText(card.auspiciousInvocation, centerX, y);
        y += Math.round(58 * S * devanagariPadFactor);
      }

      ctx.fillStyle = primaryText;
      ctx.font = `700 ${Math.round(72 * S)}px ${headingFont}`;
      const coupleDisplay =
        card.coupleNamesDisplay || `${card.partnerOneName} & ${card.partnerTwoName}`;
      ctx.fillText(coupleDisplay, centerX, y);
      y += Math.round(30 * S);
      drawGoldDiamondDivider(ctx, gold, centerX, y, Math.round(180 * S));
      y += Math.round(68 * S);

      const boxX = innerPadX;
      const boxW = contentWidth;
      const boxH = Math.min(availableBottomY - y, Math.round(900 * S));

      ctx.save();
      ctx.fillStyle = isDark ? 'rgba(18, 8, 16, 0.56)' : 'rgba(255, 255, 255, 0.88)';
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(boxX, y, boxW, boxH, 24);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      let innerY = y + Math.round(76 * S);
      ctx.fillStyle = isDark ? gold : primaryText;
      ctx.font = `700 ${Math.round(50 * S)}px ${headingFont}`;
      ctx.fillText(activeMultiPage.title || card.shagunSectionTitle || 'Your Blessings, Our Dreams', centerX, innerY);
      innerY += Math.round(56 * S);

      const bodyCopy = activeMultiPage.bodyText || card.shagunRequestMessage;
      if (bodyCopy) {
        ctx.fillStyle = isDark ? primaryText : secondaryText;
        ctx.font = `500 ${Math.round(35 * S)}px ${BODY_FONT_STACK}`;
        const msgLines = wrapCanvasText(ctx, bodyCopy, boxW - Math.round(90 * S));
        for (const line of msgLines.slice(0, 4)) {
          ctx.fillText(line, centerX, innerY);
          innerY += Math.round(48 * S * devanagariPadFactor);
        }
        innerY += Math.round(22 * S);
      }

      if (card.showQrCode) {
        const largeQr = Math.round(275 * S);
        const qrX = centerX - largeQr / 2;
        drawQrCodeOnCanvas(ctx, qrPayloadUrl, qrX, innerY, largeQr, '#000000', '#FFFFFF', gold);
        innerY += largeQr + Math.round(44 * S);
      }

      if (activeMultiPage.subtitle || card.qrCodeCaption) {
        ctx.fillStyle = secondaryText;
        ctx.font = `500 ${fQrCaption}px ${BODY_FONT_STACK}`;
        ctx.fillText(activeMultiPage.subtitle || card.qrCodeCaption, centerX, innerY);
        innerY += Math.round(32 * S);
      }

      if (card.showWebsiteUrl && displayUrl) {
        ctx.font = `700 ${fWebsiteUrl}px ${BODY_FONT_STACK}`;
        const urlLines = wrapCanvasText(ctx, displayUrl, boxW - Math.round(110 * S)).slice(0, 2);
        const pillPadX = Math.round(36 * S);
        const pillPadY = Math.round(15 * S);
        const lineH = Math.round(40 * S);
        const maxLineW = Math.max(...urlLines.map((l) => ctx.measureText(l).width), 240);
        const pillW = Math.min(boxW - Math.round(48 * S), maxLineW + pillPadX * 2);
        const pillH = urlLines.length * lineH + pillPadY * 2;
        const pillX = centerX - pillW / 2;
        const pillY = innerY;

        ctx.save();
        ctx.fillStyle = isDark ? gold : '#782F40';
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, Math.round(pillH / 2));
        ctx.fill();

        ctx.fillStyle = isDark ? '#240812' : '#FAF7F2';
        let textY = pillY + pillPadY + Math.round(fWebsiteUrl * 0.84);
        for (const uLine of urlLines) {
          ctx.fillText(uLine, centerX, textY);
          textY += lineH;
        }
        ctx.restore();
      }

      clickableUrlRect = { x: boxX, y, width: boxW, height: boxH };
      drawShagunShriFooterBranding(
        ctx,
        card,
        template,
        W,
        footerBaselineY,
        S,
        Boolean(options?.allowBrandingRemoval)
      );
      return { canvas, width: W, height: H, clickableUrlRect };
    }

    // Ceremony or Schedule Multi-Page Screen
    let y = availableTopY + Math.round(35 * S);
    if (card.showFloralIllustrations) {
      drawTopTraditionalSymbol(ctx, gold, centerX, y, S);
      y += Math.round(52 * S);
    }
    if (card.showAuspiciousInvocation !== false && card.auspiciousInvocation) {
      ctx.fillStyle = gold;
      ctx.font = `600 ${fInvocation}px "Noto Serif Devanagari", ${headingFont}`;
      ctx.fillText(card.auspiciousInvocation, centerX, y);
      y += Math.round(56 * S * devanagariPadFactor);
    }

    ctx.fillStyle = primaryText;
    ctx.font = `700 ${Math.round(70 * S)}px ${headingFont}`;
    const coupleDisplay =
      card.coupleNamesDisplay || `${card.partnerOneName} & ${card.partnerTwoName}`;
    ctx.fillText(coupleDisplay, centerX, y);
    y += Math.round(28 * S);
    drawGoldDiamondDivider(ctx, gold, centerX, y, Math.round(180 * S));
    y += Math.round(58 * S);

    ctx.fillStyle = gold;
    ctx.font = `700 ${fSectionHead}px ${headingFont}`;
    ctx.fillText(activeMultiPage.title || 'Ceremony Details', centerX, y);
    y += Math.round(52 * S);

    if (activeMultiPage.kind === 'ceremony') {
      const boxH = Math.round(620 * S);
      ctx.save();
      ctx.fillStyle = isDark ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.82)';
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(innerPadX, y, contentWidth, boxH, 22);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      let ey = y + Math.round(92 * S);
      ctx.fillStyle = primaryText;
      ctx.font = `700 ${Math.round(54 * S)}px ${headingFont}`;
      ctx.fillText(
        formatCleanCeremonyTitle(activeMultiPage.eventTitle || activeMultiPage.title),
        centerX,
        ey
      );
      ey += Math.round(72 * S);

      ctx.fillStyle = secondaryText;
      ctx.font = `600 ${Math.round(38 * S)}px ${BODY_FONT_STACK}`;
      const dateTimeLine = [activeMultiPage.eventDate, activeMultiPage.eventTime]
        .filter(Boolean)
        .join('  ·  ');
      if (dateTimeLine) {
        ctx.fillText(dateTimeLine, centerX, ey);
        ey += Math.round(58 * S);
      }

      if (activeMultiPage.eventVenue) {
        ctx.font = `500 ${Math.round(35 * S)}px ${BODY_FONT_STACK}`;
        const vLines = wrapCanvasText(
          ctx,
          activeMultiPage.eventVenue,
          contentWidth - Math.round(80 * S)
        ).slice(0, 2);
        for (const vl of vLines) {
          ctx.fillText(vl, centerX, ey);
          ey += Math.round(48 * S * devanagariPadFactor);
        }
        ey += Math.round(16 * S);
      }

      if (activeMultiPage.dressCode) {
        ctx.fillStyle = gold;
        ctx.font = `600 ${Math.round(32 * S)}px ${BODY_FONT_STACK}`;
        ctx.fillText(`Attire: ${activeMultiPage.dressCode}`, centerX, ey);
        ey += Math.round(54 * S);
      }

      if (activeMultiPage.bodyText) {
        ctx.fillStyle = secondaryText;
        ctx.font = `400 ${Math.round(33 * S)}px ${BODY_FONT_STACK}`;
        const descLines = wrapCanvasText(
          ctx,
          activeMultiPage.bodyText,
          contentWidth - Math.round(90 * S)
        ).slice(0, 4);
        for (const dl of descLines) {
          ctx.fillText(dl, centerX, ey);
          ey += Math.round(46 * S * devanagariPadFactor);
        }
      }
    } else {
      const eventsToShow = card.events.slice(0, 5);
      for (const ev of eventsToShow) {
        const cardBoxH = Math.round(168 * S);
        ctx.save();
        ctx.fillStyle = isDark ? 'rgba(0,0,0,0.24)' : 'rgba(255,255,255,0.74)';
        ctx.strokeStyle = gold;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(innerPadX, y, contentWidth, cardBoxH, 18);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        let ey = y + Math.round(48 * S);
        ctx.fillStyle = primaryText;
        ctx.font = `700 ${Math.round(40 * S)}px ${headingFont}`;
        ctx.fillText(formatCleanCeremonyTitle(ev.eventName), centerX, ey);
        ey += Math.round(42 * S);

        ctx.fillStyle = secondaryText;
        ctx.font = `500 ${Math.round(33 * S)}px ${BODY_FONT_STACK}`;
        ctx.fillText([ev.date, ev.time].filter(Boolean).join('  |  '), centerX, ey);
        ey += Math.round(38 * S);

        const evSub = [
          formatCleanVenueAndCity(ev.venue, '').venueLine,
          ev.dressCode ? `Dress Code: ${ev.dressCode}` : '',
        ]
          .filter(Boolean)
          .join('  ·  ');
        if (evSub) {
          ctx.fillStyle = gold;
          ctx.font = `500 ${Math.round(29 * S)}px ${BODY_FONT_STACK}`;
          ctx.fillText(evSub, centerX, ey);
        }

        y += cardBoxH + Math.round(24 * S);
      }
    }

    drawShagunShriFooterBranding(
      ctx,
      card,
      template,
      W,
      footerBaselineY,
      S,
      Boolean(options?.allowBrandingRemoval)
    );
    return { canvas, width: W, height: H, clickableUrlRect: null };
  }

  // =========================================================================
  // SINGLE-PAGE (OR PAGE 1 OF MULTI-PAGE): CONTENT-AWARE ZERO-BLANK-SPACE FLOW
  // =========================================================================

  // 1. Pre-measure text lines and active section heights so we can distribute
  //    vertical space evenly with zero large empty gaps!
  const coupleDisplay =
    card.coupleNamesDisplay || `${card.partnerOneName} & ${card.partnerTwoName}`;

  // Auto-fit couple names font size (90–100px default on 1080×1920) so long names never clip
  ctx.font = `700 ${fCoupleNames}px ${headingFont}`;
  while (ctx.measureText(coupleDisplay).width > contentWidth - 20 && fCoupleNames > Math.round(52 * S)) {
    fCoupleNames -= 2;
    ctx.font = `700 ${fCoupleNames}px ${headingFont}`;
  }

  ctx.font = `500 ${fParents}px ${BODY_FONT_STACK}`;
  const parentsCombined =
    !isCompactMode && (card.partnerOneParents || card.partnerTwoParents)
      ? [card.partnerOneParents, card.partnerTwoParents].filter(Boolean).join('  &  ')
      : '';
  const parentsLines = parentsCombined
    ? wrapCanvasText(ctx, parentsCombined, contentWidth).slice(0, 2)
    : [];

  ctx.font = `400 ${fHostMsg}px ${BODY_FONT_STACK}`;
  const hostLines =
    !isCompactMode && card.familyHostLine
      ? wrapCanvasText(ctx, card.familyHostLine, contentWidth * 0.94).slice(0, 2)
      : [];

  ctx.font = `italic 500 ${fInviteMsg}px ${headingFont}`;
  const inviteLines = card.invitationWording
    ? wrapCanvasText(ctx, card.invitationWording, contentWidth * 0.92).slice(0, 2)
    : [];

  ctx.font = `500 ${fVenue}px ${BODY_FONT_STACK}`;
  const venueWrapped = combinedLine
    ? wrapCanvasText(ctx, combinedLine, contentWidth - Math.round(90 * S)).slice(0, 2)
    : [];

  const showEventsOnThisPage =
    !isMulti && !isCompactMode && card.showEventsSection && card.events.length > 0;
  const displayedEvents = showEventsOnThisPage ? card.events.slice(0, 3) : [];

  const showShagunOnThisPage = !isMulti && card.shagunSectionEnabled;
  ctx.font = `400 ${fShagunMsg}px ${BODY_FONT_STACK}`;
  const shagunMsgLines =
    showShagunOnThisPage && card.shagunRequestMessage
      ? wrapCanvasText(ctx, card.shagunRequestMessage, contentWidth - Math.round(80 * S)).slice(0, 3)
      : [];

  ctx.font = `700 ${fWebsiteUrl}px ${BODY_FONT_STACK}`;
  const urlLines =
    showShagunOnThisPage && card.showWebsiteUrl && displayUrl
      ? wrapCanvasText(ctx, displayUrl, contentWidth - Math.round(110 * S)).slice(0, 2)
      : [];

  // Calculate intrinsic heights of each active section
  let hSectionA = 0;
  if (card.showFloralIllustrations) hSectionA += Math.round(44 * S);
  if (card.showAuspiciousInvocation !== false && card.auspiciousInvocation) {
    hSectionA += Math.round(44 * S);
  }
  if (parentsLines.length > 0) hSectionA += parentsLines.length * Math.round(38 * S);
  if (hostLines.length > 0) hSectionA += hostLines.length * Math.round(40 * S);

  let hSectionB = 0;
  if (loadedCoupleImg) hSectionB += photoRadius * 2 + Math.round(28 * S);
  hSectionB += fCoupleNames + Math.round(26 * S); // Couple names + divider
  if (inviteLines.length > 0) hSectionB += inviteLines.length * Math.round(42 * S);

  const hSectionC =
    Math.round(52 * S) +
    (venueWrapped.length > 0 ? venueWrapped.length * Math.round(42 * S) + Math.round(14 * S) : 0);

  const hSectionD = showEventsOnThisPage ? Math.round(195 * S) : 0;

  let hSectionE = 0;
  if (showShagunOnThisPage) {
    hSectionE += Math.round(72 * S); // Box top pad + heading
    if (shagunMsgLines.length > 0) {
      hSectionE += shagunMsgLines.length * Math.round(42 * S) + Math.round(14 * S);
    }
    if (card.showQrCode) {
      hSectionE += qrBoxDim + Math.round(26 * S);
    }
    if (card.qrCodeCaption && (card.showQrCode || card.showWebsiteUrl)) {
      hSectionE += Math.round(38 * S);
    }
    if (urlLines.length > 0) {
      hSectionE += urlLines.length * Math.round(40 * S) + Math.round(44 * S);
    }
    hSectionE += Math.round(24 * S); // Box bottom pad
  }

  const activeSectionCount =
    (hSectionA > 0 ? 1 : 0) +
    1 + // Section B
    1 + // Section C
    (hSectionD > 0 ? 1 : 0) +
    (hSectionE > 0 ? 1 : 0);

  const totalIntrinsicHeight = hSectionA + hSectionB + hSectionC + hSectionD + hSectionE;
  const totalAvailableHeight = availableBottomY - availableTopY;
  const extraSpace = Math.max(Math.round(36 * S), totalAvailableHeight - totalIntrinsicHeight);

  // Distribute extra vertical space evenly across top margin, bottom margin, and inter-section gaps
  // so there is NEVER a blank void between Wedding Details and the Shagun section!
  const sectionGap = Math.min(
    Math.round(44 * S),
    Math.max(Math.round(18 * S), Math.round(extraSpace / (activeSectionCount + 1.4)))
  );
  const usedHeightWithGaps =
    totalIntrinsicHeight + sectionGap * Math.max(1, activeSectionCount - 1);
  let cursorY =
    availableTopY + Math.max(Math.round(14 * S), Math.round((totalAvailableHeight - usedHeightWithGaps) / 2));

  // -------------------------------------------------------------------------
  // DRAW SECTION A — TRADITIONAL OPENING
  // -------------------------------------------------------------------------
  if (card.showFloralIllustrations) {
    drawTopTraditionalSymbol(ctx, gold, centerX, cursorY + Math.round(14 * S), S);
    cursorY += Math.round(46 * S);
  }

  if (card.showAuspiciousInvocation !== false && card.auspiciousInvocation) {
    ctx.fillStyle = gold;
    ctx.font = `600 ${fInvocation}px "Noto Serif Devanagari", ${headingFont}`;
    ctx.fillText(card.auspiciousInvocation, centerX, cursorY + Math.round(24 * S));
    cursorY += Math.round(44 * S);
  }

  if (parentsLines.length > 0) {
    ctx.fillStyle = secondaryText;
    ctx.font = `500 ${fParents}px ${BODY_FONT_STACK}`;
    for (const line of parentsLines) {
      cursorY += Math.round(36 * S);
      ctx.fillText(line, centerX, cursorY);
    }
    cursorY += Math.round(6 * S);
  }

  if (hostLines.length > 0) {
    ctx.fillStyle = secondaryText;
    ctx.font = `400 ${fHostMsg}px ${BODY_FONT_STACK}`;
    for (const line of hostLines) {
      cursorY += Math.round(38 * S);
      ctx.fillText(line, centerX, cursorY);
    }
  }

  if (hSectionA > 0) {
    cursorY += sectionGap;
  }

  // -------------------------------------------------------------------------
  // DRAW SECTION B — COUPLE INTRODUCTION
  // -------------------------------------------------------------------------
  if (loadedCoupleImg) {
    const photoCy = cursorY + photoRadius;
    ctx.save();
    // Outer decorative gold halo ring
    ctx.beginPath();
    ctx.arc(centerX, photoCy, photoRadius + Math.round(8 * S), 0, Math.PI * 2);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Inner gold ring
    ctx.beginPath();
    ctx.arc(centerX, photoCy, photoRadius + Math.round(2 * S), 0, Math.PI * 2);
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Circular couple portrait clip
    ctx.beginPath();
    ctx.arc(centerX, photoCy, photoRadius, 0, Math.PI * 2);
    ctx.clip();
    const aspect = loadedCoupleImg.width / loadedCoupleImg.height;
    let drawW = photoRadius * 2;
    let drawH = photoRadius * 2;
    if (aspect > 1) {
      drawW = drawH * aspect;
    } else {
      drawH = drawW / aspect;
    }
    ctx.drawImage(
      loadedCoupleImg,
      centerX - drawW / 2,
      photoCy - drawH / 2,
      drawW,
      drawH
    );
    ctx.restore();
    cursorY += photoRadius * 2 + Math.round(26 * S);
  }

  // Both Partners' Names (90–100px on 1080×1920)
  cursorY += Math.round(fCoupleNames * 0.84);
  ctx.fillStyle = primaryText;
  ctx.font = `700 ${fCoupleNames}px ${headingFont}`;
  ctx.fillText(coupleDisplay, centerX, cursorY);

  // Decorative Gold Divider Beneath Names
  cursorY += Math.round(22 * S);
  drawGoldDiamondDivider(ctx, gold, centerX, cursorY, Math.round(185 * S));
  cursorY += Math.round(12 * S);

  // Short Personalised Welcome Message
  if (inviteLines.length > 0) {
    ctx.fillStyle = secondaryText;
    ctx.font = `italic 500 ${fInviteMsg}px ${headingFont}`;
    for (const line of inviteLines) {
      cursorY += Math.round(40 * S);
      ctx.fillText(line, centerX, cursorY);
    }
  }

  cursorY += sectionGap;

  // -------------------------------------------------------------------------
  // DRAW SECTION C — WEDDING DETAILS (With Calendar & Location Pin Icons)
  // -------------------------------------------------------------------------
  const dateTimeStr = [card.weddingDate, card.weddingTime].filter(Boolean).join('  |  ');
  ctx.font = `600 ${fWeddingDate}px ${BODY_FONT_STACK}`;
  const dtWidth = ctx.measureText(dateTimeStr).width;
  const calIconSize = Math.round(32 * S);

  cursorY += Math.round(fWeddingDate * 0.85);
  drawCalendarIcon(
    ctx,
    gold,
    centerX - dtWidth / 2 - calIconSize * 0.85,
    cursorY - Math.round(fWeddingDate * 0.32),
    calIconSize
  );
  ctx.fillStyle = primaryText;
  ctx.fillText(dateTimeStr, centerX + calIconSize * 0.35, cursorY);

  if (venueWrapped.length > 0) {
    ctx.font = `500 ${fVenue}px ${BODY_FONT_STACK}`;
    ctx.fillStyle = secondaryText;
    const firstLineW = ctx.measureText(venueWrapped[0]).width;
    const pinSize = Math.round(30 * S);

    cursorY += Math.round(44 * S);
    drawLocationPinIcon(
      ctx,
      gold,
      centerX - firstLineW / 2 - pinSize * 0.75,
      cursorY - Math.round(fVenue * 0.32),
      pinSize
    );
    ctx.fillText(venueWrapped[0], centerX + pinSize * 0.25, cursorY);

    for (let i = 1; i < venueWrapped.length; i++) {
      cursorY += Math.round(40 * S);
      ctx.fillText(venueWrapped[i], centerX, cursorY);
    }
  }

  cursorY += sectionGap;

  // -------------------------------------------------------------------------
  // DRAW SECTION D — WEDDING EVENTS (Compact Structured Layout)
  // -------------------------------------------------------------------------
  if (showEventsOnThisPage && displayedEvents.length > 0) {
    // Heading: Wedding Events with ornamental wing lines
    const evHeadY = cursorY + Math.round(fSectionHead * 0.75);
    ctx.fillStyle = gold;
    ctx.font = `700 ${fSectionHead}px ${headingFont}`;
    ctx.fillText('Wedding Events', centerX, evHeadY);

    const headW = ctx.measureText('Wedding Events').width;
    ctx.save();
    ctx.strokeStyle = gold;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(innerPadX + 20, evHeadY - Math.round(fSectionHead * 0.28));
    ctx.lineTo(centerX - headW / 2 - 22, evHeadY - Math.round(fSectionHead * 0.28));
    ctx.moveTo(centerX + headW / 2 + 22, evHeadY - Math.round(fSectionHead * 0.28));
    ctx.lineTo(W - innerPadX - 20, evHeadY - Math.round(fSectionHead * 0.28));
    ctx.stroke();
    ctx.restore();

    cursorY = evHeadY + Math.round(18 * S);

    // Structured multi-column events bar
    const evBoxH = Math.round(128 * S);
    ctx.save();
    ctx.fillStyle = isDark ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.68)';
    ctx.strokeStyle = `${gold}88`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(innerPadX, cursorY, contentWidth, evBoxH, 16);
    ctx.fill();
    ctx.stroke();

    const colCount = displayedEvents.length;
    const colW = contentWidth / colCount;

    for (let i = 0; i < colCount; i++) {
      const ev = displayedEvents[i];
      const colCenterX = innerPadX + colW * i + colW / 2;

      if (i > 0) {
        ctx.strokeStyle = `${gold}55`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(innerPadX + colW * i, cursorY + Math.round(18 * S));
        ctx.lineTo(innerPadX + colW * i, cursorY + evBoxH - Math.round(18 * S));
        ctx.stroke();
      }

      const cleanEvName = formatCleanCeremonyTitle(ev.eventName);
      ctx.fillStyle = primaryText;
      ctx.font = `700 ${fEventTitle}px ${headingFont}`;
      ctx.fillText(cleanEvName, colCenterX, cursorY + Math.round(48 * S));

      ctx.fillStyle = secondaryText;
      ctx.font = `500 ${fEventMeta}px ${BODY_FONT_STACK}`;
      const dateOrTime = [ev.date, ev.time].filter(Boolean).join(' · ');
      const wrappedMeta = wrapCanvasText(ctx, dateOrTime, colW - Math.round(24 * S)).slice(0, 2);
      let metaY = cursorY + Math.round(86 * S);
      for (const mLine of wrappedMeta) {
        ctx.fillText(mLine, colCenterX, metaY);
        metaY += Math.round(33 * S);
      }
    }
    ctx.restore();

    cursorY += evBoxH + sectionGap;
  }

  // -------------------------------------------------------------------------
  // DRAW SECTION E — YOUR BLESSINGS, OUR DREAMS + QR + HIGHLIGHTED URL PILL
  // -------------------------------------------------------------------------
  if (showShagunOnThisPage) {
    const boxX = innerPadX;
    const boxW = contentWidth;
    const boxY = cursorY;
    const boxH = Math.min(availableBottomY - boxY, hSectionE);

    // Ornate double-bordered Shagun frame
    ctx.save();
    ctx.fillStyle = isDark ? 'rgba(36, 7, 16, 0.58)' : 'rgba(255, 255, 255, 0.85)';
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 20);
    ctx.fill();
    ctx.stroke();

    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(boxX + 8, boxY + 8, boxW - 16, boxH - 16, 15);
    ctx.stroke();
    ctx.restore();

    let innerY = boxY + Math.round(52 * S);

    // Heading: Your Blessings, Our Dreams
    const shagunTitle = card.shagunSectionTitle || 'Your Blessings, Our Dreams';
    ctx.fillStyle = isDark ? gold : primaryText;
    ctx.font = `700 ${fSectionHead}px ${headingFont}`;
    ctx.fillText(shagunTitle, centerX, innerY);
    innerY += Math.round(14 * S);

    // Polite Shagun Message
    if (shagunMsgLines.length > 0) {
      ctx.fillStyle = isDark ? primaryText : secondaryText;
      ctx.font = `400 ${fShagunMsg}px ${BODY_FONT_STACK}`;
      for (const line of shagunMsgLines) {
        innerY += Math.round(40 * S);
        ctx.fillText(line, centerX, innerY);
      }
      innerY += Math.round(18 * S);
    } else {
      innerY += Math.round(16 * S);
    }

    // Scannable Black-on-White QR Code (220-280px on 1080px card)
    if (card.showQrCode) {
      const qrX =
        card.qrCodePosition === 'left'
          ? boxX + Math.round(46 * S)
          : card.qrCodePosition === 'right'
            ? boxX + boxW - qrBoxDim - Math.round(46 * S)
            : centerX - qrBoxDim / 2;

      drawQrCodeOnCanvas(
        ctx,
        qrPayloadUrl,
        qrX,
        innerY,
        qrBoxDim,
        '#000000',
        '#FFFFFF',
        gold
      );
      innerY += qrBoxDim + Math.round(34 * S);
    }

    // Caption: Scan or visit our wedding website
    if (card.qrCodeCaption && (card.showQrCode || card.showWebsiteUrl)) {
      ctx.fillStyle = secondaryText;
      ctx.font = `500 ${fQrCaption}px ${BODY_FONT_STACK}`;
      ctx.fillText(card.qrCodeCaption, centerX, innerY);
      innerY += Math.round(18 * S);
    }

    // Highlighted Rounded Website URL Container (Gold with deep maroon text for Royal Heritage)
    if (urlLines.length > 0) {
      ctx.font = `700 ${fWebsiteUrl}px ${BODY_FONT_STACK}`;
      const pillPadX = Math.round(34 * S);
      const pillPadY = Math.round(13 * S);
      const lineH = Math.round(38 * S);
      const maxLineW = Math.max(...urlLines.map((l) => ctx.measureText(l).width), 220);
      const pillW = Math.min(boxW - Math.round(44 * S), maxLineW + pillPadX * 2);
      const pillH = urlLines.length * lineH + pillPadY * 2;
      const pillX = centerX - pillW / 2;
      const pillY = innerY;

      ctx.save();
      ctx.fillStyle = isDark ? gold : '#782F40';
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, Math.round(pillH / 2));
      ctx.fill();

      ctx.fillStyle = isDark ? '#380C18' : '#FAF7F2';
      let textY = pillY + pillPadY + Math.round(fWebsiteUrl * 0.82);
      for (const uLine of urlLines) {
        ctx.fillText(uLine, centerX, textY);
        textY += lineH;
      }
      ctx.restore();
    }

    // Record clickable bounding box for PDF 1.4 Link Annotation
    clickableUrlRect = {
      x: boxX,
      y: boxY,
      width: boxW,
      height: boxH,
    };
  }

  // -------------------------------------------------------------------------
  // DRAW SECTION F — SHAGUNSHRI BRANDING
  // -------------------------------------------------------------------------
  drawShagunShriFooterBranding(
    ctx,
    card,
    template,
    W,
    footerBaselineY,
    S,
    Boolean(options?.allowBrandingRemoval)
  );

  return {
    canvas,
    width: W,
    height: H,
    clickableUrlRect,
  };
}

/**
 * Generates an in-memory Blob/File of the rendered wedding card for native Web Share API
 * (e.g., sharing the 1080×1920 WhatsApp JPG directly with the invitation text).
 */
export async function renderWeddingCardAsShareableFile(
  card: SavedWeddingCard,
  customTemplates?: WeddingCardTemplateSpec[]
): Promise<File | null> {
  try {
    const whatsappFormat =
      WEDDING_CARD_FORMATS.find((f) => f.id === 'portrait') || WEDDING_CARD_FORMATS[0];
    const template = resolveCardTemplate(card.templateId, customTemplates);
    const rendered = await renderWeddingCardPageToCanvas(card, whatsappFormat, template, 0);

    return await new Promise<File | null>((resolve) => {
      rendered.canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(null);
            return;
          }
          const file = new File(
            [blob],
            `shagunshri-invitation-${card.weddingSlug}.jpg`,
            { type: 'image/jpeg' }
          );
          resolve(file);
        },
        'image/jpeg',
        0.94
      );
    });
  } catch {
    return null;
  }
}

/**
 * Downloads the rendered Wedding Card as a high-resolution PNG or WhatsApp-optimised 1080×1920 JPG image.
 */
export async function exportWeddingCardAsImage(
  card: SavedWeddingCard,
  format: 'png' | 'jpg',
  customTemplates?: WeddingCardTemplateSpec[],
  pageIndex = 0,
  forceWhatsAppPortrait = false,
  options?: { allowBrandingRemoval?: boolean; maxMultiPages?: number }
): Promise<Blob | null> {
  const formatSpec = forceWhatsAppPortrait
    ? WEDDING_CARD_FORMATS.find((f) => f.id === 'portrait') || WEDDING_CARD_FORMATS[0]
    : WEDDING_CARD_FORMATS.find((f) => f.id === card.formatId) || WEDDING_CARD_FORMATS[0];
  const template = resolveCardTemplate(card.templateId, customTemplates);

  const rendered = await renderWeddingCardPageToCanvas(
    card,
    formatSpec,
    template,
    pageIndex,
    options
  );
  const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
  const quality = format === 'png' ? undefined : 0.94;

  return new Promise((resolve) => {
    rendered.canvas.toBlob(
      (blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          const ext = format === 'png' ? 'png' : 'jpg';
          const isMulti =
            card.layoutMode === 'multi-page' ||
            card.cardMode === 'multi-page' ||
            card.formatId === 'multi-page';
          const pageSuffix = isMulti ? `-page-${pageIndex + 1}` : '';
          const waSuffix = forceWhatsAppPortrait ? '-whatsapp-1080x1920' : '';
          link.href = url;
          link.download = `shagunshri-invitation-${card.weddingSlug}${waSuffix}${pageSuffix}.${ext}`;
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
 * 1. High-resolution rendered wedding card page(s) (1 page for single-page, 3–8 pages for multi-page)
 * 2. Interactive PDF `/Subtype /Link` `/A << /Type /Action /S /URI /URI (https://.../w/slug) >>`
 *    clickable hyperlink annotation over the couple's personalised wedding website URL and QR code!
 */
export async function exportWeddingCardAsClickablePdf(
  card: SavedWeddingCard,
  customTemplates?: WeddingCardTemplateSpec[],
  options?: { allowBrandingRemoval?: boolean; maxMultiPages?: number }
): Promise<void> {
  const formatSpec =
    WEDDING_CARD_FORMATS.find((f) => f.id === card.formatId) || WEDDING_CARD_FORMATS[0];
  const template = resolveCardTemplate(card.templateId, customTemplates);
  const isMulti =
    card.layoutMode === 'multi-page' ||
    card.cardMode === 'multi-page' ||
    formatSpec.id === 'multi-page';
  const deckPages = isMulti
    ? normalizeCardMultiPages(card, options?.maxMultiPages ?? 8)
    : [];
  const pageCount = isMulti ? Math.max(3, deckPages.length) : 1;

  const renderedPages: RenderedPageCanvas[] = [];
  for (let p = 0; p < pageCount; p++) {
    const pageCanvas = await renderWeddingCardPageToCanvas(
      card,
      formatSpec,
      template,
      p,
      options
    );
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
    let linkRectPdf = `[0 0 ${pageW} ${Math.round(pageH * 0.28)}]`;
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

/**
 * Generates a multi-guest personalised PDF 1.4 pack on-demand in browser memory
 * without uploading or storing duplicate guest binaries in Firestore.
 */
export async function exportBatchGuestPersonalisedPdf(
  items: PersonalisedGuestInvitationItem[],
  customTemplates?: WeddingCardTemplateSpec[],
  options?: { allowBrandingRemoval?: boolean; filenameSlug?: string }
): Promise<void> {
  if (items.length === 0) return;
  const formatSpec =
    WEDDING_CARD_FORMATS.find((f) => f.id === items[0].personalisedCard.formatId) ||
    WEDDING_CARD_FORMATS[0];
  const template = resolveCardTemplate(items[0].personalisedCard.templateId, customTemplates);

  const renderedPages: Array<{ page: RenderedPageCanvas; uri: string }> = [];
  for (const item of items) {
    const rendered = await renderWeddingCardPageToCanvas(
      item.personalisedCard,
      formatSpec,
      template,
      0,
      options
    );
    renderedPages.push({ page: rendered, uri: item.rsvpLink });
  }

  const pdfScale = 0.5;
  const pageW = Math.round(formatSpec.widthPx * pdfScale);
  const pageH = Math.round(formatSpec.heightPx * pdfScale);
  const pageCount = renderedPages.length;

  const chunks: Uint8Array[] = [];
  const encoder = new TextEncoder();
  let byteOffset = 0;
  const objectOffsets: number[] = [0];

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
  startObj(1);
  pushText(`<< /Type /Catalog /Pages 2 0 R >>\n`);
  endObj();

  const firstPageObjId = 3;
  const pageObjIds = Array.from({ length: pageCount }, (_, p) => firstPageObjId + p * 4);
  startObj(2);
  pushText(
    `<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>\n`
  );
  endObj();

  for (let p = 0; p < pageCount; p++) {
    const baseId = firstPageObjId + p * 4;
    const { page, uri } = renderedPages[p];
    const safeTargetUri = (uri || '').replace(/[()\\]/g, '');
    const jpegDataUrl = page.canvas.toDataURL('image/jpeg', 0.92);
    const jpegBytes = dataUrlToUint8Array(jpegDataUrl);

    let linkRectPdf = `[0 0 ${pageW} ${Math.round(pageH * 0.28)}]`;
    if (page.clickableUrlRect) {
      const rx1 = Math.round(page.clickableUrlRect.x * pdfScale);
      const rx2 = Math.round((page.clickableUrlRect.x + page.clickableUrlRect.width) * pdfScale);
      const ryTop = page.clickableUrlRect.y * pdfScale;
      const ryBottom = (page.clickableUrlRect.y + page.clickableUrlRect.height) * pdfScale;
      const pdfY1 = Math.max(0, Math.round(pageH - ryBottom));
      const pdfY2 = Math.min(pageH, Math.round(pageH - ryTop));
      linkRectPdf = `[${rx1} ${pdfY1} ${rx2} ${pdfY2}]`;
    }

    startObj(baseId);
    pushText(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im${p} ${baseId + 2} 0 R >> >> /Contents ${baseId + 1} 0 R /Annots [${baseId + 3} 0 R] >>\n`
    );
    endObj();

    const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im${p} Do\nQ\n`;
    startObj(baseId + 1);
    pushText(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\n`);
    endObj();

    startObj(baseId + 2);
    pushText(
      `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushText(`\nendstream\n`);
    endObj();

    startObj(baseId + 3);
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
  link.download = `shagunshri-personalised-invites-${options?.filenameSlug || 'guests'}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

