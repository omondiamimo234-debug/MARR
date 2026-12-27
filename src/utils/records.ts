import {
  BOOK_MAX_LENGTHS,
  type BookValidationReport,
  type ChurchBook,
  COPIES_PER_RECORD,
  type DocumentStatusMode,
  FRONT_MATTER_PAGES,
  type MarriageRecord,
  RECORD_MAX_LENGTHS,
  type RecordStatus,
  type RecordTemplateMode,
  type RecordValidationResult,
  TOTAL_SLOTS,
} from '../types/marriage';

/** Rejects official Government Printer Kenya (GPK) imprint codes. */
export function isDisallowedGpkReference(value: string | undefined | null): boolean {
  const clean = String(value ?? '').trim();
  if (!clean) return false;
  return /(?:^|[^a-zA-Z])gpk(?:[^a-zA-Z]|$)/i.test(clean);
}

export function getSlotRecordId(slotNumber: number): string {
  return `slot_${String(slotNumber).padStart(2, '0')}`;
}

export function getFrontMatterCount(showIndexInBook = true): number {
  return showIndexInBook ? FRONT_MATTER_PAGES : 2;
}

export function getTotalBookPages(showIndexInBook = true): number {
  return getFrontMatterCount(showIndexInBook) + TOTAL_SLOTS * COPIES_PER_RECORD;
}

export function getDynamicRecordStartPage(
  slotNumber: number,
  showIndexInBook = true,
): number {
  return getFrontMatterCount(showIndexInBook) + (slotNumber - 1) * COPIES_PER_RECORD + 1;
}

export function getDynamicRecordPageRange(
  slotNumber: number,
  showIndexInBook = true,
): string {
  const start = getDynamicRecordStartPage(slotNumber, showIndexInBook);
  const end = start + COPIES_PER_RECORD - 1;
  return `${start}–${end}`;
}

export function getRecordStartPage(slotNumber: number): number {
  return getDynamicRecordStartPage(slotNumber, true);
}

export function getRecordPageRange(slotNumber: number): string {
  return getDynamicRecordPageRange(slotNumber, true);
}

export function formatSerial(
  prefix: string,
  numberValue: number,
  padding: number,
): string {
  const safeNum = Math.max(1, Math.floor(Number.isFinite(numberValue) ? numberValue : 1));
  const safePad = Math.min(8, Math.max(1, Math.floor(Number.isFinite(padding) ? padding : 3)));
  return `${prefix}${String(safeNum).padStart(safePad, '0')}`;
}

export function formatDisplaySerial(serial: string): string {
  const trimmed = (serial ?? '').trim();
  if (!trimmed) return 'No. ______';
  if (/^(no\.?|№)/i.test(trimmed)) {
    const rest = trimmed.replace(/^(no\.?|№)\s*/i, '');
    return `No. ${rest || '______'}`;
  }
  return `No. ${trimmed}`;
}

export function createEmptyBook(ownerId = 'local_draft'): ChurchBook {
  return {
    ownerId,
    churchName: '',
    denomination: '',
    address: '',
    postalAddress: '',
    town: '',
    subCounty: '',
    county: '',
    officerName: '',
    officerTitle: 'Authorised Marriage Officer',
    officerRegRef: '',
    officerPhone: '',
    officerEmail: '',
    bookReference: '',
    internalPrintRef: '',
    recordTemplate: 'form_mh7',
    serialPrefix: 'No. ',
    serialStartNumber: 1,
    serialPadding: 6,
    autoIncrementSerial: true,
    documentStatus: 'internal_working_copy',
    showIndexInBook: true,
    showPageNumbers: false,
  };
}

