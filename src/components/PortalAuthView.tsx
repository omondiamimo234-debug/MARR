import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  LogIn,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { ADMIN_EMAILS } from '../types/marriage';

interface PortalAuthViewProps {
  onClientSignIn: (email: string, password: string) => Promise<void>;
  onClientSignUp: (payload: {
    fullName: string;
    nationalId: string;
    phone: string;
    email: string;
    password: string;
  }) => Promise<void>;
  onAdminGoogleSignIn: () => Promise<void>;
  authBusy: boolean;
  authError: string;
  onClearError: () => void;
}

export const PortalAuthView: React.FC<PortalAuthViewProps> = ({
  onClientSignIn,
  onClientSignUp,
  onAdminGoogleSignIn,
  authBusy,
  authError,
  onClearError,
}) => {
  const [roleTab, setRoleTab] = useState<'client' | 'officer'>('client');
  const [clientMode, setClientMode] = useState<'signin' | 'signup'>('signin');

  const [fullName, setFullName] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState('');

  const displayError = localError || authError;

  const switchRole = (next: 'client' | 'officer') => {
    setRoleTab(next);
    setLocalError('');
    onClearError();
  };

  const switchClientMode = (next: 'signin' | 'signup') => {
    setClientMode(next);
    setLocalError('');
    onClearError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    onClearError();

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }

    if (clientMode === 'signin') {
      await onClientSignIn(cleanEmail, password);
      return;
    }

    const cleanId = nationalId.trim();
    if (!fullName.trim()) {
      setLocalError('Please enter your full legal name.');
      return;
    }
    if (!/^[a-zA-Z0-9\-\s]{5,20}$/.test(cleanId)) {
      setLocalError('Please enter a valid National ID or Passport number (5–20 characters).');
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }

    await onClientSignUp({
      fullName: fullName.trim(),
      nationalId: cleanId,
      phone: phone.trim(),
      email: cleanEmail,
      password,
    });
  };

  return (
    <div className="min-h-screen bg-[#f7f5f0] text-[#1c1917] flex flex-col lg:flex-row">
      {/* Left Institutional Panel — Church-Branded (NOT eCitizen / Government) */}
      <aside className="lg:w-[44%] bg-[#4c0712] text-[#f6e2a2] px-8 py-12 lg:p-14 flex flex-col justify-between">
        <div>
          <div className="inline-flex items-center gap-2.5 text-[#f6e2a2]">
            <BookOpen className="w-6 h-6 text-[#dfb953]" />
            <span className="font-doc-serif text-xl font-bold tracking-wide">
              Amishnetke Marriage Portal
            </span>
          </div>

          <h1 className="font-doc-serif text-3xl sm:text-4xl lg:text-[42px] font-bold leading-tight mt-10 text-white">
            Christian Marriage Application &amp; Church Register
          </h1>

          <p className="text-sm text-[#e8d9c5] leading-relaxed mt-5 max-w-md">
            Applicants may create an account to submit marriage particulars and track approval
            status with the church marriage office. Authorised marriage officers manage records
            and register reviews separately.
          </p>
        </div>

        <div className="mt-10 pt-6 border-t border-[#d4af37]/30 text-xs text-[#d8c4a6] space-y-1.5">
          <p className="font-medium text-[#f6e2a2]">Private Church Administrative Portal</p>
          <p className="leading-relaxed">
            This is a church application portal and is not the official Government of Kenya
            eCitizen service or Registrar of Marriages portal.
          </p>
        </div>
      </aside>

      {/* Right Authentication Form Panel */}
      <main className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-[460px] bg-white border border-[#e5e0d8] p-6 sm:p-8">
          {/* Role Selector */}
          <div className="grid grid-cols-2 p-1 bg-[#f3f0e9] mb-6">
            <button
              type="button"
              onClick={() => switchRole('client')}
              className={`py-2 text-xs font-semibold transition-colors ${
                roleTab === 'client'
                  ? 'bg-white text-[#1c1917] shadow-xs'
                  : 'text-[#57534e] hover:text-[#1c1917]'
              }`}
            >
              Applicant Portal
            </button>
            <button
              type="button"
              onClick={() => switchRole('officer')}
              className={`py-2 text-xs font-semibold transition-colors ${
                roleTab === 'officer'
                  ? 'bg-white text-[#4d0a15] shadow-xs'
                  : 'text-[#57534e] hover:text-[#1c1917]'
              }`}
            >
              Authorised Officer
            </button>
          </div>

          {displayError && (
            <div className="mb-5 p-3 bg-[#fef2f2] border border-[#fecaca] text-xs text-[#991b1b] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{displayError}</span>
            </div>
          )}

          {roleTab === 'client' ? (
            <div>
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="font-doc-serif text-2xl font-bold text-[#1c1917]">
                    {clientMode === 'signin' ? 'Applicant Sign In' : 'Create Applicant Account'}
                  </h2>
                  <p className="text-xs text-[#57534e] mt-0.5">
                    {clientMode === 'signin'
                      ? 'Sign in with your Gmail/email and password to apply or track status.'
                      : 'Register using your National ID number, email address, and password.'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {clientMode === 'signup' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-[#44403c] mb-1">
                        Full Legal Name <span className="text-[#7f1728]">*</span>
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="As shown on your National ID"
                        className="w-full px-3 py-2 text-sm border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#44403c] mb-1">
                          National ID Number <span className="text-[#7f1728]">*</span>
                        </label>
                        <input
                          type="text"
                          value={nationalId}
                          onChange={(e) => setNationalId(e.target.value)}
                          placeholder="e.g. 12345678"
                          className="w-full px-3 py-2 text-sm font-mono border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#44403c] mb-1">
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+254 7XX XXX XXX"
                          className="w-full px-3 py-2 text-sm border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Gmail / Email Address <span className="text-[#7f1728]">*</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="w-full px-3 py-2 text-sm border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#44403c] mb-1">
                    Password <span className="text-[#7f1728]">*</span>
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3 py-2 text-sm border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
                    required
                  />
                </div>

                {clientMode === 'signup' && (
                  <div>
                    <label className="block text-xs font-medium text-[#44403c] mb-1">
                      Confirm Password <span className="text-[#7f1728]">*</span>
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full px-3 py-2 text-sm border border-[#d6d0c4] bg-white focus:outline-none focus:border-[#4d0a15]"
                      required
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium bg-[#4d0a15] text-white hover:bg-[#66101e] transition-colors disabled:opacity-60"
                >
                  {clientMode === 'signin' ? (
                    <>
                      <LogIn className="w-4 h-4" />
                      {authBusy ? 'Signing in...' : 'Sign In to Apply'}
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      {authBusy ? 'Creating account...' : 'Create Account'}
                    </>
                  )}
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-[#efebe4] text-center text-xs text-[#57534e]">
                {clientMode === 'signin' ? (
                  <>
                    New applicant?{' '}
                    <button
                      type="button"
                      onClick={() => switchClientMode('signup')}
                      className="font-semibold text-[#4d0a15] hover:underline"
                    >
                      Register with ID Number &amp; Email
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchClientMode('signin')}
                      className="font-semibold text-[#4d0a15] hover:underline"
                    >
                      Sign in instead
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4d0a15] mb-2">
                  <ShieldCheck className="w-4 h-4" />
                  Restricted Officer Access
                </div>
                <h2 className="font-doc-serif text-2xl font-bold text-[#1c1917]">
                  Authorised Marriage Officer Login
                </h2>
                <p className="text-xs text-[#57534e] mt-1 leading-relaxed">
                  Sign in with Google to review client applications, approve entries into the
                  50-record marriage book, and manage church settings.
                </p>
              </div>

              <div className="p-3.5 bg-[#faf8f4] border border-[#e5e0d8] text-xs text-[#44403c] space-y-1">
                <div className="font-semibold text-[#1c1917]">Authorised Google Account:</div>
                <div className="font-mono text-[11px] break-all">{ADMIN_EMAILS[0]}</div>
                <div className="text-[11px] text-[#78716c] pt-1">
                  Other accounts signing in will be directed to the Applicant Portal.
                </div>
              </div>

              <button
                type="button"
                disabled={authBusy}
                onClick={onAdminGoogleSignIn}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium bg-[#4d0a15] text-white hover:bg-[#66101e] transition-colors disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                {authBusy ? 'Signing in...' : 'Continue with Google'}
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
