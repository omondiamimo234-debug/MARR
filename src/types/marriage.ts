export const TOTAL_SLOTS = 50;
export const COPIES_PER_RECORD = 3;
export const FRONT_MATTER_PAGES = 4; // Cover (1), Identification (2), Index (3-4)
export const TOTAL_BOOK_PAGES = FRONT_MATTER_PAGES + TOTAL_SLOTS * COPIES_PER_RECORD; // 154 pages

export const DRAFT_WATERMARK = 'UNOFFICIAL DRAFT – NOT VALID FOR MARRIAGE REGISTRATION';
export const INTERNAL_WORKING_COPY_LABEL =
  'INTERNAL CHURCH WORKING COPY – NOT FOR OFFICIAL REGISTRATION';
export const COVER_IMAGE_PATH = '/assets/aistudio/image_0c421ec4.png';
export const REFERENCE_MH7_PATH = '/assets/aistudio/mas_519835ff.PNG';
export const REFERENCE_MA1_PATH = REFERENCE_MH7_PATH;

export type DocumentStatusMode = 'unofficial_draft' | 'internal_working_copy';
export type RecordTemplateMode = 'form_mh7' | 'church_only';

export const ADMIN_EMAILS = [
  'amishnetkefoundation@gmail.com',
  'amishnetkefoundationcollege@gmail.com',
] as const;

export function isAuthorisedAdminEmail(email: string | null | undefined, emailVerified?: boolean): boolean {
  if (!email || !emailVerified) return false;
  const norm = email.trim().toLowerCase();
  return (ADMIN_EMAILS as readonly string[]).includes(norm);
}

export type ApplicationStatus = 'submitted' | 'under_review' | 'approved' | 'returned';

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  nationalId: string;
  phone: string;
  role: 'client';
}

export interface MarriageApplication {
  id: string;
  applicantUid: string;
  applicantEmail: string;
  applicantIdNumber: string;
  applicantPhone: string;
  status: ApplicationStatus;
  preferredDate: string;
  placeOfMarriage: string;
  subCounty: string;
  county: string;
  groomFullName: string;
  groomAge: string;
  groomMaritalStatus: string;
  groomResidence: string;
  groomCounty: string;
  groomSubCounty: string;
  groomOccupation: string;
  groomFatherName: string;
  groomFatherOccupation: string;
  groomFatherResidence: string;
  groomMotherName: string;
  groomMotherOccupation: string;
  groomMotherResidence: string;
  brideFullName: string;
  brideAge: string;
  brideMaritalStatus: string;
  brideResidence: string;
  brideCounty: string;
  brideSubCounty: string;
  brideOccupation: string;
  brideFatherName: string;
  brideFatherOccupation: string;
  brideFatherResidence: string;
  brideMotherName: string;
  brideMotherOccupation: string;
  brideMotherResidence: string;
  witness1Name: string;
  witness1Particulars: string;
  witness2Name: string;
  witness2Particulars: string;
  applicantNotes: string;
  assignedSlot: number;
  assignedSerial: string;
  adminNotes: string;
  reviewedBy: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  action: string;
  detail: string;
  actor: string;
}

export const COPY_LABELS = [
  {
    copyNumber: 1,
    title: 'ORIGINAL COPY',
    recipient: 'To be handed to the Spouses (Draft Preview)',
    shortLabel: 'Original',
  },
  {
    copyNumber: 2,
    title: 'DUPLICATE COPY',
    recipient: 'Church Marriage Register File Copy (Draft Preview)',
    shortLabel: 'Duplicate',
  },
  {
    copyNumber: 3,
    title: 'TRIPLICATE COPY',
    recipient: 'Fixed Book Counterfoil / Archive Copy (Draft Preview)',
    shortLabel: 'Triplicate',
  },
] as const;

export const BOOK_MAX_LENGTHS = {
  churchName: 160,
  denomination: 120,
  address: 240,
  postalAddress: 160,
  town: 100,
  subCounty: 100,
  county: 100,
  officerName: 140,
  officerTitle: 100,
  officerRegRef: 80,
  officerPhone: 40,
  officerEmail: 120,
  bookReference: 80,
  internalPrintRef: 80,
  serialPrefix: 30,
} as const;

export const RECORD_MAX_LENGTHS = {
  serialNumber: 60,
  marriageEntryNo: 60,
  licenseNo: 80,
  dateOfMarriage: 40,
  placeOfMarriage: 160,
  subCounty: 100,
  county: 100,
  marriedIn: 160,
  groomFullName: 140,
  groomAge: 12,
  groomMaritalStatus: 40,
  groomResidence: 180,
  groomCounty: 100,
  groomSubCounty: 100,
  groomOccupation: 120,
  groomFatherName: 140,
  groomFatherOccupation: 120,
  groomFatherResidence: 140,
  groomMotherName: 140,
  groomMotherOccupation: 120,
  groomMotherResidence: 140,
  brideFullName: 140,
  brideAge: 12,
  brideMaritalStatus: 40,
  brideResidence: 180,
  brideCounty: 100,
  brideSubCounty: 100,
  brideOccupation: 120,
  brideFatherName: 140,
  brideFatherOccupation: 120,
  brideFatherResidence: 140,
  brideMotherName: 140,
  brideMotherOccupation: 120,
  brideMotherResidence: 140,
  officerName: 140,
  officerDetails: 180,
  witness1Name: 140,
  witness1Particulars: 160,
  witness2Name: 140,
  witness2Particulars: 160,
  groomSignatureDate: 40,
  brideSignatureDate: 40,
  witness1SignatureDate: 40,
  witness2SignatureDate: 40,
  officerSignatureDate: 40,
  notes: 500,
} as const;