export function createEmptyRecord(
  slotNumber: number,
  book: ChurchBook,
  serialNumber = '',
): MarriageRecord {
  return {
    ownerId: book.ownerId,
    slotNumber,
    serialNumber,
    marriageEntryNo: '',
    licenseNo: '',
    dateOfMarriage: '',
    placeOfMarriage: book.churchName,
    subCounty: book.subCounty,
    county: book.county,
    marriedIn: book.churchName,
    groomFullName: '',
    groomAge: '',
    groomMaritalStatus: '',
    groomResidence: '',
    groomCounty: book.county,
    groomSubCounty: book.subCounty,
    groomOccupation: '',
    groomFatherName: '',
    groomFatherOccupation: '',
    groomFatherResidence: '',
    groomMotherName: '',
    groomMotherOccupation: '',
    groomMotherResidence: '',
    brideFullName: '',
    brideAge: '',
    brideMaritalStatus: '',
    brideResidence: '',
    brideCounty: book.county,
    brideSubCounty: book.subCounty,
    brideOccupation: '',
    brideFatherName: '',
    brideFatherOccupation: '',
    brideFatherResidence: '',
    brideMotherName: '',
    brideMotherOccupation: '',
    brideMotherResidence: '',
    officerName: book.officerName,
    officerDetails: book.officerTitle
      ? `${book.officerTitle}${book.officerRegRef ? ` (Ref: ${book.officerRegRef})` : ''}`
      : book.officerRegRef,
    witness1Name: '',
    witness1Particulars: '',
    witness2Name: '',
    witness2Particulars: '',
    groomSignatureDate: '',
    brideSignatureDate: '',
    witness1SignatureDate: '',
    witness2SignatureDate: '',
    officerSignatureDate: '',
    notes: '',
    status: 'empty',
  };
}

export function createSampleDraftRecord(
  slotNumber: number,
  book: ChurchBook,
  serialNumber: string,
): MarriageRecord {
  const sampleDate = '2026-08-15';
  const churchDisplay = book.churchName.trim() || 'Grace Fellowship Sanctuary (Sample)';
  const countyDisplay = book.county.trim() || 'Nairobi';
  const subCountyDisplay = book.subCounty.trim() || 'Westlands';
  const officerDisplay = book.officerName.trim() || 'Rev. Sample Officer';

  return {
    ownerId: book.ownerId,
    slotNumber,
    serialNumber,
    marriageEntryNo: `DRAFT-ENT-${String(slotNumber).padStart(3, '0')}`,
    licenseNo: 'DRAFT-LIC-SAMPLE',
    dateOfMarriage: sampleDate,
    placeOfMarriage: churchDisplay,
    subCounty: subCountyDisplay,
    county: countyDisplay,
    marriedIn: churchDisplay,
    groomFullName: 'DAVID KIPRONO MWANGI',
    groomAge: '30',
    groomMaritalStatus: 'BACHELOR',
    groomResidence: 'Kileleshwa Estate, Nairobi',
    groomCounty: 'Nairobi',
    groomSubCounty: 'Westlands',
    groomOccupation: 'CIVIL ENGINEER',
    groomFatherName: 'PETER MWANGI KARIUKI',
    groomFatherOccupation: 'TEACHER',
    groomFatherResidence: 'NAKURU',
    groomMotherName: 'MARY NJERI MWANGI',
    groomMotherOccupation: 'BUSINESSWOMAN',
    groomMotherResidence: 'NAKURU',
    brideFullName: 'FAITH WANJIKU OTIENO',
    brideAge: '27',
    brideMaritalStatus: 'SPINSTER',
    brideResidence: 'Kilimani, Nairobi',
    brideCounty: 'Nairobi',
    brideSubCounty: 'Dagoretti North',
    brideOccupation: 'PHARMACIST',
    brideFatherName: 'SAMUEL OTIENO OKOTH',
    brideFatherOccupation: 'ACCOUNTANT',
    brideFatherResidence: 'KISUMU',
    brideMotherName: 'GRACE AKINYI OTIENO',
    brideMotherOccupation: 'NURSE',
    brideMotherResidence: 'KISUMU',
    officerName: officerDisplay,
    officerDetails: book.officerTitle || 'Authorised Marriage Officer (Sample)',
    witness1Name: 'JOSEPH KAMAU NDIRANGU',
    witness1Particulars: 'Nairobi — Best Man',
    witness2Name: 'ESTHER ACHIENG OMONDI',
    witness2Particulars: 'Nairobi — Maid of Honour',
    groomSignatureDate: sampleDate,
    brideSignatureDate: sampleDate,
    witness1SignatureDate: sampleDate,
    witness2SignatureDate: sampleDate,
    officerSignatureDate: sampleDate,
    notes: 'Fictional sample entry for layout preview and PDF draft testing only.',
    status: 'complete',
  };
}

