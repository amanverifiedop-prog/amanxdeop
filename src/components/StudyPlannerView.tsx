import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SUBJECT_ORDER } from '../data/syllabusData';
import {
  PomodoroSettings,
  StudentProfile,
  StudySessionLog,
  StudyTask,
  SubjectConfig,
  SubjectId,
  TaskPriority,
} from '../types/tracker';
import {
  addDaysISO,
  calculateStudyStreak,
  formatDateReadable,
  getTodayISO,
} from '../utils/storage';
import { ConfirmDialog } from './Modals';

interface StudyPlannerViewProps {
  tasks: StudyTask[];
  studyLogs: StudySessionLog[];
  subjects: Record<SubjectId, SubjectConfig>;
  profile: StudentProfile;
  pomodoro: PomodoroSettings;
  streak: number;
  onAddTask: (payload: {
    title: string;
    subjectId: SubjectId | 'general';
    priority: TaskPriority;
    plannedMinutes: number;
    date: string;
  }) => void;
  onUpdateTask: (id: string, payload: Partial<StudyTask>) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onAddStudyLog: (payload: {
    subjectId: SubjectId | 'general';
    date: string;
    minutes: number;
    source: 'pomodoro' | 'manual' | 'task';
    note: string;
  }) => void;
  onUpdatePomodoro: (next: PomodoroSettings) => void;
}

type PomoMode = 'focus' | 'short' | 'long';

function playCompletionChime(enabled: boolean) {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    // Ignore audio context block
  }
}

