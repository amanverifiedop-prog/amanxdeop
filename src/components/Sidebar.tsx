import React from 'react';
import {
  Atom,
  BarChart3,
  BookOpenCheck,
  CalendarClock,
  ClipboardCheck,
  Dna,
  Dumbbell,
  FlaskConical,
  LayoutDashboard,
  RefreshCw,
  Settings,
  X,
} from 'lucide-react';
import { SUBJECT_ORDER } from '../data/syllabusData';
import { Chapter, NavView, StudentProfile, SubjectConfig, SubjectId } from '../types/tracker';
import { calculateOverallCompletion, calculateSubjectCompletion } from '../utils/storage';

interface SidebarProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  subjects: Record<SubjectId, SubjectConfig>;
  chapters: Chapter[];
  profile: StudentProfile;
}

const SUBJECT_ICONS: Record<SubjectId, React.ComponentType<{ className?: string }>> = {
  physics: Atom,
  chemistry: FlaskConical,
  biology: Dna,
  pe: Dumbbell,
};

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  mobileOpen,
  onCloseMobile,
  subjects,
  chapters,
  profile,
}) => {
  const overallPct = calculateOverallCompletion(chapters);

  const handleNav = (view: NavView) => {
    onSelectView(view);
    onCloseMobile();
  };

  const primaryItems: { id: NavView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'planner', label: 'Study Planner', icon: BookOpenCheck },
    { id: 'revision', label: 'Revision Hub', icon: RefreshCw },
    { id: 'marks', label: 'Marks & Tests', icon: ClipboardCheck },
    { id: 'datesheet', label: 'Date Sheet 2027', icon: CalendarClock },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings & Backup', icon: Settings },
  ];

  const navContent = (
    <div className="flex h-full flex-col bg-white dark:bg-[#0B1120] border-r border-slate-200 dark:border-slate-800/90">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800/80">
        <div className="min-w-0">
          <div className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-50 truncate">
            CBSE 2027 Command
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {profile.className} · {profile.stream}
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Main navigation">
        <div>
          <div className="px-3 mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            Workspace
          </div>
          <div className="space-y-1">
            {primaryItems.slice(0, 1).map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-slate-900 text-white dark:bg-cyan-500/15 dark:text-cyan-300'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="px-3 mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            Syllabus Subjects
          </div>
          <div className="space-y-1">
            {SUBJECT_ORDER.map((sid) => {
              const sub = subjects[sid];
              const Icon = SUBJECT_ICONS[sid];
              const isActive = activeView === sid;
              const pct = calculateSubjectCompletion(chapters, sid);
              return (
                <button
                  key={sid}
                  type="button"
                  onClick={() => handleNav(sid)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-slate-900 text-white dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-2 h-2 rounded-xs shrink-0"
                      style={{ backgroundColor: sub.color }}
                      aria-hidden="true"
                    />
                    <Icon className="w-4 h-4 shrink-0 opacity-85" />
                    <span className="truncate">{sub.name}</span>
                  </span>
                  <span className="font-mono text-xs tabular-nums opacity-75 shrink-0">
                    {pct}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="px-3 mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            Preparation Tools
          </div>
          <div className="space-y-1">
            {primaryItems.slice(1).map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-slate-900 text-white dark:bg-cyan-500/15 dark:text-cyan-300'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Overall Syllabus Footer Summary */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800/80">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="text-slate-500 dark:text-slate-400">Overall Syllabus</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {overallPct}%
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 transition-all duration-300"
            style={{ width: `${overallPct}%` }}
          />
        </div>
        <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 truncate">
          {profile.name} · Target {profile.targetPercentage}%
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 no-print">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] z-10 shadow-2xl">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
};