export function extractSerialNumericSuffix(serial: string, prefix: string): number | null {
  const trimmed = serial.trim();
  if (!trimmed) return null;
  if (prefix && trimmed.startsWith(prefix)) {
    const rest = trimmed.slice(prefix.length);
    if (/^\d+$/.test(rest)) return parseInt(rest, 10);
  }
  const match = trimmed.match(/(\d+)$/);
  if (match) return parseInt(match[1], 10);
  return null;
}

export function parseSerialPattern(
  rawSerial: string,
  fallbackPrefix = 'No. ',
  fallbackPadding = 6,
): { prefix: string; startNum: number; padding: number } | null {
  const trimmed = rawSerial.trim();
  const match = trimmed.match(/^(.*?)(\d+)$/);
  if (!match) return null;
  const rawPrefix = match[1];
  const digits = match[2];
  const startNum = parseInt(digits, 10);
  if (!Number.isFinite(startNum) || startNum < 0) return null;
  return {
    prefix: rawPrefix || fallbackPrefix,
    startNum,
    padding: Math.max(1, Math.min(8, digits.length || fallbackPadding)),
  };
}

export function cascadeSerialNumbers(
  records: MarriageRecord[],
  fromSlot: number,
  rawSerial: string,
  book: ChurchBook,
): { updatedRecords: MarriageRecord[]; updatedBook: ChurchBook } | null {
  const parsed = parseSerialPattern(
    rawSerial,
    book.serialPrefix || 'No. ',
    book.serialPadding || 6,
  );
  if (!parsed) return null;

  const firstSlotStart = Math.max(1, parsed.startNum - (fromSlot - 1));
  const updatedRecords = records.map((rec) => {
    if (rec.slotNumber < fromSlot) return rec;
    const offset = rec.slotNumber - fromSlot;
    return {
      ...rec,
      serialNumber: formatSerial(parsed.prefix, parsed.startNum + offset, parsed.padding),
    };
  });

  const updatedBook: ChurchBook = {
    ...book,
    serialPrefix: parsed.prefix,
    serialStartNumber: firstSlotStart,
    serialPadding: parsed.padding,
  };

  return { updatedRecords, updatedBook };
}

export function computeNextSerial(records: MarriageRecord[], book: ChurchBook): string {
  const usedNumbers = new Set<number>();
  let maxNum = book.serialStartNumber - 1;

  for (const rec of records) {
    if (!rec.serialNumber.trim()) continue;
    const n = extractSerialNumericSuffix(rec.serialNumber, book.serialPrefix);
    if (n !== null && Number.isFinite(n)) {
      usedNumbers.add(n);
      if (n > maxNum) maxNum = n;
    }
  }

  let candidate = Math.max(book.serialStartNumber, maxNum + 1);
  while (usedNumbers.has(candidate)) {
    candidate += 1;
  }
  return formatSerial(book.serialPrefix, candidate, book.serialPadding);
}

export function hasRecordContent(record: MarriageRecord): boolean {
  const keysToCheck: (keyof MarriageRecord)[] = [
    'groomFullName',
    'brideFullName',
    'dateOfMarriage',
    'marriageEntryNo',
    'licenseNo',
    'groomResidence',
    'brideResidence',
    'groomOccupation',
    'brideOccupation',
    'witness1Name',
    'witness2Name',
    'notes',
  ];
  return keysToCheck.some((k) => String(record[k] ?? '').trim().length > 0);
}

