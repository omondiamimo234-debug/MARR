import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  LogOut,
  Send,
} from 'lucide-react';
import {
  BRIDE_MARITAL_STATUSES,
  GROOM_MARITAL_STATUSES,
  KENYA_COUNTIES,
  type MarriageApplication,
  type UserProfile,
} from '../types/marriage';
import { createEmptyApplicationInput } from '../services/applicationStore';

interface ClientPortalViewProps {
  profile: UserProfile;
  applications: MarriageApplication[];
  isLoading: boolean;
  isSubmitting: boolean;
  notice: { type: 'info' | 'success' | 'error'; message: string } | null;
  onDismissNotice: () => void;
  onSubmitApplication: (
    data: Omit<MarriageApplication, 'id' | 'createdAtMs' | 'updatedAtMs'>,
    existingId?: string,
  ) => Promise<void>;
  onSignOut: () => void;
}

const STATUS_META = {
  submitted: { label: 'Submitted', cls: 'text-sky-800 bg-sky-50 border-sky-200' },
  under_review: { label: 'Under Review', cls: 'text-amber-900 bg-amber-50 border-amber-200' },
  approved: { label: 'Approved & Recorded', cls: 'text-emerald-900 bg-emerald-50 border-emerald-200' },
  returned: { label: 'Returned for Revision', cls: 'text-[#991b1b] bg-[#fef2f2] border-[#fecaca]' },
};

