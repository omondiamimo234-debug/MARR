import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  BookOpen,
  Building2,
  ClipboardList,
  DatabaseBackup,
  FileEdit,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ApplicationsQueueView } from './components/ApplicationsQueueView';
import { BackupAuditView } from './components/BackupAuditView';
import { BookCoverPage } from './components/BookCoverPage';
import { IdentificationPage, IndexPage } from './components/BookFrontMatterPages';
import { ChurchRecordPage } from './components/ChurchRecordPage';
import { ChurchSettingsView } from './components/ChurchSettingsView';
import { ClientPortalView } from './components/ClientPortalView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MA1CertificatePage } from './components/MA1CertificatePage';
import { OverviewView } from './components/OverviewView';
import { PortalAuthView } from './components/PortalAuthView';
import { type PreviewMode, PrintPreviewView } from './components/PrintPreviewView';
import { RecordEditorView } from './components/RecordEditorView';
import { RecordsView } from './components/RecordsView';
import { ValidationReportView } from './components/ValidationReportView';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  loadAllApplicationsForAdmin,
  loadClientApplications,
  loadUserProfile,
  saveUserProfile,
  submitClientApplication,
  updateApplicationReview,
} from './services/applicationStore';
import {
  loadBookFromFirestore,
  loadLocalDraftState,
  loadLocalLogo,
  saveBookToFirestore,
  saveLocalDraftBook,
  saveLocalDraftRecords,
  saveLocalLogo,
  saveMultipleRecordsToFirestore,
  saveRecordToFirestore,
} from './services/bookStore';
import {
  generateAdminReportPdf,
  generateFullBookPdf,
  generateSingleRecordPdf,
} from './services/pdfGenerator';
import {
  type ApplicationStatus,
  type AppSection,
  type AuditEntry,
  type ChurchBook,
  type DocumentStatusMode,
  isAuthorisedAdminEmail,
  type MarriageApplication,
  type MarriageRecord,
  type RecordTemplateMode,
  TOTAL_SLOTS,
  type UserProfile,
} from './types/marriage';
import {
  appendAuditEntry,
  clearAuditLog,
  downloadJsonBackup,
  loadAuditLog,
  type ValidatedBackupResult,
} from './utils/backup';
import {
  cascadeSerialNumbers,
  computeNextSerial,
  createEmptyBook,
  createSampleDraftRecord,
  deriveRecordStatus,
  formatSerial,
  getDynamicRecordStartPage,
  getTotalBookPages,
  sanitizeBookData,
  sanitizeRecordData,
  validateBook,
} from './utils/records';

interface NoticeState {
  type: 'info' | 'success' | 'error';
  message: string;
}

const NAV_ITEMS: {
  id: AppSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'applications', label: 'Applications', icon: Inbox },
  { id: 'records', label: 'Records (50)', icon: ClipboardList },
  { id: 'editor', label: 'Entry Editor', icon: FileEdit },
  { id: 'preview', label: 'Print Preview', icon: Printer },
  { id: 'validation', label: 'Validation', icon: ShieldCheck },
  { id: 'backup', label: 'Backup & Audit', icon: DatabaseBackup },
  { id: 'settings', label: 'Church Profile', icon: Building2 },
];