export const StudyPlannerView: React.FC<StudyPlannerViewProps> = ({
  tasks,
  studyLogs,
  subjects,
  profile,
  pomodoro,
  streak,
  onAddTask,
  onUpdateTask,
  onToggleTask,
  onDeleteTask,
  onAddStudyLog,
  onUpdatePomodoro,
}) => {
  const today = getTodayISO();
  const [selectedDate, setSelectedDate] = useState(today);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  // Task Form
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState<SubjectId | 'general'>('physics');
  const [priority, setPriority] = useState<TaskPriority>('high');
  const [plannedMinutes, setPlannedMinutes] = useState('45');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [taskError, setTaskError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<StudyTask | null>(null);

  // Manual Study Log form
  const [logMinutes, setLogMinutes] = useState('60');
  const [logSubject, setLogSubject] = useState<SubjectId | 'general'>('physics');
  const [logNote, setLogNote] = useState('');

  // Pomodoro state
  const [pomoMode, setPomoMode] = useState<PomoMode>('focus');
  const [pomoSubject, setPomoSubject] = useState<SubjectId | 'general'>('physics');
  const [secondsLeft, setSecondsLeft] = useState(pomodoro.focusMinutes * 60);
  const [running, setRunning] = useState(false);
  const [showTimerConfig, setShowTimerConfig] = useState(false);

  const getModeDuration = (mode: PomoMode) => {
    if (mode === 'short') return Math.max(1, pomodoro.shortBreakMinutes) * 60;
    if (mode === 'long') return Math.max(1, pomodoro.longBreakMinutes) * 60;
    return Math.max(1, pomodoro.focusMinutes) * 60;
  };

  const handleSwitchMode = (mode: PomoMode) => {
    setRunning(false);
    setPomoMode(mode);
    setSecondsLeft(getModeDuration(mode));
  };

  const completedCallbackRef = useRef<() => void>(() => {});
  completedCallbackRef.current = () => {
    playCompletionChime(pomodoro.soundEnabled);
    if (pomoMode === 'focus') {
      onAddStudyLog({
        subjectId: pomoSubject,
        date: getTodayISO(),
        minutes: pomodoro.focusMinutes,
        source: 'pomodoro',
        note: `Completed ${pomodoro.focusMinutes}m Pomodoro focus session`,
      });
    }
  };

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          completedCallbackRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const totalModeSeconds = getModeDuration(pomoMode);
  const pomoProgressPct = Math.round(((totalModeSeconds - secondsLeft) / Math.max(1, totalModeSeconds)) * 100);

  // Tasks & Stats
  const tasksForSelectedDate = useMemo(
    () =>
      tasks
        .filter((t) => t.date === selectedDate)
        .sort((a, b) => Number(a.completed) - Number(b.completed)),
    [tasks, selectedDate]
  );

  const totalCompletedTasks = tasks.filter((t) => t.completed).length;
  const todayMinutes = studyLogs
    .filter((l) => l.date === today)
    .reduce((sum, l) => sum + l.minutes, 0);
  const weekStart = addDaysISO(today, -6);
  const weekMinutes = studyLogs
    .filter((l) => l.date >= weekStart && l.date <= today)
    .reduce((sum, l) => sum + l.minutes, 0);

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTaskError('');
    if (!title.trim()) {
      setTaskError('Enter a task title.');
      return;
    }
    const mins = Number(plannedMinutes);
    if (!Number.isFinite(mins) || mins <= 0) {
      setTaskError('Duration must be greater than 0 minutes.');
      return;
    }
    if (editingTaskId) {
      onUpdateTask(editingTaskId, {
        title: title.trim(),
        subjectId,
        priority,
        plannedMinutes: Math.round(mins),
        date: selectedDate,
      });
      setEditingTaskId(null);
    } else {
      onAddTask({
        title: title.trim(),
        subjectId,
        priority,
        plannedMinutes: Math.round(mins),
        date: selectedDate,
      });
    }
    setTitle('');
  };

  const handleManualLog = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Number(logMinutes);
    if (!Number.isFinite(mins) || mins <= 0 || mins > 1440) return;
    onAddStudyLog({
      subjectId: logSubject,
      date: selectedDate,
      minutes: Math.round(mins),
      source: 'manual',
      note: logNote.trim() || 'Manual study session',
    });
    setLogNote('');
  };

  // Calendar grid generation
  const calendarCells = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayIdx = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { iso: string | null; day: number | null }[] = [];
    for (let i = 0; i < firstDayIdx; i++) cells.push({ iso: null, day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ iso, day: d });
    }
    return cells;
  }, [calendarMonth]);

  return (
    <div className="space-y-6">
      {/* Top Goals & Streak Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Study Streak</div>
          <div className="mt-1.5 flex items-center gap-2">
            <Flame className="w-5 h-5 text-amber-500" />
            <span className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {streak} days
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Log tasks or study sessions daily
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Today’s Goal</span>
            <span className="font-mono tabular-nums">
              {(todayMinutes / 60).toFixed(1)}/{profile.dailyGoalHours}h
            </span>
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-cyan-600 dark:text-cyan-400 tabular-nums">
            {Math.min(100, Math.round((todayMinutes / Math.max(1, profile.dailyGoalHours * 60)) * 100))}%
          </div>
          <div className="mt-2 w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-cyan-500 rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.round((todayMinutes / Math.max(1, profile.dailyGoalHours * 60)) * 100))}%`,
              }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Weekly Target</span>
            <span className="font-mono tabular-nums">
              {(weekMinutes / 60).toFixed(1)}/{profile.weeklyGoalHours}h
            </span>
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-violet-600 dark:text-violet-400 tabular-nums">
            {Math.min(100, Math.round((weekMinutes / Math.max(1, profile.weeklyGoalHours * 60)) * 100))}%
          </div>
          <div className="mt-2 w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-violet-500 rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.round((weekMinutes / Math.max(1, profile.weeklyGoalHours * 60)) * 100))}%`,
              }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Completed Tasks</div>
          <div className="mt-1.5 font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {totalCompletedTasks} / {tasks.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {tasks.length > 0 ? Math.round((totalCompletedTasks / tasks.length) * 100) : 0}% completion rate
          </div>
        </div>
      </section>

      {/* Main Split: Left (Pomodoro + Calendar), Right (Tasks + Manual Log) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-6">
          {/* Pomodoro Timer */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-cyan-500" />
                Pomodoro Focus Timer
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePomodoro({ ...pomodoro, soundEnabled: !pomodoro.soundEnabled })
                  }
                  aria-label="Toggle timer sound"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {pomodoro.soundEnabled ? (
                    <Volume2 className="w-4 h-4" />
                  ) : (
                    <VolumeX className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowTimerConfig((s) => !s)}
                  className="text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline"
                >
                  {showTimerConfig ? 'Hide Setup' : 'Customize'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              {[
                { id: 'focus' as const, label: `Focus (${pomodoro.focusMinutes}m)` },
                { id: 'short' as const, label: `Short (${pomodoro.shortBreakMinutes}m)` },
                { id: 'long' as const, label: `Long (${pomodoro.longBreakMinutes}m)` },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSwitchMode(m.id)}
                  className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    pomoMode === m.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="my-6 text-center">
              <div className="font-mono text-5xl sm:text-6xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
                {formatTimer(secondsLeft)}
              </div>
              <div className="mt-4 w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 to-violet-500 transition-all duration-300"
                  style={{ width: `${pomoProgressPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <select
                value={pomoSubject}
                onChange={(e) => setPomoSubject(e.target.value as SubjectId | 'general')}
                aria-label="Pomodoro study subject"
                className="flex-1 px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
              >
                {SUBJECT_ORDER.map((sid) => (
                  <option key={sid} value={sid}>
                    {subjects[sid].name}
                  </option>
                ))}
                <option value="general">General Revision</option>
              </select>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950 hover:opacity-90"
                >
                  {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {running ? 'Pause' : 'Start'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setSecondsLeft(getModeDuration(pomoMode));
                  }}
                  aria-label="Reset Pomodoro timer"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {showTimerConfig && (
              <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-3">
                {[
                  { key: 'focusMinutes' as const, label: 'Focus (min)' },
                  { key: 'shortBreakMinutes' as const, label: 'Short (min)' },
                  { key: 'longBreakMinutes' as const, label: 'Long (min)' },
                ].map((field) => (
                  <div key={field.key}>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      {field.label}
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="180"
                      value={pomodoro[field.key]}
                      onChange={(e) => {
                        const val = Math.max(1, Math.min(180, Number(e.target.value) || 1));
                        const updated = { ...pomodoro, [field.key]: val };
                        onUpdatePomodoro(updated);
                        if (!running) {
                          if (field.key === 'focusMinutes' && pomoMode === 'focus') setSecondsLeft(val * 60);
                          if (field.key === 'shortBreakMinutes' && pomoMode === 'short') setSecondsLeft(val * 60);
                          if (field.key === 'longBreakMinutes' && pomoMode === 'long') setSecondsLeft(val * 60);
                        }
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Interactive Calendar View */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {calendarMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
              </h3>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() =>
                    setCalendarMonth(
                      new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1)
                    )
                  }
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                    setSelectedDate(today);
                  }}
                  className="px-2.5 py-1 rounded-md text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Today
                </button>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() =>
                    setCalendarMonth(
                      new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1)
                    )
                  }
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-400 mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((cell, idx) => {
                if (!cell.iso || !cell.day) {
                  return <div key={`empty-${idx}`} className="h-10" />;
                }
                const dayTasks = tasks.filter((t) => t.date === cell.iso);
                const dayMins = studyLogs
                  .filter((l) => l.date === cell.iso)
                  .reduce((s, l) => s + l.minutes, 0);
                const isSelected = selectedDate === cell.iso;
                const isToday = today === cell.iso;

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedDate(cell.iso!)}
                    className={`h-10 rounded-lg flex flex-col items-center justify-center text-xs font-mono tabular-nums transition-colors border ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-cyan-500 dark:text-slate-950 dark:border-cyan-500 font-bold'
                        : isToday
                        ? 'border-cyan-500/60 text-cyan-600 dark:text-cyan-400 bg-cyan-500/5'
                        : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <span>{cell.day}</span>
                    {(dayTasks.length > 0 || dayMins > 0) && (
                      <span
                        className={`text-[9px] leading-none mt-0.5 ${
                          isSelected ? 'opacity-90' : 'text-cyan-500'
                        }`}
                      >
                        {dayTasks.length > 0 ? `${dayTasks.length}t` : `${Math.round(dayMins / 60)}h`}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right 7 Columns: Tasks for Selected Date + Manual Study Log */}
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Tasks for {formatDateReadable(selectedDate)}
                </h3>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {tasksForSelectedDate.filter((t) => t.completed).length}/{tasksForSelectedDate.length} completed
                </div>
              </div>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                className="px-3 py-1.5 rounded-lg text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
              />
            </div>

            {/* Add / Edit Task Form */}
            <form onSubmit={handleTaskSubmit} className="mt-4 space-y-3 pb-5 border-b border-slate-200 dark:border-slate-800">
              {taskError && (
                <div className="text-xs text-rose-500">{taskError}</div>
              )}
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Add study task (e.g., Revise Biomolecules NCERT & PYQs)"
                  className="flex-1 px-3.5 py-2 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950 hover:opacity-90 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {editingTaskId ? 'Update' : 'Add Task'}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value as SubjectId | 'general')}
                  className="px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                >
                  {SUBJECT_ORDER.map((sid) => (
                    <option key={sid} value={sid}>
                      {subjects[sid].name}
                    </option>
                  ))}
                  <option value="general">General</option>
                </select>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="high">High Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="low">Low Priority</option>
                </select>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="5"
                    max="600"
                    value={plannedMinutes}
                    onChange={(e) => setPlannedMinutes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                  />
                  <span className="text-xs text-slate-400 shrink-0">min</span>
                </div>
              </div>
            </form>

            {/* Task List */}
            {tasksForSelectedDate.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No tasks planned for {formatDateReadable(selectedDate)}. Add a focused target above.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 mt-2">
                {tasksForSelectedDate.map((t) => {
                  const subName =
                    t.subjectId === 'general' ? 'General' : subjects[t.subjectId].name;
                  const subColor =
                    t.subjectId === 'general' ? '#64748B' : subjects[t.subjectId].color;
                  return (
                    <div key={t.id} className="py-3.5 flex items-center justify-between gap-3">
                      <label className="flex items-start gap-3 min-w-0 flex-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={t.completed}
                          onChange={() => onToggleTask(t.id)}
                          className="mt-1 w-4 h-4 rounded text-cyan-500 focus:ring-cyan-500"
                        />
                        <div className="min-w-0">
                          <div
                            className={`text-sm font-medium ${
                              t.completed
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {t.title}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <span className="w-2 h-2 rounded-xs" style={{ backgroundColor: subColor }} />
                              {subName}
                            </span>
                            <span>·</span>
                            <span
                              className={
                                t.priority === 'high'
                                  ? 'text-rose-500 font-medium'
                                  : t.priority === 'medium'
                                  ? 'text-amber-500 font-medium'
                                  : ''
                              }
                            >
                              {t.priority.charAt(0).toUpperCase() + t.priority.slice(1)}
                            </span>
                            <span>·</span>
                            <span>{t.plannedMinutes} mins</span>
                          </div>
                        </div>
                      </label>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTaskId(t.id);
                            setTitle(t.title);
                            setSubjectId(t.subjectId);
                            setPriority(t.priority);
                            setPlannedMinutes(String(t.plannedMinutes));
                          }}
                          aria-label="Edit task"
                          className="p-1.5 rounded text-slate-400 hover:text-slate-900 dark:hover:text-white"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(t)}
                          aria-label="Delete task"
                          className="p-1.5 rounded text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Log Study Hours Directly */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-3">
              Log Self-Study Hours ({formatDateReadable(selectedDate)})
            </h3>
            <form onSubmit={handleManualLog} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                value={logSubject}
                onChange={(e) => setLogSubject(e.target.value as SubjectId | 'general')}
                className="px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
              >
                {SUBJECT_ORDER.map((sid) => (
                  <option key={sid} value={sid}>
                    {subjects[sid].name}
                  </option>
                ))}
                <option value="general">General</option>
              </select>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min="1"
                  max="1440"
                  value={logMinutes}
                  onChange={(e) => setLogMinutes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                />
                <span className="text-xs text-slate-400">min</span>
              </div>
              <input
                type="text"
                value={logNote}
                onChange={(e) => setLogNote(e.target.value)}
                placeholder="Topic studied..."
                className="px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-violet-500 dark:text-white hover:opacity-90"
              >
                Log Study Time
              </button>
            </form>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Study Task?"
        message={`Remove "${deleteTarget?.title || ''}" from your planner?`}
        confirmLabel="Delete Task"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteTask(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
