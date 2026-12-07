import React from 'react';
import { Check, Menu, Moon, Plus, Sun } from 'lucide-react';
import { NavView, SubjectConfig, SubjectId } from '../types/tracker';

interface HeaderProps {
  activeView: NavView;
  subjects: Record<SubjectId, SubjectConfig>;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
  onOpenQuickAdd: () => void;
  lastSavedAt: string;
  saveFlash: boolean;
}

const VIEW_TITLES: Record<NavView, string> = {
  dashboard: 'Preparation Dashboard',
  physics: 'Physics Syllabus',
  chemistry: 'Chemistry Syllabus',
  biology: 'Biology Syllabus',
  pe: 'Physical Education Syllabus',
  marks: 'Marks & Test Tracker',
  datesheet: 'CBSE Board Date Sheet 2027',
  planner: 'Daily Study Planner & Pomodoro',
  revision: 'Revision Management Hub',
  analytics: 'Smart Preparation Analytics',
  settings: 'Profile, Backup & Settings',
};

export const Header: React.FC<HeaderProps> = ({
  activeView,
  subjects,
  theme,
  onToggleTheme,
  onOpenMobileMenu,
  onOpenQuickAdd,
  lastSavedAt,
  saveFlash,
}) => {
  const title =
    activeView === 'physics' ||
    activeView === 'chemistry' ||
    activeView === 'biology' ||
    activeView === 'pe'
      ? `${subjects[activeView].name} (${subjects[activeView].code})`
      : VIEW_TITLES[activeView];

  const savedTime = (() => {
    const d = new Date(lastSavedAt);
    if (Number.isNaN(d.getTime())) return 'Saved';
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  })();

  return (
    <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#070B14]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80 no-print">
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 h-16 max-w-[1440px] mx-auto">
        {/* Left Zone: Menu + Breadcrumb/Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50 truncate">
              {title}
            </h1>
          </div>
        </div>

        {/* Right Zone: Saved indicator + Theme toggle + Primary Quick Add */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div
            className={`hidden sm:flex items-center gap-1.5 text-xs transition-colors duration-200 whitespace-nowrap ${
              saveFlash
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
            title={`Auto-saved locally at ${savedTime}`}
          >
            <Check className="w-3.5 h-3.5" />
            <span className="tabular-nums">Saved {savedTime}</span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenQuickAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Quick Add</span>
          </button>
        </div>
      </div>
    </header>
  );
};
