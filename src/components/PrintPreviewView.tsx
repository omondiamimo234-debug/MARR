import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  Download,
  FileText,
  Printer,
} from 'lucide-react';
import {
  type ChurchBook,
  COPY_LABELS,
  type DocumentStatusMode,
  type MarriageRecord,
  type RecordTemplateMode,
  REFERENCE_MA1_PATH,
  TOTAL_SLOTS,
} from '../types/marriage';
import { getDynamicRecordStartPage, getTotalBookPages } from '../utils/records';
import { BookCoverPage } from './BookCoverPage';
import { IdentificationPage, IndexPage } from './BookFrontMatterPages';
import { ChurchRecordPage } from './ChurchRecordPage';
import { MA1CertificatePage } from './MA1CertificatePage';

export type PreviewMode = 'cover' | 'identification' | 'index1' | 'index2' | 'record';

interface PrintPreviewViewProps {
  book: ChurchBook;
  records: MarriageRecord[];
  logoDataUrl: string | null;
  activeSlot: number;
  initialMode?: PreviewMode;
  onSelectSlot: (slotNumber: number) => void;
  onPrintSingle: (slotNumber: number) => void;
  onPrintFullBook: () => void;
  onDownloadSlotPdf: (record: MarriageRecord) => void;
  onDownloadFullPdf: () => void;
  onDownloadAdminReport: () => void;
  onUpdateDocumentStatus: (mode: DocumentStatusMode) => void;
  onUpdateRecordTemplate: (mode: RecordTemplateMode) => void;
  isExporting: boolean;
}

