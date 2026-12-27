import React from 'react';
import {
  type ChurchBook,
  DRAFT_WATERMARK,
  INTERNAL_WORKING_COPY_LABEL,
  type MarriageRecord,
} from '../types/marriage';
import { formatDisplayDate, formatDisplaySerial } from '../utils/records';

interface MA1CertificatePageProps {
  book: ChurchBook;
  record: MarriageRecord;
  copyIndex: number; // 0, 1, 2
  pageNumber: number;
  totalPages: number;
  isPrintPage?: boolean;
}

export const MA1CertificatePage: React.FC<MA1CertificatePageProps> = ({
  book,
  record,
  copyIndex: _copyIndex,
  pageNumber: _pageNumber,
  totalPages: _totalPages,
  isPrintPage = false,
}) => {
  const isDraftMode = book.documentStatus !== 'internal_working_copy';
  const statusBannerText = isDraftMode ? DRAFT_WATERMARK : INTERNAL_WORKING_COPY_LABEL;

  const placeText = record.placeOfMarriage || book.churchName || '';
  const subCountyText = record.subCounty || book.subCounty || '';
  const countyText = record.county || book.county || '';
  const displaySerial = formatDisplaySerial(record.serialNumber);

  const churchSummary = [
    book.churchName,
    book.denomination,
    book.address,
    book.postalAddress,
    book.town,
    book.county ? `${book.county} County` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div
      className={`relative bg-white text-[#1c1917] flex flex-col justify-between overflow-hidden ${
        isPrintPage
          ? 'print-page w-[210mm] h-[297mm]'
          : 'w-full max-w-[794px] min-h-[1060px] mx-auto p-6 sm:p-10 border border-[#d6d0c4] shadow-sm'
      }`}
    >
      {/* Diagonal Unofficial Draft Watermark (shown in unofficial_draft mode only) */}
      {isDraftMode && (
        <div className="draft-watermark" aria-hidden="true">
          <span>{DRAFT_WATERMARK}</span>
        </div>
      )}

      {/* Foreground Content */}
      <div className="relative z-10 flex flex-col flex-1">
        {/* Form MH7 Top Header */}
        <div className="grid grid-cols-12 items-start mb-1">
          <div className="col-span-3 pt-1">
            <div className="font-doc-serif text-base font-bold tracking-wide text-[#1c1917]">
              FORM MH7
            </div>
          </div>
          <div className="col-span-6 text-center font-doc-serif">
            <div className="text-base sm:text-lg tracking-[0.06em] font-medium">
              REPUBLIC OF KENYA
            </div>
            <div className="text-base sm:text-lg tracking-wide mt-2">
              THE MARRIAGE ACT, 2014
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-wide mt-1">
              CERTIFICATE OF MARRIAGE
            </h2>
          </div>
          <div className="col-span-3 text-right pt-0.5">
            <div className="font-doc-serif text-sm font-semibold text-[#1c1917]">
              r. 6(1)
            </div>
            <div className="font-mono text-lg sm:text-xl font-semibold text-[#1c1917] tabular-nums mt-4 tracking-wide whitespace-nowrap">
              {displaySerial}
            </div>
          </div>
        </div>

        {/* Solemnised Location Sentence (matching Form MH7 wording) */}
        <div className="font-doc-serif text-[13px] sm:text-sm font-semibold mt-2 mb-1.5 leading-snug text-center">
          Marriage solemnised at{' '}
          <span className="inline-block min-w-[120px] border-b border-dotted border-[#44403c] px-2 font-sans text-xs font-normal text-[#0f172a] text-center">
            {placeText}
          </span>{' '}
          in{' '}
          <span className="inline-block min-w-[100px] border-b border-dotted border-[#44403c] px-2 font-sans text-xs font-normal text-[#0f172a] text-center">
            {subCountyText}
          </span>{' '}
          Sub-county,{' '}
          <span className="inline-block min-w-[100px] border-b border-dotted border-[#44403c] px-2 font-sans text-xs font-normal text-[#0f172a] text-center">
            {countyText}
          </span>{' '}
          County in the Republic of Kenya.
        </div>

        {/* Main Form MH7 Table */}
        <div className="flex text-[11px] leading-tight">
          {/* Left narrow margin strip strictly for vertical parent labels matching Form MH7 */}
          <div className="w-5 shrink-0 flex flex-col">
            {/* Spacer aligning with Date + Groom's name + Residence + Occupation */}
            <div className="h-[186px]" />
            {/* Groom's Parents vertical label */}
            <div className="h-[96px] flex items-center justify-center">
              <span className="-rotate-90 font-doc-serif font-bold text-[10px] whitespace-nowrap tracking-wide text-[#1c1917]">
                Groom&apos;s Parents
              </span>
            </div>
            {/* Spacer aligning with Bride's name + Residence + Occupation */}
            <div className="h-[154px]" />
            {/* Bride's Parents vertical label */}
            <div className="h-[96px] flex items-center justify-center">
              <span className="-rotate-90 font-doc-serif font-bold text-[10px] whitespace-nowrap tracking-wide text-[#1c1917]">
                Bride&apos;s Parents
              </span>
            </div>
          </div>

          {/* Crisp Vector Bordered Grid */}
          <div className="flex-1 min-w-0 border border-[#292524]">
            {/* Row 1: Date of marriage | Marriage Entry No */}
            <div className="grid grid-cols-2 border-b border-[#292524] h-[32px]">
              <div className="px-2 border-r border-[#292524] flex items-center gap-1.5">
                <span className="font-doc-serif font-bold text-xs shrink-0">
                  Date of marriage.
                </span>
                <span className="text-[#0f172a] font-medium truncate">
                  {formatDisplayDate(record.dateOfMarriage)}
                </span>
              </div>
              <div className="px-2 flex items-center gap-1.5">
                <span className="font-doc-serif font-bold text-xs shrink-0">
                  Marriage Entry No:
                </span>
                <span className="font-mono text-[#0f172a] text-[10.5px] truncate">
                  {record.marriageEntryNo}
                </span>
              </div>
            </div>

            {/* GROOM BLOCK */}
            {/* Groom Name (tall) + Split Age/Marital Status & blank sub-row */}
            <div className="grid grid-cols-2 border-b border-[#292524] h-[72px]">
              <div className="p-2 border-r border-[#292524] flex flex-col">
                <div className="font-doc-serif font-bold text-xs">
                  Bridegroom&apos;s name:
                </div>
                <div className="text-[#0f172a] font-medium uppercase mt-1.5 break-words">
                  {record.groomFullName}
                </div>
              </div>
              <div className="flex flex-col">
                <div className="grid grid-cols-2 flex-1 border-b border-[#292524]">
                  <div className="p-1.5 border-r border-[#292524]">
                    <div className="font-doc-serif font-bold text-[11px]">Age:</div>
                    <div className="text-[#0f172a] tabular-nums mt-0.5">{record.groomAge}</div>
                  </div>
                  <div className="p-1.5">
                    <div className="font-doc-serif font-bold text-[11px]">Marital status:</div>
                    <div className="text-[#0f172a] uppercase mt-0.5">
                      {record.groomMaritalStatus}
                    </div>
                  </div>
                </div>
                {/* Blank lower sub-row matching Form MH7 */}
                <div className="h-[24px] bg-white" />
              </div>
            </div>

            {/* Groom Residence | County | Sub-county */}
            <div className="grid grid-cols-2 border-b border-[#292524] h-[48px]">
              <div className="p-2 border-r border-[#292524]">
                <div className="font-doc-serif font-bold text-[11px]">
                  Residence at the time of marriage:
                </div>
                <div className="text-[#0f172a] mt-0.5 truncate">{record.groomResidence}</div>
              </div>
              <div className="grid grid-cols-2">
                <div className="p-1.5 border-r border-[#292524]">
                  <div className="font-doc-serif font-bold text-[11px]">County:</div>
                  <div className="text-[#0f172a] uppercase mt-0.5 truncate">
                    {record.groomCounty}
                  </div>
                </div>
                <div className="p-1.5">
                  <div className="font-doc-serif font-bold text-[11px]">Sub-county:</div>
                  <div className="text-[#0f172a] uppercase mt-0.5 truncate">
                    {record.groomSubCounty}
                  </div>
                </div>
              </div>
            </div>

            {/* Groom Occupation */}
            <div className="px-2 border-b border-[#292524] h-[34px] flex items-center gap-1.5">
              <span className="font-doc-serif font-bold text-[11.5px]">Occupation:</span>
              <span className="text-[#0f172a] uppercase truncate">{record.groomOccupation}</span>
            </div>

            {/* Groom's Parents (3 rows) */}
            <div className="grid grid-cols-2 border-b border-[#292524] h-[32px]">
              <div className="px-2 border-r border-[#292524] flex items-center gap-1.5">
                <span className="font-doc-serif font-bold text-[11px] shrink-0">
                  Father&apos;s name:
                </span>
                <span className="text-[#0f172a] uppercase truncate">{record.groomFatherName}</span>
              </div>
              <div className="px-2 flex items-center gap-1.5">
                <span className="font-doc-serif font-bold text-[11px] shrink-0">
                  Mother&apos;s name:
                </span>
                <span className="text-[#0f172a] uppercase truncate">{record.groomMotherName}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 border-b border-[#292524] h-[32px]">
              <div className="px-2 border-r border-[#292524] flex items-center gap-1.5">
                <span className="font-doc-serif font-bold text-[11px] shrink-0">Occupation:</span>
                <span className="text-[#0f172a] uppercase truncate">
                  {record.groomFatherOccupation}
                </span>
              </div>
              <div className="px-2 flex items-center gap-1.5">
                <span className="font-doc-serif font-bold text-[11px] shrink-0">Occupation:</span>
                <span className="text-[#0f172a] uppercase truncate">
                  {record.groomMotherOccupation}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 border-b-2 border-[#292524] h-[32px]">
              <div className="px-2 border-r border-[#292524] flex items-center gap-1.5">
                <span className="font-doc-serif font-bold text-[11px] shrink-0">Residence:</span>
                <span className="text-[#0f172a] uppercase truncate">
                  {record.groomFatherResidence}
                </span>
              </div>
              <div className="px-2 flex items-center gap-1.5">
                <span className="font-doc-serif font-bold text-[11px] shrink-0">Residence:</span>
                <span className="text-[#0f172a] uppercase truncate">
                  {record.groomMotherResidence}
                </span>
              </div>
            </div>

            {/* BRIDE BLOCK */}
            <div className="grid grid-cols-2 border-b border-[#292524] h-[72px]">
              <div className="p-2 border-r border-[#292524] flex flex-col">
                <div className="font-doc-serif font-bold text-xs">Bride&apos;s name:</div>
                <div className="text-[#0f172a] font-medium uppercase mt-1.5 break-words">
                  {record.brideFullName}
                </div>
              </div>
              <div className="flex flex-col">
                <div className="grid grid-cols-2 flex-1 border-b border-[#292524]">
                  <div className="p-1.5 border-r border-[#292524]">
                    <div className="font-doc-serif font-bold text-[11px]">Age:</div>
                    <div className="text-[#0f172a] tabular-nums mt-0.5">{record.brideAge}</div>
                  </div>
                  <div className="p-1.5">
                    <div className="font-doc-serif font-bold text-[11px]">Marital status:</div>
                    <div className="text-[#0f172a] uppercase mt-0.5">
                      {record.brideMaritalStatus}
                    </div>
                  </div>
                </div>
                <div className="h-[24px] bg-white" />
              </div>
            </div>

            {/* Bride Residence | County | Sub-county */}
            <div className="grid grid-cols-2 border-b border-[#292524] h-[48px]">
              <div className="p-2 border-r border-[#292524]">
                <div className="font-doc-serif font-bold text-[11px]">
                  Residence at the time of marriage:
                </div>
                <div className="text-[#0f172a] mt-0.5 truncate">{record.brideResidence}</div>
              </div>
              <div className="grid grid-cols-2">
                <div className="p-1.5 border-r border-[#292524]">
                  <div className="font-doc-serif font-bold text-[11px]">County:</div>
                  <div className="text-[#0f172a] uppercase mt-0.5 truncate">
                    {record.brideCounty}
                  </div>
                </div>
                <div className="p-1.5">
                  <div className="font-doc-serif font-bold text-[11px]">Sub-county:</div>
                  <div className="text-[#0f172a] uppercase mt-0.5 truncate">
                    {record.brideSubCounty}
                  </div>
                </div>
              </div>
            </div>

            {/* Bride Occupation */}
            <div className="px-2 border-b border-[#292524] h-[34px] flex items-center gap-1.5">
              <span className="font-doc-serif font-bold text-[11.5px]">Occupation:</span>
              <span className="text-[#0f172a] uppercase truncate">{record.brideOccupation}</span>
            </div>

            {/* Bride's Parents (3 rows) */}
            <div className="grid grid-cols-2 border-b border-[#292524] h-[32px]">
              <div className="px-2 border-r border-[#292524] flex items-center gap-1.5">
                <span className="font-doc-serif font-bold text-[11px] shrink-0">
                  Father&apos;s name:
                </span>
                <span className="text-[#0f172a] uppercase truncate">{record.brideFatherName}</span>
              </div>
              <div className="px-2 flex items-center gap-1.5">
                <span className="font-doc-serif font-bold text-[11px] shrink-0">
                  Mother&apos;s name:
                </span>
                <span className="text-[#0f172a] uppercase truncate">{record.brideMotherName}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 border-b border-[#292524] h-[32px]">
              <div className="px-2 border-r border-[#292524] flex items-center gap-1.5">
                <span className="font-doc-serif font-bold text-[11px] shrink-0">Occupation:</span>
                <span className="text-[#0f172a] uppercase truncate">
                  {record.brideFatherOccupation}
                </span>
              </div>
              <div className="px-2 flex items-center gap-1.5">
                <span className="font-doc-serif font-bold text-[11px] shrink-0">Occupation:</span>
                <span className="text-[#0f172a] uppercase truncate">
                  {record.brideMotherOccupation}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 border-b-2 border-[#292524] h-[32px]">
              <div className="px-2 border-r border-[#292524] flex items-center gap-1.5">
                <span className="font-doc-serif font-bold text-[11px] shrink-0">Residence:</span>
                <span className="text-[#0f172a] uppercase truncate">
                  {record.brideFatherResidence}
                </span>
              </div>
              <div className="px-2 flex items-center gap-1.5">
                <span className="font-doc-serif font-bold text-[11px] shrink-0">Residence:</span>
                <span className="text-[#0f172a] uppercase truncate">
                  {record.brideMotherResidence}
                </span>
              </div>
            </div>

            {/* Lower Solemnization Box attached directly matching Form MH7 */}
            <div className="p-3.5 text-[11px] space-y-5">
              <div className="grid grid-cols-12 gap-2 items-baseline">
                <div className="col-span-5 flex items-baseline gap-1.5">
                  <span className="font-doc-serif font-bold shrink-0">Married in the</span>
                  <span className="flex-1 border-b border-dotted border-[#44403c] text-[#0f172a] px-1 min-h-[16px] uppercase truncate">
                    {record.marriedIn || record.placeOfMarriage || book.churchName}
                  </span>
                </div>
                <div className="col-span-7 flex items-baseline gap-1.5">
                  <span className="font-doc-serif font-bold shrink-0 text-[10.5px]">
                    By Registrar&apos;s Certificate/Special License No.
                  </span>
                  <span className="flex-1 border-b border-dotted border-[#44403c] font-mono text-[10px] text-[#0f172a] px-1 min-h-[16px] truncate">
                    {record.licenseNo}
                  </span>
                </div>
              </div>

              <div className="flex justify-end pr-2">
                <div className="w-[54%] flex items-baseline gap-2">
                  <span className="font-doc-serif font-bold shrink-0">by</span>
                  <div className="flex-1">
                    <div className="border-b border-dotted border-[#44403c] text-[#0f172a] uppercase min-h-[16px] px-1">
                      {record.officerName || book.officerName}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 items-center pt-1 pb-2">
                <div className="col-span-2 font-doc-serif font-bold text-[10.5px] leading-snug">
                  This marriage was
                  <br />
                  solemnized
                  <br />
                  between
                </div>
                <div className="col-span-4 flex items-stretch gap-1">
                  <div className="w-1.5 border-l-2 border-t border-b border-[#292524]" />
                  <div className="flex-1 space-y-5 py-1.5 px-1">
                    <div className="border-b border-dotted border-[#44403c] text-[#0f172a] uppercase text-[10px] min-h-[14px] truncate">
                      {record.groomFullName}
                    </div>
                    <div className="border-b border-dotted border-[#44403c] text-[#0f172a] uppercase text-[10px] min-h-[14px] truncate">
                      {record.brideFullName}
                    </div>
                  </div>
                  <div className="w-1.5 border-r-2 border-t border-b border-[#292524]" />
                </div>
                <div className="col-span-2 font-doc-serif font-bold text-[10.5px] text-center leading-snug">
                  (in the
                  <br />
                  presence
                  <br />
                  of)
                </div>
                <div className="col-span-4 flex items-stretch gap-1">
                  <div className="w-1.5 border-l-2 border-t border-b border-[#292524]" />
                  <div className="flex-1 space-y-5 py-1.5 px-1">
                    <div className="border-b border-dotted border-[#44403c] text-[#0f172a] uppercase text-[10px] min-h-[14px] truncate">
                      {record.witness1Name}
                    </div>
                    <div className="border-b border-dotted border-[#44403c] text-[#0f172a] uppercase text-[10px] min-h-[14px] truncate">
                      {record.witness2Name}
                    </div>
                  </div>
                  <div className="w-1.5 border-r-2 border-t border-b border-[#292524]" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Blank Signature & Date Lines (Below Table, Left Margin Aligned) */}
        <div className="mt-4 pl-5">
          <div className="grid grid-cols-2 gap-2.5 text-[9.5px]">
            {[
              { label: "Bridegroom's Signature", date: record.groomSignatureDate },
              { label: "Bride's Signature", date: record.brideSignatureDate },
              { label: 'Witness 1 Signature', date: record.witness1SignatureDate },
              { label: 'Witness 2 Signature', date: record.witness2SignatureDate },
            ].map((sig) => (
              <div
                key={sig.label}
                className="border border-[#c7bfb4] px-2 py-1.5 h-[44px] flex flex-col justify-between"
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
          <div className="border border-[#c7bfb4] px-2 py-1.5 h-[44px] mt-2 flex flex-col justify-between text-[9.5px]">
            <div className="flex items-center justify-between text-[#57534e]">
              <span>
                Marriage Officer Signature (
                {record.officerName || book.officerName || '______________________'})
              </span>
              <span className="font-mono text-[8.5px]">
                Date: {record.officerSignatureDate || '___________'}
              </span>
            </div>
            <div className="border-b border-[#78716c] w-2/3" />
          </div>
          {churchSummary && (
            <div className="mt-2 text-[9px] text-[#57534e] truncate">
              Church: {churchSummary}
            </div>
          )}
        </div>
      </div>

      {/* Non-Official Identification Footer */}
      <div className="relative z-10 pt-2 mt-2 border-t border-[#c7bfb4] flex items-center justify-between gap-2 text-[9px]">
        <span
          className={`font-semibold tracking-wide truncate ${
            isDraftMode ? 'text-[#7f1728]' : 'text-[#57534e]'
          }`}
        >
          {statusBannerText}
        </span>
        <span className="text-[#57534e] truncate hidden sm:inline">
          {[book.bookReference, book.churchName].filter(Boolean).join(' · ')}
        </span>
      </div>
    </div>
  );
};
