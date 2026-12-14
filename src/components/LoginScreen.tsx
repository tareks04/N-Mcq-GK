import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Moon,
  Phone,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { type AuthFormMode } from '../utils/phoneAuth';
import type { ThemeMode } from '../utils/storage';

interface LoginScreenProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onPhoneAuthSubmit: (params: {
    mode: AuthFormMode;
    phone: string;
    password: string;
    confirmPassword: string;
    displayName: string;
  }) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  errorMessage: string | null;
  isSubmitting: boolean;
  onClearError: () => void;
}

export function LoginScreen({
  theme,
  onToggleTheme,
  onPhoneAuthSubmit,
  onGoogleSignIn,
  errorMessage,
  isSubmitting,
  onClearError,
}: LoginScreenProps) {
  const [mode, setMode] = useState<AuthFormMode>('login');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleModeSwitch = (nextMode: AuthFormMode) => {
    setMode(nextMode);
    onClearError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onPhoneAuthSubmit({
      mode,
      phone,
      password,
      confirmPassword,
      displayName,
    });
  };

  return (
    <div className="flex min-h-[100dvh] w-full flex-col bg-[#F8FAFC] text-[#0F172A] dark:bg-[#0B1120] dark:text-[#F1F5F9]">
      <header className="shrink-0 border-b border-[#E2E8F0] bg-[#FFFFFF] dark:border-[#1E293B] dark:bg-[#131C2E]">
        <div
          aria-hidden="true"
          className="h-[max(calc(env(safe-area-inset-top,0px)*0.6),19px)] w-full bg-[#FFFFFF] md:hidden dark:bg-[#131C2E]"
        />
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:h-16 sm:px-6">
          <div className="flex items-center gap-2.5">
            <img
              src="/app-logo.svg"
              alt=""
              aria-hidden="true"
              className="h-7 w-7 shrink-0 rounded-lg sm:h-8 sm:w-8"
            />
            <span className="font-display text-base font-bold tracking-tight sm:text-lg">
              Medi GK Prep
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] text-[#475569] transition-colors hover:border-[#0D9488] hover:text-[#0F172A] sm:min-h-[44px] sm:min-w-[44px] dark:border-[#334155] dark:bg-[#131C2E] dark:text-[#CBD5E1] dark:hover:text-[#F1F5F9]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-start px-4 py-4 sm:items-center sm:px-6 md:py-12">
        <div className="grid w-full items-center gap-5 lg:grid-cols-12 lg:gap-12">
          {/* Left Hero / Benefits Column */}
          <div className="space-y-2 lg:col-span-6 lg:space-y-4">
            <p className="text-[11px] font-semibold tracking-wider text-[#0D9488] uppercase sm:text-xs dark:text-[#14B8A6]">
              MEDI GK UPDATE · ১৮টি অধ্যায় · 835 MCQs
            </p>
            <h1 className="font-display text-xl font-bold tracking-tight text-[#0F172A] sm:text-3xl lg:text-4xl dark:text-[#F1F5F9]">
              Sign in to sync your GK prep across devices
            </h1>
            <p className="max-w-xl text-xs leading-relaxed text-[#475569] sm:text-base dark:text-[#CBD5E1]">
              Enter the same mobile number and password on your PC, browser, or Android phone to sync scores, streaks, bookmarks, and mistakes.
            </p>

            <ul className="hidden space-y-2.5 pt-1 text-sm text-[#334155] lg:block dark:text-[#CBD5E1]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488] dark:text-[#14B8A6]"
                  aria-hidden="true"
                />
                <span>Instant chapter-wise MCQs with Bengali explanations and -0.25 mock exams</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488] dark:text-[#14B8A6]"
                  aria-hidden="true"
                />
                <span>Real-time cloud sync between mobile and desktop using one phone number</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488] dark:text-[#14B8A6]"
                  aria-hidden="true"
                />
                <span>3-streak mistake mastery, 7-day study tracker, and scheduled reminders</span>
              </li>
            </ul>
          </div>

          {/* Right Auth Card */}
          <section
            aria-label="Account login"
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-xs sm:p-7 lg:col-span-6 lg:mx-auto lg:max-w-md dark:border-[#1E293B] dark:bg-[#131C2E]"
          >
            {/* Mode Switcher */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 dark:border-[#1E293B] dark:bg-[#0B1120]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => handleModeSwitch('login')}
                className={`min-h-[40px] rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
                  mode === 'login'
                    ? 'bg-[#FFFFFF] text-[#0F172A] shadow-xs dark:bg-[#131C2E] dark:text-[#F1F5F9]'
                    : 'text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => handleModeSwitch('register')}
                className={`min-h-[40px] rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
                  mode === 'register'
                    ? 'bg-[#FFFFFF] text-[#0F172A] shadow-xs dark:bg-[#131C2E] dark:text-[#F1F5F9]'
                    : 'text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-display-name"
                    className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]"
                  >
                    Full Name (Optional)
                  </label>
                  <div className="relative mt-1.5">
                    <UserIcon
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-display-name"
                      type="text"
                      autoComplete="name"
                      maxLength={80}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Rahim Ahmed"
                      className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] py-2 pr-3 pl-10 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0D9488] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] dark:focus:border-[#14B8A6]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-phone-number"
                  className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]"
                >
                  Phone Number
                </label>
                <div className="relative mt-1.5">
                  <Phone
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-phone-number"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errorMessage) onClearError();
                    }}
                    placeholder="01712345678 or +8801712345678"
                    className="font-mono-num min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] py-2 pr-3 pl-10 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0D9488] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] dark:focus:border-[#14B8A6]"
                  />
                </div>
                <p className="mt-1 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  Use this exact same number &amp; password on your phone to sync progress.
                </p>
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMessage) onClearError();
                    }}
                    placeholder="At least 6 characters"
                    className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] py-2 pr-11 pl-10 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0D9488] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] dark:focus:border-[#14B8A6]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-1.5 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-confirm-password"
                    className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]"
                  >
                    Confirm Password
                  </label>
                  <div className="relative mt-1.5">
                    <Lock
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (errorMessage) onClearError();
                      }}
                      placeholder="Re-enter your password"
                      className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] py-2 pr-3 pl-10 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0D9488] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] dark:focus:border-[#14B8A6]"
                    />
                  </div>
                </div>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2.5 text-xs leading-relaxed text-[#991B1B] dark:border-[#991B1B] dark:bg-[#450A0A]/50 dark:text-[#FECACA]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#0D9488] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F766E] disabled:opacity-60 dark:bg-[#14B8A6] dark:text-[#0B1120] dark:hover:bg-[#2DD4BF]"
              >
                {isSubmitting
                  ? mode === 'login'
                    ? 'Signing In...'
                    : 'Creating Account...'
                  : mode === 'login'
                    ? 'Sign In & Sync'
                    : 'Create Account & Start'}
              </button>
            </form>

            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E2E8F0] dark:bg-[#1E293B]" />
              <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                or
              </span>
              <div className="h-px flex-1 bg-[#E2E8F0] dark:bg-[#1E293B]" />
            </div>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={onGoogleSignIn}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#0D9488] hover:bg-[#F8FAFC] disabled:opacity-60 dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] dark:hover:border-[#14B8A6] dark:hover:bg-[#1B263B]"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.3 0 6.08-1.09 8.105-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.225 1.16-3.25 0-6.01-2.19-6.99-5.14H1.01v3.14C3.02 21.14 7.18 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.01 14.01c-.25-.73-.39-1.51-.39-2.31s.14-1.58.39-2.31V6.25H1.01C.37 7.53 0 8.97 0 10.5c0 1.53.37 2.97 1.01 4.25l4-2.74Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.85c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.18 0 3.02 2.86 1.01 7.25l4 3.14c.98-2.95 3.74-5.14 6.99-5.14Z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>
          </section>
        </div>
      </main>
    </div>
  );
}
