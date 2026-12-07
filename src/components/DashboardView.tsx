import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Flame,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react';
import { MOTIVATIONAL_QUOTES, SUBJECT_ORDER } from '../data/syllabusData';
import { AppState, NavView } from '../types/tracker';
import {
  addDaysISO,
  calculateOverallCompletion,
  calculateStudyStreak,
  calculateSubjectCompletion,
  daysBetweenDates,
  formatDateReadable,
  getTodayISO,
} from '../utils/storage';

interface DashboardViewProps {
  state: AppState;
  onNavigate: (view: NavView) => void;
  onToggleTask: (taskId: string) => void;
  onOpenQuickAdd: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  onNavigate,
  onToggleTask,
  onOpenQuickAdd,
}) => {
  const today = getTodayISO();
  const [quoteIdx, setQuoteIdx] = useState(() => {
    const dayOfYear = Math.floor(
      (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24)
    );
    return dayOfYear % MOTIVATIONAL_QUOTES.length;
  });

  const overallPct = calculateOverallCompletion(state.chapters);
  const totalChapters = state.chapters.length;
  const completedChapters = state.chapters.filter((c) => c.progress === 100);
  const inProgressChapters = state.chapters.filter((c) => c.progress > 0 && c.progress < 100);
  const notStartedChapters = state.chapters.filter((c) => c.progress === 0);

  const totalMinutes = state.studyLogs.reduce((sum, l) => sum + l.minutes, 0);
  const totalHours = (totalMinutes / 60).toFixed(1);

  const todayMinutes = state.studyLogs
    .filter((l) => l.date === today)
    .reduce((sum, l) => sum + l.minutes, 0);
  const weekStart = addDaysISO(today, -6);
  const weekMinutes = state.studyLogs
    .filter((l) => l.date >= weekStart && l.date <= today)
    .reduce((sum, l) => sum + l.minutes, 0);

  const totalTests = state.tests.length;
  const avgTestPct =
    totalTests > 0
      ? (state.tests.reduce((sum, t) => sum + t.percentage, 0) / totalTests).toFixed(1)
      : '—';

  const sortedExams = useMemo(
    () => [...state.examDates].sort((a, b) => a.date.localeCompare(b.date)),
    [state.examDates]
  );

  const firstBoardExam =
    sortedExams.find((ex) => daysBetweenDates(today, ex.date) >= 0) || sortedExams[0];
  const daysToFirstExam = firstBoardExam
    ? daysBetweenDates(today, firstBoardExam.date)
    : daysBetweenDates(today, '2027-02-16');

  const todayTasks = useMemo(
    () => state.tasks.filter((t) => t.date === today),
    [state.tasks, today]
  );

  const recentlyCompleted = useMemo(() => {
    return [...completedChapters]
      .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''))
      .slice(0, 5);
  }, [completedChapters]);

  const streak = calculateStudyStreak(state);
  const dailyGoalPct = Math.min(
    100,
    Math.round((todayMinutes / Math.max(1, state.profile.dailyGoalHours * 60)) * 100)
  );
  const weeklyGoalPct = Math.min(
    100,
    Math.round((weekMinutes / Math.max(1, state.profile.weeklyGoalHours * 60)) * 100)
  );

  const quote = MOTIVATIONAL_QUOTES[quoteIdx % MOTIVATIONAL_QUOTES.length];

  return (
    <div className="space-y-6">
      {/* Top Hero Overview & First Board Countdown */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-gradient-to-br from-cyan-500/10 via-violet-500/10 to-transparent blur-2xl"
          aria-hidden="true"
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {state.profile.board} · {state.profile.className} · {state.profile.stream} · Board Exam {state.profile.examYear}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              Welcome back, {state.profile.name}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              “{quote.text}” <span className="text-slate-400 dark:text-slate-500">— {quote.author}</span>
              <button
                type="button"
                onClick={() => setQuoteIdx((i) => (i + 1) % MOTIVATIONAL_QUOTES.length)}
                aria-label="Next motivational note"
                className="inline-flex items-center ml-2 text-xs text-cyan-600 dark:text-cyan-400 hover:underline"
              >
                <RefreshCw className="w-3 h-3 mr-1" /> Next
              </button>
            </p>
          </div>

          {/* Primary Countdown Block */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 lg:pl-8 shrink-0">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                First Board Exam ({firstBoardExam?.subjectName || 'Physics'})
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-3xl sm:text-4xl font-extrabold text-cyan-600 dark:text-cyan-400 tabular-nums">
                  {daysToFirstExam >= 0 ? daysToFirstExam : 0}
                </span>
                <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  {daysToFirstExam === 1 ? 'day remaining' : 'days remaining'}
                </span>
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {formatDateReadable(firstBoardExam?.date || '2027-02-16')} · {firstBoardExam?.time || '10:30 AM'}
              </div>
            </div>

            <div className="pl-6 border-l border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Study Streak</div>
              <div className="mt-1 flex items-center gap-1.5">
                <Flame className="w-5 h-5 text-amber-500" />
                <span className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {streak}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">days</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="mt-1 text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline"
              >
                Open Planner
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3 sm:gap-4">
        {[
          { label: 'Overall Syllabus', value: `${overallPct}%`, sub: `${completedChapters.length}/${totalChapters} done` },
          { label: 'Total Chapters', value: String(totalChapters), sub: 'CBSE 2026–27' },
          { label: 'Completed', value: String(completedChapters.length), sub: '100% ready', accent: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'In Progress', value: String(inProgressChapters.length), sub: '1%–99% active', accent: 'text-cyan-600 dark:text-cyan-400' },
          { label: 'Not Started', value: String(notStartedChapters.length), sub: '0% pending' },
          { label: 'Study Hours', value: `${totalHours}h`, sub: `${(todayMinutes / 60).toFixed(1)}h today` },
          {
            label: 'Test Average',
            value: avgTestPct === '—' ? '—' : `${avgTestPct}%`,
            sub: `${totalTests} ${totalTests === 1 ? 'test' : 'tests'} logged`,
            accent: 'text-violet-600 dark:text-violet-400',
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-4"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{kpi.label}</div>
            <div className={`mt-1.5 font-display text-2xl font-bold tabular-nums ${kpi.accent || 'text-slate-900 dark:text-white'}`}>
              {kpi.value}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
              {kpi.sub}
            </div>
          </div>
        ))}
      </section>

      {/* Subject-Wise Progress Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Subject-Wise Syllabus Progress
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className="text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1"
          >
            Full Analytics <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {SUBJECT_ORDER.map((sid) => {
            const sub = state.subjects[sid];
            const chs = state.chapters.filter((c) => c.subjectId === sid);
            const pct = calculateSubjectCompletion(state.chapters, sid);
            const done = chs.filter((c) => c.progress === 100).length;
            const inProg = chs.filter((c) => c.progress > 0 && c.progress < 100).length;
            const exam = state.examDates.find((e) => e.subjectId === sid);
            const daysLeft = exam ? daysBetweenDates(today, exam.date) : null;

            return (
              <button
                key={sid}
                type="button"
                onClick={() => onNavigate(sid)}
                className="text-left rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-all group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: sub.color }}
                      />
                      <span className="font-display text-base font-bold text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                        {sub.name}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Code {sub.code} · {chs.length} Chapters
                    </div>
                  </div>
                  <span className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                    {pct}%
                  </span>
                </div>

                <div className="mt-4 w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: sub.color }}
                  />
                </div>

                <div className="mt-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>
                    {done} done · {inProg} active
                  </span>
                  <span>
                    {daysLeft !== null ? (daysLeft >= 0 ? `${daysLeft}d to exam` : 'Completed') : '—'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split: Today's Targets + Preparation Summaries + Upcoming Exams & Recent */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Columns: Today's Study Targets & Daily/Weekly Summary */}
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Today’s Study Targets
                </h3>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {formatDateReadable(today)} · {todayTasks.filter((t) => t.completed).length}/{todayTasks.length} completed
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenQuickAdd}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Task
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('planner')}
                  className="text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline px-2 py-1.5"
                >
                  Planner
                </button>
              </div>
            </div>

            {todayTasks.length === 0 ? (
              <div className="py-8 text-center">
                <Target className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  No study tasks scheduled for today yet
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Add chapter targets or launch a 25-minute Pomodoro session in the planner.
                </p>
                <button
                  type="button"
                  onClick={onOpenQuickAdd}
                  className="mt-4 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950 hover:opacity-90 transition-opacity"
                >
                  Add Today’s First Target
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 mt-2">
                {todayTasks.map((task) => {
                  const subName =
                    task.subjectId === 'general' ? 'General' : state.subjects[task.subjectId].name;
                  return (
                    <div key={task.id} className="py-3 flex items-center justify-between gap-3">
                      <label className="flex items-center gap-3 min-w-0 cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={task.completed}
                          onChange={() => onToggleTask(task.id)}
                          className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-cyan-500 focus:ring-cyan-500"
                        />
                        <div className="min-w-0">
                          <div
                            className={`text-sm font-medium truncate ${
                              task.completed
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {task.title}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {subName} · {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)} priority · {task.plannedMinutes} mins
                          </div>
                        </div>
                      </label>
                      <span
                        className={`text-xs font-medium shrink-0 ${
                          task.completed
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {task.completed ? 'Done' : 'Pending'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Daily & Weekly Preparation Summaries */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white pb-4 border-b border-slate-200 dark:border-slate-800">
              Daily & Weekly Preparation Summary
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5">
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-cyan-500" /> Today’s Study Goal
                  </span>
                  <span className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                    {(todayMinutes / 60).toFixed(1)} / {state.profile.dailyGoalHours} hrs
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-cyan-500 transition-all duration-300"
                    style={{ width: `${dailyGoalPct}%` }}
                  />
                </div>
                <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {dailyGoalPct}% of daily target achieved
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-violet-500" /> Last 7 Days Volume
                  </span>
                  <span className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                    {(weekMinutes / 60).toFixed(1)} / {state.profile.weeklyGoalHours} hrs
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-violet-500 transition-all duration-300"
                    style={{ width: `${weeklyGoalPct}%` }}
                  />
                </div>
                <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {weeklyGoalPct}% of weekly target achieved
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right 5 Columns: Upcoming Exam Dates + Recently Completed Chapters */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-cyan-500" />
                Upcoming Board Dates
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('datesheet')}
                className="text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline"
              >
                Edit Dates
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 mt-2">
              {sortedExams.map((ex) => {
                const days = daysBetweenDates(today, ex.date);
                return (
                  <div key={ex.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {ex.subjectName}{' '}
                        <span className="font-normal text-xs text-slate-500 dark:text-slate-400">
                          ({ex.subjectCode})
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                        {formatDateReadable(ex.date)} · {ex.time}
                      </div>
                    </div>
                    <div className="text-right shrink-0 font-mono text-xs font-semibold tabular-nums">
                      {days < 0 ? (
                        <span className="text-emerald-600 dark:text-emerald-400">Done</span>
                      ) : days === 0 ? (
                        <span className="text-amber-500">Exam Today</span>
                      ) : (
                        <span className="text-cyan-600 dark:text-cyan-400">{days}d left</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Recently Completed Chapters
              </h3>
            </div>
            {recentlyCompleted.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Mark any chapter as 100% completed to see your milestone history here.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 mt-2">
                {recentlyCompleted.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onNavigate(ch.subjectId)}
                    className="w-full text-left py-3 flex items-center justify-between gap-3 hover:opacity-80 transition-opacity"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {ch.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {state.subjects[ch.subjectId].name} · {ch.completedAt ? formatDateReadable(ch.completedAt) : 'Completed'}
                      </div>
                    </div>
                    <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                      100%
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
