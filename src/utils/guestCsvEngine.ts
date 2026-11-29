/**
 * ShagunShri V2.0 — Phase 3: Guest CSV Import, Validation & Formula-Safe Export Engine
 *
 * - RFC-4180 quote-aware CSV parsing
 * - Strict field validation (name, optional mobile, optional email, attendee count)
 * - Duplicate detection against existing celebration guests & intra-CSV rows
 * - Allowance capacity planner (allows partial selection when exceeding quota)
 * - Spreadsheet CSV formula-injection neutralization (=, +, -, @, \t, \r)
 */

import type {
  GuestInvitationStatusType,
  GuestRsvpStatusType,
  ManagedCelebrationGuest,
} from '../data/membershipArchitecture';
import { sanitizeUserText } from './slugEngine';

export const GUEST_CSV_HEADERS = [
  'Name',
  'Mobile',
  'Email',
  'Group',
  'Invited Attendees',
  'Assigned Ceremony',
  'Invitation Status',
  'RSVP Status',
  'Private Notes',
] as const;

export function normalizeRsvpStatusValue(raw?: string): GuestRsvpStatusType {
  const clean = (raw || '').trim().toLowerCase().replace(/\s+/g, '_');
  if (clean === 'attending' || clean === 'confirmed' || clean === 'yes') return 'attending';
  if (clean === 'not_attending' || clean === 'declined' || clean === 'no') return 'not_attending';
  if (clean === 'maybe' || clean === 'tentative') return 'maybe';
  return 'awaiting_response';
}

export function normalizeInvitationStatusValue(raw?: string): GuestInvitationStatusType {
  const clean = (raw || '').trim().toLowerCase().replace(/\s+/g, '_');
  if (clean === 'shared_manual' || clean === 'shared') return 'shared_manual';
  if (clean === 'link_generated' || clean === 'invited' || clean === 'sent') return 'link_generated';
  return 'draft_uninvited';
}

export function normalizePhoneKey(raw?: string): string {
  const digits = (raw || '').replace(/\D+/g, '');
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return digits;
}

export function normalizeEmailKey(raw?: string): string {
  return (raw || '').trim().toLowerCase();
}

export function buildGuestDuplicateKeys(input: {
  name?: string;
  mobileNumber?: string;
  email?: string;
  phoneOrEmail?: string;
  groupName?: string;
}): string[] {
  const keys: string[] = [];
  const rawContact = (input.phoneOrEmail || '').trim();
  const mobileCandidate =
    input.mobileNumber || (rawContact && !rawContact.includes('@') ? rawContact : '');
  const emailCandidate =
    input.email || (rawContact && rawContact.includes('@') ? rawContact : '');

  const normPhone = normalizePhoneKey(mobileCandidate);
  const normEmail = normalizeEmailKey(emailCandidate);
  if (normPhone.length >= 10) {
    keys.push(`mob:${normPhone}`);
  }
  if (normEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normEmail)) {
    keys.push(`eml:${normEmail}`);
  }
  const cleanName = (input.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const cleanGroup = (input.groupName || '').trim().toLowerCase();
  if (cleanName) {
    keys.push(`ng:${cleanName}|${cleanGroup}`);
  }
  return keys;
}