export const REQUIRED_RECORD_FIELDS: { key: keyof MarriageRecord; label: string }[] = [
  { key: 'serialNumber', label: 'Serial Number' },
  { key: 'dateOfMarriage', label: 'Date of Marriage' },
  { key: 'placeOfMarriage', label: 'Place of Marriage' },
  { key: 'county', label: 'County' },
  { key: 'groomFullName', label: "Bridegroom's Full Name" },
  { key: 'groomAge', label: "Bridegroom's Age" },
  { key: 'groomResidence', label: "Bridegroom's Residence" },
  { key: 'groomOccupation', label: "Bridegroom's Occupation" },
  { key: 'brideFullName', label: "Bride's Full Name" },
  { key: 'brideAge', label: "Bride's Age" },
  { key: 'brideResidence', label: "Bride's Residence" },
  { key: 'brideOccupation', label: "Bride's Occupation" },
  { key: 'officerName', label: 'Marriage Officer Name' },
  { key: 'witness1Name', label: 'Witness 1 Name' },
  { key: 'witness2Name', label: 'Witness 2 Name' },
];

export function validateBook(
  records: MarriageRecord[],
  book: ChurchBook,
): BookValidationReport {
  const missingChurchFields: string[] = [];
  if (!book.churchName.trim()) missingChurchFields.push('Church Name');
  if (!book.denomination.trim()) missingChurchFields.push('Church Denomination');
  if (!book.address.trim()) missingChurchFields.push('Church Address');
  if (!book.county.trim()) missingChurchFields.push('County');
  if (!book.town.trim()) missingChurchFields.push('Town');
  if (!book.officerName.trim()) missingChurchFields.push('Authorised Marriage Officer Name');

  // Map normalized serials -> slot numbers for duplicate detection
  const serialMap = new Map<string, number[]>();
  for (const r of records) {
    const norm = r.serialNumber.trim().toUpperCase();
    if (!norm) continue;
    const list = serialMap.get(norm) ?? [];
    list.push(r.slotNumber);
    serialMap.set(norm, list);
  }

  const duplicateSerialGroups: { serial: string; slots: number[] }[] = [];
  serialMap.forEach((slots, serial) => {
    if (slots.length > 1) {
      duplicateSerialGroups.push({ serial, slots: slots.sort((a, b) => a - b) });
    }
  });

  let emptyCount = 0;
  let draftCount = 0;
  let completeCount = 0;
  let overallValidCount = 0;

  const validatedRecords: RecordValidationResult[] = records.map((r) => {
    const hasContent = hasRecordContent(r);
    const normSerial = r.serialNumber.trim().toUpperCase();
    const dupSlots = normSerial
      ? (serialMap.get(normSerial) ?? []).filter((s) => s !== r.slotNumber)
      : [];
    const hasDuplicateSerial = dupSlots.length > 0;

    if (!hasContent) {
      emptyCount += 1;
      return {
        slotNumber: r.slotNumber,
        serialNumber: r.serialNumber,
        status: 'empty',
        missingRequired: [],
        warnings: hasDuplicateSerial
          ? [`Duplicate serial number shared with slot(s) ${dupSlots.join(', ')}`]
          : [],
        hasDuplicateSerial,
        duplicateWithSlots: dupSlots,
        isReadyForExport: false,
        completionPercent: 0,
      };
    }

    const missingRequired: string[] = [];
    for (const f of REQUIRED_RECORD_FIELDS) {
      if (!String(r[f.key] ?? '').trim()) {
        missingRequired.push(f.label);
      }
    }

    const warnings: string[] = [];
    if (hasDuplicateSerial) {
      warnings.push(`Duplicate serial number shared with slot(s) ${dupSlots.join(', ')}`);
    }
    const gAge = Number(r.groomAge);
    if (r.groomAge && (!Number.isFinite(gAge) || gAge < 18)) {
      warnings.push('Bridegroom age must be 18 or older under the Marriage Act, 2014.');
    }
    const bAge = Number(r.brideAge);
    if (r.brideAge && (!Number.isFinite(bAge) || bAge < 18)) {
      warnings.push('Bride age must be 18 or older under the Marriage Act, 2014.');
    }
    if (!r.groomFatherName.trim() && !r.groomMotherName.trim()) {
      warnings.push("Bridegroom's parents particulars not yet entered.");
    }
    if (!r.brideFatherName.trim() && !r.brideMotherName.trim()) {
      warnings.push("Bride's parents particulars not yet entered.");
    }
    if (!r.marriageEntryNo.trim()) {
      warnings.push('Draft marriage entry number is blank.');
    }

    const completedFields = REQUIRED_RECORD_FIELDS.length - missingRequired.length;
    const completionPercent = Math.round(
      (completedFields / REQUIRED_RECORD_FIELDS.length) * 100,
    );

    const isComplete = missingRequired.length === 0 && !hasDuplicateSerial;
    const status: RecordStatus = isComplete ? 'complete' : 'draft';
    if (status === 'complete') {
      completeCount += 1;
      overallValidCount += 1;
    } else {
      draftCount += 1;
    }

    return {
      slotNumber: r.slotNumber,
      serialNumber: r.serialNumber,
      status,
      missingRequired,
      warnings,
      hasDuplicateSerial,
      duplicateWithSlots: dupSlots,
      isReadyForExport: isComplete,
      completionPercent,
    };
  });

  return {
    totalSlots: TOTAL_SLOTS,
    emptyCount,
    draftCount,
    completeCount,
    duplicateSerialGroups,
    missingChurchFields,
    records: validatedRecords,
    overallValidCount,
    readyToExportBook:
      duplicateSerialGroups.length === 0 && missingChurchFields.length === 0,
  };
}