function mapAuthErrorMessage(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code: string }).code) : '';
  if (code.includes('email-already-in-use')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
    return 'Incorrect email or password. Please check your details and try again.';
  }
  if (code.includes('weak-password')) {
    return 'Password is too weak. Use at least 6 characters.';
  }
  if (code.includes('operation-not-allowed')) {
    return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method).';
  }
  if (code.includes('too-many-requests')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (code.includes('popup-closed-by-user')) {
    return '';
  }
  return 'Authentication failed. Please check your connection and try again.';
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [clientProfile, setClientProfile] = useState<UserProfile | null>(null);
  const [clientApps, setClientApps] = useState<MarriageApplication[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);

  const [adminApps, setAdminApps] = useState<MarriageApplication[]>([]);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [savedCloudSlots, setSavedCloudSlots] = useState<Set<number>>(new Set());

  const [book, setBook] = useState<ChurchBook>(() => createEmptyBook('local_draft'));
  const [records, setRecords] = useState<MarriageRecord[]>(() => loadLocalDraftState().records);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(() => loadLocalLogo('local_draft'));
  const [auditLog, setAuditLog] = useState<AuditEntry[]>(() => loadAuditLog('local_draft'));

  const [activeSection, setActiveSection] = useState<AppSection>('overview');
  const [activeSlot, setActiveSlot] = useState<number>(1);
  const [previewInitialMode, setPreviewInitialMode] = useState<PreviewMode>('cover');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<{
    percent: number;
    label: string;
  } | null>(null);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  const [printJob, setPrintJob] = useState<
    | { type: 'none' }
    | { type: 'single'; slotNumber: number }
    | { type: 'full' }
  >({ type: 'none' });

  const isAdmin = Boolean(user && isAuthorisedAdminEmail(user.email, user.emailVerified));

  const showNotice = useCallback((type: NoticeState['type'], message: string) => {
    setNotice({ type, message });
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    void testConnection();
  }, []);

  const refreshAdminApplications = useCallback(async () => {
    setLoadingApps(true);
    try {
      const list = await loadAllApplicationsForAdmin();
      setAdminApps(list);
    } catch {
      showNotice('error', 'Could not load client applications.');
    } finally {
      setLoadingApps(false);
    }
  }, [showNotice]);

  // Auth listener: route Admin vs Client cleanly
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setClientProfile(null);
        setClientApps([]);
        setAdminApps([]);
        setSavedCloudSlots(new Set());
        return;
      }

      const nextIsAdmin = isAuthorisedAdminEmail(nextUser.email, nextUser.emailVerified);

      if (nextIsAdmin) {
        setLoadingCloud(true);
        try {
          const [loadedBook, apps] = await Promise.all([
            loadBookFromFirestore(nextUser.uid),
            loadAllApplicationsForAdmin().catch(() => [] as MarriageApplication[]),
          ]);
          setBook(loadedBook.book);
          setRecords(loadedBook.records);
          setSavedCloudSlots(loadedBook.savedSlots);
          setLogoDataUrl(loadLocalLogo(nextUser.uid) ?? loadLocalLogo('local_draft'));
          setAuditLog(loadAuditLog(nextUser.uid));
          setAdminApps(apps);
        } catch {
          showNotice('error', 'Could not load authorised church register.');
        } finally {
          setLoadingCloud(false);
        }
      } else {
        setLoadingApps(true);
        try {
          let profile = await loadUserProfile(nextUser.uid);
          if (!profile) {
            profile = {
              uid: nextUser.uid,
              email: nextUser.email || '',
              fullName: nextUser.displayName || '',
              nationalId: '',
              phone: '',
              role: 'client',
            };
          }
          setClientProfile(profile);
          const apps = await loadClientApplications(nextUser.uid);
          setClientApps(apps);
        } catch {
          setClientProfile({
            uid: nextUser.uid,
            email: nextUser.email || '',
            fullName: nextUser.displayName || '',
            nationalId: '',
            phone: '',
            role: 'client',
          });
          setClientApps([]);
        } finally {
          setLoadingApps(false);
        }
      }
    });
    return unsub;
  }, [showNotice]);

  useEffect(() => {
    const onAfterPrint = () => setPrintJob({ type: 'none' });
    window.addEventListener('afterprint', onAfterPrint);
    return () => window.removeEventListener('afterprint', onAfterPrint);
  }, []);

  const triggerPrint = useCallback((job: { type: 'single'; slotNumber: number } | { type: 'full' }) => {
    setPrintJob(job);
    window.setTimeout(() => {
      window.print();
    }, 180);
  }, []);

  const validation = useMemo(() => validateBook(records, book), [records, book]);
  const totalBookPages = getTotalBookPages(book.showIndexInBook);
  const currentScopeId = user?.uid ?? 'local_draft';
  const currentActorLabel = user?.displayName || user?.email || 'Authorised Officer';

  const recordAudit = useCallback(
    (action: string, detail: string) => {
      const next = appendAuditEntry(currentScopeId, action, detail, currentActorLabel);
      setAuditLog(next);
    },
    [currentScopeId, currentActorLabel],
  );

  // --- Auth Handlers ---
  const handleAdminGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!isAuthorisedAdminEmail(cred.user.email, cred.user.emailVerified)) {
        showNotice(
          'info',
          'Signed in as applicant account. Officer console is restricted to authorised church Google accounts.',
        );
      } else {
        showNotice('success', 'Signed in to the authorised marriage officer console.');
      }
    } catch (error) {
      const msg = mapAuthErrorMessage(error);
      if (msg) setAuthError(msg);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleClientSignIn = async (email: string, password: string) => {
    setAuthBusy(true);
    setAuthError('');
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      setAuthError(mapAuthErrorMessage(error));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleClientSignUp = async (payload: {
    fullName: string;
    nationalId: string;
    phone: string;
    email: string;
    password: string;
  }) => {
    setAuthBusy(true);
    setAuthError('');
    try {
      const cred = await createUserWithEmailAndPassword(auth, payload.email, payload.password);
      const profile: UserProfile = {
        uid: cred.user.uid,
        email: payload.email,
        fullName: payload.fullName,
        nationalId: payload.nationalId,
        phone: payload.phone,
        role: 'client',
      };
      await saveUserProfile(profile);
      setClientProfile(profile);
      setClientApps([]);
      showNotice('success', 'Applicant account created. You can now submit your application.');
    } catch (error) {
      setAuthError(mapAuthErrorMessage(error));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setAuthError('');
      setNotice(null);
    } catch {
      showNotice('error', 'Could not sign out.');
    }
  };

  // --- Client Portal Handlers ---
  const handleClientSubmitApplication = async (
    data: Omit<MarriageApplication, 'id' | 'createdAtMs' | 'updatedAtMs'>,
    existingId?: string,
  ) => {
    if (!user) return;
    setIsSaving(true);
    try {
      await submitClientApplication({ ...data, applicantUid: user.uid }, existingId);
      const fresh = await loadClientApplications(user.uid);
      setClientApps(fresh);
      showNotice(
        'success',
        existingId
          ? 'Application updated and resubmitted for officer review.'
          : 'Your marriage application has been submitted for officer review.',
      );
    } catch {
      showNotice('error', 'Could not submit application. Please check all fields and try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // --- Admin Application Queue Handlers ---
  const handleAdminUpdateAppStatus = async (
    app: MarriageApplication,
    status: ApplicationStatus,
    adminNotes: string,
  ) => {
    if (!user || !isAdmin) return;
    setIsSaving(true);
    try {
      await updateApplicationReview(app.id, {
        status,
        assignedSlot: app.assignedSlot,
        assignedSerial: app.assignedSerial,
        adminNotes,
        reviewedBy: user.email || currentActorLabel,
      });
      await refreshAdminApplications();
      recordAudit(
        `Application ${status.replace('_', ' ')}`,
        `${app.groomFullName} & ${app.brideFullName} (${app.applicantEmail})`,
      );
      showNotice('success', `Application marked as ${status.replace('_', ' ')}.`);
    } catch {
      showNotice('error', 'Could not update application status.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleApproveAndAssignSlot = async (
    app: MarriageApplication,
    slotNumber: number,
    adminNotes: string,
  ) => {
    if (!user || !isAdmin) return;
    setIsSaving(true);
    try {
      const existingSlot = records[slotNumber - 1];
      const nextSerial = existingSlot?.serialNumber?.trim()
        ? existingSlot.serialNumber.trim()
        : book.autoIncrementSerial
          ? computeNextSerial(
              records.filter((r) => r.slotNumber !== slotNumber),
              book,
            )
          : '';

      const mergedRecord: MarriageRecord = sanitizeRecordData(
        {
          ...existingSlot,
          ownerId: user.uid,
          slotNumber,
          serialNumber: nextSerial,
          dateOfMarriage: app.preferredDate || existingSlot.dateOfMarriage,
          placeOfMarriage: app.placeOfMarriage || book.churchName,
          subCounty: app.subCounty || book.subCounty,
          county: app.county || book.county,
          marriedIn: app.placeOfMarriage || book.churchName,
          groomFullName: app.groomFullName,
          groomAge: app.groomAge,
          groomMaritalStatus: app.groomMaritalStatus,
          groomResidence: app.groomResidence,
          groomCounty: app.groomCounty || app.county,
          groomSubCounty: app.groomSubCounty || app.subCounty,
          groomOccupation: app.groomOccupation,
          groomFatherName: app.groomFatherName,
          groomFatherOccupation: app.groomFatherOccupation,
          groomFatherResidence: app.groomFatherResidence,
          groomMotherName: app.groomMotherName,
          groomMotherOccupation: app.groomMotherOccupation,
          groomMotherResidence: app.groomMotherResidence,
          brideFullName: app.brideFullName,
          brideAge: app.brideAge,
          brideMaritalStatus: app.brideMaritalStatus,
          brideResidence: app.brideResidence,
          brideCounty: app.brideCounty || app.county,
          brideSubCounty: app.brideSubCounty || app.subCounty,
          brideOccupation: app.brideOccupation,
          brideFatherName: app.brideFatherName,
          brideFatherOccupation: app.brideFatherOccupation,
          brideFatherResidence: app.brideFatherResidence,
          brideMotherName: app.brideMotherName,
          brideMotherOccupation: app.brideMotherOccupation,
          brideMotherResidence: app.brideMotherResidence,
          officerName: book.officerName,
          officerDetails: book.officerTitle
            ? `${book.officerTitle}${book.officerRegRef ? ` (Ref: ${book.officerRegRef})` : ''}`
            : book.officerRegRef,
          witness1Name: app.witness1Name,
          witness1Particulars: app.witness1Particulars,
          witness2Name: app.witness2Name,
          witness2Particulars: app.witness2Particulars,
          notes: app.applicantNotes || existingSlot.notes,
        },
        user.uid,
      );

      const updatedList = records.map((r) => (r.slotNumber === slotNumber ? mergedRecord : r));
      const finalRecord: MarriageRecord = {
        ...mergedRecord,
        status: deriveRecordStatus(mergedRecord, updatedList),
      };

      await saveRecordToFirestore(
        user.uid,
        book,
        finalRecord,
        savedCloudSlots.has(slotNumber),
      );
      setSavedCloudSlots((prev) => {
        const next = new Set(prev);
        next.add(slotNumber);
        return next;
      });
      setRecords(updatedList.map((r) => (r.slotNumber === slotNumber ? finalRecord : r)));

      await updateApplicationReview(app.id, {
        status: 'approved',
        assignedSlot: slotNumber,
        assignedSerial: finalRecord.serialNumber,
        adminNotes,
        reviewedBy: user.email || currentActorLabel,
      });
      await refreshAdminApplications();

      recordAudit(
        'Application Approved & Recorded',
        `${app.groomFullName} & ${app.brideFullName} added to Slot ${String(slotNumber).padStart(2, '0')} (${finalRecord.serialNumber || 'no serial'}).`,
      );
      showNotice(
        'success',
        `Approved and added to Slot ${String(slotNumber).padStart(2, '0')}.`,
      );
    } catch {
      showNotice('error', 'Failed to approve application and assign slot.');
    } finally {
      setIsSaving(false);
    }
  };

  // --- Admin Register Handlers ---
  const handleNavigate = (section: AppSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveBook = async (updatedBook: ChurchBook) => {
    setIsSaving(true);
    const ownerId = user?.uid ?? 'local_draft';
    const clean = sanitizeBookData(updatedBook, ownerId);
    try {
      if (user && isAdmin) {
        await saveBookToFirestore(user.uid, clean);
      } else {
        saveLocalDraftBook(clean);
      }
      setBook(clean);
      recordAudit(
        'Church Settings Saved',
        `Updated profile for ${clean.churchName || 'church book'}.`,
      );
      showNotice('success', 'Church profile and export settings saved.');
    } catch {
      showNotice('error', 'Failed to save church profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateDocumentStatus = async (mode: DocumentStatusMode) => {
    if (book.documentStatus === mode) return;
    await handleSaveBook({ ...book, documentStatus: mode });
  };

  const handleUpdateRecordTemplate = async (mode: RecordTemplateMode) => {
    if (book.recordTemplate === mode) return;
    await handleSaveBook({ ...book, recordTemplate: mode });
  };

  const handleUploadLogo = (dataUrl: string | null) => {
    const scope = user?.uid ?? 'local_draft';
    saveLocalLogo(scope, dataUrl);
    setLogoDataUrl(dataUrl);
    recordAudit(
      dataUrl ? 'Logo Updated' : 'Logo Removed',
      dataUrl ? 'Updated cover-only church logo.' : 'Removed cover-only church logo.',
    );
    showNotice('info', dataUrl ? 'Cover-only church logo updated.' : 'Cover logo removed.');
  };

  const handleCascadeSerial = async (fromSlot: number, rawSerial: string) => {
    const cascaded = cascadeSerialNumbers(records, fromSlot, rawSerial, book);
    if (!cascaded) {
      showNotice('error', 'Enter a serial number ending in digits (for example 000001).');
      return;
    }
    setIsSaving(true);
    const ownerId = user?.uid ?? 'local_draft';
    const cleanBook = sanitizeBookData(cascaded.updatedBook, ownerId);
    const cleanRecords = cascaded.updatedRecords.map((r) =>
      sanitizeRecordData({ ...r, ownerId }, ownerId),
    );
    try {
      if (user && isAdmin) {
        const affected = cleanRecords.filter((r) => r.slotNumber >= fromSlot);
        await saveMultipleRecordsToFirestore(user.uid, cleanBook, affected, savedCloudSlots);
        setSavedCloudSlots((prev) => {
          const next = new Set(prev);
          affected.forEach((r) => next.add(r.slotNumber));
          return next;
        });
      } else {
        saveLocalDraftBook(cleanBook);
        saveLocalDraftRecords(cleanRecords);
      }
      setBook(cleanBook);
      setRecords(cleanRecords);
      const firstGen = cleanRecords[fromSlot - 1]?.serialNumber;
      const lastGen = cleanRecords[TOTAL_SLOTS - 1]?.serialNumber;
      recordAudit(
        'Serial Sequence Applied',
        `Slots ${String(fromSlot).padStart(2, '0')}–50 assigned ${firstGen} to ${lastGen}.`,
      );
      showNotice('success', `Auto-generated serial numbers: ${firstGen} to ${lastGen}.`);
    } catch {
      showNotice('error', 'Failed to auto-generate serial numbers.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveRecord = async (
    updatedRecord: MarriageRecord,
    advanceToNextEmpty = false,
  ) => {
    setIsSaving(true);
    const ownerId = user?.uid ?? 'local_draft';
    const prevRecord = records[updatedRecord.slotNumber - 1];
    const trimmedSerial = updatedRecord.serialNumber.trim();
    const serialChanged =
      prevRecord &&
      trimmedSerial !== prevRecord.serialNumber.trim() &&
      trimmedSerial.length > 0;

    const cascaded =
      serialChanged && book.autoIncrementSerial
        ? cascadeSerialNumbers(
            records.map((r) =>
              r.slotNumber === updatedRecord.slotNumber ? updatedRecord : r,
            ),
            updatedRecord.slotNumber,
            updatedRecord.serialNumber,
            book,
          )
        : null;

    if (!cascaded && trimmedSerial.length > 0) {
      const duplicateSlot = records.find(
        (r) =>
          r.slotNumber !== updatedRecord.slotNumber &&
          r.serialNumber.trim().toUpperCase() === trimmedSerial.toUpperCase(),
      );
      if (duplicateSlot) {
        setIsSaving(false);
        showNotice(
          'error',
          `Duplicate serial number "${trimmedSerial}" is already assigned to Slot ${String(duplicateSlot.slotNumber).padStart(2, '0')}. Enter a unique number or use Auto-Renumber.`,
        );
        return;
      }
    }

    const baseList = cascaded
      ? cascaded.updatedRecords
      : records.map((r) =>
          r.slotNumber === updatedRecord.slotNumber ? updatedRecord : r,
        );
    const targetEntry = baseList[updatedRecord.slotNumber - 1];
    const computedStatus = deriveRecordStatus(targetEntry, baseList);
    const clean = sanitizeRecordData(targetEntry, ownerId, computedStatus);

    const updatedAll = baseList.map((r) => (r.slotNumber === clean.slotNumber ? clean : r));

    try {
      if (cascaded) {
        const cleanBook = sanitizeBookData(cascaded.updatedBook, ownerId);
        if (user && isAdmin) {
          const affected = updatedAll.filter((r) => r.slotNumber >= clean.slotNumber);
          await saveMultipleRecordsToFirestore(user.uid, cleanBook, affected, savedCloudSlots);
          setSavedCloudSlots((prev) => {
            const copy = new Set(prev);
            affected.forEach((r) => copy.add(r.slotNumber));
            return copy;
          });
        } else {
          saveLocalDraftBook(cleanBook);
          saveLocalDraftRecords(updatedAll);
        }
        setBook(cleanBook);
      } else if (user && isAdmin) {
        await saveRecordToFirestore(
          user.uid,
          book,
          clean,
          savedCloudSlots.has(clean.slotNumber),
        );
        setSavedCloudSlots((prev) => {
          const copy = new Set(prev);
          copy.add(clean.slotNumber);
          return copy;
        });
      } else {
        saveLocalDraftRecords(updatedAll);
      }

      setRecords(updatedAll);
      recordAudit(
        cascaded ? 'Record Saved & Serials Generated' : 'Record Saved',
        `Slot ${String(clean.slotNumber).padStart(2, '0')} (${clean.serialNumber || 'no serial'}) saved as ${clean.status}.`,
      );
      showNotice(
        'success',
        cascaded
          ? `Saved slot ${String(clean.slotNumber).padStart(2, '0')} and auto-generated ${clean.serialNumber} – ${updatedAll[TOTAL_SLOTS - 1].serialNumber}.`
          : `Saved slot ${String(clean.slotNumber).padStart(2, '0')} (${clean.serialNumber || 'no serial'}) as ${clean.status}.`,
      );

      if (advanceToNextEmpty) {
        const nextEmpty = updatedAll.find(
          (r) => r.slotNumber > clean.slotNumber && r.status === 'empty',
        );
        const fallbackNext = nextEmpty
          ? nextEmpty.slotNumber
          : Math.min(TOTAL_SLOTS, clean.slotNumber + 1);
        setActiveSlot(fallbackNext);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch {
      showNotice('error', 'Could not save marriage record.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddNextRecord = () => {
    const firstEmpty = records.find((r) => r.status === 'empty') ?? records[0];
    const targetSlot = firstEmpty.slotNumber;

    if (book.autoIncrementSerial) {
      const otherRecords = records.filter((r) => r.slotNumber !== targetSlot);
      const currentNorm = firstEmpty.serialNumber.trim().toUpperCase();
      const isDuplicate =
        currentNorm.length > 0 &&
        otherRecords.some((r) => r.serialNumber.trim().toUpperCase() === currentNorm);

      if (!currentNorm || isDuplicate) {
        const nextSerial = computeNextSerial(otherRecords, book);
        const updated = records.map((r) =>
          r.slotNumber === targetSlot ? { ...r, serialNumber: nextSerial } : r,
        );
        setRecords(updated);
      }
    }

    setActiveSlot(targetSlot);
    handleNavigate('editor');
  };

  const handleFillSampleRecord = async () => {
    const target = records.find((r) => r.status === 'empty') ?? records[0];
    const otherRecords = records.filter((r) => r.slotNumber !== target.slotNumber);
    const serial = target.serialNumber.trim()
      ? target.serialNumber
      : computeNextSerial(otherRecords, book);
    const sample = createSampleDraftRecord(target.slotNumber, book, serial);
    await handleSaveRecord(sample, false);
    setActiveSlot(target.slotNumber);
    handleNavigate('editor');
  };

  const handleRenumberWithBook = async (targetBook: ChurchBook) => {
    setIsSaving(true);
    const ownerId = user?.uid ?? 'local_draft';
    const cleanBook = sanitizeBookData(targetBook, ownerId);
    const renumbered = records.map((r, idx) => {
      const nextSerial = formatSerial(
        cleanBook.serialPrefix,
        cleanBook.serialStartNumber + idx,
        cleanBook.serialPadding,
      );
      return sanitizeRecordData({ ...r, ownerId, serialNumber: nextSerial }, ownerId);
    });

    try {
      if (user && isAdmin) {
        await saveMultipleRecordsToFirestore(user.uid, cleanBook, renumbered, savedCloudSlots);
        setSavedCloudSlots(new Set(renumbered.map((r) => r.slotNumber)));
      } else {
        saveLocalDraftBook(cleanBook);
        saveLocalDraftRecords(renumbered);
      }
      setBook(cleanBook);
      setRecords(renumbered);
      recordAudit(
        'Renumbered All 50 Slots',
        `Assigned ${renumbered[0].serialNumber} to ${renumbered[49].serialNumber}.`,
      );
      showNotice(
        'success',
        `All 50 slots renumbered (${renumbered[0].serialNumber} to ${renumbered[49].serialNumber}).`,
      );
    } catch {
      showNotice('error', 'Failed to renumber records.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportBackup = () => {
    const filename = downloadJsonBackup(book, records, auditLog);
    recordAudit('Backup Exported', `Downloaded ${filename}.`);
    showNotice('success', `Backup saved as ${filename}.`);
  };

  const handleRestoreBackup = async (data: ValidatedBackupResult) => {
    setIsSaving(true);
    const ownerId = user?.uid ?? 'local_draft';
    const cleanBook = sanitizeBookData(data.book, ownerId);
    const cleanRecords = data.records.map((r) => sanitizeRecordData({ ...r, ownerId }, ownerId));
    try {
      if (user && isAdmin) {
        await saveMultipleRecordsToFirestore(user.uid, cleanBook, cleanRecords, savedCloudSlots);
        setSavedCloudSlots(new Set(cleanRecords.map((r) => r.slotNumber)));
      } else {
        saveLocalDraftBook(cleanBook);
        saveLocalDraftRecords(cleanRecords);
      }
      setBook(cleanBook);
      setRecords(cleanRecords);
      const nextLog = appendAuditEntry(
        currentScopeId,
        'Backup Restored',
        `Restored backup from ${data.exportedAt} (${data.populatedCount} active, ${data.completeCount} complete).`,
        currentActorLabel,
      );
      setAuditLog(nextLog);
      showNotice(
        'success',
        `Restored backup (${data.populatedCount} active records, ${data.completeCount} complete).`,
      );
    } catch {
      showNotice('error', 'Failed to restore backup. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearAuditLog = () => {
    clearAuditLog(currentScopeId);
    setAuditLog([]);
    showNotice('info', 'Audit log cleared.');
  };

  const handleDownloadFullPdf = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setExportProgress({ percent: 2, label: `Preparing ${totalBookPages}-page PDF...` });
    try {
      await generateFullBookPdf(book, records, logoDataUrl, (percent, label) => {
        setExportProgress({ percent, label });
      });
      recordAudit('Full Book PDF Exported', `Exported ${totalBookPages}-page PDF.`);
      showNotice('success', `Complete ${totalBookPages}-page PDF downloaded.`);
    } catch {
      showNotice('error', 'PDF generation failed. Please try again.');
    } finally {
      setIsExporting(false);
      window.setTimeout(() => setExportProgress(null), 900);
    }
  };

  const handleDownloadSlotPdf = async (record: MarriageRecord) => {
    try {
      await generateSingleRecordPdf(book, record, logoDataUrl);
      recordAudit(
        'Single Record PDF Exported',
        `Exported 3-page PDF for slot ${String(record.slotNumber).padStart(2, '0')}.`,
      );
      showNotice(
        'success',
        `Downloaded 3-page PDF for slot ${String(record.slotNumber).padStart(2, '0')}.`,
      );
    } catch {
      showNotice('error', 'Failed to generate individual record PDF.');
    }
  };

  const handleDownloadAdminReport = async () => {
    try {
      await generateAdminReportPdf(book, records, validation);
      recordAudit('Admin Report PDF Exported', 'Exported 50-record administrative summary report.');
      showNotice('success', 'Administrative summary report PDF downloaded.');
    } catch {
      showNotice('error', 'Failed to generate administrative report PDF.');
    }
  };

  // --- Gate 1: Loading auth state ---
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#f7f5f0] flex items-center justify-center text-sm text-[#57534e]">
        Loading portal...
      </div>
    );
  }

  // --- Gate 2: Unauthenticated -> Clean Applicant / Officer Login (no certs visible) ---
  if (!user) {
    return (
      <ErrorBoundary>
        <PortalAuthView
          onClientSignIn={handleClientSignIn}
          onClientSignUp={handleClientSignUp}
          onAdminGoogleSignIn={handleAdminGoogleSignIn}
          authBusy={authBusy}
          authError={authError}
          onClearError={() => setAuthError('')}
        />
      </ErrorBoundary>
    );
  }

  // --- Gate 3: Signed-in Client -> Application Portal ONLY (no certs, no 50-record book) ---
  if (!isAdmin) {
    const profile: UserProfile = clientProfile ?? {
      uid: user.uid,
      email: user.email || '',
      fullName: user.displayName || '',
      nationalId: '',
      phone: '',
      role: 'client',
    };
    return (
      <ErrorBoundary>
        <ClientPortalView
          profile={profile}
          applications={clientApps}
          isLoading={loadingApps}
          isSubmitting={isSaving}
          notice={notice}
          onDismissNotice={() => setNotice(null)}
          onSubmitApplication={handleClientSubmitApplication}
          onSignOut={handleSignOut}
        />
      </ErrorBoundary>
    );
  }

  // --- Gate 4: Authorised Officer Console ---
  const printSingleRecordObj =
    printJob.type === 'single' ? records[printJob.slotNumber - 1] : null;
  const pendingAppCount = adminApps.filter(
    (a) => a.status === 'submitted' || a.status === 'under_review',
  ).length;

  return (
    <ErrorBoundary>
      <div className="no-print min-h-screen bg-[#f7f5f0] text-[#1c1917] flex flex-col lg:flex-row">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 bg-white border-r border-[#e5e0d8]">
          <div className="h-16 px-6 flex items-center border-b border-[#e5e0d8]">
            <button
              type="button"
              onClick={() => handleNavigate('overview')}
              className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-5 h-5 text-[#4d0a15] shrink-0" />
              <span className="font-doc-serif text-xl font-bold tracking-tight text-[#1c1917]">
                Marriage Book
              </span>
            </button>
          </div>

          <nav className="flex-1 px-3 py-5 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'preview') setPreviewInitialMode('cover');
                    handleNavigate(item.id);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#faf4f5] text-[#4d0a15]'
                      : 'text-[#57534e] hover:bg-[#faf8f4] hover:text-[#1c1917]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'applications' && pendingAppCount > 0 && (
                    <span className="font-mono text-[11px] font-semibold text-[#4d0a15]">
                      {pendingAppCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Authorised Officer Account Footer */}
          <div className="p-4 border-t border-[#e5e0d8] space-y-2.5">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#1c1917] truncate">
                {user.displayName || 'Authorised Officer'}
              </div>
              <div className="text-[11px] text-[#78716c] truncate">{user.email}</div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#d6d0c4] text-[#44403c] hover:bg-[#faf8f4] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </aside>

        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-white border-b border-[#e5e0d8] px-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => handleNavigate('overview')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-5 h-5 text-[#4d0a15]" />
            <span className="font-doc-serif text-lg font-bold text-[#1c1917]">
              Marriage Book
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="p-2 text-[#1c1917] hover:bg-[#faf8f4]"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-x-0 top-14 z-40 bg-white border-b border-[#d6d0c4] shadow-lg p-4 space-y-2">
            <nav className="grid grid-cols-2 gap-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'preview') setPreviewInitialMode('cover');
                      handleNavigate(item.id);
                    }}
                    className={`flex items-center gap-2 px-3 py-2.5 text-xs font-medium ${
                      isActive
                        ? 'bg-[#faf4f5] text-[#4d0a15]'
                        : 'text-[#57534e] hover:bg-[#faf8f4]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="pt-3 border-t border-[#efebe4] flex items-center justify-between gap-3">
              <span className="text-xs text-[#57534e] truncate">{user.email}</span>
              <button
                type="button"
                onClick={handleSignOut}
                className="px-3 py-1.5 text-xs font-medium border border-[#d6d0c4] whitespace-nowrap"
              >
                Sign out
              </button>
            </div>
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="flex-1 lg:pl-60 min-w-0">
          <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
            {exportProgress && (
              <div className="mb-6 bg-white border border-[#d6d0c4] p-4">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-medium text-[#1c1917]">{exportProgress.label}</span>
                  <span className="font-mono tabular-nums text-[#57534e]">
                    {exportProgress.percent}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#efebe4] overflow-hidden">
                  <div
                    className="h-full bg-[#4d0a15] transition-transform duration-150 origin-left"
                    style={{ transform: `scaleX(${exportProgress.percent / 100})` }}
                  />
                </div>
              </div>
            )}

            {notice && (
              <div
                className={`mb-6 px-4 py-3 border text-xs flex items-center justify-between gap-3 ${
                  notice.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : notice.type === 'error'
                      ? 'bg-[#fef2f2] border-[#fecaca] text-[#991b1b]'
                      : 'bg-white border-[#d6d0c4] text-[#44403c]'
                }`}
              >
                <span>{notice.message}</span>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  className="p-0.5 opacity-70 hover:opacity-100"
                  aria-label="Dismiss notification"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {loadingCloud ? (
              <div className="bg-white border border-[#e5e0d8] p-10 text-center text-sm text-[#57534e]">
                Loading your church marriage book...
              </div>
            ) : (
              <>
                {activeSection === 'overview' && (
                  <OverviewView
                    book={book}
                    records={records}
                    logoDataUrl={logoDataUrl}
                    validation={validation}
                    isSignedIn={Boolean(user)}
                    onNavigate={handleNavigate}
                    onAddNextRecord={handleAddNextRecord}
                    onFillSampleRecord={handleFillSampleRecord}
                    onDownloadFullPdf={handleDownloadFullPdf}
                    onDownloadAdminReport={handleDownloadAdminReport}
                    onPrintSingleOrAll={() => {
                      setPreviewInitialMode('cover');
                      handleNavigate('preview');
                    }}
                    onSignIn={handleAdminGoogleSignIn}
                    isExporting={isExporting}
                  />
                )}

                {activeSection === 'applications' && (
                  <ApplicationsQueueView
                    applications={adminApps}
                    records={records}
                    isLoading={loadingApps}
                    isSaving={isSaving}
                    onRefresh={refreshAdminApplications}
                    onUpdateStatus={handleAdminUpdateAppStatus}
                    onApproveAndAssignSlot={handleApproveAndAssignSlot}
                  />
                )}

                {activeSection === 'records' && (
                  <RecordsView
                    book={book}
                    records={records}
                    validation={validation}
                    onEditSlot={(slot) => {
                      setActiveSlot(slot);
                      handleNavigate('editor');
                    }}
                    onPreviewSlot={(slot) => {
                      setActiveSlot(slot);
                      setPreviewInitialMode('record');
                      handleNavigate('preview');
                    }}
                    onPrintSlot={(slot) => triggerPrint({ type: 'single', slotNumber: slot })}
                    onDownloadSlotPdf={handleDownloadSlotPdf}
                    onAddNextRecord={handleAddNextRecord}
                    onRenumberAll={() => handleRenumberWithBook(book)}
                    onSetStartSerial={(raw) => handleCascadeSerial(1, raw)}
                    onDownloadFullPdf={handleDownloadFullPdf}
                    isExporting={isExporting}
                  />
                )}

                {activeSection === 'editor' && (
                  <RecordEditorView
                    book={book}
                    records={records}
                    activeSlot={activeSlot}
                    onSelectSlot={setActiveSlot}
                    onSaveRecord={handleSaveRecord}
                    onCascadeFromSlot={handleCascadeSerial}
                    onPreviewSlot={(slot) => {
                      setActiveSlot(slot);
                      setPreviewInitialMode('record');
                      handleNavigate('preview');
                    }}
                    onPrintSlot={(slot) => triggerPrint({ type: 'single', slotNumber: slot })}
                    onDownloadSlotPdf={handleDownloadSlotPdf}
                    isSaving={isSaving}
                  />
                )}

                {activeSection === 'preview' && (
                  <PrintPreviewView
                    book={book}
                    records={records}
                    logoDataUrl={logoDataUrl}
                    activeSlot={activeSlot}
                    initialMode={previewInitialMode}
                    onSelectSlot={setActiveSlot}
                    onPrintSingle={(slot) => triggerPrint({ type: 'single', slotNumber: slot })}
                    onPrintFullBook={() => triggerPrint({ type: 'full' })}
                    onDownloadSlotPdf={handleDownloadSlotPdf}
                    onDownloadFullPdf={handleDownloadFullPdf}
                    onDownloadAdminReport={handleDownloadAdminReport}
                    onUpdateDocumentStatus={handleUpdateDocumentStatus}
                    onUpdateRecordTemplate={handleUpdateRecordTemplate}
                    isExporting={isExporting}
                  />
                )}

                {activeSection === 'validation' && (
                  <ValidationReportView
                    validation={validation}
                    totalBookPages={totalBookPages}
                    onEditSlot={(slot) => {
                      setActiveSlot(slot);
                      handleNavigate('editor');
                    }}
                    onNavigate={handleNavigate}
                    onRenumberAll={() => handleRenumberWithBook(book)}
                    onDownloadFullPdf={handleDownloadFullPdf}
                    onDownloadAdminReport={handleDownloadAdminReport}
                    isExporting={isExporting}
                  />
                )}

                {activeSection === 'backup' && (
                  <BackupAuditView
                    book={book}
                    records={records}
                    auditLog={auditLog}
                    ownerId={currentScopeId}
                    isSaving={isSaving}
                    onExportBackup={handleExportBackup}
                    onRestoreBackup={handleRestoreBackup}
                    onClearAuditLog={handleClearAuditLog}
                  />
                )}

                {activeSection === 'settings' && (
                  <ChurchSettingsView
                    book={book}
                    logoDataUrl={logoDataUrl}
                    onSaveBook={handleSaveBook}
                    onUploadLogo={handleUploadLogo}
                    onApplyAndRenumberAll={handleRenumberWithBook}
                    isSaving={isSaving}
                  />
                )}
              </>
            )}
          </div>
        </main>
      </div>

      {/* Dedicated A4 Print Output Layer (Admin Only) */}
      {printJob.type !== 'none' && (
        <div className="print-only">
          {printJob.type === 'single' && printSingleRecordObj && (
            <>
              {[0, 1, 2].map((copyIdx) =>
                book.recordTemplate === 'church_only' ? (
                  <ChurchRecordPage
                    key={`single_${copyIdx}`}
                    book={book}
                    record={printSingleRecordObj}
                    copyIndex={copyIdx}
                    pageNumber={copyIdx + 1}
                    totalPages={3}
                    logoDataUrl={logoDataUrl}
                    isPrintPage
                  />
                ) : (
                  <MA1CertificatePage
                    key={`single_${copyIdx}`}
                    book={book}
                    record={printSingleRecordObj}
                    copyIndex={copyIdx}
                    pageNumber={copyIdx + 1}
                    totalPages={3}
                    isPrintPage
                  />
                ),
              )}
            </>
          )}

          {printJob.type === 'full' && (
            <>
              <BookCoverPage book={book} logoDataUrl={logoDataUrl} isPrintPage />
              <IdentificationPage book={book} records={records} isPrintPage />
              {book.showIndexInBook && (
                <>
                  <IndexPage
                    book={book}
                    records={records}
                    startSlot={1}
                    endSlot={25}
                    pageNumber={3}
                    isPrintPage
                  />
                  <IndexPage
                    book={book}
                    records={records}
                    startSlot={26}
                    endSlot={50}
                    pageNumber={4}
                    isPrintPage
                  />
                </>
              )}
              {records.map((rec) =>
                [0, 1, 2].map((copyIdx) =>
                  book.recordTemplate === 'church_only' ? (
                    <ChurchRecordPage
                      key={`full_${rec.slotNumber}_${copyIdx}`}
                      book={book}
                      record={rec}
                      copyIndex={copyIdx}
                      pageNumber={
                        getDynamicRecordStartPage(rec.slotNumber, book.showIndexInBook) + copyIdx
                      }
                      totalPages={totalBookPages}
                      logoDataUrl={logoDataUrl}
                      isPrintPage
                    />
                  ) : (
                    <MA1CertificatePage
                      key={`full_${rec.slotNumber}_${copyIdx}`}
                      book={book}
                      record={rec}
                      copyIndex={copyIdx}
                      pageNumber={
                        getDynamicRecordStartPage(rec.slotNumber, book.showIndexInBook) + copyIdx
                      }
                      totalPages={totalBookPages}
                      isPrintPage
                    />
                  ),
                ),
              )}
            </>
          )}
        </div>
      )}
    </ErrorBoundary>
  );
}
