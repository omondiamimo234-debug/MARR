import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CornerUpLeft,
  Eye,
  Inbox,
  RefreshCw,
} from 'lucide-react';
import {
  type ApplicationStatus,
  type MarriageApplication,
  type MarriageRecord,
} from '../types/marriage';

interface ApplicationsQueueViewProps {
  applications: MarriageApplication[];
  records: MarriageRecord[];
  isLoading: boolean;
  isSaving: boolean;
  onRefresh: () => void;
  onUpdateStatus: (
    app: MarriageApplication,
    status: ApplicationStatus,
    adminNotes: string,
  ) => Promise<void>;
  onApproveAndAssignSlot: (
    app: MarriageApplication,
    slotNumber: number,
    adminNotes: string,
  ) => Promise<void>;
}

const FILTER_LABELS: { id: 'all' | ApplicationStatus; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'submitted', label: 'New' },
  { id: 'under_review', label: 'In Review' },
  { id: 'approved', label: 'Approved' },
  { id: 'returned', label: 'Returned' },
];

export const ApplicationsQueueView: React.FC<ApplicationsQueueViewProps> = ({
  applications,
  records,
  isLoading,
  isSaving,
  onRefresh,
  onUpdateStatus,
  onApproveAndAssignSlot,
}) => {
  const [filter, setFilter] = useState<'all' | ApplicationStatus>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [slotById, setSlotById] = useState<Record<string, number>>({});

  const nextEmptySlot = useMemo(() => {
    const empty = records.find((r) => r.status === 'empty');
    return empty ? empty.slotNumber : 1;
  }, [records]);

  const filtered = useMemo(
    () =>
      filter === 'all'
        ? applications
        : applications.filter((a) => a.status === filter),
    [applications, filter],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-doc-serif text-3xl font-bold text-[#1c1917]">
            Client Applications Queue
          </h1>
          <p className="text-sm text-[#57534e] mt-1">
            Review marriage applications submitted through the Applicant Portal and approve them
            into the 50-record church marriage book.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#d6d0c4] bg-white text-[#1c1917] hover:bg-[#faf8f4] self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex flex-wrap p-1 bg-[#eae5dc] border border-[#e5e0d8]">
        {FILTER_LABELS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium transition-colors ${
              filter === tab.id
                ? 'bg-white text-[#1c1917] shadow-xs'
                : 'text-[#57534e] hover:text-[#1c1917]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="bg-white border border-[#e5e0d8] p-10 text-center text-sm text-[#57534e]">
          Loading submitted applications...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#e5e0d8] p-12 text-center space-y-2">
          <Inbox className="w-7 h-7 text-[#a8a29e] mx-auto" />
          <div className="text-sm font-medium text-[#1c1917]">No applications in this view</div>
          <p className="text-xs text-[#78716c]">
            New applications submitted by clients will appear here for your review.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => {
            const isOpen = expandedId === app.id;
            const noteVal = notesById[app.id] ?? app.adminNotes;
            const slotVal = slotById[app.id] ?? (app.assignedSlot || nextEmptySlot);

            return (
              <div
                key={app.id}
                className="bg-white border border-[#e5e0d8] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : app.id)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#faf8f4]"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="font-doc-serif text-lg font-bold text-[#1c1917]">
                        {app.groomFullName} &amp; {app.brideFullName}
                      </span>
                      <span
                        className={`text-[11px] font-semibold uppercase ${
                          app.status === 'approved'
                            ? 'text-emerald-800'
                            : app.status === 'returned'
                              ? 'text-[#991b1b]'
                              : app.status === 'under_review'
                                ? 'text-amber-800'
                                : 'text-sky-800'
                        }`}
                      >
                        · {app.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="text-xs text-[#57534e] mt-0.5 truncate">
                      Applicant ID: <span className="font-mono">{app.applicantIdNumber || '—'}</span> ·{' '}
                      {app.applicantEmail} · Date: {app.preferredDate || '—'}
                      {app.assignedSlot > 0 ? ` · Slot ${String(app.assignedSlot).padStart(2, '0')}` : ''}
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#78716c] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#78716c] shrink-0" />
                  )}
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-2 border-t border-[#efebe4] space-y-5 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-3.5 bg-[#faf8f4] border border-[#e5e0d8] space-y-1">
                        <div className="font-semibold text-[#1c1917] mb-1.5">Bridegroom</div>
                        <div>Name: {app.groomFullName}</div>
                        <div>Age / Status: {app.groomAge || '—'} · {app.groomMaritalStatus || '—'}</div>
                        <div>Occupation: {app.groomOccupation || '—'}</div>
                        <div>Residence: {app.groomResidence || '—'}</div>
                        <div>Parents: {app.groomFatherName || '—'} / {app.groomMotherName || '—'}</div>
                      </div>
                      <div className="p-3.5 bg-[#faf8f4] border border-[#e5e0d8] space-y-1">
                        <div className="font-semibold text-[#1c1917] mb-1.5">Bride</div>
                        <div>Name: {app.brideFullName}</div>
                        <div>Age / Status: {app.brideAge || '—'} · {app.brideMaritalStatus || '—'}</div>
                        <div>Occupation: {app.brideOccupation || '—'}</div>
                        <div>Residence: {app.brideResidence || '—'}</div>
                        <div>Parents: {app.brideFatherName || '—'} / {app.brideMotherName || '—'}</div>
                      </div>
                    </div>

                    <div className="text-[#44403c] space-y-1">
                      <div>
                        <strong>Witnesses:</strong> {app.witness1Name} ({app.witness1Particulars || '—'}) &amp;{' '}
                        {app.witness2Name} ({app.witness2Particulars || '—'})
                      </div>
                      {app.applicantNotes && (
                        <div>
                          <strong>Applicant Notes:</strong> {app.applicantNotes}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#efebe4] space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-[#44403c] mb-1">
                          Officer Review Note (visible to applicant)
                        </label>
                        <textarea
                          rows={2}
                          value={noteVal}
                          onChange={(e) =>
                            setNotesById((prev) => ({ ...prev, [app.id]: e.target.value }))
                          }
                          placeholder="Add approval instructions or requested corrections..."
                          className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <div className="flex items-center gap-2">
                          <label className="text-xs text-[#57534e]">Assign Slot:</label>
                          <select
                            value={slotVal}
                            onChange={(e) =>
                              setSlotById((prev) => ({
                                ...prev,
                                [app.id]: Number(e.target.value),
                              }))
                            }
                            className="px-2 py-1.5 text-xs font-mono border border-[#d6d0c4] bg-white"
                          >
                            {records.map((r) => (
                              <option key={r.slotNumber} value={r.slotNumber}>
                                Slot {String(r.slotNumber).padStart(2, '0')} ({r.status})
                              </option>
                            ))}
                          </select>
                        </div>

                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => onApproveAndAssignSlot(app, slotVal, noteVal)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#4d0a15] text-white hover:bg-[#66101e] disabled:opacity-60"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Approve &amp; Add to Book
                        </button>

                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => onUpdateStatus(app, 'under_review', noteVal)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#d6d0c4] bg-white text-[#1c1917] hover:bg-[#faf8f4]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Mark In Review
                        </button>

                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => onUpdateStatus(app, 'returned', noteVal)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#fecaca] bg-[#fef2f2] text-[#991b1b] hover:bg-red-100"
                        >
                          <CornerUpLeft className="w-3.5 h-3.5" />
                          Return for Revision
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
