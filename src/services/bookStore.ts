import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { type ChurchBook, type MarriageRecord, TOTAL_SLOTS } from '../types/marriage';
import {
  buildAllFiftySlots,
  createEmptyBook,
  getSlotRecordId,
  sanitizeBookData,
  sanitizeRecordData,
} from '../utils/records';

const LOCAL_BOOK_KEY = 'kcmb_draft_book_v1';
const LOCAL_RECORDS_KEY = 'kcmb_draft_records_v1';
const LOGO_KEY_PREFIX = 'kcmb_cover_logo_';

export function loadLocalLogo(scopeId: string): string | null {
  try {
    return localStorage.getItem(`${LOGO_KEY_PREFIX}${scopeId}`);
  } catch {
    return null;
  }
}

export function saveLocalLogo(scopeId: string, dataUrl: string | null): void {
  try {
    if (dataUrl) {
      localStorage.setItem(`${LOGO_KEY_PREFIX}${scopeId}`, dataUrl);
    } else {
      localStorage.removeItem(`${LOGO_KEY_PREFIX}${scopeId}`);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalDraftState(): {
  book: ChurchBook;
  records: MarriageRecord[];
} {
  try {
    const rawBook = localStorage.getItem(LOCAL_BOOK_KEY);
    const rawRecords = localStorage.getItem(LOCAL_RECORDS_KEY);
    const parsedBook = rawBook
      ? sanitizeBookData(JSON.parse(rawBook) as ChurchBook, 'local_draft')
      : createEmptyBook('local_draft');
    const book: ChurchBook =
      parsedBook.bookReference === 'DRAFT-BK-01' && parsedBook.serialPrefix === 'DRAFT-'
        ? {
            ...parsedBook,
            bookReference: '',
            serialPrefix: 'No. ',
            serialPadding: 6,
          }
        : parsedBook;
    const rawList = rawRecords
      ? (JSON.parse(rawRecords) as MarriageRecord[])
      : [];
    const cleanedRawList = rawList.map((r) =>
      !r.groomFullName && !r.brideFullName && (r.status === 'empty' || !r.status)
        ? {
            ...r,
            groomMaritalStatus:
              r.groomMaritalStatus === 'BACHELOR' ? '' : r.groomMaritalStatus,
            brideMaritalStatus:
              r.brideMaritalStatus === 'SPINSTER' ? '' : r.brideMaritalStatus,
          }
        : r,
    );
    const parsedRecords =
      parsedBook.serialPrefix === 'DRAFT-' && cleanedRawList.every((r) => r.status === 'empty')
        ? []
        : cleanedRawList;
    return {
      book,
      records: buildAllFiftySlots(parsedRecords, book),
    };
  } catch {
    const book = createEmptyBook('local_draft');
    return {
      book,
      records: buildAllFiftySlots([], book),
    };
  }
}

export function saveLocalDraftBook(book: ChurchBook): void {
  try {
    localStorage.setItem(LOCAL_BOOK_KEY, JSON.stringify(book));
  } catch {
    // Ignore quota errors
  }
}

export function saveLocalDraftRecords(records: MarriageRecord[]): void {
  try {
    localStorage.setItem(LOCAL_RECORDS_KEY, JSON.stringify(records));
  } catch {
    // Ignore quota errors
  }
}

export async function loadBookFromFirestore(uid: string): Promise<{
  book: ChurchBook;
  records: MarriageRecord[];
  savedSlots: Set<number>;
}> {
  const bookPath = `books/${uid}`;
  let book: ChurchBook;
  let bookExists = false;

  try {
    const bookSnap = await getDoc(doc(db, 'books', uid));
    if (bookSnap.exists()) {
      bookExists = true;
      const data = bookSnap.data() as Partial<ChurchBook>;
      book = sanitizeBookData(
        {
          ...createEmptyBook(uid),
          ...data,
        },
        uid,
      );
    } else {
      book = createEmptyBook(uid);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, bookPath);
  }

  const recordsPath = `books/${uid}/records`;
  const existingList: MarriageRecord[] = [];
  const savedSlots = new Set<number>();

  if (bookExists) {
    try {
      const q = query(
        collection(db, 'books', uid, 'records'),
        where('ownerId', '==', uid),
        limit(TOTAL_SLOTS),
      );
      const snap = await getDocs(q);
      snap.forEach((d) => {
        const raw = d.data() as Partial<MarriageRecord>;
        if (typeof raw.slotNumber === 'number') {
          const clean = sanitizeRecordData(
            {
              ...raw,
              ownerId: uid,
              slotNumber: raw.slotNumber,
            } as MarriageRecord,
            uid,
          );
          existingList.push(clean);
          savedSlots.add(clean.slotNumber);
        }
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, recordsPath);
    }
  }

  return {
    book,
    records: buildAllFiftySlots(existingList, book),
    savedSlots,
  };
}

export async function ensureBookDocExists(
  uid: string,
  book: ChurchBook,
): Promise<void> {
  const bookRef = doc(db, 'books', uid);
  const path = `books/${uid}`;
  const clean = sanitizeBookData(book, uid);

  try {
    const snap = await getDoc(bookRef);
    if (snap.exists()) {
      await setDoc(
        bookRef,
        {
          ...clean,
          createdAt: snap.data().createdAt,
          updatedAt: serverTimestamp(),
        },
        { merge: false },
      );
    } else {
      await setDoc(bookRef, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveBookToFirestore(
  uid: string,
  book: ChurchBook,
): Promise<void> {
  return ensureBookDocExists(uid, book);
}

export async function saveRecordToFirestore(
  uid: string,
  book: ChurchBook,
  record: MarriageRecord,
  _isExistingInCloud: boolean,
): Promise<void> {
  // Master Gate requires parent /books/{uid} to exist before record create/update
  const bookRef = doc(db, 'books', uid);
  try {
    const bookSnap = await getDoc(bookRef);
    if (!bookSnap.exists()) {
      const cleanBook = sanitizeBookData(book, uid);
      await setDoc(bookRef, {
        ...cleanBook,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `books/${uid}`);
  }

  const slotId = getSlotRecordId(record.slotNumber);
  const recPath = `books/${uid}/records/${slotId}`;
  const recRef = doc(db, 'books', uid, 'records', slotId);
  const cleanRecord = sanitizeRecordData(record, uid);

  try {
    // Always verify live existence in Firestore so stale client state never tries to
    // overwrite an existing document's immutable createdAt with serverTimestamp().
    const snap = await getDoc(recRef);
    if (snap.exists()) {
      const existingData = snap.data();
      await setDoc(recRef, {
        ...cleanRecord,
        ownerId: typeof existingData.ownerId === 'string' ? existingData.ownerId : uid,
        slotNumber:
          typeof existingData.slotNumber === 'number'
            ? existingData.slotNumber
            : cleanRecord.slotNumber,
        createdAt: existingData.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    await setDoc(recRef, {
      ...cleanRecord,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, recPath);
  }
}

export async function saveMultipleRecordsToFirestore(
  uid: string,
  book: ChurchBook,
  records: MarriageRecord[],
  _savedSlots: Set<number>,
): Promise<void> {
  await ensureBookDocExists(uid, book);
  const recordsToSave = records.slice(0, TOTAL_SLOTS);

  // Single bounded read to discover which slots already exist in Firestore
  // and preserve their immutable createdAt timestamps.
  const existingBySlot = new Map<
    number,
    { ownerId: string; slotNumber: number; createdAt: unknown }
  >();
  try {
    const q = query(
      collection(db, 'books', uid, 'records'),
      where('ownerId', '==', uid),
      limit(TOTAL_SLOTS),
    );
    const snap = await getDocs(q);
    snap.forEach((d) => {
      const data = d.data();
      if (typeof data.slotNumber === 'number') {
        existingBySlot.set(data.slotNumber, {
          ownerId: typeof data.ownerId === 'string' ? data.ownerId : uid,
          slotNumber: data.slotNumber,
          createdAt: data.createdAt,
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `books/${uid}/records`);
  }

  // Firestore caps cross-document exists()/get() calls at 20 per WriteBatch.
  // Keep chunks at 10 records so rule evaluations always stay safely under the limit.
  const chunkSize = 10;
  for (let i = 0; i < recordsToSave.length; i += chunkSize) {
    const chunk = recordsToSave.slice(i, i + chunkSize);
    const batch = writeBatch(db);
    for (const rec of chunk) {
      const slotId = getSlotRecordId(rec.slotNumber);
      const recRef = doc(db, 'books', uid, 'records', slotId);
      const clean = sanitizeRecordData(rec, uid);
      const existing = existingBySlot.get(clean.slotNumber);
      if (existing) {
        batch.set(recRef, {
          ...clean,
          ownerId: existing.ownerId,
          slotNumber: existing.slotNumber,
          createdAt: existing.createdAt ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(recRef, {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    try {
      await batch.commit();
    } catch (error) {
      const firstSlot = chunk[0]?.slotNumber ?? i + 1;
      const lastSlot = chunk[chunk.length - 1]?.slotNumber ?? i + chunk.length;
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `books/${uid}/records (slots ${firstSlot}-${lastSlot})`,
      );
    }
  }
}
