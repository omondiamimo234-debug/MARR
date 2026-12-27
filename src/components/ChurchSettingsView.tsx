import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, RefreshCw, Save, ShieldAlert, Trash2 } from 'lucide-react';
import {
  BOOK_MAX_LENGTHS,
  type ChurchBook,
  DRAFT_WATERMARK,
  INTERNAL_WORKING_COPY_LABEL,
  KENYA_COUNTIES,
} from '../types/marriage';
import { formatSerial, isDisallowedGpkReference } from '../utils/records';

interface ChurchSettingsViewProps {
  book: ChurchBook;
  logoDataUrl: string | null;
  onSaveBook: (updated: ChurchBook) => Promise<void>;
  onUploadLogo: (dataUrl: string | null) => void;
  onApplyAndRenumberAll: (updatedBook: ChurchBook) => Promise<void>;
  isSaving: boolean;
}

export const ChurchSettingsView: React.FC<ChurchSettingsViewProps> = ({
  book,
  logoDataUrl,
  onSaveBook,
  onUploadLogo,
  onApplyAndRenumberAll,
  isSaving,
}) => {
  const [form, setForm] = useState<ChurchBook>(book);
  const [uploadError, setUploadError] = useState('');
  const [confirmRenumber, setConfirmRenumber] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setForm(book);
  }, [book]);

  const update = <K extends keyof ChurchBook>(key: K, value: ChurchBook[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid PNG, JPG, or WEBP image file.');
      return;
    }
    if (file.size > 1_200_000) {
      setUploadError('Please keep logo image size under 1.2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadLogo(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const printRefHasGpk = isDisallowedGpkReference(form.internalPrintRef);

  const sample1 = formatSerial(form.serialPrefix, form.serialStartNumber, form.serialPadding);
  const sample2 = formatSerial(form.serialPrefix, form.serialStartNumber + 1, form.serialPadding);
  const sample50 = formatSerial(
    form.serialPrefix,
    form.serialStartNumber + 49,
    form.serialPadding,
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-doc-serif text-3xl font-bold text-[#1c1917]">
          Church Profile &amp; Serial Configuration
        </h1>
        <p className="text-sm text-[#57534e] mt-1">
          Information saved here automatically populates the cover, identification page, and new
          marriage entries.
        </p>
      </div>

      {/* Church Details */}
      <section className="bg-white border border-[#e5e0d8] p-6">
        <h2 className="text-base font-semibold text-[#1c1917] mb-5 pb-3 border-b border-[#efebe4]">
          1. Church &amp; Location Details
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#44403c] mb-1">
              Church Name <span className="text-[#7f1728]">*</span>
            </label>
            <input
              type="text"
              value={form.churchName}
              onChange={(e) =>
                update('churchName', e.target.value.slice(0, BOOK_MAX_LENGTHS.churchName))
              }
              placeholder="e.g. St. Peter's Christian Fellowship"
              className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#44403c] mb-1">
              Church Denomination <span className="text-[#7f1728]">*</span>
            </label>
            <input
              type="text"
              value={form.denomination}
              onChange={(e) =>
                update('denomination', e.target.value.slice(0, BOOK_MAX_LENGTHS.denomination))
              }
              placeholder="e.g. Full Gospel / Anglican / PCEA / Baptist"
              className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#44403c] mb-1">
              Physical Address <span className="text-[#7f1728]">*</span>
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) =>
                update('address', e.target.value.slice(0, BOOK_MAX_LENGTHS.address))
              }
              placeholder="e.g. Waiyaki Way, Plot 14"
              className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#44403c] mb-1">
              Postal Address
            </label>
            <input
              type="text"
              value={form.postalAddress}
              onChange={(e) =>
                update('postalAddress', e.target.value.slice(0, BOOK_MAX_LENGTHS.postalAddress))
              }
              placeholder="e.g. P.O. Box 12345 - 00100"
              className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#44403c] mb-1">
              Town / City <span className="text-[#7f1728]">*</span>
            </label>
            <input
              type="text"
              value={form.town}
              onChange={(e) =>
                update('town', e.target.value.slice(0, BOOK_MAX_LENGTHS.town))
              }
              placeholder="e.g. Nairobi"
              className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#44403c] mb-1">
              Sub-County
            </label>
            <input
              type="text"
              value={form.subCounty}
              onChange={(e) =>
                update('subCounty', e.target.value.slice(0, BOOK_MAX_LENGTHS.subCounty))
              }
              placeholder="e.g. Westlands"
              className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#44403c] mb-1">
              County <span className="text-[#7f1728]">*</span>
            </label>
            <select
              value={form.county}
              onChange={(e) => update('county', e.target.value)}
              className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
            >
              <option value="">Select county...</option>
              {KENYA_COUNTIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#44403c] mb-1">
              Internal Book Reference Code
            </label>
            <input
              type="text"
              value={form.bookReference}
              onChange={(e) =>
                update('bookReference', e.target.value.slice(0, BOOK_MAX_LENGTHS.bookReference))
              }
              placeholder="Optional (e.g. Book 01)"
              className="w-full px-3 py-2 text-xs font-mono border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
            />
          </div>
        </div>
      </section>

      {/* Authorised Officer */}
      <section className="bg-white border border-[#e5e0d8] p-6">
        <h2 className="text-base font-semibold text-[#1c1917] mb-5 pb-3 border-b border-[#efebe4]">
          2. Authorised Marriage Officer
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#44403c] mb-1">
              Officer Full Legal Name <span className="text-[#7f1728]">*</span>
            </label>
            <input
              type="text"
              value={form.officerName}
              onChange={(e) =>
                update('officerName', e.target.value.slice(0, BOOK_MAX_LENGTHS.officerName))
              }
              placeholder="e.g. Rev. John Kamau"
              className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#44403c] mb-1">
              Title / Role
            </label>
            <input
              type="text"
              value={form.officerTitle}
              onChange={(e) =>
                update('officerTitle', e.target.value.slice(0, BOOK_MAX_LENGTHS.officerTitle))
              }
              placeholder="Authorised Marriage Officer"
              className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#44403c] mb-1">
              Draft Reference Note (optional)
            </label>
            <input
              type="text"
              value={form.officerRegRef}
              onChange={(e) =>
                update('officerRegRef', e.target.value.slice(0, BOOK_MAX_LENGTHS.officerRegRef))
              }
              placeholder="Leave blank if unapproved"
              className="w-full px-3 py-2 text-xs font-mono border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#44403c] mb-1">
              Telephone
            </label>
            <input
              type="text"
              value={form.officerPhone}
              onChange={(e) =>
                update('officerPhone', e.target.value.slice(0, BOOK_MAX_LENGTHS.officerPhone))
              }
              placeholder="+254 7XX XXX XXX"
              className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#44403c] mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={form.officerEmail}
              onChange={(e) =>
                update('officerEmail', e.target.value.slice(0, BOOK_MAX_LENGTHS.officerEmail))
              }
              placeholder="office@yourchurch.org"
              className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
            />
          </div>
        </div>
      </section>

      {/* Auto-Changing Serial Number Settings */}
      <section className="bg-white border border-[#e5e0d8] p-6">
        <h2 className="text-base font-semibold text-[#1c1917] mb-1">
          3. Auto-Increment Serial Numbering
        </h2>
        <p className="text-xs text-[#57534e] mb-5 pb-3 border-b border-[#efebe4]">
          Automatically assigns sequential draft serial numbers to each new entry. Never enter
          fabricated government serial numbers.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-[#44403c] mb-1">
              Serial Prefix
            </label>
            <input
              type="text"
              value={form.serialPrefix}
              onChange={(e) =>
                update('serialPrefix', e.target.value.slice(0, BOOK_MAX_LENGTHS.serialPrefix))
              }
              placeholder="No. "
              className="w-full px-3 py-2 text-xs font-mono border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#44403c] mb-1">
              Starting Number
            </label>
            <input
              type="number"
              min={1}
              max={99999999}
              value={form.serialStartNumber}
              onChange={(e) =>
                update('serialStartNumber', Math.max(1, parseInt(e.target.value || '1', 10)))
              }
              className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#44403c] mb-1">
              Number Digits (Padding)
            </label>
            <select
              value={form.serialPadding}
              onChange={(e) => update('serialPadding', Number(e.target.value))}
              className="w-full px-3 py-2 text-xs font-mono border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n}>
                  {n} digits
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs text-[#1c1917] pb-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.autoIncrementSerial}
              onChange={(e) => update('autoIncrementSerial', e.target.checked)}
              className="accent-[#4d0a15]"
            />
            Auto-assign next serial for new entries
          </label>
        </div>

        <div className="mt-4 p-3.5 bg-[#faf8f4] border border-[#e5e0d8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-[#57534e]">
            Sequence preview:{' '}
            <span className="font-mono text-[#1c1917] font-semibold">
              {sample1}, {sample2}, … {sample50}
            </span>
          </div>

          {!confirmRenumber ? (
            <button
              type="button"
              onClick={() => setConfirmRenumber(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#d6d0c4] bg-white text-[#44403c] hover:bg-[#faf4f5] whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Save &amp; Renumber All 50 Slots
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={async () => {
                  await onApplyAndRenumberAll(form);
                  setConfirmRenumber(false);
                }}
                className="px-3 py-1.5 text-xs font-medium bg-[#4d0a15] text-white hover:bg-[#66101e] whitespace-nowrap"
              >
                Confirm Renumber
              </button>
              <button
                type="button"
                onClick={() => setConfirmRenumber(false)}
                className="px-3 py-1.5 text-xs font-medium border border-[#d6d0c4] bg-white whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Cover-Only Church Logo */}
      <section className="bg-white border border-[#e5e0d8] p-6">
        <h2 className="text-base font-semibold text-[#1c1917] mb-1">
          4. Church Logo (Separate Cover Only)
        </h2>
        <p className="text-xs text-[#57534e] mb-5 pb-3 border-b border-[#efebe4]">
          If permitted, upload your church logo below. It is displayed strictly on the separate
          front cover and is never placed on interior MA1-referenced certificate pages. Saved
          locally in this browser for privacy and fast PDF rendering.
        </p>

        <div className="flex flex-wrap items-center gap-5">
          <div className="w-24 h-24 border border-dashed border-[#c7bfb4] bg-[#faf8f4] flex items-center justify-center overflow-hidden">
            {logoDataUrl ? (
              <img
                src={logoDataUrl}
                alt="Uploaded church logo preview"
                className="w-full h-full object-contain p-1.5"
              />
            ) : (
              <span className="text-[11px] text-[#a8a29e] text-center px-2">No logo</span>
            )}
          </div>
          <div className="space-y-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleLogoFile}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#d6d0c4] bg-white text-[#1c1917] hover:bg-[#faf8f4]"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                {logoDataUrl ? 'Replace Logo' : 'Upload Logo'}
              </button>
              {logoDataUrl && (
                <button
                  type="button"
                  onClick={() => onUploadLogo(null)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#d6d0c4] text-[#7f1728] hover:bg-[#fef2f2]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              )}
            </div>
            {uploadError && <p className="text-xs text-[#b91c1c]">{uploadError}</p>}
          </div>
        </div>
      </section>

      {/* Document Status & Book Export Settings */}
      <section className="bg-white border border-[#e5e0d8] p-6">
        <h2 className="text-base font-semibold text-[#1c1917] mb-1">
          5. Document Status &amp; Export Settings
        </h2>
        <p className="text-xs text-[#57534e] mb-5 pb-3 border-b border-[#efebe4]">
          Choose how generated previews and PDFs are labeled, and configure book pagination.
        </p>

        <div className="space-y-5">
          {/* Marriage Record Template Selector */}
          <div>
            <div className="text-xs font-medium text-[#44403c] mb-2">
              Marriage Record Template
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => update('recordTemplate', 'church_only')}
                className={`text-left p-4 border transition-colors ${
                  form.recordTemplate === 'church_only'
                    ? 'border-[#4d0a15] bg-[#faf4f5]'
                    : 'border-[#d6d0c4] bg-white hover:bg-[#faf8f4]'
                }`}
              >
                <div className="text-xs font-semibold text-[#1c1917]">
                  Church-Only Marriage Record (Clean Parish Template)
                </div>
                <p className="text-[11px] text-[#57534e] mt-1 leading-relaxed">
                  Removes the <span className="font-mono">REPUBLIC OF KENYA</span>,{' '}
                  <span className="font-mono">FORM MH7</span>, and statutory notice headers so your
                  church prints a clean parish-branded marriage record.
                </p>
              </button>

              <button
                type="button"
                onClick={() => update('recordTemplate', 'form_mh7')}
                className={`text-left p-4 border transition-colors ${
                  form.recordTemplate !== 'church_only'
                    ? 'border-[#4d0a15] bg-[#faf4f5]'
                    : 'border-[#d6d0c4] bg-white hover:bg-[#faf8f4]'
                }`}
              >
                <div className="text-xs font-semibold text-[#1c1917]">
                  Form MH7 Reference Study Layout
                </div>
                <p className="text-[11px] text-[#57534e] mt-1 leading-relaxed">
                  Follows the Kenyan Form MH7 reference grid for layout comparison and keeps the
                  mandatory non-official notice at the bottom footer.
                </p>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-[#efebe4]">
            <div className="text-xs font-medium text-[#44403c] mb-2">
              Document Labeling Mode (Administrative Pages &amp; Form MH7 Reference)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => update('documentStatus', 'unofficial_draft')}
                className={`text-left p-4 border transition-colors ${
                  form.documentStatus !== 'internal_working_copy'
                    ? 'border-[#4d0a15] bg-[#faf4f5]'
                    : 'border-[#d6d0c4] bg-white hover:bg-[#faf8f4]'
                }`}
              >
                <div className="text-xs font-semibold text-[#1c1917]">
                  Unofficial Draft (Watermark + Header/Footer)
                </div>
                <p className="text-[11px] text-[#57534e] mt-1 leading-relaxed">
                  Applies the diagonal watermark and banner reading{' '}
                  <span className="font-mono text-[#7f1728]">{DRAFT_WATERMARK}</span>.
                </p>
              </button>

              <button
                type="button"
                onClick={() => update('documentStatus', 'internal_working_copy')}
                className={`text-left p-4 border transition-colors ${
                  form.documentStatus === 'internal_working_copy'
                    ? 'border-[#4d0a15] bg-[#faf4f5]'
                    : 'border-[#d6d0c4] bg-white hover:bg-[#faf8f4]'
                }`}
              >
                <div className="text-xs font-semibold text-[#1c1917]">
                  Internal Working Copy (Header/Footer Only)
                </div>
                <p className="text-[11px] text-[#57534e] mt-1 leading-relaxed">
                  Removes the heavy diagonal watermark for cleaner review while retaining{' '}
                  <span className="font-mono text-[#44403c]">{INTERNAL_WORKING_COPY_LABEL}</span>.
                </p>
              </button>
            </div>

            <div className="mt-3 p-3 bg-[#faf8f4] border border-[#e5e0d8] flex items-start gap-2.5 text-[11px] text-[#57534e]">
              <ShieldAlert className="w-4 h-4 text-[#7f1728] shrink-0 mt-0.5" />
              <span>
                On Form MH7 reference pages, the bottom non-official notice cannot be removed or
                replaced with arbitrary text. Switch to the <strong>Church-Only Marriage Record</strong>{' '}
                template above if you prefer clean church records with no government headers.
              </span>
            </div>
          </div>

          {/* Optional Internal Church Filing / Printing Reference */}
          <div className="pt-4 border-t border-[#efebe4]">
            <label className="block text-xs font-medium text-[#44403c] mb-1">
              Internal Church Filing / Printing Reference (Optional)
            </label>
            <input
              type="text"
              value={form.internalPrintRef}
              onChange={(e) =>
                update('internalPrintRef', e.target.value.slice(0, BOOK_MAX_LENGTHS.internalPrintRef))
              }
              placeholder="e.g. Parish Print Run 2026-01 / Archive Shelf B"
              className={`w-full max-w-md px-3 py-2 text-xs font-mono border bg-white focus:outline-none ${
                printRefHasGpk
                  ? 'border-[#b91c1c] text-[#991b1b] focus:border-[#b91c1c]'
                  : 'border-[#d6d0c4] focus:border-[#4d0a15]'
              }`}
            />
            {printRefHasGpk ? (
              <p className="text-[11px] text-[#b91c1c] mt-1.5 font-medium">
                Government Printer Kenya (&ldquo;GPK&rdquo;) imprint codes are not permitted. Please
                enter an internal church filing or print-run reference instead.
              </p>
            ) : (
              <p className="text-[11px] text-[#78716c] mt-1.5 leading-relaxed max-w-2xl">
                Displayed discreetly alongside the required notice on internal church administrative
                documents, summary reports, and church-only record footers. Never represents
                government approval or official printing credentials.
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-[#efebe4] grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-start gap-2.5 p-3 border border-[#e5e0d8] bg-[#faf8f4] cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={form.showIndexInBook}
                onChange={(e) => update('showIndexInBook', e.target.checked)}
                className="accent-[#4d0a15] mt-0.5"
              />
              <span>
                <strong className="block text-[#1c1917]">
                  Include 2-page Marriage Index in full book
                </strong>
                <span className="text-[11px] text-[#78716c]">
                  {form.showIndexInBook
                    ? 'Full PDF exports 154 pages (Cover, ID, 2-page Index, 150 record copies).'
                    : 'Full PDF exports 152 pages (Cover, ID, 150 record copies).'}
                </span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 p-3 border border-[#e5e0d8] bg-[#faf8f4] cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={form.showPageNumbers}
                onChange={(e) => update('showPageNumbers', e.target.checked)}
                className="accent-[#4d0a15] mt-0.5"
              />
              <span>
                <strong className="block text-[#1c1917]">Show page numbers in footer</strong>
                <span className="text-[11px] text-[#78716c]">
                  Displays &ldquo;Page X of Y&rdquo; at the bottom right of printed and PDF pages.
                </span>
              </span>
            </label>
          </div>
        </div>
      </section>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          type="button"
          disabled={isSaving || printRefHasGpk}
          onClick={() => onSaveBook(form)}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#4d0a15] text-white hover:bg-[#66101e] transition-colors disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {isSaving ? 'Saving Profile...' : 'Save Church Profile'}
        </button>
      </div>
    </div>
  );
};