export function deriveRecordStatus(
  record: MarriageRecord,
  allRecords: MarriageRecord[],
): RecordStatus {
  if (!hasRecordContent(record)) return 'empty';
  const missing = REQUIRED_RECORD_FIELDS.some(
    (f) => !String(record[f.key] ?? '').trim(),
  );
  if (missing) return 'draft';

  const normSerial = record.serialNumber.trim().toUpperCase();
  const duplicate = allRecords.some(
    (other) =>
      other.slotNumber !== record.slotNumber &&
      normSerial &&
      other.serialNumber.trim().toUpperCase() === normSerial,
  );
  return duplicate ? 'draft' : 'complete';
}

function clampStr(val: string | undefined | null, maxLen: number): string {
  return String(val ?? '').slice(0, maxLen);
}

export function sanitizeBookData(book: ChurchBook, ownerId: string): ChurchBook {
  const startNum = Math.min(
    99999999,
    Math.max(1, Math.floor(Number(book.serialStartNumber) || 1)),
  );
  const padNum = Math.min(
    8,
    Math.max(1, Math.floor(Number(book.serialPadding) || 6)),
  );
  const safeDocStatus: DocumentStatusMode =
    book.documentStatus === 'internal_working_copy'
      ? 'internal_working_copy'
      : 'unofficial_draft';
  const safeTemplate: RecordTemplateMode =
    book.recordTemplate === 'church_only' ? 'church_only' : 'form_mh7';
  const rawPrintRef = clampStr(book.internalPrintRef, BOOK_MAX_LENGTHS.internalPrintRef).trim();
  const safePrintRef = isDisallowedGpkReference(rawPrintRef) ? '' : rawPrintRef;

  return {
    ownerId,
    churchName: clampStr(book.churchName, BOOK_MAX_LENGTHS.churchName),
    denomination: clampStr(book.denomination, BOOK_MAX_LENGTHS.denomination),
    address: clampStr(book.address, BOOK_MAX_LENGTHS.address),
    postalAddress: clampStr(book.postalAddress, BOOK_MAX_LENGTHS.postalAddress),
    town: clampStr(book.town, BOOK_MAX_LENGTHS.town),
    subCounty: clampStr(book.subCounty, BOOK_MAX_LENGTHS.subCounty),
    county: clampStr(book.county, BOOK_MAX_LENGTHS.county),
    officerName: clampStr(book.officerName, BOOK_MAX_LENGTHS.officerName),
    officerTitle: clampStr(book.officerTitle, BOOK_MAX_LENGTHS.officerTitle),
    officerRegRef: clampStr(book.officerRegRef, BOOK_MAX_LENGTHS.officerRegRef),
    officerPhone: clampStr(book.officerPhone, BOOK_MAX_LENGTHS.officerPhone),
    officerEmail: clampStr(book.officerEmail, BOOK_MAX_LENGTHS.officerEmail),
    bookReference: clampStr(book.bookReference, BOOK_MAX_LENGTHS.bookReference),
    internalPrintRef: safePrintRef,
    recordTemplate: safeTemplate,
    serialPrefix: clampStr(book.serialPrefix, BOOK_MAX_LENGTHS.serialPrefix),
    serialStartNumber: startNum,
    serialPadding: padNum,
    autoIncrementSerial: Boolean(book.autoIncrementSerial),
    documentStatus: safeDocStatus,
    showIndexInBook: book.showIndexInBook !== false,
    showPageNumbers: book.showPageNumbers !== false,
  };
}

