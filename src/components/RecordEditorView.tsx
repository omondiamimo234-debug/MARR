import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Printer,
  RotateCcw,
  Save,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  BRIDE_MARITAL_STATUSES,
  type ChurchBook,
  GROOM_MARITAL_STATUSES,
  KENYA_COUNTIES,
  type MarriageRecord,
  RECORD_MAX_LENGTHS,
  TOTAL_SLOTS,
} from '../types/marriage';
import {
  computeNextSerial,
  createEmptyRecord,
  createSampleDraftRecord,
  formatSerial,
  getRecordPageRange,
  parseSerialPattern,
  REQUIRED_RECORD_FIELDS,
} from '../utils/records';

interface RecordEditorViewProps {
  book: ChurchBook;
  records: MarriageRecord[];
  activeSlot: number;
  onSelectSlot: (slotNumber: number) => void;
  onSaveRecord: (record: MarriageRecord, advanceToNextEmpty?: boolean) => Promise<void>;
  onCascadeFromSlot: (fromSlot: number, rawSerial: string) => Promise<void>;
  onPreviewSlot: (slotNumber: number) => void;
  onPrintSlot: (slotNumber: number) => void;
  onDownloadSlotPdf: (record: MarriageRecord) => void;
  isSaving: boolean;
}

const InputField: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  maxLength: number;
  required?: boolean;
  type?: string;
  placeholder?: string;
  mono?: boolean;
  uppercase?: boolean;
  error?: string;
}> = ({
  label,
  value,
  onChange,
  maxLength,
  required = false,
  type = 'text',
  placeholder,
  mono = false,
  uppercase = false,
  error,
}) => (
  <div>
    <label className="block text-xs font-medium text-[#44403c] mb-1">
      {label}
      {required && <span className="text-[#7f1728] ml-0.5">*</span>}
    </label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value.slice(0, maxLength))}
      placeholder={placeholder}
      className={`w-full px-3 py-2 text-xs border bg-white text-[#1c1917] focus:outline-none focus:border-[#4d0a15] transition-colors ${
        error ? 'border-[#b91c1c] bg-[#fef2f2]' : 'border-[#d6d0c4]'
      } ${mono ? 'font-mono tabular-nums' : ''} ${uppercase ? 'uppercase' : ''}`}
    />
    {error && <p className="text-[11px] text-[#b91c1c] mt-1">{error}</p>}
  </div>
);

