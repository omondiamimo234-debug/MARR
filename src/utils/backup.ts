import {
  type AuditEntry,
  type ChurchBook,
  type MarriageRecord,
  TOTAL_SLOTS,
} from '../types/marriage';
import {
  buildAllFiftySlots,
  deriveRecordStatus,
  sanitizeBookData,
  sanitizeRecordData,
} from './records';

const MAX_AUDIT_ENTRIES = 100;

function getAuditStorageKey(scopeId: string): string {
  return `kcmb_audit_${scopeId || 'local_draft'}`;
}

export function loadAuditLog(scopeId: string): AuditEntry[] {
  try {
    const raw = localStorage.getItem(getAuditStorageKey(scopeId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is AuditEntry =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.timestamp === 'string' &&
          typeof item.action === 'string' &&
          typeof item.detail === 'string' &&
          typeof item.actor === 'string',
      )
      .slice(0, MAX_AUDIT_ENTRIES);
  } catch {
    return [];
  }
}

export function appendAuditEntry(
  scopeId: string,
  action: string,
  detail: string,
  actor: string,
): AuditEntry[] {
  const nextEntry: AuditEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
    action: action.slice(0, 80),
    detail: detail.slice(0, 280),
    actor: (actor || 'Local Admin').slice(0, 100),
  };
  const updated = [nextEntry, ...loadAuditLog(scopeId)].slice(0, MAX_AUDIT_ENTRIES);
  try {
    localStorage.setItem(getAuditStorageKey(scopeId), JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors cleanly
  }
  return updated;
}

export function clearAuditLog(scopeId: string): void {
  try {
    localStorage.removeItem(getAuditStorageKey(scopeId));
  } catch {
    // Ignore storage errors
  }
}

export interface BookBackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  application: 'Kenya Christian Marriage Book';
  book: ChurchBook;
  records: MarriageRecord[];
  auditLog: AuditEntry[];
}

export function downloadJsonBackup(
  book: ChurchBook,
  records: MarriageRecord[],
  auditLog: AuditEntry[],
): string {
  const payload: BookBackupPayload = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    application: 'Kenya Christian Marriage Book',
    book,
    records,
    auditLog: auditLog.slice(0, MAX_AUDIT_ENTRIES),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const cleanChurch = (book.churchName || 'church-book')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
    .slice(0, 32);
  const filename = `kcmb-backup-${cleanChurch || 'register'}-${dateStamp}.json`;

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

export interface ValidatedBackupResult {
  book: ChurchBook;
  records: MarriageRecord[];
  auditLog: AuditEntry[];
  exportedAt: string;
  populatedCount: number;
  completeCount: number;
}

export function parseAndValidateBackup(
  jsonText: string,
  ownerId: string,
): { ok: true; data: ValidatedBackupResult } | { ok: false; error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'The selected file is not valid JSON.' };
  }

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Backup file structure is invalid.' };
  }

  const obj = raw as Record<string, unknown>;
  if (!obj.book || typeof obj.book !== 'object' || Array.isArray(obj.book)) {
    return { ok: false, error: 'Backup file is missing church book settings.' };
  }
  if (!Array.isArray(obj.records)) {
    return { ok: false, error: 'Backup file is missing the marriage records list.' };
  }
  if (obj.records.length > TOTAL_SLOTS) {
    return {
      ok: false,
      error: `Backup contains ${obj.records.length} records, exceeding the ${TOTAL_SLOTS}-record book limit.`,
    };
  }

  const sanitizedBook = sanitizeBookData(obj.book as ChurchBook, ownerId);

  const seenSlots = new Set<number>();
  const rawRecords: MarriageRecord[] = [];
  for (const entry of obj.records) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const recObj = entry as Partial<MarriageRecord>;
    const slotNum = Math.floor(Number(recObj.slotNumber));
    if (!Number.isFinite(slotNum) || slotNum < 1 || slotNum > TOTAL_SLOTS) continue;
    if (seenSlots.has(slotNum)) continue;
    seenSlots.add(slotNum);
    rawRecords.push(
      sanitizeRecordData(
        {
          ...recObj,
          slotNumber: slotNum,
        } as MarriageRecord,
        ownerId,
      ),
    );
  }

  const mergedSlots = buildAllFiftySlots(rawRecords, sanitizedBook);
  const finalizedRecords = mergedSlots.map((r) => ({
    ...r,
    status: deriveRecordStatus(r, mergedSlots),
  }));

  const rawAudit = Array.isArray(obj.auditLog) ? obj.auditLog : [];
  const validAudit: AuditEntry[] = rawAudit
    .filter(
      (item): item is AuditEntry =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as AuditEntry).id === 'string' &&
        typeof (item as AuditEntry).timestamp === 'string' &&
        typeof (item as AuditEntry).action === 'string' &&
        typeof (item as AuditEntry).detail === 'string' &&
        typeof (item as AuditEntry).actor === 'string',
    )
    .slice(0, MAX_AUDIT_ENTRIES)
    .map((item) => ({
      id: item.id.slice(0, 60),
      timestamp: item.timestamp.slice(0, 40),
      action: item.action.slice(0, 80),
      detail: item.detail.slice(0, 280),
      actor: item.actor.slice(0, 100),
    }));

  const exportedAt =
    typeof obj.exportedAt === 'string' ? obj.exportedAt.slice(0, 40) : 'Unknown date';
  const populatedCount = finalizedRecords.filter((r) => r.status !== 'empty').length;
  const completeCount = finalizedRecords.filter((r) => r.status === 'complete').length;

  return {
    ok: true,
    data: {
      book: sanitizedBook,
      records: finalizedRecords,
      auditLog: validAudit,
      exportedAt,
      populatedCount,
      completeCount,
    },
  };
}