export type RecordStatus = 'empty' | 'draft' | 'complete';

export interface ChurchBook {
  ownerId: string;
  churchName: string;
  denomination: string;
  address: string;
  postalAddress: string;
  town: string;
  subCounty: string;
  county: string;
  officerName: string;
  officerTitle: string;
  officerRegRef: string;
  officerPhone: string;
  officerEmail: string;
  bookReference: string;
  internalPrintRef: string;
  recordTemplate: RecordTemplateMode;
  serialPrefix: string;
  serialStartNumber: number;
  serialPadding: number;
  autoIncrementSerial: boolean;
  documentStatus: DocumentStatusMode;
  showIndexInBook: boolean;
  showPageNumbers: boolean;
}

export interface MarriageRecord {
  ownerId: string;
  slotNumber: number; // 1..50
  serialNumber: string;
  marriageEntryNo: string;
  licenseNo: string;
  dateOfMarriage: string;
  placeOfMarriage: string;
  subCounty: string;
  county: string;
  marriedIn: string;
  groomFullName: string;
  groomAge: string;
  groomMaritalStatus: string;
  groomResidence: string;
  groomCounty: string;
  groomSubCounty: string;
  groomOccupation: string;
  groomFatherName: string;
  groomFatherOccupation: string;
  groomFatherResidence: string;
  groomMotherName: string;
  groomMotherOccupation: string;
  groomMotherResidence: string;
  brideFullName: string;
  brideAge: string;
  brideMaritalStatus: string;
  brideResidence: string;
  brideCounty: string;
  brideSubCounty: string;
  brideOccupation: string;
  brideFatherName: string;
  brideFatherOccupation: string;
  brideFatherResidence: string;
  brideMotherName: string;
  brideMotherOccupation: string;
  brideMotherResidence: string;
  officerName: string;
  officerDetails: string;
  witness1Name: string;
  witness1Particulars: string;
  witness2Name: string;
  witness2Particulars: string;
  groomSignatureDate: string;
  brideSignatureDate: string;
  witness1SignatureDate: string;
  witness2SignatureDate: string;
  officerSignatureDate: string;
  notes: string;
  status: RecordStatus;
}

export type AppSection =
  | 'overview'
  | 'applications'
  | 'records'
  | 'editor'
  | 'preview'
  | 'validation'
  | 'backup'
  | 'settings';

export interface RecordValidationResult {
  slotNumber: number;
  serialNumber: string;
  status: RecordStatus;
  missingRequired: string[];
  warnings: string[];
  hasDuplicateSerial: boolean;
  duplicateWithSlots: number[];
  isReadyForExport: boolean;
  completionPercent: number;
}

export interface BookValidationReport {
  totalSlots: number;
  emptyCount: number;
  draftCount: number;
  completeCount: number;
  duplicateSerialGroups: { serial: string; slots: number[] }[];
  missingChurchFields: string[];
  records: RecordValidationResult[];
  overallValidCount: number;
  readyToExportBook: boolean;
}

export const GROOM_MARITAL_STATUSES = [
  'BACHELOR',
  'WIDOWER',
  'DIVORCED',
  'MARRIED (CUSTOMARY)',
];

export const BRIDE_MARITAL_STATUSES = [
  'SPINSTER',
  'WIDOW',
  'DIVORCED',
  'MARRIED (CUSTOMARY)',
];

export const KENYA_COUNTIES = [
  'Baringo', 'Bomet', 'Bungoma', 'Busia', 'Elgeyo-Marakwet', 'Embu',
  'Garissa', 'Homa Bay', 'Isiolo', 'Kajiado', 'Kakamega', 'Kericho',
  'Kiambu', 'Kilifi', 'Kirinyaga', 'Kisii', 'Kisumu', 'Kitui',
  'Kwale', 'Laikipia', 'Lamu', 'Machakos', 'Makueni', 'Mandera',
  'Marsabit', 'Meru', 'Migori', 'Mombasa', "Murang'a", 'Nairobi',
  'Nakuru', 'Nandi', 'Narok', 'Nyamira', 'Nyandarua', 'Nyeri',
  'Samburu', 'Siaya', 'Taita-Taveta', 'Tana River', 'Tharaka-Nithi',
  'Trans Nzoia', 'Turkana', 'Uasin Gishu', 'Vihiga', 'Wajir', 'West Pokot',
];
