import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  type AppSection,
  type BookValidationReport,
} from '../types/marriage';

interface ValidationReportViewProps {
  validation: BookValidationReport;
  totalBookPages: number;
  onEditSlot: (slotNumber: number) => void;
  onNavigate: (section: AppSection) => void;
  onRenumberAll: () => void;
  onDownloadFullPdf: () => void;
  onDownloadAdminReport: () => void;
  isExporting: boolean;
}

export const ValidationReportView: React.FC<ValidationReportViewProps> = ({
  validation,
  totalBookPages,
  onEditSlot,
  onNavigate,
  onRenumberAll,
  onDownloadFullPdf,
  onDownloadAdminReport,
  isExporting,
}) => {
  const activeRecords = validation.records.filter((r) => r.status !== 'empty' || r.hasDuplicateSerial);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-doc-serif text-3xl font-bold text-[#1c1917]">
            Pre-Export Validation Report
          </h1>
          <p className="text-sm text-[#57534e] mt-1">
            Verify church details, unique serial numbers, and required Form MH7 fields before
            generating the {totalBookPages}-page PDF.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onDownloadAdminReport}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-[#d6d0c4] bg-white text-[#1c1917] hover:bg-[#faf8f4] transition-colors whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5" />
            Admin Report PDF
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={onDownloadFullPdf}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#4d0a15] text-white hover:bg-[#66101e] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            {isExporting ? 'Generating PDF...' : `Download Book PDF (${totalBookPages} pp)`}
          </button>
        </div>
      </div>

      {/* Summary Banner */}
      <div
        className={`p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          validation.readyToExportBook
            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
            : 'bg-amber-50/80 border-amber-200 text-amber-950'
        }`}
      >
        <div className="flex items-start gap-3">
          {validation.readyToExportBook ? (
            <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          )}
          <div>
            <div className="text-sm font-semibold">
              {validation.readyToExportBook
                ? 'No blocking conflicts detected — ready to export draft PDF'
                : 'Attention required before final draft export'}
            </div>
            <p className="text-xs mt-0.5 opacity-90">
              {validation.completeCount} complete · {validation.draftCount} incomplete drafts ·{' '}
              {validation.emptyCount} empty slots · {validation.duplicateSerialGroups.length}{' '}
              duplicate serial conflict{validation.duplicateSerialGroups.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>
      </div>

      {/* Church Profile Check & Duplicate Serial Conflicts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#e5e0d8] p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#1c1917]">
              Church Profile Completeness
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#66101e] hover:underline"
            >
              Open settings
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {validation.missingChurchFields.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-emerald-800 py-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              All required church and marriage officer details are entered.
            </div>
          ) : (
            <ul className="space-y-1.5 text-xs text-[#92400e]">
              {validation.missingChurchFields.map((field) => (
                <li key={field} className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  Missing: {field}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-[#e5e0d8] p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#1c1917]">
              Duplicate Serial Number Check
            </h2>
            {validation.duplicateSerialGroups.length > 0 && (
              <button
                type="button"
                onClick={onRenumberAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#4d0a15] text-white hover:bg-[#66101e]"
              >
                <RefreshCw className="w-3 h-3" />
                Auto-Renumber All
              </button>
            )}
          </div>
          {validation.duplicateSerialGroups.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-emerald-800 py-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              All assigned serial numbers across all 50 slots are unique.
            </div>
          ) : (
            <div className="space-y-2 text-xs">
              {validation.duplicateSerialGroups.map((grp) => (
                <div
                  key={grp.serial}
                  className="flex items-center justify-between p-2.5 bg-[#fef2f2] border border-[#fecaca] text-[#991b1b]"
                >
                  <span className="font-mono font-semibold">{grp.serial}</span>
                  <span>Used on slots: {grp.slots.join(', ')}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Per-Record Breakdown */}
      <div className="bg-white border border-[#e5e0d8] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#e5e0d8]">
          <h2 className="text-sm font-semibold text-[#1c1917]">
            Record-by-Record Audit ({activeRecords.length} active entries)
          </h2>
          <p className="text-xs text-[#78716c] mt-0.5">
            Empty slots remain blank and ready for printing or future digital filling.
          </p>
        </div>

        {activeRecords.length === 0 ? (
          <div className="py-10 px-6 text-center text-xs text-[#78716c]">
            No entries have been started yet. Once you enter a marriage record, any missing
            fields or warnings will appear here.
          </div>
        ) : (
          <div className="divide-y divide-[#efebe4]">
            {activeRecords.map((res) => (
              <div
                key={res.slotNumber}
                className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4 hover:bg-[#faf8f4]"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span className="font-mono font-semibold text-[#1c1917] tabular-nums">
                      Slot {String(res.slotNumber).padStart(2, '0')}
                    </span>
                    <span className="text-[#a8a29e]">·</span>
                    <span className="font-mono text-[#57534e]">
                      {res.serialNumber || 'No serial'}
                    </span>
                    <span className="text-[#a8a29e]">·</span>
                    <span
                      className={`font-semibold ${
                        res.isReadyForExport
                          ? 'text-emerald-800'
                          : res.hasDuplicateSerial
                            ? 'text-[#b91c1c]'
                            : 'text-amber-800'
                      }`}
                    >
                      {res.isReadyForExport
                        ? 'Ready (100%)'
                        : `${res.completionPercent}% complete`}
                    </span>
                  </div>

                  {res.missingRequired.length > 0 && (
                    <div className="text-xs text-[#92400e]">
                      <strong>Missing required:</strong> {res.missingRequired.join(', ')}
                    </div>
                  )}
                  {res.warnings.length > 0 && (
                    <div className="text-xs text-[#57534e]">
                      <strong>Notes:</strong> {res.warnings.join(' · ')}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onEditSlot(res.slotNumber)}
                  className="px-3 py-1.5 text-xs font-medium border border-[#d6d0c4] bg-white text-[#1c1917] hover:bg-[#f4e6e8] hover:border-[#4d0a15] transition-colors whitespace-nowrap shrink-0 self-start"
                >
                  Open Slot {String(res.slotNumber).padStart(2, '0')}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