export const RecordEditorView: React.FC<RecordEditorViewProps> = ({
  book,
  records,
  activeSlot,
  onSelectSlot,
  onSaveRecord,
  onCascadeFromSlot,
  onPreviewSlot,
  onPrintSlot,
  onDownloadSlotPdf,
  isSaving,
}) => {
  const sourceRecord = records[activeSlot - 1];
  const [draft, setDraft] = useState<MarriageRecord>(sourceRecord);
  const [lastSyncedSlot, setLastSyncedSlot] = useState<number>(activeSlot);
  const [confirmClear, setConfirmClear] = useState(false);

  // Sync draft when user switches slots
  if (lastSyncedSlot !== activeSlot) {
    setLastSyncedSlot(activeSlot);
    setDraft(records[activeSlot - 1]);
    setConfirmClear(false);
  }

  const update = <K extends keyof MarriageRecord>(field: K, value: MarriageRecord[K]) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  const duplicateWith = useMemo(() => {
    const norm = draft.serialNumber.trim().toUpperCase();
    if (!norm) return [];
    return records
      .filter(
        (r) =>
          r.slotNumber !== draft.slotNumber &&
          r.serialNumber.trim().toUpperCase() === norm,
      )
      .map((r) => r.slotNumber);
  }, [draft.serialNumber, draft.slotNumber, records]);

  const missingRequired = useMemo(
    () =>
      REQUIRED_RECORD_FIELDS.filter((f) => !String(draft[f.key] ?? '').trim()).map(
        (f) => f.label,
      ),
    [draft],
  );

  const handleAssignAutoSerial = () => {
    const otherRecords = records.filter((r) => r.slotNumber !== draft.slotNumber);
    const next = computeNextSerial(otherRecords, book);
    update('serialNumber', next);
  };

  const handleFillSample = () => {
    const serial = draft.serialNumber.trim()
      ? draft.serialNumber
      : computeNextSerial(
          records.filter((r) => r.slotNumber !== draft.slotNumber),
          book,
        );
    setDraft(createSampleDraftRecord(draft.slotNumber, book, serial));
  };

  const handleClear = () => {
    const empty = createEmptyRecord(draft.slotNumber, book, draft.serialNumber);
    setDraft(empty);
    setConfirmClear(false);
  };

  const handleApplyChurchDefaults = () => {
    setDraft((prev) => ({
      ...prev,
      placeOfMarriage: prev.placeOfMarriage || book.churchName,
      marriedIn: prev.marriedIn || book.churchName,
      county: prev.county || book.county,
      subCounty: prev.subCounty || book.subCounty,
      officerName: prev.officerName || book.officerName,
      officerDetails:
        prev.officerDetails ||
        (book.officerTitle
          ? `${book.officerTitle}${book.officerRegRef ? ` (Ref: ${book.officerRegRef})` : ''}`
          : book.officerRegRef),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="bg-white border border-[#e5e0d8] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center border border-[#d6d0c4] bg-[#faf8f4]">
            <button
              type="button"
              disabled={activeSlot <= 1}
              onClick={() => onSelectSlot(activeSlot - 1)}
              className="p-2 text-[#44403c] hover:bg-white disabled:opacity-40 transition-colors"
              aria-label="Previous slot"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <select
              value={activeSlot}
              onChange={(e) => onSelectSlot(Number(e.target.value))}
              className="px-3 py-1.5 text-xs font-mono font-semibold bg-transparent text-[#1c1917] focus:outline-none"
              aria-label="Select record slot"
            >
              {records.map((r) => (
                <option key={r.slotNumber} value={r.slotNumber}>
                  Slot {String(r.slotNumber).padStart(2, '0')} · {r.serialNumber || 'No Serial'} (
                  {r.status})
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={activeSlot >= TOTAL_SLOTS}
              onClick={() => onSelectSlot(activeSlot + 1)}
              className="p-2 text-[#44403c] hover:bg-white disabled:opacity-40 transition-colors"
              aria-label="Next slot"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="text-xs text-[#57534e] tabular-nums">
            Pages {getRecordPageRange(activeSlot)} (3 triplicate copies)
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleFillSample}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#d6d0c4] text-[#44403c] hover:bg-[#faf8f4] whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Fill Sample Draft
          </button>
          <button
            type="button"
            onClick={() => onPreviewSlot(activeSlot)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#d6d0c4] text-[#1c1917] hover:bg-[#faf8f4] whitespace-nowrap shrink-0"
          >
            <Eye className="w-3.5 h-3.5" />
            Preview
          </button>
          <button
            type="button"
            onClick={() => onPrintSlot(activeSlot)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#d6d0c4] text-[#1c1917] hover:bg-[#faf8f4] whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            Print 3 Copies
          </button>
          <button
            type="button"
            onClick={() => onDownloadSlotPdf(draft)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#d6d0c4] text-[#1c1917] hover:bg-[#faf8f4] whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Record PDF
          </button>
        </div>
      </div>

      {/* Duplicate Serial Warning Banner */}
      {duplicateWith.length > 0 && (
        <div className="bg-[#fef2f2] border border-[#fecaca] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-[#991b1b]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>Duplicate serial number detected:</strong>{' '}
              <span className="font-mono">{draft.serialNumber}</span> is already used by slot(s){' '}
              {duplicateWith.join(', ')}. Assign a unique serial number before exporting.
            </span>
          </div>
          <button
            type="button"
            onClick={handleAssignAutoSerial}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#991b1b] text-white hover:bg-[#7f1d1d] whitespace-nowrap shrink-0"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Auto-Fix Serial
          </button>
        </div>
      )}

      {/* Main Editor Grid */}
      <div className="space-y-6">
        {/* Section 1: Certificate & Solemnization Particulars */}
        <section className="bg-white border border-[#e5e0d8] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-[#efebe4]">
            <div>
              <h2 className="text-base font-semibold text-[#1c1917]">
                1. Certificate &amp; Solemnization Details
              </h2>
              <p className="text-xs text-[#57534e] mt-0.5">
                Serial number auto-increments across records. Incomplete drafts can be saved anytime.
              </p>
            </div>
            <button
              type="button"
              onClick={handleApplyChurchDefaults}
              className="text-xs font-medium text-[#66101e] hover:underline whitespace-nowrap"
            >
              Pull details from Church Profile
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2 lg:col-span-2">
              <label className="block text-xs font-medium text-[#44403c] mb-1">
                Draft Certificate Serial Number <span className="text-[#7f1728]">*</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={draft.serialNumber}
                  onChange={(e) =>
                    update(
                      'serialNumber',
                      e.target.value.slice(0, RECORD_MAX_LENGTHS.serialNumber),
                    )
                  }
                  placeholder="000001"
                  className={`flex-1 px-3 py-2 text-xs font-mono tabular-nums border bg-white text-[#1c1917] focus:outline-none focus:border-[#4d0a15] ${
                    duplicateWith.length > 0 ? 'border-[#b91c1c] bg-[#fef2f2]' : 'border-[#d6d0c4]'
                  }`}
                />
                <button
                  type="button"
                  onClick={handleAssignAutoSerial}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#d6d0c4] bg-[#faf8f4] text-[#44403c] hover:bg-white whitespace-nowrap shrink-0"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Next Serial
                </button>
              </div>
              {(() => {
                const parsed = parseSerialPattern(
                  draft.serialNumber,
                  book.serialPrefix || 'No. ',
                  book.serialPadding || 6,
                );
                if (!parsed || activeSlot >= TOTAL_SLOTS) return null;
                const nextOne = formatSerial(parsed.prefix, parsed.startNum + 1, parsed.padding);
                const lastOne = formatSerial(
                  parsed.prefix,
                  parsed.startNum + (TOTAL_SLOTS - activeSlot),
                  parsed.padding,
                );
                return (
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534e]">
                    <span>
                      Next slots: <span className="font-mono">{nextOne}</span> –{' '}
                      <span className="font-mono">{lastOne}</span>
                    </span>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => onCascadeFromSlot(activeSlot, draft.serialNumber)}
                      className="font-medium text-[#4d0a15] hover:underline"
                    >
                      Auto-generate remaining {TOTAL_SLOTS - activeSlot}
                    </button>
                  </div>
                );
              })()}
            </div>

            <InputField
              label="Marriage Entry No. (Draft)"
              value={draft.marriageEntryNo}
              onChange={(v) => update('marriageEntryNo', v)}
              maxLength={RECORD_MAX_LENGTHS.marriageEntryNo}
              mono
              placeholder="e.g. DRAFT-ENT-001"
            />
            <InputField
              label="Date of Marriage"
              type="date"
              required
              value={draft.dateOfMarriage}
              onChange={(v) => update('dateOfMarriage', v)}
              maxLength={RECORD_MAX_LENGTHS.dateOfMarriage}
            />

            <InputField
              label="Place of Marriage (Church / Venue)"
              required
              value={draft.placeOfMarriage}
              onChange={(v) => update('placeOfMarriage', v)}
              maxLength={RECORD_MAX_LENGTHS.placeOfMarriage}
              placeholder="e.g. St. Mark Sanctuary"
            />
            <InputField
              label="Married in the (Building / Sanctuary)"
              value={draft.marriedIn}
              onChange={(v) => update('marriedIn', v)}
              maxLength={RECORD_MAX_LENGTHS.marriedIn}
              placeholder="Church sanctuary name"
            />
            <InputField
              label="Sub-County"
              value={draft.subCounty}
              onChange={(v) => update('subCounty', v)}
              maxLength={RECORD_MAX_LENGTHS.subCounty}
              placeholder="e.g. Westlands"
            />
            <div>
              <label className="block text-xs font-medium text-[#44403c] mb-1">
                County <span className="text-[#7f1728]">*</span>
              </label>
              <select
                value={draft.county}
                onChange={(e) => update('county', e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white text-[#1c1917] focus:outline-none focus:border-[#4d0a15]"
              >
                <option value="">Select county...</option>
                {KENYA_COUNTIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <InputField
                label="Registrar's Certificate / Special License No. (Draft Ref)"
                value={draft.licenseNo}
                onChange={(v) => update('licenseNo', v)}
                maxLength={RECORD_MAX_LENGTHS.licenseNo}
                mono
                placeholder="Enter only verified draft reference"
              />
            </div>
          </div>
        </section>

        {/* Section 2: Bridegroom's Particulars */}
        <section className="bg-white border border-[#e5e0d8] p-6">
          <h2 className="text-base font-semibold text-[#1c1917] mb-5 pb-3 border-b border-[#efebe4]">
            2. Bridegroom&apos;s Particulars
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <InputField
                label="Bridegroom's Full Legal Names"
                required
                uppercase
                value={draft.groomFullName}
                onChange={(v) => update('groomFullName', v)}
                maxLength={RECORD_MAX_LENGTHS.groomFullName}
              />
            </div>
            <InputField
              label="Age"
              type="number"
              required
              mono
              value={draft.groomAge}
              onChange={(v) => update('groomAge', v)}
              maxLength={RECORD_MAX_LENGTHS.groomAge}
            />
            <div>
              <label className="block text-xs font-medium text-[#44403c] mb-1">
                Marital Status
              </label>
              <select
                value={draft.groomMaritalStatus}
                onChange={(e) => update('groomMaritalStatus', e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white text-[#1c1917] focus:outline-none focus:border-[#4d0a15]"
              >
                <option value="">—</option>
                {GROOM_MARITAL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <InputField
                label="Residence at Time of Marriage"
                required
                value={draft.groomResidence}
                onChange={(v) => update('groomResidence', v)}
                maxLength={RECORD_MAX_LENGTHS.groomResidence}
              />
            </div>
            <InputField
              label="County"
              value={draft.groomCounty}
              onChange={(v) => update('groomCounty', v)}
              maxLength={RECORD_MAX_LENGTHS.groomCounty}
            />
            <InputField
              label="Sub-County"
              value={draft.groomSubCounty}
              onChange={(v) => update('groomSubCounty', v)}
              maxLength={RECORD_MAX_LENGTHS.groomSubCounty}
            />

            <div className="sm:col-span-2 lg:col-span-4">
              <InputField
                label="Occupation"
                required
                uppercase
                value={draft.groomOccupation}
                onChange={(v) => update('groomOccupation', v)}
                maxLength={RECORD_MAX_LENGTHS.groomOccupation}
              />
            </div>

            <InputField
              label="Father's Name"
              uppercase
              value={draft.groomFatherName}
              onChange={(v) => update('groomFatherName', v)}
              maxLength={RECORD_MAX_LENGTHS.groomFatherName}
            />
            <InputField
              label="Father's Occupation"
              uppercase
              value={draft.groomFatherOccupation}
              onChange={(v) => update('groomFatherOccupation', v)}
              maxLength={RECORD_MAX_LENGTHS.groomFatherOccupation}
            />
            <InputField
              label="Father's Residence"
              uppercase
              value={draft.groomFatherResidence}
              onChange={(v) => update('groomFatherResidence', v)}
              maxLength={RECORD_MAX_LENGTHS.groomFatherResidence}
            />
            <div className="hidden lg:block" />

            <InputField
              label="Mother's Name"
              uppercase
              value={draft.groomMotherName}
              onChange={(v) => update('groomMotherName', v)}
              maxLength={RECORD_MAX_LENGTHS.groomMotherName}
            />
            <InputField
              label="Mother's Occupation"
              uppercase
              value={draft.groomMotherOccupation}
              onChange={(v) => update('groomMotherOccupation', v)}
              maxLength={RECORD_MAX_LENGTHS.groomMotherOccupation}
            />
            <InputField
              label="Mother's Residence"
              uppercase
              value={draft.groomMotherResidence}
              onChange={(v) => update('groomMotherResidence', v)}
              maxLength={RECORD_MAX_LENGTHS.groomMotherResidence}
            />
          </div>
        </section>

        {/* Section 3: Bride's Particulars */}
        <section className="bg-white border border-[#e5e0d8] p-6">
          <h2 className="text-base font-semibold text-[#1c1917] mb-5 pb-3 border-b border-[#efebe4]">
            3. Bride&apos;s Particulars
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <InputField
                label="Bride's Full Legal Names"
                required
                uppercase
                value={draft.brideFullName}
                onChange={(v) => update('brideFullName', v)}
                maxLength={RECORD_MAX_LENGTHS.brideFullName}
              />
            </div>
            <InputField
              label="Age"
              type="number"
              required
              mono
              value={draft.brideAge}
              onChange={(v) => update('brideAge', v)}
              maxLength={RECORD_MAX_LENGTHS.brideAge}
            />
            <div>
              <label className="block text-xs font-medium text-[#44403c] mb-1">
                Marital Status
              </label>
              <select
                value={draft.brideMaritalStatus}
                onChange={(e) => update('brideMaritalStatus', e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white text-[#1c1917] focus:outline-none focus:border-[#4d0a15]"
              >
                <option value="">—</option>
                {BRIDE_MARITAL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <InputField
                label="Residence at Time of Marriage"
                required
                value={draft.brideResidence}
                onChange={(v) => update('brideResidence', v)}
                maxLength={RECORD_MAX_LENGTHS.brideResidence}
              />
            </div>
            <InputField
              label="County"
              value={draft.brideCounty}
              onChange={(v) => update('brideCounty', v)}
              maxLength={RECORD_MAX_LENGTHS.brideCounty}
            />
            <InputField
              label="Sub-County"
              value={draft.brideSubCounty}
              onChange={(v) => update('brideSubCounty', v)}
              maxLength={RECORD_MAX_LENGTHS.brideSubCounty}
            />

            <div className="sm:col-span-2 lg:col-span-4">
              <InputField
                label="Occupation"
                required
                uppercase
                value={draft.brideOccupation}
                onChange={(v) => update('brideOccupation', v)}
                maxLength={RECORD_MAX_LENGTHS.brideOccupation}
              />
            </div>

            <InputField
              label="Father's Name"
              uppercase
              value={draft.brideFatherName}
              onChange={(v) => update('brideFatherName', v)}
              maxLength={RECORD_MAX_LENGTHS.brideFatherName}
            />
            <InputField
              label="Father's Occupation"
              uppercase
              value={draft.brideFatherOccupation}
              onChange={(v) => update('brideFatherOccupation', v)}
              maxLength={RECORD_MAX_LENGTHS.brideFatherOccupation}
            />
            <InputField
              label="Father's Residence"
              uppercase
              value={draft.brideFatherResidence}
              onChange={(v) => update('brideFatherResidence', v)}
              maxLength={RECORD_MAX_LENGTHS.brideFatherResidence}
            />
            <div className="hidden lg:block" />

            <InputField
              label="Mother's Name"
              uppercase
              value={draft.brideMotherName}
              onChange={(v) => update('brideMotherName', v)}
              maxLength={RECORD_MAX_LENGTHS.brideMotherName}
            />
            <InputField
              label="Mother's Occupation"
              uppercase
              value={draft.brideMotherOccupation}
              onChange={(v) => update('brideMotherOccupation', v)}
              maxLength={RECORD_MAX_LENGTHS.brideMotherOccupation}
            />
            <InputField
              label="Mother's Residence"
              uppercase
              value={draft.brideMotherResidence}
              onChange={(v) => update('brideMotherResidence', v)}
              maxLength={RECORD_MAX_LENGTHS.brideMotherResidence}
            />
          </div>
        </section>

        {/* Section 4: Marriage Officer, Witnesses & Dates */}
        <section className="bg-white border border-[#e5e0d8] p-6">
          <h2 className="text-base font-semibold text-[#1c1917] mb-5 pb-3 border-b border-[#efebe4]">
            4. Officiating Officer, Witnesses &amp; Signature Dates
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField
              label="Marriage Officer's Full Name"
              required
              value={draft.officerName}
              onChange={(v) => update('officerName', v)}
              maxLength={RECORD_MAX_LENGTHS.officerName}
            />
            <InputField
              label="Officer Title & Details"
              value={draft.officerDetails}
              onChange={(v) => update('officerDetails', v)}
              maxLength={RECORD_MAX_LENGTHS.officerDetails}
            />
            <InputField
              label="Witness 1 Full Name"
              required
              uppercase
              value={draft.witness1Name}
              onChange={(v) => update('witness1Name', v)}
              maxLength={RECORD_MAX_LENGTHS.witness1Name}
            />
            <InputField
              label="Witness 1 Particulars (Residence / Role)"
              value={draft.witness1Particulars}
              onChange={(v) => update('witness1Particulars', v)}
              maxLength={RECORD_MAX_LENGTHS.witness1Particulars}
            />
            <InputField
              label="Witness 2 Full Name"
              required
              uppercase
              value={draft.witness2Name}
              onChange={(v) => update('witness2Name', v)}
              maxLength={RECORD_MAX_LENGTHS.witness2Name}
            />
            <InputField
              label="Witness 2 Particulars (Residence / Role)"
              value={draft.witness2Particulars}
              onChange={(v) => update('witness2Particulars', v)}
              maxLength={RECORD_MAX_LENGTHS.witness2Particulars}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mt-5 pt-5 border-t border-[#efebe4]">
            <InputField
              label="Groom Sig. Date"
              type="date"
              value={draft.groomSignatureDate}
              onChange={(v) => update('groomSignatureDate', v)}
              maxLength={RECORD_MAX_LENGTHS.groomSignatureDate}
            />
            <InputField
              label="Bride Sig. Date"
              type="date"
              value={draft.brideSignatureDate}
              onChange={(v) => update('brideSignatureDate', v)}
              maxLength={RECORD_MAX_LENGTHS.brideSignatureDate}
            />
            <InputField
              label="Witness 1 Date"
              type="date"
              value={draft.witness1SignatureDate}
              onChange={(v) => update('witness1SignatureDate', v)}
              maxLength={RECORD_MAX_LENGTHS.witness1SignatureDate}
            />
            <InputField
              label="Witness 2 Date"
              type="date"
              value={draft.witness2SignatureDate}
              onChange={(v) => update('witness2SignatureDate', v)}
              maxLength={RECORD_MAX_LENGTHS.witness2SignatureDate}
            />
            <InputField
              label="Officer Sig. Date"
              type="date"
              value={draft.officerSignatureDate}
              onChange={(v) => update('officerSignatureDate', v)}
              maxLength={RECORD_MAX_LENGTHS.officerSignatureDate}
            />
          </div>

          <div className="mt-4">
            <label className="block text-xs font-medium text-[#44403c] mb-1">
              Internal Draft Notes (Not printed on certificate face)
            </label>
            <textarea
              rows={2}
              value={draft.notes}
              onChange={(e) =>
                update('notes', e.target.value.slice(0, RECORD_MAX_LENGTHS.notes))
              }
              placeholder="Optional reminders for missing documents or review status..."
              className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white text-[#1c1917] focus:outline-none focus:border-[#4d0a15]"
            />
          </div>
        </section>

        {/* Bottom Save Bar */}
        <div className="bg-white border border-[#e5e0d8] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-[#57534e]">
            {missingRequired.length === 0 && duplicateWith.length === 0 ? (
              <span className="text-emerald-800 font-medium">
                All required fields are filled and serial number is unique.
              </span>
            ) : (
              <span>
                {missingRequired.length} required field{missingRequired.length === 1 ? '' : 's'}{' '}
                remaining (you may still save as draft).
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#d6d0c4] text-[#57534e] hover:bg-[#faf8f4]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear Slot
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleClear}
                  className="px-2.5 py-1.5 text-xs font-medium bg-[#991b1b] text-white"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2.5 py-1.5 text-xs font-medium border border-[#d6d0c4]"
                >
                  Cancel
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={isSaving}
              onClick={() => onSaveRecord(draft, false)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#4d0a15] text-white hover:bg-[#66101e] transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              {isSaving ? 'Saving...' : 'Save Record'}
            </button>
            <button
              type="button"
              disabled={isSaving || activeSlot >= TOTAL_SLOTS}
              onClick={() => onSaveRecord(draft, true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#4d0a15] text-[#4d0a15] bg-white hover:bg-[#faf4f5] transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              Save &amp; Next Empty
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
