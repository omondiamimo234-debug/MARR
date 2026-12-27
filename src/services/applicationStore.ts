import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  type Timestamp,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  type ApplicationStatus,
  type MarriageApplication,
  RECORD_MAX_LENGTHS,
  type UserProfile,
} from '../types/marriage';

function clamp(val: string | undefined | null, maxLen: number): string {
  return String(val ?? '').slice(0, maxLen);
}

function toMs(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts) {
    return (ts as Timestamp).toMillis();
  }
  return Date.now();
}

export async function loadUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid,
      email: String(d.email ?? ''),
      fullName: String(d.fullName ?? ''),
      nationalId: String(d.nationalId ?? ''),
      phone: String(d.phone ?? ''),
      role: 'client',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  const ref = doc(db, 'users', profile.uid);
  try {
    const existing = await getDoc(ref);
    const payload = {
      uid: profile.uid,
      email: clamp(profile.email, 120),
      fullName: clamp(profile.fullName, 140),
      nationalId: clamp(profile.nationalId, 30),
      phone: clamp(profile.phone, 40),
      role: 'client' as const,
      updatedAt: serverTimestamp(),
      createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
    };
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${profile.uid}`);
  }
}

function mapDocToApplication(id: string, d: Record<string, unknown>): MarriageApplication {
  return {
    id,
    applicantUid: String(d.applicantUid ?? ''),
    applicantEmail: String(d.applicantEmail ?? ''),
    applicantIdNumber: String(d.applicantIdNumber ?? ''),
    applicantPhone: String(d.applicantPhone ?? ''),
    status: (d.status as ApplicationStatus) || 'submitted',
    preferredDate: String(d.preferredDate ?? ''),
    placeOfMarriage: String(d.placeOfMarriage ?? ''),
    subCounty: String(d.subCounty ?? ''),
    county: String(d.county ?? ''),
    groomFullName: String(d.groomFullName ?? ''),
    groomAge: String(d.groomAge ?? ''),
    groomMaritalStatus: String(d.groomMaritalStatus ?? ''),
    groomResidence: String(d.groomResidence ?? ''),
    groomCounty: String(d.groomCounty ?? ''),
    groomSubCounty: String(d.groomSubCounty ?? ''),
    groomOccupation: String(d.groomOccupation ?? ''),
    groomFatherName: String(d.groomFatherName ?? ''),
    groomFatherOccupation: String(d.groomFatherOccupation ?? ''),
    groomFatherResidence: String(d.groomFatherResidence ?? ''),
    groomMotherName: String(d.groomMotherName ?? ''),
    groomMotherOccupation: String(d.groomMotherOccupation ?? ''),
    groomMotherResidence: String(d.groomMotherResidence ?? ''),
    brideFullName: String(d.brideFullName ?? ''),
    brideAge: String(d.brideAge ?? ''),
    brideMaritalStatus: String(d.brideMaritalStatus ?? ''),
    brideResidence: String(d.brideResidence ?? ''),
    brideCounty: String(d.brideCounty ?? ''),
    brideSubCounty: String(d.brideSubCounty ?? ''),
    brideOccupation: String(d.brideOccupation ?? ''),
    brideFatherName: String(d.brideFatherName ?? ''),
    brideFatherOccupation: String(d.brideFatherOccupation ?? ''),
    brideFatherResidence: String(d.brideFatherResidence ?? ''),
    brideMotherName: String(d.brideMotherName ?? ''),
    brideMotherOccupation: String(d.brideMotherOccupation ?? ''),
    brideMotherResidence: String(d.brideMotherResidence ?? ''),
    witness1Name: String(d.witness1Name ?? ''),
    witness1Particulars: String(d.witness1Particulars ?? ''),
    witness2Name: String(d.witness2Name ?? ''),
    witness2Particulars: String(d.witness2Particulars ?? ''),
    applicantNotes: String(d.applicantNotes ?? ''),
    assignedSlot: Number(d.assignedSlot ?? 0),
    assignedSerial: String(d.assignedSerial ?? ''),
    adminNotes: String(d.adminNotes ?? ''),
    reviewedBy: String(d.reviewedBy ?? ''),
    createdAtMs: toMs(d.createdAt),
    updatedAtMs: toMs(d.updatedAt),
  };
}

export function createEmptyApplicationInput(
  profile: UserProfile,
): Omit<MarriageApplication, 'id' | 'createdAtMs' | 'updatedAtMs'> {
  return {
    applicantUid: profile.uid,
    applicantEmail: profile.email,
    applicantIdNumber: profile.nationalId,
    applicantPhone: profile.phone,
    status: 'submitted',
    preferredDate: '',
    placeOfMarriage: '',
    subCounty: '',
    county: '',
    groomFullName: '',
    groomAge: '',
    groomMaritalStatus: '',
    groomResidence: '',
    groomCounty: '',
    groomSubCounty: '',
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
    brideCounty: '',
    brideSubCounty: '',
    brideOccupation: '',
    brideFatherName: '',
    brideFatherOccupation: '',
    brideFatherResidence: '',
    brideMotherName: '',
    brideMotherOccupation: '',
    brideMotherResidence: '',
    witness1Name: '',
    witness1Particulars: '',
    witness2Name: '',
    witness2Particulars: '',
    applicantNotes: '',
    assignedSlot: 0,
    assignedSerial: '',
    adminNotes: '',
    reviewedBy: '',
  };
}

export async function submitClientApplication(
  input: Omit<MarriageApplication, 'id' | 'createdAtMs' | 'updatedAtMs'>,
  existingId?: string,
): Promise<string> {
  const id =
    existingId && /^[a-zA-Z0-9_-]+$/.test(existingId)
      ? existingId
      : `app_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const ref = doc(db, 'applications', id);

  try {
    const existingSnap = existingId ? await getDoc(ref) : null;
    const existingData = existingSnap && existingSnap.exists() ? existingSnap.data() : null;

    const payload = {
      applicantUid: input.applicantUid,
      applicantEmail: clamp(input.applicantEmail, 120),
      applicantIdNumber: clamp(input.applicantIdNumber, 30),
      applicantPhone: clamp(input.applicantPhone, 40),
      status: 'submitted' as const,
      preferredDate: clamp(input.preferredDate, RECORD_MAX_LENGTHS.dateOfMarriage),
      placeOfMarriage: clamp(input.placeOfMarriage, RECORD_MAX_LENGTHS.placeOfMarriage),
      subCounty: clamp(input.subCounty, RECORD_MAX_LENGTHS.subCounty),
      county: clamp(input.county, RECORD_MAX_LENGTHS.county),
      groomFullName: clamp(input.groomFullName, RECORD_MAX_LENGTHS.groomFullName),
      groomAge: clamp(input.groomAge, RECORD_MAX_LENGTHS.groomAge),
      groomMaritalStatus: clamp(input.groomMaritalStatus, RECORD_MAX_LENGTHS.groomMaritalStatus),
      groomResidence: clamp(input.groomResidence, RECORD_MAX_LENGTHS.groomResidence),
      groomCounty: clamp(input.groomCounty, RECORD_MAX_LENGTHS.groomCounty),
      groomSubCounty: clamp(input.groomSubCounty, RECORD_MAX_LENGTHS.groomSubCounty),
      groomOccupation: clamp(input.groomOccupation, RECORD_MAX_LENGTHS.groomOccupation),
      groomFatherName: clamp(input.groomFatherName, RECORD_MAX_LENGTHS.groomFatherName),
      groomFatherOccupation: clamp(
        input.groomFatherOccupation,
        RECORD_MAX_LENGTHS.groomFatherOccupation,
      ),
      groomFatherResidence: clamp(
        input.groomFatherResidence,
        RECORD_MAX_LENGTHS.groomFatherResidence,
      ),
      groomMotherName: clamp(input.groomMotherName, RECORD_MAX_LENGTHS.groomMotherName),
      groomMotherOccupation: clamp(
        input.groomMotherOccupation,
        RECORD_MAX_LENGTHS.groomMotherOccupation,
      ),
      groomMotherResidence: clamp(
        input.groomMotherResidence,
        RECORD_MAX_LENGTHS.groomMotherResidence,
      ),
      brideFullName: clamp(input.brideFullName, RECORD_MAX_LENGTHS.brideFullName),
      brideAge: clamp(input.brideAge, RECORD_MAX_LENGTHS.brideAge),
      brideMaritalStatus: clamp(input.brideMaritalStatus, RECORD_MAX_LENGTHS.brideMaritalStatus),
      brideResidence: clamp(input.brideResidence, RECORD_MAX_LENGTHS.brideResidence),
      brideCounty: clamp(input.brideCounty, RECORD_MAX_LENGTHS.brideCounty),
      brideSubCounty: clamp(input.brideSubCounty, RECORD_MAX_LENGTHS.brideSubCounty),
      brideOccupation: clamp(input.brideOccupation, RECORD_MAX_LENGTHS.brideOccupation),
      brideFatherName: clamp(input.brideFatherName, RECORD_MAX_LENGTHS.brideFatherName),
      brideFatherOccupation: clamp(
        input.brideFatherOccupation,
        RECORD_MAX_LENGTHS.brideFatherOccupation,
      ),
      brideFatherResidence: clamp(
        input.brideFatherResidence,
        RECORD_MAX_LENGTHS.brideFatherResidence,
      ),
      brideMotherName: clamp(input.brideMotherName, RECORD_MAX_LENGTHS.brideMotherName),
      brideMotherOccupation: clamp(
        input.brideMotherOccupation,
        RECORD_MAX_LENGTHS.brideMotherOccupation,
      ),
      brideMotherResidence: clamp(
        input.brideMotherResidence,
        RECORD_MAX_LENGTHS.brideMotherResidence,
      ),
      witness1Name: clamp(input.witness1Name, RECORD_MAX_LENGTHS.witness1Name),
      witness1Particulars: clamp(input.witness1Particulars, RECORD_MAX_LENGTHS.witness1Particulars),
      witness2Name: clamp(input.witness2Name, RECORD_MAX_LENGTHS.witness2Name),
      witness2Particulars: clamp(input.witness2Particulars, RECORD_MAX_LENGTHS.witness2Particulars),
      applicantNotes: clamp(input.applicantNotes, 500),
      assignedSlot: existingData ? Number(existingData.assignedSlot ?? 0) : 0,
      assignedSerial: existingData ? String(existingData.assignedSerial ?? '') : '',
      adminNotes: existingData ? String(existingData.adminNotes ?? '') : '',
      reviewedBy: existingData ? String(existingData.reviewedBy ?? '') : '',
      createdAt: existingData ? existingData.createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `applications/${id}`);
  }
}

