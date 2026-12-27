import React, { useMemo, useState } from 'react';
import {
  Download,
  Eye,
  FilePlus2,
  Pencil,
  Printer,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  type BookValidationReport,
  type ChurchBook,
  type MarriageRecord,
} from '../types/marriage';
import { formatSerial, getRecordPageRange } from '../utils/records';

type FilterMode = 'all' | 'complete' | 'draft' | 'empty' | 'duplicates';

interface RecordsViewProps {
  book: ChurchBook;
  records: MarriageRecord[];
  validation: BookValidationReport;
  onEditSlot: (slotNumber: number) => void;
  onPreviewSlot: (slotNumber: number) => void;
  onPrintSlot: (slotNumber: number) => void;
  onDownloadSlotPdf: (record: MarriageRecord) => void;
  onAddNextRecord: () => void;
  onRenumberAll: () => void;
  onSetStartSerial: (rawSerial: string) => void;
  onDownloadFullPdf: () => void;
  isExporting: boolean;
}

export const RecordsView: React.FC<RecordsViewProps> = ({
  book,
  records,
  validation,
  onEditSlot,
  onPreviewSlot,
  onPrintSlot,
  onDownloadSlotPdf,
  onAddNextRecord,
  onRenumberAll,
  onSetStartSerial,
  onDownloadFullPdf,
  isExporting,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [confirmRenumber, setConfirmRenumber] = useState(false);
  const [quickStart, setQuickStart] = useState('');

  const duplicateSlots = useMemo(() => {
    const s = new Set<number>();
    validation.duplicateSerialGroups.forEach((g) => g.slots.forEach((n) => s.add(n)));
    return s;
  }, [validation]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (filter === 'complete' && rec.status !== 'complete') return false;
      if (filter === 'draft' && rec.status !== 'draft') return false;
      if (filter === 'empty' && rec.status !== 'empty') return false;
      if (filter === 'duplicates' && !duplicateSlots.has(rec.slotNumber)) return false;

      if (!q) return true;
      return (
        String(rec.slotNumber).includes(q) ||
        rec.serialNumber.toLowerCase().includes(q) ||
        rec.groomFullName.toLowerCase().includes(q) ||
        rec.brideFullName.toLowerCase().includes(q) ||
        rec.dateOfMarriage.toLowerCase().includes(q) ||
        rec.marriageEntryNo.toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, filter, duplicateSlots]);

  const previewRange = `${formatSerial(
    book.serialPrefix,
    book.serialStartNumber,
    book.serialPadding,
  )} – ${formatSerial(
    book.serialPrefix,
    book.serialStartNumber + 49,
    book.serialPadding,
  )}`;

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-doc-serif text-3xl font-bold text-[#1c1917]">
            50-Record Marriage Register
          </h1>
          <p className="text-sm text-[#57534e] mt-1">
            Each entry automatically populates three triplicate copies (Original, Duplicate,
            Triplicate). Auto-serial range: <span className="font-mono text-xs">{previewRange}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onAddNextRecord}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#4d0a15] text-white hover:bg-[#66101e] transition-colors whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            Add Next Record
          </button>
          <button
            type="button"
            onClick={onDownloadFullPdf}
            disabled={isExporting}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#d6d0c4] bg-white text-[#1c1917] hover:bg-[#faf8f4] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            {isExporting ? 'Generating...' : 'Export All 50 (PDF)'}
          </button>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bg-white border border-[#e5e0d8] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#78716c] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by slot, serial number, bridegroom, bride, or date..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-[#d6d0c4] bg-[#faf8f4] text-[#1c1917] focus:outline-none focus:border-[#4d0a15] focus:bg-white transition-colors"
          />
        </div>

        {/* Segmented Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#f3f0e9]">
          {(
            [
              { id: 'all', label: `All (${records.length})` },
              { id: 'complete', label: `Complete (${validation.completeCount})` },
              { id: 'draft', label: `Drafts (${validation.draftCount})` },
              { id: 'empty', label: `Empty (${validation.emptyCount})` },
              { id: 'duplicates', label: `Duplicates (${duplicateSlots.size})` },
            ] as { id: FilterMode; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-white text-[#1c1917] shadow-xs'
                  : 'text-[#57534e] hover:text-[#1c1917]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Quick Start Serial & Auto-Renumber */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (quickStart.trim()) {
                onSetStartSerial(quickStart.trim());
                setQuickStart('');
              }
            }}
            className="flex items-center border border-[#d6d0c4] bg-white"
          >
            <input
              type="text"
              value={quickStart}
              onChange={(e) => setQuickStart(e.target.value)}
              placeholder="Start No. 000001"
              aria-label="Starting serial number"
              className="w-32 px-2.5 py-1.5 text-xs font-mono tabular-nums text-[#1c1917] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!quickStart.trim()}
              className="px-2.5 py-1.5 text-xs font-medium bg-[#faf8f4] border-l border-[#d6d0c4] text-[#4d0a15] hover:bg-[#f4e6e8] disabled:opacity-40 whitespace-nowrap"
            >
              Auto-Fill 50
            </button>
          </form>

          {!confirmRenumber ? (
            <button
              type="button"
              onClick={() => setConfirmRenumber(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#d6d0c4] text-[#44403c] hover:bg-[#faf8f4] transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Renumber
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#7f1728] font-medium whitespace-nowrap">
                Assign {previewRange}?
              </span>
              <button
                type="button"
                onClick={() => {
                  onRenumberAll();
                  setConfirmRenumber(false);
                }}
                className="px-2.5 py-1.5 text-xs font-medium bg-[#4d0a15] text-white hover:bg-[#66101e] whitespace-nowrap"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmRenumber(false)}
                className="px-2.5 py-1.5 text-xs font-medium border border-[#d6d0c4] text-[#57534e] hover:bg-[#faf8f4] whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 50-Record Dense Data Table */}
      <div className="bg-white border border-[#e5e0d8] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#faf8f4] border-b border-[#e5e0d8] text-[#57534e] text-left">
                <th className="py-2.5 px-3 font-semibold w-14">Slot</th>
                <th className="py-2.5 px-3 font-semibold w-36">Draft Serial No.</th>
                <th className="py-2.5 px-3 font-semibold w-28">Date</th>
                <th className="py-2.5 px-3 font-semibold">Bridegroom&apos;s Name</th>
                <th className="py-2.5 px-3 font-semibold">Bride&apos;s Name</th>
                <th className="py-2.5 px-3 font-semibold w-24 text-center">Pages</th>
                <th className="py-2.5 px-3 font-semibold w-28">Status</th>
                <th className="py-2.5 px-3 font-semibold w-40 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efebe4]">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-[#78716c]">
                    No records match the current search or filter.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((rec) => {
                  const isDup = duplicateSlots.has(rec.slotNumber);
                  return (
                    <tr
                      key={rec.slotNumber}
                      className={`hover:bg-[#faf8f4] transition-colors ${
                        isDup ? 'bg-[#fef2f2]' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3 font-mono font-semibold tabular-nums text-[#1c1917]">
                        {String(rec.slotNumber).padStart(2, '0')}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                        <span className={isDup ? 'text-[#b91c1c] font-semibold' : 'text-[#44403c]'}>
                          {rec.serialNumber || '—'}
                        </span>
                        {isDup && (
                          <span className="ml-1.5 text-[10px] font-sans text-[#b91c1c]">
                            (duplicate)
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-[#57534e] whitespace-nowrap">
                        {rec.dateOfMarriage || '—'}
                      </td>
                      <td className="py-2.5 px-3 uppercase text-[#1c1917] max-w-[200px] truncate">
                        {rec.groomFullName || <span className="text-[#a8a29e] normal-case">—</span>}
                      </td>
                      <td className="py-2.5 px-3 uppercase text-[#1c1917] max-w-[200px] truncate">
                        {rec.brideFullName || <span className="text-[#a8a29e] normal-case">—</span>}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-center text-[#57534e] whitespace-nowrap">
                        pp. {getRecordPageRange(rec.slotNumber)}
                      </td>
                      <td
                        className={`py-2.5 px-3 font-medium whitespace-nowrap ${
                          rec.status === 'complete'
                            ? 'text-emerald-800'
                            : rec.status === 'draft'
                              ? 'text-amber-800'
                              : 'text-[#78716c]'
                        }`}
                      >
                        {rec.status === 'complete'
                          ? 'Complete'
                          : rec.status === 'draft'
                            ? 'Draft'
                            : 'Empty'}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditSlot(rec.slotNumber)}
                            title="Edit entry"
                            className="p-1.5 text-[#4d0a15] hover:bg-[#f4e6e8] transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onPreviewSlot(rec.slotNumber)}
                            title="Preview 3 triplicate copies"
                            className="p-1.5 text-[#44403c] hover:bg-[#efebe4] transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onPrintSlot(rec.slotNumber)}
                            title="Print this record (3 copies)"
                            className="p-1.5 text-[#44403c] hover:bg-[#efebe4] transition-colors"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDownloadSlotPdf(rec)}
                            title="Download 3-page PDF for this record"
                            className="p-1.5 text-[#44403c] hover:bg-[#efebe4] transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
