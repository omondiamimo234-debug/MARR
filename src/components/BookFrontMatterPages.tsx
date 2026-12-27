import React from 'react';
import {
  type ChurchBook,
  DRAFT_WATERMARK,
  INTERNAL_WORKING_COPY_LABEL,
  type MarriageRecord,
  TOTAL_SLOTS,
} from '../types/marriage';
import { getDynamicRecordPageRange, getTotalBookPages } from '../utils/records';

interface IdentificationPageProps {
  book: ChurchBook;
  records: MarriageRecord[];
  isPrintPage?: boolean;
}

export const IdentificationPage: React.FC<IdentificationPageProps> = ({
  book,
  records,
  isPrintPage = false,
}) => {
  const isDraftMode = book.documentStatus !== 'internal_working_copy';
  const statusBannerText = isDraftMode ? DRAFT_WATERMARK : INTERNAL_WORKING_COPY_LABEL;
  const totalBookPages = getTotalBookPages(book.showIndexInBook);
  const firstSerial = records[0]?.serialNumber || '— Not Assigned —';
  const lastSerial = records[records.length - 1]?.serialNumber || '— Not Assigned —';

  const details: [string, string][] = [
    ['Church Name', book.churchName || '— Not Specified —'],
    ['Denomination / Body', book.denomination || '— Not Specified —'],
    ['Physical Address', book.address || '— Not Specified —'],
    ['Postal Address', book.postalAddress || '— Not Specified —'],
    ['Town / City', book.town || '— Not Specified —'],
    ['Sub-County', book.subCounty || '— Not Specified —'],
    ['County (Republic of Kenya)', book.county || '— Not Specified —'],
    ['Authorised Marriage Officer', book.officerName || '— Not Specified —'],
    ['Officer Title / Role', book.officerTitle || '— Not Specified —'],
    ['Officer Registration / Ref', book.officerRegRef || '— None —'],
    [
      'Contact Details',
      [book.officerPhone, book.officerEmail].filter(Boolean).join(' · ') || '— Not Specified —',
    ],
    ['Internal Book Reference', book.bookReference || '— Optional —'],
    ...(book.internalPrintRef
      ? ([['Internal Filing / Printing Ref', book.internalPrintRef]] as [string, string][])
      : []),
    [
      'Serial Number Range',
      firstSerial === '— Not Assigned —' && lastSerial === '— Not Assigned —'
        ? '— Not Yet Assigned —'
        : `${firstSerial}  to  ${lastSerial}`,
    ],
    [
      'Triplicate Structure',
      '50 entries × 3 copies (Original, Duplicate, Triplicate) = 150 record pages',
    ],
    [
      'Total Book Pages',
      book.showIndexInBook
        ? `${totalBookPages} pages (Cover, Identification, 2-page Index, 150 Record Copies)`
        : `${totalBookPages} pages (Cover, Identification, 150 Record Copies — Index omitted)`,
    ],
  ];

  return (
    <div
      className={`relative bg-white text-[#1c1917] flex flex-col justify-between overflow-hidden ${
        isPrintPage
          ? 'print-page w-[210mm] h-[297mm]'
          : 'w-full max-w-[794px] min-h-[1060px] mx-auto p-6 sm:p-10 border border-[#d6d0c4] shadow-sm'
      }`}
    >
      {isDraftMode && (
        <div className="draft-watermark" aria-hidden="true">
          <span>{DRAFT_WATERMARK}</span>
        </div>
      )}

      <div className="relative z-10 border-2 border-[#66101e] p-1 flex-1 flex flex-col">
        <div className="border border-[#66101e]/60 p-6 sm:p-8 flex-1 flex flex-col justify-between">
          <div>
            <div className="text-center mb-6">
              <div className="text-[10px] font-semibold tracking-[0.14em] text-[#7f1728] uppercase">
                Book Identification &amp; Register Particulars
              </div>
              <h2 className="font-doc-serif text-3xl sm:text-4xl font-bold tracking-wide mt-2">
                Christian Marriage Register
              </h2>
              <p className="font-doc-serif italic text-base text-[#57534e] mt-1">
                {book.recordTemplate === 'church_only'
                  ? '50-Entry Triplicate Parish Book · Church-Only Marriage Record'
                  : '50-Entry Triplicate Draft Book · Reference Structure: Kenya Form MH7'}
              </p>
              <div className="w-28 h-px bg-[#b8933a] mx-auto mt-4" />
            </div>

            <div className="bg-[#faf4f5] border border-[#7f1728]/60 p-4 text-center mb-7">
              <div className="text-xs font-bold tracking-[0.08em] text-[#7f1728] uppercase">
                {statusBannerText}
              </div>
              <p className="text-[11px] text-[#44403c] leading-relaxed mt-1.5 max-w-xl mx-auto">
                {isDraftMode
                  ? 'This digital book is strictly an unofficial draft for church administrative preparation and layout review. It is not a Registrar-issued marriage book, contains no government seals, stamps, coat of arms, or statutory serial numbers, and must not be used for legal marriage registration without approval from the Office of the Registrar of Marriages.'
                  : 'Prepared for internal church administrative working reference and verification only. Not an official Registrar-issued marriage book and not valid for statutory marriage registration.'}
              </p>
            </div>

            <div className="border border-[#d6d0c4] divide-y divide-[#d6d0c4] text-xs">
              {details.map(([label, value], idx) => (
                <div
                  key={label}
                  className={`grid grid-cols-12 ${
                    idx % 2 === 0 ? 'bg-[#faf8f4]' : 'bg-white'
                  }`}
                >
                  <div className="col-span-5 sm:col-span-4 px-3 py-2.5 font-semibold text-[#44403c] border-r border-[#d6d0c4]">
                    {label}
                  </div>
                  <div className="col-span-7 sm:col-span-8 px-3 py-2.5 text-[#1c1917] break-words">
                    {value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 pt-6">
            <div className="text-[10px] font-semibold tracking-wider text-[#57534e] uppercase mb-5">
              Officer Review &amp; Verification (Blank for Manual Execution)
            </div>
            <div className="grid grid-cols-2 gap-8 text-[10px] text-[#57534e]">
              <div>
                <div className="border-b border-[#78716c] h-8" />
                <div className="mt-1">Marriage Officer Signature (Blank)</div>
              </div>
              <div>
                <div className="border-b border-[#78716c] h-8" />
                <div className="mt-1">Date Reviewed (DD / MM / YYYY)</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 pt-2 mt-3 border-t border-[#c7bfb4] flex items-center justify-between gap-2 text-[9px]">
        <span
          className={`font-semibold truncate ${
            isDraftMode ? 'text-[#7f1728]' : 'text-[#57534e]'
          }`}
        >
          {statusBannerText}
        </span>
        {book.internalPrintRef && (
          <span className="font-mono text-[#78716c] truncate hidden sm:inline">
            Ref: {book.internalPrintRef}
          </span>
        )}
        {book.showPageNumbers && (
          <span className="font-mono font-semibold tabular-nums shrink-0">
            Page 2 of {totalBookPages}
          </span>
        )}
      </div>
    </div>
  );
};

interface IndexPageProps {
  book: ChurchBook;
  records: MarriageRecord[];
  startSlot: number;
  endSlot: number;
  pageNumber: number;
  isPrintPage?: boolean;
}

export const IndexPage: React.FC<IndexPageProps> = ({
  book,
  records,
  startSlot,
  endSlot,
  pageNumber,
  isPrintPage = false,
}) => {
  const slice = records.slice(startSlot - 1, endSlot);
  const isDraftMode = book.documentStatus !== 'internal_working_copy';
  const statusBannerText = isDraftMode ? DRAFT_WATERMARK : INTERNAL_WORKING_COPY_LABEL;
  const totalBookPages = getTotalBookPages(book.showIndexInBook);

  return (
    <div
      className={`relative bg-white text-[#1c1917] flex flex-col justify-between overflow-hidden ${
        isPrintPage
          ? 'print-page w-[210mm] h-[297mm]'
          : 'w-full max-w-[794px] min-h-[1060px] mx-auto p-6 sm:p-10 border border-[#d6d0c4] shadow-sm'
      }`}
    >
      {isDraftMode && (
        <div className="draft-watermark" aria-hidden="true">
          <span>{DRAFT_WATERMARK}</span>
        </div>
      )}

      <div className="relative z-10 flex-1">
        <div className="flex items-center justify-between text-[10px] mb-1">
          <span className="font-semibold tracking-[0.1em] text-[#7f1728] uppercase">
            Table of Contents · Marriage Register Index
          </span>
          <span className="text-[#57534e] font-mono tabular-nums">
            Entries {String(startSlot).padStart(2, '0')} – {String(endSlot).padStart(2, '0')} of{' '}
            {TOTAL_SLOTS}
          </span>
        </div>
        <h2 className="font-doc-serif text-2xl font-bold mb-4">
          {book.churchName || 'Christian Marriage Register (Draft)'}
        </h2>

        <div className="border border-[#c7bfb4] overflow-hidden">
          <table className="w-full text-[10.5px] border-collapse">
            <thead>
              <tr className="bg-[#4d0a15] text-white">
                <th className="py-2 px-1.5 text-center font-semibold w-9 border-r border-white/15">
                  No.
                </th>
                <th className="py-2 px-2 text-left font-semibold w-28 border-r border-white/15">
                  Draft Serial
                </th>
                <th className="py-2 px-2 text-left font-semibold w-24 border-r border-white/15">
                  Date
                </th>
                <th className="py-2 px-2 text-left font-semibold border-r border-white/15">
                  Bridegroom&apos;s Name
                </th>
                <th className="py-2 px-2 text-left font-semibold border-r border-white/15">
                  Bride&apos;s Name
                </th>
                <th className="py-2 px-1.5 text-center font-semibold w-18 border-r border-white/15">
                  Status
                </th>
                <th className="py-2 px-1.5 text-center font-semibold w-16">
                  Pages
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d6d0c4]">
              {slice.map((rec, i) => (
                <tr key={rec.slotNumber} className={i % 2 === 1 ? 'bg-[#faf8f4]' : 'bg-white'}>
                  <td className="py-2 px-1.5 text-center font-mono tabular-nums border-r border-[#d6d0c4]">
                    {String(rec.slotNumber).padStart(2, '0')}
                  </td>
                  <td className="py-2 px-2 font-mono tabular-nums text-[9.5px] border-r border-[#d6d0c4] truncate max-w-[110px]">
                    {rec.serialNumber || '—'}
                  </td>
                  <td className="py-2 px-2 font-mono tabular-nums text-[9.5px] border-r border-[#d6d0c4] whitespace-nowrap">
                    {rec.dateOfMarriage || '—'}
                  </td>
                  <td className="py-2 px-2 uppercase border-r border-[#d6d0c4] truncate max-w-[155px]">
                    {rec.groomFullName}
                  </td>
                  <td className="py-2 px-2 uppercase border-r border-[#d6d0c4] truncate max-w-[155px]">
                    {rec.brideFullName}
                  </td>
                  <td
                    className={`py-2 px-1.5 text-center font-semibold uppercase text-[9px] border-r border-[#d6d0c4] ${
                      rec.status === 'complete'
                        ? 'text-emerald-800'
                        : rec.status === 'draft'
                          ? 'text-amber-800'
                          : 'text-[#a8a29e]'
                    }`}
                  >
                    {rec.status}
                  </td>
                  <td className="py-2 px-1.5 text-center font-mono tabular-nums text-[9.5px]">
                    {getDynamicRecordPageRange(rec.slotNumber, book.showIndexInBook)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="relative z-10 pt-2 mt-3 border-t border-[#c7bfb4] flex items-center justify-between gap-2 text-[9px]">
        <span
          className={`font-semibold truncate ${
            isDraftMode ? 'text-[#7f1728]' : 'text-[#57534e]'
          }`}
        >
          {statusBannerText}
        </span>
        {book.internalPrintRef && (
          <span className="font-mono text-[#78716c] truncate hidden sm:inline">
            Ref: {book.internalPrintRef}
          </span>
        )}
        {book.showPageNumbers && (
          <span className="font-mono font-semibold tabular-nums shrink-0">
            Page {pageNumber} of {totalBookPages}
          </span>
        )}
      </div>
    </div>
  );
};
