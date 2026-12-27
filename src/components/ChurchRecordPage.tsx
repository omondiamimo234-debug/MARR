import React from 'react';
import {
  type ChurchBook,
  COPY_LABELS,
  type MarriageRecord,
  TOTAL_SLOTS,
} from '../types/marriage';
import { formatDisplayDate, formatDisplaySerial } from '../utils/records';

interface ChurchRecordPageProps {
  book: ChurchBook;
  record: MarriageRecord;
  copyIndex: number; // 0, 1, 2
  pageNumber: number;
  totalPages: number;
  logoDataUrl?: string | null;
  isPrintPage?: boolean;
}

const FieldRow: React.FC<{ label: string; value?: string; mono?: boolean }> = ({
  label,
  value,
  mono = false,
}) => (
  <div className="py-1.5 border-b border-[#e5e0d8] last:border-b-0 flex flex-col gap-0.5">
    <span className="text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[#78716c]">
      {label}
    </span>
    <span
      className={`text-[11.5px] text-[#1c1917] min-h-[16px] break-words ${
        mono ? 'font-mono tabular-nums' : 'font-medium'
      }`}
    >
      {value || '\u00A0'}
    </span>
  </div>
);

export const ChurchRecordPage: React.FC<ChurchRecordPageProps> = ({
  book,
  record,
  copyIndex,
  pageNumber,
  totalPages,
  logoDataUrl = null,
  isPrintPage = false,
}) => {
  const copyMeta = COPY_LABELS[copyIndex] ?? COPY_LABELS[0];
  const churchTitle = book.churchName.trim() || 'Church Parish Marriage Register';
  const addressLine = [
    book.address,
    book.postalAddress,
    book.town,
    book.county ? `${book.county} County` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const contactLine = [book.officerPhone, book.officerEmail].filter(Boolean).join(' · ');
  const serialText = record.serialNumber.trim()
    ? formatDisplaySerial(record.serialNumber)
    : '—';

  return (
    <div
      className={`relative bg-white text-[#1c1917] flex flex-col justify-between overflow-hidden ${
        isPrintPage
          ? 'print-page w-[210mm] h-[297mm]'
          : 'w-full max-w-[794px] min-h-[1060px] mx-auto p-6 sm:p-10 border border-[#d6d0c4] shadow-sm'
      }`}
    >
      <div className="relative z-10 flex-1 border-2 border-[#4d0a15] p-1 flex flex-col">
        <div className="border border-[#b8933a]/70 p-5 sm:p-7 flex-1 flex flex-col justify-between">
          {/* Church-Only Header */}
          <div>
            <div className="flex flex-col items-center text-center pb-4 border-b border-[#e5e0d8]">
              {logoDataUrl && (
                <img
                  src={logoDataUrl}
                  alt="Church emblem"
                  className="w-12 h-12 object-contain mb-2"
                />
              )}
              {book.denomination.trim() && (
                <div className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#7f1728]">
                  {book.denomination}
                </div>
              )}
              <h2 className="font-doc-serif text-xl sm:text-2xl font-bold tracking-wide text-[#1c1917] mt-0.5">
                {churchTitle}
              </h2>
              {addressLine && (
                <div className="text-[10.5px] text-[#57534e] mt-1">{addressLine}</div>
              )}
              {contactLine && (
                <div className="text-[10px] text-[#78716c] mt-0.5">{contactLine}</div>
              )}

              <div className="w-24 h-px bg-[#b8933a] my-3" />

              <div className="font-doc-serif text-lg sm:text-xl font-bold tracking-[0.06em] uppercase text-[#4d0a15]">
                Church Marriage Record
              </div>
              <div className="text-[10px] font-medium tracking-[0.1em] uppercase text-[#57534e] mt-0.5">
                Internal Parish Register · Entry {String(record.slotNumber).padStart(2, '0')} of{' '}
                {TOTAL_SLOTS} · {copyMeta.shortLabel} Copy ({copyIndex + 1} of 3)
              </div>
            </div>

            {/* Record Metadata Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#d6d0c4] bg-[#faf8f4] divide-y sm:divide-y-0 sm:divide-x divide-[#d6d0c4] mt-4">
              <div className="px-3 py-2">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-[#78716c]">
                  Register Entry
                </div>
                <div className="text-xs font-mono font-semibold text-[#1c1917] tabular-nums mt-0.5">
                  {String(record.slotNumber).padStart(2, '0')} / {TOTAL_SLOTS}
                </div>
              </div>
              <div className="px-3 py-2">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-[#78716c]">
                  Record Reference
                </div>
                <div className="text-xs font-mono font-semibold text-[#1c1917] tabular-nums mt-0.5 truncate">
                  {serialText}
                </div>
              </div>
              <div className="px-3 py-2">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-[#78716c]">
                  Date of Marriage
                </div>
                <div className="text-xs font-medium text-[#1c1917] mt-0.5 truncate">
                  {formatDisplayDate(record.dateOfMarriage) || '—'}
                </div>
              </div>
              <div className="px-3 py-2">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-[#78716c]">
                  Parish Entry Ref
                </div>
                <div className="text-xs font-mono text-[#1c1917] mt-0.5 truncate">
                  {record.marriageEntryNo || '—'}
                </div>
              </div>
            </div>

            {/* Two-Column Spouses Particulars */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
              {/* Bridegroom */}
              <div className="border border-[#d6d0c4] bg-white">
                <div className="px-3.5 py-2 bg-[#4d0a15] text-white flex items-center justify-between">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em]">
                    Bridegroom&apos;s Particulars
                  </span>
                </div>
                <div className="px-3.5 py-2">
                  <FieldRow label="Full Name" value={record.groomFullName.toUpperCase()} />
                  <div className="grid grid-cols-2 gap-3 border-b border-[#e5e0d8]">
                    <FieldRow label="Age" value={record.groomAge} mono />
                    <FieldRow
                      label="Marital Status"
                      value={record.groomMaritalStatus.toUpperCase()}
                    />
                  </div>
                  <FieldRow label="Occupation" value={record.groomOccupation.toUpperCase()} />
                  <FieldRow label="Residence" value={record.groomResidence} />
                  <div className="grid grid-cols-2 gap-3 border-b border-[#e5e0d8]">
                    <FieldRow label="County" value={record.groomCounty.toUpperCase()} />
                    <FieldRow label="Sub-County" value={record.groomSubCounty.toUpperCase()} />
                  </div>
                  <div className="pt-2 mt-1">
                    <div className="text-[9px] font-semibold uppercase tracking-[0.08em] text-[#7f1728] mb-1">
                      Parents / Guardians
                    </div>
                    <FieldRow
                      label="Father"
                      value={[
                        record.groomFatherName.toUpperCase(),
                        record.groomFatherOccupation,
                        record.groomFatherResidence,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    />
                    <FieldRow
                      label="Mother"
                      value={[
                        record.groomMotherName.toUpperCase(),
                        record.groomMotherOccupation,
                        record.groomMotherResidence,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    />
                  </div>
                </div>
              </div>

              {/* Bride */}
              <div className="border border-[#d6d0c4] bg-white">
                <div className="px-3.5 py-2 bg-[#4d0a15] text-white flex items-center justify-between">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em]">
                    Bride&apos;s Particulars
                  </span>
                </div>
                <div className="px-3.5 py-2">
                  <FieldRow label="Full Name" value={record.brideFullName.toUpperCase()} />
                  <div className="grid grid-cols-2 gap-3 border-b border-[#e5e0d8]">
                    <FieldRow label="Age" value={record.brideAge} mono />
                    <FieldRow
                      label="Marital Status"
                      value={record.brideMaritalStatus.toUpperCase()}
                    />
                  </div>
                  <FieldRow label="Occupation" value={record.brideOccupation.toUpperCase()} />
                  <FieldRow label="Residence" value={record.brideResidence} />
                  <div className="grid grid-cols-2 gap-3 border-b border-[#e5e0d8]">
                    <FieldRow label="County" value={record.brideCounty.toUpperCase()} />
                    <FieldRow label="Sub-County" value={record.brideSubCounty.toUpperCase()} />
                  </div>
                  <div className="pt-2 mt-1">
                    <div className="text-[9px] font-semibold uppercase tracking-[0.08em] text-[#7f1728] mb-1">
                      Parents / Guardians
                    </div>
                    <FieldRow
                      label="Father"
                      value={[
                        record.brideFatherName.toUpperCase(),
                        record.brideFatherOccupation,
                        record.brideFatherResidence,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    />
                    <FieldRow
                      label="Mother"
                      value={[
                        record.brideMotherName.toUpperCase(),
                        record.brideMotherOccupation,
                        record.brideMotherResidence,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Ceremony & Witnesses */}
            <div className="border border-[#d6d0c4] bg-[#faf8f4] p-3.5 mt-4 space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#4d0a15] pb-1.5 border-b border-[#d6d0c4]">
                Ceremony &amp; Witnesses
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px]">
                <div>
                  <span className="block text-[9px] uppercase tracking-wider text-[#78716c] font-semibold">
                    Place of Solemnization
                  </span>
                  <span className="font-medium text-[#1c1917]">
                    {record.placeOfMarriage || record.marriedIn || book.churchName || '—'}
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase tracking-wider text-[#78716c] font-semibold">
                    Location
                  </span>
                  <span className="font-medium text-[#1c1917]">
                    {[record.subCounty || book.subCounty, record.county || book.county]
                      .filter(Boolean)
                      .join(', ') || '—'}
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase tracking-wider text-[#78716c] font-semibold">
                    Church / License Note
                  </span>
                  <span className="font-mono text-[#1c1917] text-[10.5px]">
                    {record.licenseNo || '—'}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#e5e0d8] text-[11px]">
                <div>
                  <span className="block text-[9px] uppercase tracking-wider text-[#78716c] font-semibold">
                    Witness 1
                  </span>
                  <span className="font-medium text-[#1c1917] uppercase">
                    {record.witness1Name || '—'}
                  </span>
                  {record.witness1Particulars && (
                    <span className="block text-[10px] text-[#57534e]">
                      {record.witness1Particulars}
                    </span>
                  )}
                </div>
                <div>
                  <span className="block text-[9px] uppercase tracking-wider text-[#78716c] font-semibold">
                    Witness 2
                  </span>
                  <span className="font-medium text-[#1c1917] uppercase">
                    {record.witness2Name || '—'}
                  </span>
                  {record.witness2Particulars && (
                    <span className="block text-[10px] text-[#57534e]">
                      {record.witness2Particulars}
                    </span>
                  )}
                </div>
              </div>
              <div className="pt-2 border-t border-[#e5e0d8] text-[11px]">
                <span className="block text-[9px] uppercase tracking-wider text-[#78716c] font-semibold">
                  Officiating Minister / Authorised Officer
                </span>
                <span className="font-medium text-[#1c1917]">
                  {[record.officerName || book.officerName, record.officerDetails || book.officerTitle]
                    .filter(Boolean)
                    .join(' — ') || '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Blank Manual Signatures */}
          <div className="mt-5 pt-3 border-t border-[#d6d0c4]">
            <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[#57534e] mb-2.5">
              Acknowledgements &amp; Signatures (Blank for Manual Execution)
            </div>
            <div className="grid grid-cols-2 gap-3 text-[9.5px]">
              {[
                { label: "Bridegroom's Signature", date: record.groomSignatureDate },
                { label: "Bride's Signature", date: record.brideSignatureDate },
                { label: 'Witness 1 Signature', date: record.witness1SignatureDate },
                { label: 'Witness 2 Signature', date: record.witness2SignatureDate },
              ].map((sig) => (
                <div
                  key={sig.label}
                  className="border border-[#d6d0c4] bg-white px-2.5 py-2 h-[48px] flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between text-[#57534e]">
                    <span>{sig.label}</span>
                    <span className="font-mono text-[8.5px]">
                      Date: {sig.date || '___________'}
                    </span>
                  </div>
                  <div className="border-b border-[#78716c]" />
                </div>
              ))}
            </div>
            <div className="border border-[#d6d0c4] bg-white px-2.5 py-2 h-[48px] mt-2.5 flex flex-col justify-between text-[9.5px]">
              <div className="flex items-center justify-between text-[#57534e]">
                <span>
                  Officiating Minister Signature (
                  {record.officerName || book.officerName || '______________________'})
                </span>
                <span className="font-mono text-[8.5px]">
                  Date: {record.officerSignatureDate || '___________'}
                </span>
              </div>
              <div className="border-b border-[#78716c] w-2/3" />
            </div>
          </div>
        </div>
      </div>

      {/* Clean Church-Only Footer */}
      <div className="relative z-10 pt-2 mt-2 flex items-center justify-between gap-2 text-[9px] text-[#57534e]">
        <span className="truncate">
          {[
            book.churchName || 'Church Parish Register',
            book.bookReference,
            book.internalPrintRef ? `Ref: ${book.internalPrintRef}` : '',
          ]
            .filter(Boolean)
            .join(' · ')}
        </span>
        <span className="shrink-0 font-medium">
          {copyMeta.shortLabel} Copy · Entry {String(record.slotNumber).padStart(2, '0')}
        </span>
        {book.showPageNumbers && (
          <span className="font-mono font-semibold tabular-nums shrink-0 text-[#44403c]">
            Page {pageNumber} of {totalPages}
          </span>
        )}
      </div>
    </div>
  );
};
