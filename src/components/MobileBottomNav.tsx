import {
  AlertCircle,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Search,
} from 'lucide-react';
import type { AppView } from './Header';

interface MobileBottomNavProps {
  activeView: AppView;
  mistakesCount: number;
  onNavigate: (view: Exclude<AppView, 'quiz' | 'results'>) => void;
}

const TABS: Array<{
  id: Exclude<AppView, 'quiz' | 'results'>;
  label: string;
  Icon: typeof BookOpen;
}> = [
  { id: 'chapters', label: 'Chapters', Icon: BookOpen },
  { id: 'mock-builder', label: 'Mock', Icon: ClipboardCheck },
  { id: 'mistakes', label: 'Mistakes', Icon: AlertCircle },
  { id: 'progress', label: 'Progress', Icon: BarChart3 },
  { id: 'browse', label: 'Browse', Icon: Search },
];

export function MobileBottomNav({
  activeView,
  mistakesCount,
  onNavigate,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="shrink-0 border-t border-[#E2E8F0] bg-[#FFFFFF] pb-[env(safe-area-inset-bottom,0px)] md:hidden dark:border-[#1E293B] dark:bg-[#131C2E]"
    >
      <div className="grid grid-cols-5">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium transition-colors ${
                isActive
                  ? 'text-[#0D9488] dark:text-[#14B8A6]'
                  : 'text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {id === 'mistakes' && mistakesCount > 0
                  ? `${label} (${mistakesCount})`
                  : label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