export function escapeCsvFormulaCell(raw: string | number | undefined | null): string {
  const str = String(raw ?? '').replace(/\r\n/g, '\n');
  // Neutralize spreadsheet formula injection characters (=, +, -, @, \t, \r)
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function generateSampleGuestCsv(): string {
  const sampleRows = [
    GUEST_CSV_HEADERS.join(','),
    [
      'Arjun & Meera Kapoor',
      '+91 98201 11223',
      'arjun.kapoor@example.com',
      'Family',
      '3',
      'Sangeet Night; Main Celebration',
      'draft_uninvited',
      'awaiting_response',
      'Prefer ground-floor seating for elders',
    ]
      .map(escapeCsvFormulaCell)
      .join(','),
    [
      'Priya Nair',
      '9876543210',
      '',
      'Friends',
      '2',
      'Main Celebration',
      'link_generated',
      'attending',
      'Vegetarian meal preference',
    ]
      .map(escapeCsvFormulaCell)
      .join(','),
  ];
  return sampleRows.join('\n');
}

export function exportGuestsToSafeCsv(guests: ManagedCelebrationGuest[]): string {
  const rows = [GUEST_CSV_HEADERS.join(',')];
  for (const g of guests) {
    const mobile =
      g.mobileNumber ||
      (g.phoneOrEmail && !g.phoneOrEmail.includes('@') ? g.phoneOrEmail : '');
    const email =
      g.email || (g.phoneOrEmail && g.phoneOrEmail.includes('@') ? g.phoneOrEmail : '');
    const group = g.groupName || g.sideOrGroup || 'Family';
    const invitedAttendees = Math.max(1, g.invitedAttendees ?? g.guestCount ?? 1);
    const ceremonies = (g.assignedEvents || g.invitedEvents || ['Main Celebration']).join('; ');
    const invStatus = g.invitationStatus || 'link_generated';
    const rsvp = normalizeRsvpStatusValue(g.rsvpStatus);
    const notes = g.privateNotes || '';

    rows.push(
      [
        g.name || g.fullName || 'Guest',
        mobile,
        email,
        group,
        invitedAttendees,
        ceremonies,
        invStatus,
        rsvp,
        notes,
      ]
        .map(escapeCsvFormulaCell)
        .join(',')
    );
  }
  return rows.join('\n');
}

export function parseCsvMatrix(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;
  const input = (csvText || '').replace(/^\uFEFF/, '');

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentCell.trim());
      if (currentRow.some((c) => c.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentCell.trim());
      if (currentRow.some((c) => c.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }

  currentRow.push(currentCell.trim());
  if (currentRow.some((c) => c.length > 0)) {
    rows.push(currentRow);
  }

  return rows;
}

export interface ParsedGuestCsvRowPreview {
  rowNumber: number;
  name: string;
  mobileNumber: string;
  email: string;
  groupName: string;
  invitedAttendees: number;
  assignedEvents: string[];
  invitationStatus: GuestInvitationStatusType;
  rsvpStatus: GuestRsvpStatusType;
  privateNotes: string;
  isValid: boolean;
  isDuplicate: boolean;
  duplicateReason?: string;
  validationErrors: string[];
  selectedForImport: boolean;
}

export interface ParsedGuestCsvAnalysis {
  rows: ParsedGuestCsvRowPreview[];
  validNewRowsCount: number;
  duplicateRowsCount: number;
  invalidRowsCount: number;
  totalRequiredAttendees: number;
  remainingGuestAllowance: number;
  exceedsAllowance: boolean;
  headerMatched: boolean;
}

export function analyzeGuestCsvImport(
  csvText: string,
  existingCelebrationGuests: ManagedCelebrationGuest[],
  remainingGuestAllowance: number
): ParsedGuestCsvAnalysis {
  const matrix = parseCsvMatrix(csvText);
  if (matrix.length === 0) {
    return {
      rows: [],
      validNewRowsCount: 0,
      duplicateRowsCount: 0,
      invalidRowsCount: 0,
      totalRequiredAttendees: 0,
      remainingGuestAllowance,
      exceedsAllowance: false,
      headerMatched: false,
    };
  }

  const firstRowLower = matrix[0].map((c) => c.toLowerCase().trim());
  const hasHeader =
    firstRowLower.includes('name') ||
    firstRowLower.includes('guest name') ||
    firstRowLower.includes('mobile') ||
    firstRowLower.includes('group');

  const headerIndexMap: Record<string, number> = {};
  if (hasHeader) {
    firstRowLower.forEach((col, idx) => {
      headerIndexMap[col] = idx;
    });
  }

  const colIndex = (candidates: string[], fallbackIdx: number): number => {
    for (const c of candidates) {
      if (headerIndexMap[c] !== undefined) return headerIndexMap[c];
    }
    return fallbackIdx;
  };

  const dataRows = hasHeader ? matrix.slice(1) : matrix;

  // Build duplicate index from existing guests in this celebration
  const existingKeys = new Map<string, string>();
  for (const g of existingCelebrationGuests) {
    const keys = buildGuestDuplicateKeys({
      name: g.name || g.fullName,
      mobileNumber: g.mobileNumber,
      email: g.email,
      phoneOrEmail: g.phoneOrEmail,
      groupName: g.groupName || g.sideOrGroup,
    });
    for (const k of keys) {
      existingKeys.set(k, g.name || g.fullName || 'Existing guest');
    }
  }

  const seenInCsvKeys = new Map<string, number>();
  const previews: ParsedGuestCsvRowPreview[] = [];

  dataRows.forEach((cols, idx) => {
    const rowNumber = hasHeader ? idx + 2 : idx + 1;
    const rawName = cols[colIndex(['name', 'guest name', 'full name'], 0)] || '';
    const rawMobile = cols[colIndex(['mobile', 'phone', 'mobile number', 'phone number'], 1)] || '';
    const rawEmail = cols[colIndex(['email', 'email address'], 2)] || '';
    const rawGroup = cols[colIndex(['group', 'guest group', 'side'], 3)] || 'Family';
    const rawCount =
      cols[colIndex(['invited attendees', 'attendees', 'guest count', 'headcount'], 4)] || '1';
    const rawCeremony =
      cols[colIndex(['assigned ceremony', 'ceremony', 'events', 'ceremonies'], 5)] ||
      'Main Celebration';
    const rawInvStatus =
      cols[colIndex(['invitation status', 'invite status'], 6)] || 'draft_uninvited';
    const rawRsvp = cols[colIndex(['rsvp status', 'rsvp'], 7)] || 'awaiting_response';
    const rawNotes = cols[colIndex(['private notes', 'notes'], 8)] || '';

    const cleanName = sanitizeUserText(rawName, 80);
    const cleanMobile = sanitizeUserText(rawMobile, 24);
    const cleanEmail = sanitizeUserText(rawEmail, 120);
    const cleanGroup = sanitizeUserText(rawGroup, 50) || 'Family';
    const parsedCount = Number(rawCount);
    const validationErrors: string[] = [];

    if (!cleanName || cleanName.length < 2) {
      validationErrors.push('Guest name is required (min 2 characters).');
    }
    if (cleanMobile) {
      const digits = cleanMobile.replace(/\D+/g, '');
      if (digits.length < 10 || digits.length > 15) {
        validationErrors.push('Invalid mobile number (expected 10–15 digits).');
      }
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      validationErrors.push('Invalid email address format.');
    }
    if (!Number.isFinite(parsedCount) || parsedCount < 1 || parsedCount > 50 || Math.floor(parsedCount) !== parsedCount) {
      validationErrors.push('Invited Attendees must be a whole number between 1 and 50.');
    }

    const invitedAttendees = Number.isFinite(parsedCount) && parsedCount >= 1 ? Math.floor(parsedCount) : 1;
    const assignedEvents = rawCeremony
      .split(/[;|]/)
      .map((s) => sanitizeUserText(s, 80))
      .filter(Boolean);
    if (assignedEvents.length === 0) {
      assignedEvents.push('Main Celebration');
    }

    const candidateKeys = buildGuestDuplicateKeys({
      name: cleanName,
      mobileNumber: cleanMobile,
      email: cleanEmail,
      groupName: cleanGroup,
    });

    let duplicateReason: string | undefined;
    for (const k of candidateKeys) {
      if (existingKeys.has(k)) {
        duplicateReason = `Matches existing guest "${existingKeys.get(k)}"`;
        break;
      }
      if (seenInCsvKeys.has(k)) {
        duplicateReason = `Duplicate of CSV row #${seenInCsvKeys.get(k)}`;
        break;
      }
    }

    const isValid = validationErrors.length === 0;
    const isDuplicate = Boolean(duplicateReason);

    if (isValid && !isDuplicate) {
      for (const k of candidateKeys) {
        seenInCsvKeys.set(k, rowNumber);
      }
    }

    previews.push({
      rowNumber,
      name: cleanName,
      mobileNumber: cleanMobile,
      email: cleanEmail,
      groupName: cleanGroup,
      invitedAttendees,
      assignedEvents,
      invitationStatus: normalizeInvitationStatusValue(rawInvStatus),
      rsvpStatus: normalizeRsvpStatusValue(rawRsvp),
      privateNotes: sanitizeUserText(rawNotes, 240),
      isValid,
      isDuplicate,
      duplicateReason,
      validationErrors,
      selectedForImport: isValid && !isDuplicate,
    });
  });

  // Auto-select as many valid non-duplicate rows as fit inside remainingGuestAllowance
  let runningAttendees = 0;
  for (const row of previews) {
    if (!row.isValid || row.isDuplicate) {
      row.selectedForImport = false;
      continue;
    }
    if (runningAttendees + row.invitedAttendees <= remainingGuestAllowance) {
      row.selectedForImport = true;
      runningAttendees += row.invitedAttendees;
    } else {
      row.selectedForImport = false;
    }
  }

  const validNonDup = previews.filter((r) => r.isValid && !r.isDuplicate);
  const totalRequiredAttendees = validNonDup.reduce((sum, r) => sum + r.invitedAttendees, 0);

  return {
    rows: previews,
    validNewRowsCount: validNonDup.length,
    duplicateRowsCount: previews.filter((r) => r.isDuplicate).length,
    invalidRowsCount: previews.filter((r) => !r.isValid).length,
    totalRequiredAttendees,
    remainingGuestAllowance,
    exceedsAllowance: totalRequiredAttendees > remainingGuestAllowance,
    headerMatched: hasHeader,
  };
}
