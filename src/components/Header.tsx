import { useState } from 'react';
import { LogOut, Menu, X } from 'lucide-react';

export type AppView =
  | 'chapters'
  | 'mock-builder'
  | 'mistakes'
  | 'progress'
  | 'browse'
  | 'quiz'
  | 'results';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: Exclude<AppView, 'quiz' | 'results'>) => void;
  onQuickStartMock: () => void;
  mistakesCount: number;
  userLabel?: string;
  onSignOut?: () => void;
}

const NAV_ITEMS: Array<{ id: Exclude<AppView, 'quiz' | 'results'>; label: string }> = [
  { id: 'chapters', label: 'Chapters' },
  { id: 'mock-builder', label: 'Mock Exam' },
  { id: 'mistakes', label: 'Mistakes' },
  { id: 'progress', label: 'Progress' },
  { id: 'browse', label: 'Browse MCQs' },
];

export function Header({
  activeView,
  onNavigate,
  onQuickStartMock,
  mistakesCount,
  userLabel,
  onSignOut,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (view: Exclude<AppView, 'quiz' | 'results'>) => {
    setMobileMenuOpen(false);
    onNavigate(view);
  };

  const isMobileQuiz = activeView === 'quiz';

  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-[#E2E8F0] bg-[#FFFFFF] md:bg-[#FFFFFF]/95 md:backdrop-blur-sm dark:border-[#1E293B] dark:bg-[#131C2E] md:dark:bg-[#131C2E]/95">
      <div
        aria-hidden="true"
        className="h-[max(calc(env(safe-area-inset-top,0px)*0.6),19px)] w-full bg-[#FFFFFF] md:hidden dark:bg-[#131C2E]"
      />
      <div
        className={`mx-auto h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:h-16 sm:gap-6 sm:px-6 ${
          isMobileQuiz ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] md:hidden dark:border-[#334155] dark:text-[#F1F5F9] dark:hover:bg-[#1B263B]"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleNav('chapters')}
            className="flex min-h-[44px] shrink-0 items-center gap-2 text-left whitespace-nowrap text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] sm:gap-2.5 dark:text-[#F1F5F9]"
          >
            <img
              src={`${import.meta.env.BASE_URL}app-logo.svg`}
              alt=""
              aria-hidden="true"
              className="h-7 w-7 shrink-0 rounded-lg sm:h-8 sm:w-8"
            />
            <span className="font-display text-base font-bold tracking-tight sm:text-lg">
              Medi GK Prep
            </span>
          </button>
        </div>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-5 md:flex lg:gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            const label =
              item.id === 'mistakes' && mistakesCount > 0
                ? `${item.label} (${mistakesCount})`
                : item.label;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[44px] shrink-0 whitespace-nowrap border-b-2 px-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] ${
                  isActive
                    ? 'border-[#0D9488] text-[#0F172A] dark:border-[#14B8A6] dark:text-[#F1F5F9]'
                    : 'border-transparent text-[#475569] hover:text-[#0F172A] dark:text-[#CBD5E1] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {userLabel && onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              title={`Signed in as ${userLabel} — Click to sign out`}
              aria-label={`Sign out (${userLabel})`}
              className="hidden min-h-[44px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#475569] transition-colors hover:border-[#0D9488] hover:text-[#0F172A] md:inline-flex dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#CBD5E1] dark:hover:border-[#14B8A6] dark:hover:text-[#F1F5F9]"
            >
              <span className="font-mono-num max-w-[110px] truncate">{userLabel}</span>
              <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onQuickStartMock();
            }}
            className="min-h-[40px] shrink-0 whitespace-nowrap rounded-lg bg-[#0D9488] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F766E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] sm:min-h-[44px] sm:px-4 sm:text-sm dark:bg-[#14B8A6] dark:text-[#0B1120] dark:hover:bg-[#2DD4BF]"
          >
            Start Mock Exam
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#E2E8F0] bg-[#FFFFFF] px-4 py-2.5 md:hidden dark:border-[#1E293B] dark:bg-[#131C2E]"
        >
          <div className="grid grid-cols-2 gap-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              const label =
                item.id === 'mistakes' && mistakesCount > 0
                  ? `${item.label} (${mistakesCount})`
                  : item.label;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-h-[44px] rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#F1F5F9] text-[#0D9488] dark:bg-[#1B263B] dark:text-[#14B8A6]'
                      : 'text-[#475569] hover:bg-[#F8FAFC] dark:text-[#CBD5E1] dark:hover:bg-[#1B263B]/60'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {userLabel && onSignOut && (
            <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2 dark:border-[#1E293B]">
              <span className="font-mono-num truncate text-xs text-[#64748B] dark:text-[#94A3B8]">
                Synced: {userLabel}
              </span>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSignOut();
                }}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] dark:border-[#334155] dark:text-[#F1F5F9] dark:hover:bg-[#1B263B]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