export function sanitizeRecordData(
  record: MarriageRecord,
  ownerId: string,
  statusOverride?: RecordStatus,
): MarriageRecord {
  const safeSlot = Math.min(TOTAL_SLOTS, Math.max(1, Math.floor(record.slotNumber)));
  const rawStatus = statusOverride ?? record.status;
  const safeStatus: RecordStatus =
    rawStatus === 'complete' || rawStatus === 'draft' || rawStatus === 'empty'
      ? rawStatus
      : 'empty';

  return {
    ownerId,
    slotNumber: safeSlot,
    serialNumber: clampStr(record.serialNumber, RECORD_MAX_LENGTHS.serialNumber),
    marriageEntryNo: clampStr(record.marriageEntryNo, RECORD_MAX_LENGTHS.marriageEntryNo),
    licenseNo: clampStr(record.licenseNo, RECORD_MAX_LENGTHS.licenseNo),
    dateOfMarriage: clampStr(record.dateOfMarriage, RECORD_MAX_LENGTHS.dateOfMarriage),
    placeOfMarriage: clampStr(record.placeOfMarriage, RECORD_MAX_LENGTHS.placeOfMarriage),
    subCounty: clampStr(record.subCounty, RECORD_MAX_LENGTHS.subCounty),
    county: clampStr(record.county, RECORD_MAX_LENGTHS.county),
    marriedIn: clampStr(record.marriedIn, RECORD_MAX_LENGTHS.marriedIn),
    groomFullName: clampStr(record.groomFullName, RECORD_MAX_LENGTHS.groomFullName),
    groomAge: clampStr(record.groomAge, RECORD_MAX_LENGTHS.groomAge),
    groomMaritalStatus: clampStr(record.groomMaritalStatus, RECORD_MAX_LENGTHS.groomMaritalStatus),
    groomResidence: clampStr(record.groomResidence, RECORD_MAX_LENGTHS.groomResidence),
    groomCounty: clampStr(record.groomCounty, RECORD_MAX_LENGTHS.groomCounty),
    groomSubCounty: clampStr(record.groomSubCounty, RECORD_MAX_LENGTHS.groomSubCounty),
    groomOccupation: clampStr(record.groomOccupation, RECORD_MAX_LENGTHS.groomOccupation),
    groomFatherName: clampStr(record.groomFatherName, RECORD_MAX_LENGTHS.groomFatherName),
    groomFatherOccupation: clampStr(record.groomFatherOccupation, RECORD_MAX_LENGTHS.groomFatherOccupation),
    groomFatherResidence: clampStr(record.groomFatherResidence, RECORD_MAX_LENGTHS.groomFatherResidence),
    groomMotherName: clampStr(record.groomMotherName, RECORD_MAX_LENGTHS.groomMotherName),
    groomMotherOccupation: clampStr(record.groomMotherOccupation, RECORD_MAX_LENGTHS.groomMotherOccupation),
    groomMotherResidence: clampStr(record.groomMotherResidence, RECORD_MAX_LENGTHS.groomMotherResidence),
    brideFullName: clampStr(record.brideFullName, RECORD_MAX_LENGTHS.brideFullName),
    brideAge: clampStr(record.brideAge, RECORD_MAX_LENGTHS.brideAge),
    brideMaritalStatus: clampStr(record.brideMaritalStatus, RECORD_MAX_LENGTHS.brideMaritalStatus),
    brideResidence: clampStr(record.brideResidence, RECORD_MAX_LENGTHS.brideResidence),
    brideCounty: clampStr(record.brideCounty, RECORD_MAX_LENGTHS.brideCounty),
    brideSubCounty: clampStr(record.brideSubCounty, RECORD_MAX_LENGTHS.brideSubCounty),
    brideOccupation: clampStr(record.brideOccupation, RECORD_MAX_LENGTHS.brideOccupation),
    brideFatherName: clampStr(record.brideFatherName, RECORD_MAX_LENGTHS.brideFatherName),
    brideFatherOccupation: clampStr(record.brideFatherOccupation, RECORD_MAX_LENGTHS.brideFatherOccupation),
    brideFatherResidence: clampStr(record.brideFatherResidence, RECORD_MAX_LENGTHS.brideFatherResidence),
    brideMotherName: clampStr(record.brideMotherName, RECORD_MAX_LENGTHS.brideMotherName),
    brideMotherOccupation: clampStr(record.brideMotherOccupation, RECORD_MAX_LENGTHS.brideMotherOccupation),
    brideMotherResidence: clampStr(record.brideMotherResidence, RECORD_MAX_LENGTHS.brideMotherResidence),
    officerName: clampStr(record.officerName, RECORD_MAX_LENGTHS.officerName),
    officerDetails: clampStr(record.officerDetails, RECORD_MAX_LENGTHS.officerDetails),
    witness1Name: clampStr(record.witness1Name, RECORD_MAX_LENGTHS.witness1Name),
    witness1Particulars: clampStr(record.witness1Particulars, RECORD_MAX_LENGTHS.witness1Particulars),
    witness2Name: clampStr(record.witness2Name, RECORD_MAX_LENGTHS.witness2Name),
    witness2Particulars: clampStr(record.witness2Particulars, RECORD_MAX_LENGTHS.witness2Particulars),
    groomSignatureDate: clampStr(record.groomSignatureDate, RECORD_MAX_LENGTHS.groomSignatureDate),
    brideSignatureDate: clampStr(record.brideSignatureDate, RECORD_MAX_LENGTHS.brideSignatureDate),
    witness1SignatureDate: clampStr(record.witness1SignatureDate, RECORD_MAX_LENGTHS.witness1SignatureDate),
    witness2SignatureDate: clampStr(record.witness2SignatureDate, RECORD_MAX_LENGTHS.witness2SignatureDate),
    officerSignatureDate: clampStr(record.officerSignatureDate, RECORD_MAX_LENGTHS.officerSignatureDate),
    notes: clampStr(record.notes, RECORD_MAX_LENGTHS.notes),
    status: safeStatus,
  };
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr.trim()) return '';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr.toUpperCase();
  const day = parsed.getDate();
  const suffix =
    day % 10 === 1 && day !== 11
      ? 'ST'
      : day % 10 === 2 && day !== 12
        ? 'ND'
        : day % 10 === 3 && day !== 13
          ? 'RD'
          : 'TH';
  const month = parsed.toLocaleString('en-GB', { month: 'long' }).toUpperCase();
  const year = parsed.getFullYear();
  return `${day}${suffix} ${month} ${year}`;
}

export function buildAllFiftySlots(
  existingRecords: MarriageRecord[],
  book: ChurchBook,
): MarriageRecord[] {
  const bySlot = new Map<number, MarriageRecord>();
  for (const r of existingRecords) {
    bySlot.set(r.slotNumber, r);
  }
  const result: MarriageRecord[] = [];
  for (let i = 1; i <= TOTAL_SLOTS; i += 1) {
    const found = bySlot.get(i);
    if (found) {
      result.push(found);
    } else {
      // Leave serial numbers blank on untouched slots so government serials are never fabricated
      result.push(createEmptyRecord(i, book, ''));
    }
  }
  return result;
}
