'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Mail,
  Key,
  ShieldCheck,
  Check,
  RefreshCw,
  AlertTriangle,
  Lock,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Send,
  LogOut,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';

interface SessionUser {
  name: string;
  email: string;
  role: string;
}

export default function AdminLoginPage() {
  const router = useRouter();

  const [mode, setMode] = useState<'credentials' | 'otp'>('credentials');
  const [animState, setAnimState] = useState<'idle' | 'constellation' | 'bloom'>('idle');
  const [email, setEmail] = useState('Owner@vedantverse.in');
  const [digits, setDigits] = useState(['', '', '', '']);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(30);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [activeSessionUser, setActiveSessionUser] = useState<SessionUser | null>(null);
  const [isLockedOrBlocked, setIsLockedOrBlocked] = useState(false);

  const inputRefs = [
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
  ];

  // Check active session on mount
  useEffect(() => {
    checkActiveSession();
  }, []);

  const checkActiveSession = async () => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('reauth') === '1' || params.get('switch') === '1') {
        setActiveSessionUser(null);
        return;
      }

      const res = await fetch('/api/admin/session');
      const data = await res.json();
      if (data.authenticated && data.user) {
        setActiveSessionUser(data.user);
      } else {
        setActiveSessionUser(null);
      }
    } catch {
      setActiveSessionUser(null);
    }
  };

  // Auto-focus first input when entering OTP mode
  useEffect(() => {
    if (mode === 'otp' && animState === 'idle' && !isLockedOrBlocked && !activeSessionUser) {
      setTimeout(() => {
        inputRefs[0].current?.focus();
      }, 100);
    }
  }, [mode, animState, isLockedOrBlocked, activeSessionUser]);

  // Countdown timer for resend
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // STEP 1: Handle Email + Password submit -> initiates OTP
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !passwordInput) return;

    setLoading(true);
    setIsError(false);
    setErrorMsg('');

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: passwordInput, rememberMe }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setLoading(false);
        setIsError(true);
        if (res.status === 423 || res.status === 429) {
          setIsLockedOrBlocked(true);
        }
        setErrorMsg(data.error || 'Invalid credentials.');
        return;
      }

      // Credentials valid -> Dispatched OTP! Smoothly switch to Step 2
      setLoading(false);
      setMode('otp');
      setCountdown(30);
      setDigits(['', '', '', '']);
      showToast('Verification code dispatched.');
    } catch {
      setLoading(false);
      setIsError(true);
      setErrorMsg('Unable to connect to authentication service.');
    }
  };

  // Re-request OTP code
  const handleResendOtp = async () => {
    if (countdown > 0) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setLoading(false);
      if (res.ok && data.success) {
        setCountdown(30);
        showToast('Fresh verification code sent.');
      } else {
        if (res.status === 423 || res.status === 429) {
          setIsLockedOrBlocked(true);
        }
        setIsError(true);
        setErrorMsg(data.error || 'Failed to dispatch verification code.');
      }
    } catch {
      setLoading(false);
      setIsError(true);
      setErrorMsg('Network error requesting verification code.');
    }
  };

  // Handle digit input in OTP boxes
  const handleDigitChange = (index: number, val: string) => {
    const char = val.slice(-1);
    if (char && !/^\d$/.test(char)) return;

    const newDigits = [...digits];
    newDigits[index] = char;
    setDigits(newDigits);
    setIsError(false);
    setErrorMsg('');

    if (char && index < 3) {
      inputRefs[index + 1].current?.focus();
    }

    if (newDigits.every((d) => d !== '') && newDigits.join('').length === 4) {
      setTimeout(() => {
        executeVerifyOtp(newDigits.join(''));
      }, 50);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs[index - 1].current?.focus();
    }
    if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs[index - 1].current?.focus();
    }
    if (e.key === 'ArrowRight' && index < 3) {
      inputRefs[index + 1].current?.focus();
    }
    if (e.key === 'Enter') {
      handleSubmitOtp();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').trim();
    if (/^\d{4}$/.test(pasted)) {
      const arr = pasted.split('');
      setDigits(arr);
      setIsError(false);
      setErrorMsg('');
      inputRefs[3].current?.focus();
      setTimeout(() => {
        executeVerifyOtp(pasted);
      }, 50);
    }
  };

  const handleSubmitOtp = () => {
    const fullCode = digits.join('');
    if (fullCode.length < 4) {
      setIsError(true);
      setErrorMsg('Please enter the complete 4-digit code.');
      return;
    }
    executeVerifyOtp(fullCode);
  };

  const playSuccessAnimationAndLogin = async (user: any) => {
    setAnimState('constellation');

    setTimeout(() => {
      setAnimState('bloom');

      setTimeout(() => {
        try {
          localStorage.setItem('vedant_admin_user', user.name || 'Vedant Tiwari');
          localStorage.setItem('vedant_admin_role', user.role || 'Owner');
          localStorage.setItem('vedant_admin_email', user.email);
          localStorage.setItem('vv_internal', '1');
        } catch (e) {}

        router.push('/admin/dashboard');
      }, 700);
    }, 700);
  };

  const executeVerifyOtp = async (codeToVerify: string) => {
    setLoading(true);
    setIsError(false);
    setErrorMsg('');

    try {
      const res = await fetch('/api/admin/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: codeToVerify, rememberMe }),
      });

      const data = await res.json();
      setLoading(false);

      if (!res.ok || !data.success) {
        setIsError(true);
        if (res.status === 423 || res.status === 429) {
          setIsLockedOrBlocked(true);
        }
        setErrorMsg(data.error || 'Invalid or expired verification code.');
        setDigits(['', '', '', '']);
        setTimeout(() => inputRefs[0].current?.focus(), 50);
        return;
      }

      try {
        localStorage.setItem('vv_internal', '1');
      } catch (e) {}

      await playSuccessAnimationAndLogin(data.user);
    } catch {
      setLoading(false);
      setIsError(true);
      setErrorMsg('Network error verifying code. Please try again.');
    }
  };

  const handleSignOutAndReauth = async () => {
    setLoading(true);
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } catch (e) {
      console.error(e);
    }
    try {
      localStorage.removeItem('vedant_admin_user');
      localStorage.removeItem('vedant_admin_role');
    } catch (e) {}

    setActiveSessionUser(null);
    setDigits(['', '', '', '']);
    setPasswordInput('');
    setIsError(false);
    setErrorMsg('');
    setIsLockedOrBlocked(false);
    setLoading(false);
    setMode('credentials');
    showToast('Signed out. Please enter your credentials.');
  };

  return (
    <div className="vv-otp-page selection:bg-[#ED463B] selection:text-white">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-5 z-50 px-4 py-3 rounded-xl bg-[#191919] text-white text-xs flex items-center gap-3 shadow-2xl border border-white/10 animate-bounce">
          <Sparkles className="w-4 h-4 text-[#ED463B]" />
          <span className="font-medium">{toastMsg}</span>
        </div>
      )}

      {/* Brand Header */}
      <div className="w-full max-w-md text-center mb-6">
        <Link href="/" className="inline-flex items-center gap-3 group cursor-pointer mb-3">
          <div className="w-12 h-12 rounded-2xl bg-[#191919] flex items-center justify-center text-white font-black text-xl shadow-lg shadow-black/10 transition-transform duration-200 group-hover:scale-105">
            V
          </div>
          <div className="text-left">
            <div className="text-lg font-bold tracking-tight text-[#191919] dark:text-white">
              VedantVerse
            </div>
            <div className="text-[10px] font-mono tracking-wider uppercase text-[#737373] font-semibold">
              Command Centre
            </div>
          </div>
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-[#191919] dark:text-white">
          Sign in to administration
        </h1>
        <p className="text-xs text-[#737373] mt-1 max-w-sm mx-auto">
          Secure management console controlling live case studies, performance metrics, and client directories.
        </p>
      </div>

      {/* Main Card */}
      <div className="vv-otp-card">
        {/* SUCCESS VIEW */}
        {animState === 'bloom' ? (
          <div className="bloom-success-view">
            <div className="bloom-circle-badge">
              <Check size={44} color="#ffffff" strokeWidth={3.5} />
            </div>
            <h2 className="bloom-title">You're verified</h2>
            <p className="bloom-sub">
              <Sparkles size={14} /> Redirecting to CMS Command Centre...
            </p>
          </div>
        ) : isLockedOrBlocked ? (
          /* TEMPORARILY LOCKED SCREEN (NO OVERSHARING / NO ATTEMPTS DISPLAYED) */
          <div className="text-center py-6 space-y-3">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 mx-auto flex items-center justify-center">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-[#191919] dark:text-white">Access Temporarily Restricted</h2>
            <p className="text-xs text-stone-500 max-w-xs mx-auto leading-relaxed">
              Too many unsuccessful attempts. For your security, this account is temporarily locked. Please try again later.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsLockedOrBlocked(false);
                  setIsError(false);
                  setErrorMsg('');
                  setMode('credentials');
                }}
                className="text-xs text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 underline cursor-pointer"
              >
                Back to Sign In
              </button>
            </div>
          </div>
        ) : activeSessionUser ? (
          /* ACTIVE SESSION BANNER */
          <div className="text-left space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Active Session</span>
                </div>
              </div>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 mb-4 leading-relaxed">
                You are currently signed in as <b>{activeSessionUser.name}</b> (<code>{activeSessionUser.email}</code>).
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <a
                  href="/admin/dashboard"
                  className="flex-1 py-2 px-4 rounded-xl bg-[#191919] hover:bg-black text-white font-bold text-xs text-center shadow-sm flex items-center justify-center gap-1.5 transition-colors"
                >
                  Enter Command Centre <ExternalLink size={12} />
                </a>
                <button
                  type="button"
                  onClick={handleSignOutAndReauth}
                  disabled={loading}
                  className="py-2 px-3 rounded-xl bg-white dark:bg-stone-800 border border-emerald-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 font-semibold text-xs hover:bg-stone-100 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <LogOut size={12} /> Sign out
                </button>
              </div>
            </div>
          </div>
        ) : mode === 'credentials' ? (
          /* STEP 1: CREDENTIALS (EMAIL + PASSWORD + REMEMBER ME CHECKBOX) */
          <div className="text-left space-y-5">
            {isError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2.5 animate-fadeIn">
                <AlertCircle className="w-4 h-4 text-[#ED463B] shrink-0 mt-0.5" />
                <div className="leading-relaxed font-medium">{errorMsg}</div>
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              {/* Authorized Email */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#191919] dark:text-stone-200">
                  Authorized Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#A3A3A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setIsError(false);
                      setErrorMsg('');
                    }}
                    placeholder="Owner@vedantverse.in"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5E0D6] dark:border-stone-800 bg-[#FAF8F5] dark:bg-stone-900 text-sm text-[#191919] dark:text-white focus:outline-none focus:border-[#ED463B] focus:ring-2 focus:ring-[#ED463B]/20 transition-all font-medium"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#191919] dark:text-stone-200">
                  Password
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-[#A3A3A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      setIsError(false);
                      setErrorMsg('');
                    }}
                    placeholder="Enter password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#E5E0D6] dark:border-stone-800 bg-[#FAF8F5] dark:bg-stone-900 text-sm text-[#191919] dark:text-white focus:outline-none focus:border-[#ED463B] focus:ring-2 focus:ring-[#ED463B]/20 transition-all font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A3A3A3] hover:text-[#191919] dark:hover:text-white transition-colors p-1 cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* REMEMBER THIS DEVICE CHECKBOX (CLEAN: ONLY REMEMBER THIS DEVICE) */}
              <div className="flex items-center text-xs px-0.5 pt-1 text-stone-600 dark:text-stone-300">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#ED463B] cursor-pointer"
                  />
                  <span className="font-medium text-xs text-[#191919] dark:text-white">
                    Remember this device
                  </span>
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading || !passwordInput}
                className="w-full py-3 px-4 rounded-xl bg-[#ED463B] text-white font-semibold text-sm shadow-md shadow-[#ED463B]/20 hover:bg-[#D9382E] active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="inline-flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Validating...
                  </span>
                ) : (
                  <>
                    <span>Sign In to Command Centre</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        ) : (
          /* STEP 2: 4-DIGIT OTP CONFIRMATION SCREEN */
          <>
            <div className="vv-mail-badge">
              <Mail size={24} />
              <span className="unread-dot" />
            </div>

            <h2 className="vv-otp-title">Security Verification</h2>
            <p className="vv-otp-sub">
              Enter the 4-digit code sent to your registered contact channel.
            </p>

            <div className="constellation-container">
              <div className={`glass-otp-inputs ${animState === 'constellation' ? 'constellation-active' : ''}`}>
                {animState === 'constellation' && (
                  <svg className="constellation-svg-overlay" viewBox="0 0 164 164" fill="none">
                    <line x1="58" y1="58" x2="82" y2="82" className="constellation-x-line" />
                    <line x1="106" y1="58" x2="82" y2="82" className="constellation-x-line" />
                    <line x1="58" y1="106" x2="82" y2="82" className="constellation-x-line" />
                    <line x1="106" y1="106" x2="82" y2="82" className="constellation-x-line" />
                    <circle cx="82" cy="82" r="12" className="constellation-flare" />
                    <circle cx="82" cy="82" r="4.5" className="constellation-center-dot" />
                  </svg>
                )}

                {[0, 1, 2, 3].map((i) => (
                  <input
                    key={i}
                    ref={inputRefs[i]}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digits[i]}
                    onChange={(e) => handleDigitChange(i, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(i, e)}
                    onPaste={handlePaste}
                    className={`glass-otp-digit digit-${i} ${isError ? 'error' : ''} ${animState === 'constellation' ? 'verified-emerald' : ''}`}
                    readOnly={animState !== 'idle'}
                    autoFocus={i === 0}
                    aria-label={`Digit ${i + 1}`}
                  />
                ))}
              </div>
            </div>

            {isError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-center justify-center gap-2 mb-4 font-medium animate-fadeIn">
                <AlertTriangle className="w-4 h-4 text-[#ED463B] shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Remember this device checkbox */}
            <div className="flex items-center text-xs mb-4 px-1 text-stone-600 dark:text-stone-300">
              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#ED463B] cursor-pointer"
                />
                <span className="font-medium text-xs text-[#191919] dark:text-white">
                  Remember this device
                </span>
              </label>
            </div>

            {/* Verify Code Button */}
            <button
              className={`glass-verify-btn ${digits.join('').length === 4 ? 'active' : ''} ${animState === 'constellation' ? 'verified-button' : ''}`}
              disabled={digits.join('').length < 4 || loading || animState !== 'idle'}
              onClick={handleSubmitOtp}
            >
              {animState === 'constellation' ? (
                <>
                  <Check size={18} strokeWidth={3} /> Verified
                </>
              ) : loading ? (
                <>
                  <RefreshCw size={16} className="animate-spin" /> Verifying...
                </>
              ) : (
                'Verify code'
              )}
            </button>

            {/* Resend OTP */}
            <div className="flex items-center justify-center gap-2 text-xs text-stone-500 mt-4">
              <span>Didn’t get a code?</span>
              {countdown > 0 ? (
                <span className="font-mono text-stone-600 dark:text-stone-400 font-semibold flex items-center gap-1">
                  <RefreshCw size={11} className="animate-spin" />
                  Resend in 0:{countdown < 10 ? `0${countdown}` : countdown}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResendOtp}
                  className="font-bold text-[#ED463B] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Send size={11} /> Resend code
                </button>
              )}
            </div>

            {/* Back to password */}
            <div className="mt-4 pt-3 border-t border-stone-200 dark:border-stone-800 text-center">
              <button
                type="button"
                onClick={() => {
                  setMode('credentials');
                  setIsError(false);
                  setErrorMsg('');
                }}
                className="text-xs text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft size={13} /> Back to password sign-in
              </button>
            </div>
          </>
        )}
      </div>

      {/* Return to Public Website */}
      <div className="mt-6 text-center">
        <Link
          href="/"
          className="text-xs font-semibold text-[#737373] hover:text-[#191919] dark:hover:text-white transition-colors inline-flex items-center gap-1.5"
        >
          <span>← Return to public website</span>
        </Link>
      </div>
    </div>
  );
}