export const PrintPreviewView: React.FC<PrintPreviewViewProps> = ({
  book,
  records,
  logoDataUrl,
  activeSlot,
  initialMode = 'record',
  onSelectSlot,
  onPrintSingle,
  onPrintFullBook,
  onDownloadSlotPdf,
  onDownloadFullPdf,
  onDownloadAdminReport,
  onUpdateDocumentStatus,
  onUpdateRecordTemplate,
  isExporting,
}) => {
  const [mode, setMode] = useState<PreviewMode>(initialMode);
  const [copyView, setCopyView] = useState<'all' | 0 | 1 | 2>('all');
  const [compareWithReference, setCompareWithReference] = useState(false);

  useEffect(() => {
    if (!book.showIndexInBook && (mode === 'index1' || mode === 'index2')) {
      setMode('record');
    }
  }, [book.showIndexInBook, mode]);

  const isChurchOnly = book.recordTemplate === 'church_only';
  const totalBookPages = getTotalBookPages(book.showIndexInBook);
  const currentRecord = records[activeSlot - 1];
  const recordStartPage = getDynamicRecordStartPage(activeSlot, book.showIndexInBook);

  const tabs: { id: PreviewMode; label: string }[] = [
    { id: 'cover', label: 'Cover (p.1)' },
    { id: 'identification', label: 'ID Page (p.2)' },
    ...(book.showIndexInBook
      ? ([
          { id: 'index1', label: 'Index 1–25 (p.3)' },
          { id: 'index2', label: 'Index 26–50 (p.4)' },
        ] as { id: PreviewMode; label: string }[])
      : []),
    { id: 'record', label: `Entry ${String(activeSlot).padStart(2, '0')} Copies` },
  ];

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white border border-[#e5e0d8] p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Page Mode Selector */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#f3f0e9]">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  mode === item.id
                    ? 'bg-white text-[#1c1917] shadow-xs'
                    : 'text-[#57534e] hover:text-[#1c1917]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Print & Export Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'record' && (
              <>
                {!isChurchOnly && (
                  <button
                    type="button"
                    onClick={() => setCompareWithReference((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                      compareWithReference
                        ? 'border-[#4d0a15] bg-[#faf4f5] text-[#4d0a15]'
                        : 'border-[#d6d0c4] bg-white text-[#44403c] hover:bg-[#faf8f4]'
                    }`}
                  >
                    <Columns2 className="w-3.5 h-3.5" />
                    {compareWithReference ? 'Hide MH7 Ref' : 'Compare MH7 Ref'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onPrintSingle(activeSlot)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#d6d0c4] bg-white text-[#1c1917] hover:bg-[#faf8f4] whitespace-nowrap shrink-0"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print This Entry (3 pp)
                </button>
                <button
                  type="button"
                  onClick={() => onDownloadSlotPdf(currentRecord)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#d6d0c4] bg-white text-[#1c1917] hover:bg-[#faf8f4] whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Entry PDF (3 pp)
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onDownloadAdminReport}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#d6d0c4] bg-white text-[#1c1917] hover:bg-[#faf8f4] whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5" />
              Admin Report PDF
            </button>
            <button
              type="button"
              onClick={onPrintFullBook}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#d6d0c4] bg-white text-[#1c1917] hover:bg-[#faf8f4] whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Full Book
            </button>
            <button
              type="button"
              disabled={isExporting}
              onClick={onDownloadFullPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#4d0a15] text-white hover:bg-[#66101e] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              {isExporting ? 'Generating...' : `Download Full PDF (${totalBookPages} pp)`}
            </button>
          </div>
        </div>

        {/* Template & Document Status Quick Switcher */}
        <div className="pt-3 border-t border-[#efebe4] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[#57534e] font-medium">Record Template:</span>
              <div className="inline-flex p-0.5 bg-[#f3f0e9] border border-[#e5e0d8]">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateRecordTemplate('church_only');
                    setCompareWithReference(false);
                  }}
                  className={`px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    isChurchOnly
                      ? 'bg-white text-[#4d0a15] shadow-xs'
                      : 'text-[#57534e] hover:text-[#1c1917]'
                  }`}
                >
                  Church-Only Record
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateRecordTemplate('form_mh7')}
                  className={`px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    !isChurchOnly
                      ? 'bg-white text-[#1c1917] shadow-xs'
                      : 'text-[#57534e] hover:text-[#1c1917]'
                  }`}
                >
                  Form MH7 Ref
                </button>
              </div>
            </div>

            {!isChurchOnly && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[#57534e] font-medium">Label Mode:</span>
                <div className="inline-flex p-0.5 bg-[#f3f0e9] border border-[#e5e0d8]">
                  <button
                    type="button"
                    onClick={() => onUpdateDocumentStatus('unofficial_draft')}
                    className={`px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      book.documentStatus !== 'internal_working_copy'
                        ? 'bg-white text-[#7f1728] shadow-xs'
                        : 'text-[#57534e] hover:text-[#1c1917]'
                    }`}
                  >
                    Unofficial Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateDocumentStatus('internal_working_copy')}
                    className={`px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      book.documentStatus === 'internal_working_copy'
                        ? 'bg-white text-[#1c1917] shadow-xs'
                        : 'text-[#57534e] hover:text-[#1c1917]'
                    }`}
                  >
                    Internal Working Copy
                  </button>
                </div>
              </div>
            )}
          </div>
          <span className="text-[11px] text-[#78716c]">
            {isChurchOnly
              ? 'Clean parish-branded template (no Republic of Kenya / Form MH7 headers).'
              : 'Form MH7 reference keeps required non-official footer notice.'}
          </span>
        </div>

        {/* Record Slot & Copy Picker */}
        {mode === 'record' && (
          <div className="pt-3 border-t border-[#efebe4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="flex items-center border border-[#d6d0c4] bg-[#faf8f4]">
                <button
                  type="button"
                  disabled={activeSlot <= 1}
                  onClick={() => onSelectSlot(activeSlot - 1)}
                  className="p-1.5 text-[#44403c] hover:bg-white disabled:opacity-40"
                  aria-label="Previous record"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <select
                  value={activeSlot}
                  onChange={(e) => onSelectSlot(Number(e.target.value))}
                  className="px-2 py-1 text-xs font-mono bg-transparent text-[#1c1917] focus:outline-none"
                  aria-label="Jump to slot"
                >
                  {records.map((r) => (
                    <option key={r.slotNumber} value={r.slotNumber}>
                      Entry {String(r.slotNumber).padStart(2, '0')} · {r.serialNumber || '—'}{' '}
                      {r.groomFullName ? `(${r.groomFullName})` : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={activeSlot >= TOTAL_SLOTS}
                  onClick={() => onSelectSlot(activeSlot + 1)}
                  className="p-1.5 text-[#44403c] hover:bg-white disabled:opacity-40"
                  aria-label="Next record"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <span className="text-xs text-[#78716c] tabular-nums hidden sm:inline">
                pp. {recordStartPage}–{recordStartPage + 2} of {totalBookPages}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#f3f0e9]">
              <button
                type="button"
                onClick={() => setCopyView('all')}
                className={`px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                  copyView === 'all' ? 'bg-white text-[#1c1917] shadow-xs' : 'text-[#57534e]'
                }`}
              >
                All 3 Copies
              </button>
              {COPY_LABELS.map((c, idx) => (
                <button
                  key={c.shortLabel}
                  type="button"
                  onClick={() => setCopyView(idx as 0 | 1 | 2)}
                  className={`px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                    copyView === idx ? 'bg-white text-[#1c1917] shadow-xs' : 'text-[#57534e]'
                  }`}
                >
                  {idx + 1}. {c.shortLabel}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Preview Canvas */}
      <div className="bg-[#eae6de] border border-[#d6d0c4] p-4 sm:p-8">
        {mode === 'cover' && (
          <BookCoverPage book={book} logoDataUrl={logoDataUrl} />
        )}

        {mode === 'identification' && (
          <IdentificationPage book={book} records={records} />
        )}

        {mode === 'index1' && (
          <IndexPage
            book={book}
            records={records}
            startSlot={1}
            endSlot={25}
            pageNumber={3}
          />
        )}

        {mode === 'index2' && (
          <IndexPage
            book={book}
            records={records}
            startSlot={26}
            endSlot={50}
            pageNumber={4}
          />
        )}

        {mode === 'record' && (
          <div
            className={
              compareWithReference
                ? 'grid grid-cols-1 xl:grid-cols-2 gap-6 items-start'
                : 'space-y-8'
            }
          >
            {compareWithReference && (
              <div className="bg-white border border-[#d6d0c4] p-4 xl:sticky xl:top-6">
                <div className="mb-3 pb-2 border-b border-[#efebe4]">
                  <div className="text-xs font-semibold text-[#1c1917]">
                    Uploaded Form MH7 Reference (For Study &amp; Comparison Only)
                  </div>
                  <p className="text-[11px] text-[#78716c] mt-0.5">
                    Displayed strictly for layout verification against your clean vector sheet.
                  </p>
                </div>
                <img
                  src={REFERENCE_MA1_PATH}
                  alt="Uploaded Kenya Form MH7 reference image for layout comparison"
                  referrerPolicy="no-referrer"
                  className="w-full h-auto border border-[#e5e0d8]"
                />
              </div>
            )}

            <div className="space-y-8">
              {(copyView === 'all' ? [0, 1, 2] : [copyView]).map((copyIdx) =>
                isChurchOnly ? (
                  <ChurchRecordPage
                    key={copyIdx}
                    book={book}
                    record={currentRecord}
                    copyIndex={copyIdx}
                    pageNumber={recordStartPage + copyIdx}
                    totalPages={totalBookPages}
                    logoDataUrl={logoDataUrl}
                  />
                ) : (
                  <MA1CertificatePage
                    key={copyIdx}
                    book={book}
                    record={currentRecord}
                    copyIndex={copyIdx}
                    pageNumber={recordStartPage + copyIdx}
                    totalPages={totalBookPages}
                  />
                ),
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