export async function loadClientApplications(uid: string): Promise<MarriageApplication[]> {
  try {
    const q = query(
      collection(db, 'applications'),
      where('applicantUid', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    const list: MarriageApplication[] = [];
    snap.forEach((d) => {
      list.push(mapDocToApplication(d.id, d.data() as Record<string, unknown>));
    });
    return list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'applications');
  }
}

export async function loadAllApplicationsForAdmin(): Promise<MarriageApplication[]> {
  try {
    const q = query(collection(db, 'applications'), limit(100));
    const snap = await getDocs(q);
    const list: MarriageApplication[] = [];
    snap.forEach((d) => {
      list.push(mapDocToApplication(d.id, d.data() as Record<string, unknown>));
    });
    return list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'applications');
  }
}

export async function updateApplicationReview(
  applicationId: string,
  updates: {
    status: ApplicationStatus;
    assignedSlot: number;
    assignedSerial: string;
    adminNotes: string;
    reviewedBy: string;
  },
): Promise<void> {
  const ref = doc(db, 'applications', applicationId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error('Application not found.');
    }
    const existingData = snap.data();
    await setDoc(ref, {
      ...existingData,
      status: updates.status,
      assignedSlot: Math.min(50, Math.max(0, Math.floor(updates.assignedSlot))),
      assignedSerial: clamp(updates.assignedSerial, 60),
      adminNotes: clamp(updates.adminNotes, 500),
      reviewedBy: clamp(updates.reviewedBy, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `applications/${applicationId}`);
  }
}
