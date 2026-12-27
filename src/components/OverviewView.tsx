import React from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Download,
  FilePlus2,
  FileText,
  Printer,
} from 'lucide-react';
import {
  type AppSection,
  type BookValidationReport,
  type ChurchBook,
  type MarriageRecord,
  TOTAL_SLOTS,
} from '../types/marriage';
import { getTotalBookPages } from '../utils/records';
import { BookCoverPage } from './BookCoverPage';

interface OverviewViewProps {
  book: ChurchBook;
  records: MarriageRecord[];
  logoDataUrl: string | null;
  validation: BookValidationReport;
  isSignedIn: boolean;
  onNavigate: (section: AppSection) => void;
  onAddNextRecord: () => void;
  onFillSampleRecord: () => void;
  onDownloadFullPdf: () => void;
  onDownloadAdminReport: () => void;
  onPrintSingleOrAll: (mode: 'full') => void;
  onSignIn: () => void;
  isExporting: boolean;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  book,
  records,
  logoDataUrl,
  validation,
  isSignedIn,
  onNavigate,
  onAddNextRecord,
  onFillSampleRecord,
  onDownloadFullPdf,
  onDownloadAdminReport,
  onPrintSingleOrAll,
  onSignIn,
  isExporting,
}) => {
  const filledCount = validation.completeCount + validation.draftCount;
  const totalBookPages = getTotalBookPages(book.showIndexInBook);
  const recentEntries = records
    .filter((r) => r.status !== 'empty')
    .slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Main 2-Column Balanced Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: Authentic Burgundy Cover Preview */}
        <div className="lg:col-span-4 bg-white border border-[#e5e0d8] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-[#1c1917]">Book Cover Preview</h2>
              <button
                type="button"
                onClick={() => onNavigate('preview')}
                className="text-xs font-medium text-[#66101e] hover:underline whitespace-nowrap shrink-0"
              >
                Inspect full size
              </button>
            </div>
            <div className="max-w-[260px] mx-auto">
              <BookCoverPage book={book} logoDataUrl={logoDataUrl} compact />
            </div>
          </div>
          <div className="mt-5 pt-4 border-t border-[#e5e0d8] flex items-center justify-between text-xs text-[#57534e]">
            <span className="font-mono truncate">
              {book.bookReference.trim() || `${book.serialPrefix}${String(book.serialStartNumber).padStart(book.serialPadding, '0')}`}
            </span>
            <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
              {totalBookPages} pp · A4
            </span>
          </div>
        </div>

        {/* Right: Title, Quick Actions & Church Context */}
        <div className="lg:col-span-8 bg-white border border-[#e5e0d8] p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <h1 className="font-doc-serif text-3xl sm:text-4xl font-bold text-[#1c1917] leading-tight [text-wrap:balance]">
              {book.churchName.trim() || 'Kenya Christian Marriage Book'}
            </h1>
            <p className="text-sm text-[#57534e] leading-relaxed mt-3 max-w-2xl">
              Prepare all 50 marriage records modeled on the Kenya Form MH7 triplicate layout,
              assign sequential serial numbers, review validation checks, manage JSON backups, and
              export a complete {totalBookPages}-page A4 PDF.
            </p>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-3 mt-6">
              <button
                type="button"
                onClick={onAddNextRecord}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#4d0a15] text-white hover:bg-[#66101e] transition-colors whitespace-nowrap shrink-0"
              >
                <FilePlus2 className="w-4 h-4" />
                Add Next Record
              </button>
              <button
                type="button"
                onClick={onDownloadFullPdf}
                disabled={isExporting}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-[#4d0a15] text-[#4d0a15] bg-white hover:bg-[#faf4f5] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                {isExporting ? 'Generating PDF...' : 'Download Full PDF'}
              </button>
              <button
                type="button"
                onClick={onDownloadAdminReport}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-[#d6d0c4] text-[#1c1917] bg-white hover:bg-[#faf8f4] transition-colors whitespace-nowrap shrink-0"
              >
                <FileText className="w-4 h-4" />
                Admin Report PDF
              </button>
              <button
                type="button"
                onClick={() => onPrintSingleOrAll('full')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-[#d6d0c4] text-[#1c1917] bg-white hover:bg-[#faf8f4] transition-colors whitespace-nowrap shrink-0"
              >
                <Printer className="w-4 h-4" />
                Print Preview
              </button>
            </div>
          </div>

          {/* Church Profile & Cloud Save Callout */}
          <div className="mt-8 pt-6 border-t border-[#e5e0d8] grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <div className="text-xs font-semibold text-[#1c1917] mb-1.5">
                Authorised Officer &amp; Parish
              </div>
              <div className="text-xs text-[#57534e] space-y-1 leading-relaxed">
                <div>{book.denomination || 'Denomination not set yet'}</div>
                <div>
                  {[book.town, book.county ? `${book.county} County` : '']
                    .filter(Boolean)
                    .join(', ') || 'Location not set yet'}
                </div>
                <div>{book.officerName || 'Marriage officer not set yet'}</div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#66101e] hover:underline mt-2.5"
              >
                Configure church profile
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div>
              <div className="text-xs font-semibold text-[#1c1917] mb-1.5">
                Storage &amp; Draft Safeguards
              </div>
              {isSignedIn ? (
                <div className="text-xs text-[#57534e] leading-relaxed flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>
                    Signed in and saving directly to your private church register in the cloud.
                  </span>
                </div>
              ) : (
                <div className="text-xs text-[#57534e] leading-relaxed">
                  <p>
                    Currently working in local browser draft mode. Sign in with Google to save and
                    access all 50 records across devices.
                  </p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4d0a15] hover:underline mt-2"
                  >
                    Sign in with Google
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 4-Column Full-Width Tabular KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#e5e0d8] divide-y lg:divide-y-0 lg:divide-x divide-[#e5e0d8]">
        {[
          {
            label: 'Complete Records',
            value: `${validation.completeCount} / ${TOTAL_SLOTS}`,
            hint: 'Ready for draft PDF export',
          },
          {
            label: 'Incomplete Drafts',
            value: String(validation.draftCount),
            hint: 'Saved with fields remaining',
          },
          {
            label: 'Remaining Empty Slots',
            value: String(validation.emptyCount),
            hint: `Auto-serial prefix: ${book.serialPrefix || 'None'}`,
          },
          {
            label: 'Complete Book Pages',
            value: String(totalBookPages),
            hint: book.showIndexInBook
              ? 'Cover · ID · Index · 150 copies'
              : 'Cover · ID · 150 copies',
          },
        ].map((metric, idx) => (
          <div
            key={metric.label}
            className={`p-5 sm:p-6 ${idx % 2 === 1 ? 'border-l lg:border-l-0 border-[#e5e0d8]' : ''}`}
          >
            <div className="text-xs text-[#57534e]">{metric.label}</div>
            <div className="font-mono text-2xl sm:text-3xl font-semibold text-[#1c1917] tabular-nums mt-1.5">
              {metric.value}
            </div>
            <div className="text-xs text-[#78716c] mt-1">{metric.hint}</div>
          </div>
        ))}
      </div>

      {/* Active Register Entries (Full Width) */}
      <div className="bg-white border border-[#e5e0d8] p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-[#1c1917]">Active Register Entries</h2>
          <button
            type="button"
            onClick={() => onNavigate('records')}
            className="text-xs font-medium text-[#66101e] hover:underline whitespace-nowrap shrink-0"
          >
            View all 50 slots
          </button>
        </div>

        {recentEntries.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-[#d6d0c4] px-4">
            <BookOpenCheck className="w-6 h-6 text-[#a8a29e] mx-auto mb-2" />
            <p className="text-sm font-medium text-[#1c1917]">
              No marriage entries started yet
            </p>
            <p className="text-xs text-[#57534e] mt-1 max-w-md mx-auto">
              Start with Slot 01 or insert a clearly marked fictional sample entry to test the
              MA1 triplicate print layout and PDF download immediately.
            </p>
            <div className="flex flex-wrap justify-center gap-3 mt-4">
              <button
                type="button"
                onClick={onAddNextRecord}
                className="px-4 py-2 text-xs font-medium bg-[#4d0a15] text-white hover:bg-[#66101e] transition-colors"
              >
                Open Slot 01
              </button>
              <button
                type="button"
                onClick={onFillSampleRecord}
                className="px-4 py-2 text-xs font-medium border border-[#d6d0c4] text-[#1c1917] hover:bg-[#faf8f4] transition-colors"
              >
                Insert Sample Draft Entry
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#e5e0d8] text-[#57534e] text-left">
                  <th className="py-2 pr-3 font-medium">Slot</th>
                  <th className="py-2 pr-3 font-medium">Serial</th>
                  <th className="py-2 pr-3 font-medium">Couple</th>
                  <th className="py-2 text-right font-medium">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efebe4]">
                {recentEntries.map((rec) => (
                  <tr key={rec.slotNumber} className="hover:bg-[#faf8f4]">
                    <td className="py-2.5 pr-3 font-mono tabular-nums">
                      {String(rec.slotNumber).padStart(2, '0')}
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-[#57534e]">
                      {rec.serialNumber || '—'}
                    </td>
                    <td className="py-2.5 pr-3 text-[#1c1917] truncate max-w-[320px]">
                      {[rec.groomFullName, rec.brideFullName].filter(Boolean).join(' & ') ||
                        'Untitled draft entry'}
                    </td>
                    <td
                      className={`py-2.5 text-right font-medium capitalize ${
                        rec.status === 'complete' ? 'text-emerald-800' : 'text-amber-800'
                      }`}
                    >
                      {rec.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-3 flex items-center justify-between text-xs text-[#78716c]">
              <span>
                Showing {recentEntries.length} of {filledCount} started entries.
              </span>
              <button
                type="button"
                onClick={() => onNavigate('validation')}
                className="inline-flex items-center gap-1 font-medium text-[#66101e] hover:underline"
              >
                Validation report
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