export const ClientPortalView: React.FC<ClientPortalViewProps> = ({
  profile,
  applications,
  isLoading,
  isSubmitting,
  notice,
  onDismissNotice,
  onSubmitApplication,
  onSignOut,
}) => {
  const [tab, setTab] = useState<'status' | 'apply'>(
    applications.length > 0 ? 'status' : 'apply',
  );
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState(() => createEmptyApplicationInput(profile));
  const [formError, setFormError] = useState('');

  const update = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleEditReturned = (app: MarriageApplication) => {
    setEditingId(app.id);
    setForm({
      applicantUid: app.applicantUid,
      applicantEmail: app.applicantEmail,
      applicantIdNumber: app.applicantIdNumber,
      applicantPhone: app.applicantPhone,
      status: 'submitted',
      preferredDate: app.preferredDate,
      placeOfMarriage: app.placeOfMarriage,
      subCounty: app.subCounty,
      county: app.county,
      groomFullName: app.groomFullName,
      groomAge: app.groomAge,
      groomMaritalStatus: app.groomMaritalStatus,
      groomResidence: app.groomResidence,
      groomCounty: app.groomCounty,
      groomSubCounty: app.groomSubCounty,
      groomOccupation: app.groomOccupation,
      groomFatherName: app.groomFatherName,
      groomFatherOccupation: app.groomFatherOccupation,
      groomFatherResidence: app.groomFatherResidence,
      groomMotherName: app.groomMotherName,
      groomMotherOccupation: app.groomMotherOccupation,
      groomMotherResidence: app.groomMotherResidence,
      brideFullName: app.brideFullName,
      brideAge: app.brideAge,
      brideMaritalStatus: app.brideMaritalStatus,
      brideResidence: app.brideResidence,
      brideCounty: app.brideCounty,
      brideSubCounty: app.brideSubCounty,
      brideOccupation: app.brideOccupation,
      brideFatherName: app.brideFatherName,
      brideFatherOccupation: app.brideFatherOccupation,
      brideFatherResidence: app.brideFatherResidence,
      brideMotherName: app.brideMotherName,
      brideMotherOccupation: app.brideMotherOccupation,
      brideMotherResidence: app.brideMotherResidence,
      witness1Name: app.witness1Name,
      witness1Particulars: app.witness1Particulars,
      witness2Name: app.witness2Name,
      witness2Particulars: app.witness2Particulars,
      applicantNotes: app.applicantNotes,
      assignedSlot: app.assignedSlot,
      assignedSerial: app.assignedSerial,
      adminNotes: app.adminNotes,
      reviewedBy: app.reviewedBy,
    });
    setFormError('');
    setTab('apply');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartNew = () => {
    setEditingId(undefined);
    setForm(createEmptyApplicationInput(profile));
    setFormError('');
    setTab('apply');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!form.groomFullName.trim() || !form.brideFullName.trim()) {
      setFormError('Please enter both the bridegroom and bride full legal names.');
      return;
    }
    if (!form.preferredDate.trim() || !form.county.trim()) {
      setFormError('Please provide the preferred marriage date and county.');
      return;
    }
    if (!form.witness1Name.trim() || !form.witness2Name.trim()) {
      setFormError('Please enter both witness full names.');
      return;
    }

    await onSubmitApplication(form, editingId);
    setEditingId(undefined);
    setForm(createEmptyApplicationInput(profile));
    setTab('status');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#f7f5f0] text-[#1c1917]">
      {/* Simple Clean Applicant Header */}
      <header className="bg-white border-b border-[#e5e0d8]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-5 h-5 text-[#4d0a15] shrink-0" />
            <span className="font-doc-serif text-lg sm:text-xl font-bold text-[#1c1917] truncate">
              Amishnetke Marriage Application
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:block text-right">
              <div className="text-xs font-semibold text-[#1c1917]">
                {profile.fullName || profile.email}
              </div>
              <div className="text-[11px] font-mono text-[#78716c]">
                ID: {profile.nationalId || '—'}
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#d6d0c4] bg-white text-[#44403c] hover:bg-[#faf8f4]"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {notice && (
          <div
            className={`px-4 py-3 border text-xs flex items-center justify-between gap-3 ${
              notice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : notice.type === 'error'
                  ? 'bg-[#fef2f2] border-[#fecaca] text-[#991b1b]'
                  : 'bg-white border-[#d6d0c4] text-[#44403c]'
            }`}
          >
            <span>{notice.message}</span>
            <button
              type="button"
              onClick={onDismissNotice}
              className="text-xs font-semibold opacity-70 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 bg-[#eae5dc] border border-[#e5e0d8]">
            <button
              type="button"
              onClick={handleStartNew}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold transition-colors ${
                tab === 'apply'
                  ? 'bg-white text-[#4d0a15] shadow-xs'
                  : 'text-[#57534e] hover:text-[#1c1917]'
              }`}
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              {editingId ? 'Revise Application' : 'Apply for Marriage'}
            </button>
            <button
              type="button"
              onClick={() => setTab('status')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold transition-colors ${
                tab === 'status'
                  ? 'bg-white text-[#1c1917] shadow-xs'
                  : 'text-[#57534e] hover:text-[#1c1917]'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              My Applications ({applications.length})
            </button>
          </div>
        </div>

        {tab === 'status' ? (
          <div className="space-y-4">
            {isLoading ? (
              <div className="bg-white border border-[#e5e0d8] p-10 text-center text-sm text-[#57534e]">
                Loading your applications...
              </div>
            ) : applications.length === 0 ? (
              <div className="bg-white border border-[#e5e0d8] p-10 text-center space-y-3">
                <Clock className="w-7 h-7 text-[#a8a29e] mx-auto" />
                <h2 className="font-doc-serif text-xl font-bold text-[#1c1917]">
                  No applications submitted yet
                </h2>
                <p className="text-xs text-[#57534e] max-w-md mx-auto">
                  Submit your marriage particulars below. Once reviewed by the authorised church
                  marriage officer, your application status will update here.
                </p>
                <button
                  type="button"
                  onClick={handleStartNew}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#4d0a15] text-white hover:bg-[#66101e]"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  Start Application
                </button>
              </div>
            ) : (
              applications.map((app) => {
                const st = STATUS_META[app.status] ?? STATUS_META.submitted;
                return (
                  <div
                    key={app.id}
                    className="bg-white border border-[#e5e0d8] p-6 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#efebe4]">
                      <div>
                        <h3 className="font-doc-serif text-xl font-bold text-[#1c1917]">
                          {app.groomFullName} &amp; {app.brideFullName}
                        </h3>
                        <p className="text-xs text-[#57534e] mt-0.5">
                          Preferred Date: <strong className="font-mono">{app.preferredDate || '—'}</strong> ·{' '}
                          {[app.placeOfMarriage, app.county ? `${app.county} County` : '']
                            .filter(Boolean)
                            .join(', ') || 'Location pending'}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-1 text-[11px] font-semibold border self-start sm:self-center ${st.cls}`}
                      >
                        {st.label}
                      </span>
                    </div>

                    {app.status === 'approved' && (
                      <div className="p-4 bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950 space-y-1.5">
                        <div className="flex items-center gap-2 font-semibold">
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                          Approved and entered into the church marriage book
                        </div>
                        <div className="font-mono text-[11px] text-emerald-900">
                          Register Entry: Slot {String(app.assignedSlot).padStart(2, '0')}
                          {app.assignedSerial ? ` · ${app.assignedSerial}` : ''}
                        </div>
                        <p className="text-[11px] text-emerald-900/85">
                          Please contact or visit the church marriage office to complete manual
                          verification and statutory signing.
                        </p>
                      </div>
                    )}

                    {app.adminNotes && (
                      <div className="p-3 bg-[#faf8f4] border border-[#e5e0d8] text-xs text-[#44403c]">
                        <strong className="text-[#1c1917]">Officer Note:</strong> {app.adminNotes}
                      </div>
                    )}

                    {app.status === 'returned' && (
                      <button
                        type="button"
                        onClick={() => handleEditReturned(app)}
                        className="px-4 py-2 text-xs font-medium bg-[#4d0a15] text-white hover:bg-[#66101e]"
                      >
                        Edit &amp; Resubmit Application
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <h1 className="font-doc-serif text-3xl font-bold text-[#1c1917]">
                {editingId ? 'Revise Marriage Application' : 'Marriage Application Form'}
              </h1>
              <p className="text-xs text-[#57534e] mt-1">
                Complete all applicable details accurately for review by the authorised church
                marriage officer.
              </p>
            </div>

            {formError && (
              <div className="p-3 bg-[#fef2f2] border border-[#fecaca] text-xs text-[#991b1b] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            {/* Ceremony Details */}
            <section className="bg-white border border-[#e5e0d8] p-6 space-y-4">
              <h2 className="text-sm font-semibold text-[#1c1917] pb-2 border-b border-[#efebe4]">
                1. Marriage Particulars
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Preferred Date <span className="text-[#7f1728]">*</span>
                  </label>
                  <input
                    type="date"
                    value={form.preferredDate}
                    onChange={(e) => update('preferredDate', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Church / Place of Marriage
                  </label>
                  <input
                    type="text"
                    value={form.placeOfMarriage}
                    onChange={(e) => update('placeOfMarriage', e.target.value)}
                    placeholder="Church or sanctuary name"
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Sub-County
                  </label>
                  <input
                    type="text"
                    value={form.subCounty}
                    onChange={(e) => update('subCounty', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    County <span className="text-[#7f1728]">*</span>
                  </label>
                  <select
                    value={form.county}
                    onChange={(e) => update('county', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                    required
                  >
                    <option value="">Select county...</option>
                    {KENYA_COUNTIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Bridegroom */}
            <section className="bg-white border border-[#e5e0d8] p-6 space-y-4">
              <h2 className="text-sm font-semibold text-[#1c1917] pb-2 border-b border-[#efebe4]">
                2. Bridegroom Particulars &amp; Parents
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Full Legal Name <span className="text-[#7f1728]">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.groomFullName}
                    onChange={(e) => update('groomFullName', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#44403c] mb-1">Age</label>
                    <input
                      type="number"
                      min={18}
                      max={120}
                      value={form.groomAge}
                      onChange={(e) => update('groomAge', e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#44403c] mb-1">
                      Marital Status
                    </label>
                    <select
                      value={form.groomMaritalStatus}
                      onChange={(e) => update('groomMaritalStatus', e.target.value)}
                      className="w-full px-2 py-2 text-xs border border-[#d6d0c4] bg-white"
                    >
                      <option value="">Select...</option>
                      {GROOM_MARITAL_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">Occupation</label>
                  <input
                    type="text"
                    value={form.groomOccupation}
                    onChange={(e) => update('groomOccupation', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">Residence</label>
                  <input
                    type="text"
                    value={form.groomResidence}
                    onChange={(e) => update('groomResidence', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#44403c] mb-1">County</label>
                    <input
                      type="text"
                      value={form.groomCounty}
                      onChange={(e) => update('groomCounty', e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#44403c] mb-1">
                      Sub-County
                    </label>
                    <input
                      type="text"
                      value={form.groomSubCounty}
                      onChange={(e) => update('groomSubCounty', e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Father&apos;s Name
                  </label>
                  <input
                    type="text"
                    value={form.groomFatherName}
                    onChange={(e) => update('groomFatherName', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Father&apos;s Occupation
                  </label>
                  <input
                    type="text"
                    value={form.groomFatherOccupation}
                    onChange={(e) => update('groomFatherOccupation', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Father&apos;s Residence
                  </label>
                  <input
                    type="text"
                    value={form.groomFatherResidence}
                    onChange={(e) => update('groomFatherResidence', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Mother&apos;s Name
                  </label>
                  <input
                    type="text"
                    value={form.groomMotherName}
                    onChange={(e) => update('groomMotherName', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Mother&apos;s Occupation
                  </label>
                  <input
                    type="text"
                    value={form.groomMotherOccupation}
                    onChange={(e) => update('groomMotherOccupation', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Mother&apos;s Residence
                  </label>
                  <input
                    type="text"
                    value={form.groomMotherResidence}
                    onChange={(e) => update('groomMotherResidence', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
              </div>
            </section>

            {/* Bride */}
            <section className="bg-white border border-[#e5e0d8] p-6 space-y-4">
              <h2 className="text-sm font-semibold text-[#1c1917] pb-2 border-b border-[#efebe4]">
                3. Bride Particulars &amp; Parents
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Full Legal Name <span className="text-[#7f1728]">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.brideFullName}
                    onChange={(e) => update('brideFullName', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#44403c] mb-1">Age</label>
                    <input
                      type="number"
                      min={18}
                      max={120}
                      value={form.brideAge}
                      onChange={(e) => update('brideAge', e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#44403c] mb-1">
                      Marital Status
                    </label>
                    <select
                      value={form.brideMaritalStatus}
                      onChange={(e) => update('brideMaritalStatus', e.target.value)}
                      className="w-full px-2 py-2 text-xs border border-[#d6d0c4] bg-white"
                    >
                      <option value="">Select...</option>
                      {BRIDE_MARITAL_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">Occupation</label>
                  <input
                    type="text"
                    value={form.brideOccupation}
                    onChange={(e) => update('brideOccupation', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">Residence</label>
                  <input
                    type="text"
                    value={form.brideResidence}
                    onChange={(e) => update('brideResidence', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#44403c] mb-1">County</label>
                    <input
                      type="text"
                      value={form.brideCounty}
                      onChange={(e) => update('brideCounty', e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#44403c] mb-1">
                      Sub-County
                    </label>
                    <input
                      type="text"
                      value={form.brideSubCounty}
                      onChange={(e) => update('brideSubCounty', e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Father&apos;s Name
                  </label>
                  <input
                    type="text"
                    value={form.brideFatherName}
                    onChange={(e) => update('brideFatherName', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Father&apos;s Occupation
                  </label>
                  <input
                    type="text"
                    value={form.brideFatherOccupation}
                    onChange={(e) => update('brideFatherOccupation', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Father&apos;s Residence
                  </label>
                  <input
                    type="text"
                    value={form.brideFatherResidence}
                    onChange={(e) => update('brideFatherResidence', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Mother&apos;s Name
                  </label>
                  <input
                    type="text"
                    value={form.brideMotherName}
                    onChange={(e) => update('brideMotherName', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Mother&apos;s Occupation
                  </label>
                  <input
                    type="text"
                    value={form.brideMotherOccupation}
                    onChange={(e) => update('brideMotherOccupation', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Mother&apos;s Residence
                  </label>
                  <input
                    type="text"
                    value={form.brideMotherResidence}
                    onChange={(e) => update('brideMotherResidence', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
              </div>
            </section>

            {/* Witnesses & Notes */}
            <section className="bg-white border border-[#e5e0d8] p-6 space-y-4">
              <h2 className="text-sm font-semibold text-[#1c1917] pb-2 border-b border-[#efebe4]">
                4. Witnesses &amp; Notes
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Witness 1 Full Name <span className="text-[#7f1728]">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.witness1Name}
                    onChange={(e) => update('witness1Name', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Witness 1 Particulars
                  </label>
                  <input
                    type="text"
                    value={form.witness1Particulars}
                    onChange={(e) => update('witness1Particulars', e.target.value)}
                    placeholder="Phone / relationship / residence"
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Witness 2 Full Name <span className="text-[#7f1728]">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.witness2Name}
                    onChange={(e) => update('witness2Name', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Witness 2 Particulars
                  </label>
                  <input
                    type="text"
                    value={form.witness2Particulars}
                    onChange={(e) => update('witness2Particulars', e.target.value)}
                    placeholder="Phone / relationship / residence"
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Additional Notes for the Marriage Officer
                  </label>
                  <textarea
                    rows={3}
                    value={form.applicantNotes}
                    onChange={(e) => update('applicantNotes', e.target.value)}
                    placeholder="Any scheduling requests or relevant notes..."
                    className="w-full px-3 py-2 text-xs border border-[#d6d0c4] bg-white"
                  />
                </div>
              </div>
            </section>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium bg-[#4d0a15] text-white hover:bg-[#66101e] transition-colors disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {isSubmitting ? 'Submitting...' : editingId ? 'Resubmit Application' : 'Submit Application'}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
};
