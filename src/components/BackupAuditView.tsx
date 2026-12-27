import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  History,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  type AuditEntry,
  type ChurchBook,
  type MarriageRecord,
} from '../types/marriage';
import {
  parseAndValidateBackup,
  type ValidatedBackupResult,
} from '../utils/backup';

interface BackupAuditViewProps {
  book: ChurchBook;
  records: MarriageRecord[];
  auditLog: AuditEntry[];
  ownerId: string;
  isSaving: boolean;
  onExportBackup: () => void;
  onRestoreBackup: (data: ValidatedBackupResult) => Promise<void>;
  onClearAuditLog: () => void;
}

export const BackupAuditView: React.FC<BackupAuditViewProps> = ({
  book,
  records,
  auditLog,
  ownerId,
  isSaving,
  onExportBackup,
  onRestoreBackup,
  onClearAuditLog,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [pendingRestore, setPendingRestore] = useState<ValidatedBackupResult | null>(null);
  const [restoreError, setRestoreError] = useState('');
  const [confirmClearLog, setConfirmClearLog] = useState(false);

  const startedCount = records.filter((r) => r.status !== 'empty').length;
  const completeCount = records.filter((r) => r.status === 'complete').length;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRestoreError('');
    setPendingRestore(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5_000_000) {
      setRestoreError('Backup file exceeds 5 MB limit.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = parseAndValidateBackup(content, ownerId);
      if (result.ok === false) {
        setRestoreError(result.error);
      } else {
        setPendingRestore(result.data);
      }
    };
    reader.onerror = () => {
      setRestoreError('Could not read the selected file.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore) return;
    await onRestoreBackup(pendingRestore);
    setPendingRestore(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-doc-serif text-3xl font-bold text-[#1c1917]">
          Backup, Restore &amp; Audit History
        </h1>
        <p className="text-sm text-[#57534e] mt-1">
          Export a complete JSON snapshot of your church profile and all 50 records, restore from a
          verified backup, or review recent administrative changes.
        </p>
      </div>

      {/* Backup & Restore Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Export Snapshot */}
        <section className="bg-white border border-[#e5e0d8] p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#1c1917] mb-1">
              Export JSON Backup
            </h2>
            <p className="text-xs text-[#57534e] leading-relaxed mb-4">
              Downloads a timestamped JSON archive containing your church profile, export settings,
              all 50 marriage slots, and the audit history log. Keep backups in secure church
              storage.
            </p>
            <div className="bg-[#faf8f4] border border-[#e5e0d8] p-3.5 text-xs space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="text-[#57534e]">Church Book</span>
                <span className="font-medium text-[#1c1917] truncate">
                  {book.churchName || 'Untitled Church Book'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#57534e]">Active / Complete Records</span>
                <span className="font-mono tabular-nums text-[#1c1917]">
                  {startedCount} active · {completeCount} complete
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#57534e]">Audit Log Entries</span>
                <span className="font-mono tabular-nums text-[#1c1917]">{auditLog.length}</span>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#4d0a15] text-white hover:bg-[#66101e] transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download Backup (.json)
            </button>
          </div>
        </section>

        {/* Restore Snapshot */}
        <section className="bg-white border border-[#e5e0d8] p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#1c1917] mb-1">
              Restore from Backup
            </h2>
            <p className="text-xs text-[#57534e] leading-relaxed mb-4">
              Select a previously exported JSON backup file. The file is validated against book
              limits and shown for confirmation before replacing your current records.
            </p>

            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#d6d0c4] bg-white text-[#1c1917] hover:bg-[#faf8f4] transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              Choose Backup File (.json)
            </button>

            {restoreError && (
              <div className="mt-4 p-3 bg-[#fef2f2] border border-[#fecaca] text-xs text-[#991b1b] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{restoreError}</span>
              </div>
            )}

            {pendingRestore && (
              <div className="mt-4 p-4 bg-amber-50/70 border border-amber-300 space-y-3 text-xs">
                <div className="flex items-start gap-2 text-amber-950 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>Backup verified — ready to restore</span>
                </div>
                <div className="space-y-1 text-[#44403c]">
                  <div>
                    <strong>Church:</strong> {pendingRestore.book.churchName || 'Not specified'}
                  </div>
                  <div>
                    <strong>Exported:</strong> {pendingRestore.exportedAt}
                  </div>
                  <div>
                    <strong>Contents:</strong> {pendingRestore.populatedCount} active entries (
                    {pendingRestore.completeCount} complete), {pendingRestore.auditLog.length} audit
                    events
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleConfirmRestore}
                    className="px-3.5 py-2 text-xs font-medium bg-[#4d0a15] text-white hover:bg-[#66101e] disabled:opacity-60"
                  >
                    {isSaving ? 'Restoring...' : 'Confirm & Replace Current Book'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingRestore(null)}
                    className="px-3.5 py-2 text-xs font-medium border border-[#d6d0c4] bg-white text-[#44403c]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Audit History Log */}
      <section className="bg-white border border-[#e5e0d8] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#e5e0d8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#4d0a15]" />
            <h2 className="text-sm font-semibold text-[#1c1917]">
              Audit History ({auditLog.length} of 100 retained)
            </h2>
          </div>

          {auditLog.length > 0 && (
            !confirmClearLog ? (
              <button
                type="button"
                onClick={() => setConfirmClearLog(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#d6d0c4] text-[#7f1728] hover:bg-[#fef2f2] self-start sm:self-auto"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Log
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAuditLog();
                    setConfirmClearLog(false);
                  }}
                  className="px-3 py-1.5 text-xs font-medium bg-[#7f1728] text-white"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearLog(false)}
                  className="px-3 py-1.5 text-xs font-medium border border-[#d6d0c4] bg-white"
                >
                  Cancel
                </button>
              </div>
            )
          )}
        </div>

        {auditLog.length === 0 ? (
          <div className="py-10 px-6 text-center text-xs text-[#78716c]">
            No administrative actions logged yet. Record saves, serial updates, settings changes,
            and backups will appear here automatically.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[#faf8f4] border-b border-[#e5e0d8] text-left text-[#57534e]">
                  <th className="py-2.5 px-4 font-medium whitespace-nowrap">Timestamp</th>
                  <th className="py-2.5 px-4 font-medium whitespace-nowrap">Action</th>
                  <th className="py-2.5 px-4 font-medium">Details</th>
                  <th className="py-2.5 px-4 font-medium whitespace-nowrap">Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efebe4]">
                {auditLog.map((entry) => {
                  const formatted = new Date(entry.timestamp);
                  const dateLabel = Number.isNaN(formatted.getTime())
                    ? entry.timestamp
                    : formatted.toLocaleString('en-GB', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      });
                  return (
                    <tr key={entry.id} className="hover:bg-[#faf8f4]">
                      <td className="py-2.5 px-4 font-mono tabular-nums text-[11px] text-[#57534e] whitespace-nowrap">
                        {dateLabel}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-[#1c1917] whitespace-nowrap">
                        {entry.action}
                      </td>
                      <td className="py-2.5 px-4 text-[#44403c] break-words max-w-[460px]">
                        {entry.detail}
                      </td>
                      <td className="py-2.5 px-4 text-[#78716c] whitespace-nowrap">
                        {entry.actor}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
