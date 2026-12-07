import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createInitialAppState,
  DEFAULT_EXAM_DATES,
} from './data/syllabusData';
import {
  AppState,
  Chapter,
  ExamDateEntry,
  NavView,
  PomodoroSettings,
  StudentProfile,
  StudyTask,
  SubjectId,
  TaskPriority,
  TestRecord,
} from './types/tracker';
import {
  calculateOverallCompletion,
  calculateStudyStreak,
  loadAppState,
  saveAppState,
} from './utils/storage';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { SubjectSyllabusView } from './components/SubjectSyllabusView';
import { MarksTrackerView } from './components/MarksTrackerView';
import { DateSheetView } from './components/DateSheetView';
import { StudyPlannerView } from './components/StudyPlannerView';
import { RevisionHubView } from './components/RevisionHubView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsBackupView } from './components/SettingsBackupView';
import { QuickAddModal } from './components/Modals';

export function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [saveFlash, setSaveFlash] = useState(false);
  const isInitialMount = useRef(true);

  // Sync HTML .dark class with state.settings.theme
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.theme]);

  // Persist every change to localStorage automatically
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      saveAppState(state);
      return;
    }
    saveAppState(state);
    setSaveFlash(true);
    const timer = window.setTimeout(() => setSaveFlash(false), 1200);
    return () => window.clearTimeout(timer);
  }, [state]);

  // Keyboard shortcuts (Escape & Alt+1..9)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setQuickAddOpen(false);
        setMobileMenuOpen(false);
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const map: Record<string, NavView> = {
          '1': 'dashboard',
          '2': 'physics',
          '3': 'chemistry',
          '4': 'biology',
          '5': 'pe',
          '6': 'marks',
          '7': 'datesheet',
          '8': 'planner',
          '9': 'revision',
          '0': 'analytics',
        };
        if (map[e.key]) {
          e.preventDefault();
          setActiveView(map[e.key]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const updateState = useCallback((updater: (prev: AppState) => AppState) => {
    setState((prev) => ({
      ...updater(prev),
      lastSavedAt: new Date().toISOString(),
    }));
  }, []);

  // Theme toggle
  const handleToggleTheme = () => {
    updateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  };

  // Chapter actions
  const handleUpdateChapter = useCallback(
    (chapterId: string, updater: (ch: Chapter) => Chapter) => {
      updateState((prev) => ({
        ...prev,
        chapters: prev.chapters.map((ch) => (ch.id === chapterId ? updater(ch) : ch)),
      }));
    },
    [updateState]
  );

  const handleAddChapter = useCallback(
    (
      subjectId: SubjectId,
      payload: { title: string; unit: string; marksWeightage: number; subtopics: string[] }
    ) => {
      updateState((prev) => {
        const existing = prev.chapters.filter((c) => c.subjectId === subjectId);
        const nextOrder = existing.reduce((max, c) => Math.max(max, c.order), 0) + 1;
        const id = `${subjectId}-ch-${Date.now()}`;
        const newCh: Chapter = {
          id,
          subjectId,
          order: nextOrder,
          title: payload.title,
          unit: payload.unit,
          marksWeightage: payload.marksWeightage,
          subtopics: payload.subtopics.map((t, i) => ({
            id: `${id}-st-${i}`,
            title: t,
            completed: false,
          })),
          progress: 0,
          ncertRead: false,
          lectureDone: false,
          revision1: false,
          revision2: false,
          revision3: false,
          pyqDone: false,
          mockTestDone: false,
          practiceCount: 0,
          revisionNotes: '',
          weakTopicNotes: '',
          isWeak: false,
          revisionDueDate: '',
          lastStudiedAt: null,
          lastRevisedAt: null,
          completedAt: null,
        };
        return {
          ...prev,
          chapters: [...prev.chapters, newCh],
        };
      });
    },
    [updateState]
  );

  const handleDeleteChapter = useCallback(
    (chapterId: string) => {
      updateState((prev) => ({
        ...prev,
        chapters: prev.chapters.filter((c) => c.id !== chapterId),
      }));
    },
    [updateState]
  );

  // Task actions
  const handleAddTask = useCallback(
    (payload: {
      title: string;
      subjectId: SubjectId | 'general';
      priority: TaskPriority;
      plannedMinutes: number;
      date: string;
    }) => {
      updateState((prev) => ({
        ...prev,
        tasks: [
          {
            id: `task-${Date.now()}`,
            title: payload.title,
            subjectId: payload.subjectId,
            priority: payload.priority,
            plannedMinutes: payload.plannedMinutes,
            date: payload.date,
            completed: false,
            completedAt: null,
            createdAt: new Date().toISOString(),
          },
          ...prev.tasks,
        ],
      }));
    },
    [updateState]
  );

  const handleUpdateTask = useCallback(
    (id: string, payload: Partial<StudyTask>) => {
      updateState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...payload } : t)),
      }));
    },
    [updateState]
  );

  const handleToggleTask = useCallback(
    (taskId: string) => {
      updateState((prev) => {
        const target = prev.tasks.find((t) => t.id === taskId);
        if (!target) return prev;
        const nextCompleted = !target.completed;
        return {
          ...prev,
          tasks: prev.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  completed: nextCompleted,
                  completedAt: nextCompleted ? new Date().toISOString() : null,
                }
              : t
          ),
        };
      });
    },
    [updateState]
  );

  const handleDeleteTask = useCallback(
    (taskId: string) => {
      updateState((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
      }));
    },
    [updateState]
  );

  // Study logs
  const handleAddStudyLog = useCallback(
    (payload: {
      subjectId: SubjectId | 'general';
      date: string;
      minutes: number;
      source?: 'pomodoro' | 'manual' | 'task';
      note: string;
    }) => {
      updateState((prev) => ({
        ...prev,
        studyLogs: [
          ...prev.studyLogs,
          {
            id: `log-${Date.now()}`,
            subjectId: payload.subjectId,
            date: payload.date,
            minutes: payload.minutes,
            source: payload.source || 'manual',
            note: payload.note,
            createdAt: new Date().toISOString(),
          },
        ],
      }));
    },
    [updateState]
  );

  // Tests
  const handleAddTest = useCallback(
    (payload: Omit<TestRecord, 'id' | 'percentage' | 'createdAt'>) => {
      const pct = Number(((payload.obtainedMarks / payload.maxMarks) * 100).toFixed(2));
      updateState((prev) => ({
        ...prev,
        tests: [
          {
            ...payload,
            id: `test-${Date.now()}`,
            percentage: pct,
            createdAt: new Date().toISOString(),
          },
          ...prev.tests,
        ],
      }));
    },
    [updateState]
  );

  const handleUpdateTest = useCallback(
    (id: string, payload: Omit<TestRecord, 'id' | 'percentage' | 'createdAt'>) => {
      const pct = Number(((payload.obtainedMarks / payload.maxMarks) * 100).toFixed(2));
      updateState((prev) => ({
        ...prev,
        tests: prev.tests.map((t) => (t.id === id ? { ...t, ...payload, percentage: pct } : t)),
      }));
    },
    [updateState]
  );

  const handleDeleteTest = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        tests: prev.tests.filter((t) => t.id !== id),
      }));
    },
    [updateState]
  );

  // Exam dates
  const handleSaveExam = useCallback(
    (entry: ExamDateEntry) => {
      updateState((prev) => {
        const exists = prev.examDates.some((e) => e.id === entry.id);
        return {
          ...prev,
          examDates: exists
            ? prev.examDates.map((e) => (e.id === entry.id ? entry : e))
            : [...prev.examDates, entry],
        };
      });
    },
    [updateState]
  );

  const handleDeleteExam = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        examDates: prev.examDates.filter((e) => e.id !== id),
      }));
    },
    [updateState]
  );

  const handleResetDates = useCallback(() => {
    updateState((prev) => ({
      ...prev,
      examDates: JSON.parse(JSON.stringify(DEFAULT_EXAM_DATES)),
    }));
  }, [updateState]);

  // Settings & profile
  const handleUpdatePomodoro = useCallback(
    (pomodoro: PomodoroSettings) => {
      updateState((prev) => ({
        ...prev,
        settings: { ...prev.settings, pomodoro },
      }));
    },
    [updateState]
  );

  const handleUpdateProfile = useCallback(
    (profile: StudentProfile) => {
      updateState((prev) => ({ ...prev, profile }));
    },
    [updateState]
  );

  const handleUpdateSubjectColor = useCallback(
    (subjectId: SubjectId, color: string) => {
      updateState((prev) => ({
        ...prev,
        subjects: {
          ...prev.subjects,
          [subjectId]: {
            ...prev.subjects[subjectId],
            color,
          },
        },
      }));
    },
    [updateState]
  );

  const handleUpdateStaleDays = useCallback(
    (staleRevisionDays: number) => {
      updateState((prev) => ({
        ...prev,
        settings: { ...prev.settings, staleRevisionDays },
      }));
    },
    [updateState]
  );

  const handleImportState = useCallback((nextState: AppState) => {
    setState(saveAppState(nextState));
  }, []);

  const handleResetAllData = useCallback(() => {
    const fresh = createInitialAppState();
    setState(saveAppState(fresh));
  }, []);

  const streak = useMemo(() => calculateStudyStreak(state), [state]);
  const overallPct = useMemo(() => calculateOverallCompletion(state.chapters), [state.chapters]);

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#070B14] text-slate-900 dark:text-slate-100">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        subjects={state.subjects}
        chapters={state.chapters}
        profile={state.profile}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          activeView={activeView}
          subjects={state.subjects}
          theme={state.settings.theme}
          onToggleTheme={handleToggleTheme}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenQuickAdd={() => setQuickAddOpen(true)}
          lastSavedAt={state.lastSavedAt}
          saveFlash={saveFlash}
        />

        {/* Print-only header */}
        <div className="hidden print-only p-6 border-b border-slate-300">
          <h1 className="text-2xl font-bold">
            CBSE Class 12 Board Exam Preparation Report 2027
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {state.profile.name} · {state.profile.school} · {state.profile.stream} · Overall Completion: {overallPct}%
          </p>
        </div>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {activeView === 'dashboard' && (
            <DashboardView
              state={state}
              onNavigate={setActiveView}
              onToggleTask={handleToggleTask}
              onOpenQuickAdd={() => setQuickAddOpen(true)}
            />
          )}

          {(activeView === 'physics' ||
            activeView === 'chemistry' ||
            activeView === 'biology' ||
            activeView === 'pe') && (
            <SubjectSyllabusView
              subject={state.subjects[activeView]}
              chapters={state.chapters}
              onUpdateChapter={handleUpdateChapter}
              onAddChapter={handleAddChapter}
              onDeleteChapter={handleDeleteChapter}
            />
          )}

          {activeView === 'marks' && (
            <MarksTrackerView
              tests={state.tests}
              subjects={state.subjects}
              chapters={state.chapters}
              onAddTest={handleAddTest}
              onUpdateTest={handleUpdateTest}
              onDeleteTest={handleDeleteTest}
            />
          )}

          {activeView === 'datesheet' && (
            <DateSheetView
              examDates={state.examDates}
              subjects={state.subjects}
              chapters={state.chapters}
              onSaveExam={handleSaveExam}
              onDeleteExam={handleDeleteExam}
              onResetDates={handleResetDates}
            />
          )}

          {activeView === 'planner' && (
            <StudyPlannerView
              tasks={state.tasks}
              studyLogs={state.studyLogs}
              subjects={state.subjects}
              profile={state.profile}
              pomodoro={state.settings.pomodoro}
              streak={streak}
              onAddTask={handleAddTask}
              onUpdateTask={handleUpdateTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
              onAddStudyLog={handleAddStudyLog}
              onUpdatePomodoro={handleUpdatePomodoro}
            />
          )}

          {activeView === 'revision' && (
            <RevisionHubView
              chapters={state.chapters}
              subjects={state.subjects}
              staleRevisionDays={state.settings.staleRevisionDays}
              onUpdateChapter={handleUpdateChapter}
              onNavigateSubject={(sid) => setActiveView(sid)}
            />
          )}

          {activeView === 'analytics' && <AnalyticsView state={state} />}

          {activeView === 'settings' && (
            <SettingsBackupView
              state={state}
              onUpdateProfile={handleUpdateProfile}
              onUpdateSubjectColor={handleUpdateSubjectColor}
              onUpdateStaleDays={handleUpdateStaleDays}
              onImportState={handleImportState}
              onResetAllData={handleResetAllData}
            />
          )}
        </main>
      </div>

      <QuickAddModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        subjects={state.subjects}
        chapters={state.chapters}
        onAddTask={handleAddTask}
        onAddStudyLog={(log) => handleAddStudyLog({ ...log, source: 'manual' })}
        onAddTest={handleAddTest}
      />
    </div>
  );
}

export default App;
