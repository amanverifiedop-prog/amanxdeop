import React, { useMemo } from 'react';
import { SUBJECT_ORDER } from '../data/syllabusData';
import { AppState } from '../types/tracker';
import {
  addDaysISO,
  calculateOverallCompletion,
  calculateSubjectCompletion,
  getTodayISO,
} from '../utils/storage';
import { BarChartSVG, DonutChart, LineChartSVG } from './Charts';

interface AnalyticsViewProps {
  state: AppState;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ state }) => {
  const today = getTodayISO();
  const overallPct = calculateOverallCompletion(state.chapters);
  const completedCount = state.chapters.filter((c) => c.progress === 100).length;
  const inProgressCount = state.chapters.filter((c) => c.progress > 0 && c.progress < 100).length;
  const notStartedCount = state.chapters.filter((c) => c.progress === 0).length;

  const subjectBars = useMemo(
    () =>
      SUBJECT_ORDER.map((sid) => ({
        label: state.subjects[sid].shortName,
        value: calculateSubjectCompletion(state.chapters, sid),
        color: state.subjects[sid].color,
      })),
    [state.chapters, state.subjects]
  );

  // Daily study hours (last 14 days)
  const dailyStudyBars = useMemo(() => {
    const arr = [];
    for (let i = 13; i >= 0; i--) {
      const iso = addDaysISO(today, -i);
      const mins = state.studyLogs
        .filter((l) => l.date === iso)
        .reduce((s, l) => s + l.minutes, 0);
      arr.push({
        label: iso.slice(5),
        value: Number((mins / 60).toFixed(1)),
        color: '#06B6D4',
      });
    }
    return arr;
  }, [state.studyLogs, today]);

  // Weekly study hours (last 8 weeks)
  const weeklyStudyBars = useMemo(() => {
    const arr = [];
    for (let w = 7; w >= 0; w--) {
      const endISO = addDaysISO(today, -w * 7);
      const startISO = addDaysISO(endISO, -6);
      const mins = state.studyLogs
        .filter((l) => l.date >= startISO && l.date <= endISO)
        .reduce((s, l) => s + l.minutes, 0);
      arr.push({
        label: startISO.slice(5),
        value: Number((mins / 60).toFixed(1)),
        color: '#8B5CF6',
      });
    }
    return arr;
  }, [state.studyLogs, today]);

  // Test performance line
  const testTrend = useMemo(
    () =>
      [...state.tests]
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-20)
        .map((t) => ({
          label: t.date.slice(5),
          value: Number(t.percentage.toFixed(1)),
          detail: state.subjects[t.subjectId].shortName,
        })),
    [state.tests, state.subjects]
  );

  // Completed chapters over time (cumulative by date)
  const completedOverTime = useMemo(() => {
    const dated = state.chapters
      .filter((c) => c.progress === 100 && c.completedAt)
      .map((c) => c.completedAt!.slice(0, 10))
      .sort();
    if (dated.length === 0) return [];
    const countsByDate = new Map<string, number>();
    for (const d of dated) {
      countsByDate.set(d, (countsByDate.get(d) || 0) + 1);
    }
    let running = 0;
    return Array.from(countsByDate.entries()).map(([dateISO, count]) => {
      running += count;
      return {
        label: dateISO.slice(5),
        value: running,
      };
    });
  }, [state.chapters]);

  // Revision completion stats
  const revisionStats = useMemo(() => {
    const total = Math.max(1, state.chapters.length);
    const r1 = state.chapters.filter((c) => c.revision1).length;
    const r2 = state.chapters.filter((c) => c.revision2).length;
    const r3 = state.chapters.filter((c) => c.revision3).length;
    const ncert = state.chapters.filter((c) => c.ncertRead).length;
    const pyq = state.chapters.filter((c) => c.pyqDone).length;
    return [
      { label: 'NCERT', value: Math.round((ncert / total) * 100), color: '#3B82F6' },
      { label: 'PYQs', value: Math.round((pyq / total) * 100), color: '#06B6D4' },
      { label: '1st Rev', value: Math.round((r1 / total) * 100), color: '#10B981' },
      { label: '2nd Rev', value: Math.round((r2 / total) * 100), color: '#8B5CF6' },
      { label: '3rd Rev', value: Math.round((r3 / total) * 100), color: '#F59E0B' },
    ];
  }, [state.chapters]);

  return (
    <div className="space-y-6">
      {/* Row 1: Overall Syllabus Ring + Subject Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Overall Syllabus Completion
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Dynamic completion across {state.chapters.length} CBSE chapters
            </p>
          </div>
          <div className="my-6 flex items-center justify-center">
            <DonutChart
              percentage={overallPct}
              size={176}
              strokeWidth={16}
              color="#06B6D4"
              subLabel="Syllabus Done"
            />
          </div>
          <div className="grid grid-cols-3 gap-2 pt-4 border-t border-slate-200 dark:border-slate-800 text-center tabular-nums">
            <div>
              <div className="font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {completedCount}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Completed</div>
            </div>
            <div>
              <div className="font-mono text-lg font-bold text-cyan-600 dark:text-cyan-400">
                {inProgressCount}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">In Progress</div>
            </div>
            <div>
              <div className="font-mono text-lg font-bold text-slate-500 dark:text-slate-400">
                {notStartedCount}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Not Started</div>
            </div>
          </div>
        </section>

        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
            Subject-Wise Completion Comparison (%)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Percentage progress across Physics, Chemistry, Biology, and Physical Education
          </p>
          <BarChartSVG data={subjectBars} maxValue={100} unit="%" height={240} />
        </section>
      </div>

      {/* Row 2: Daily Study Time + Weekly Study Time */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
            Daily Study Time (Last 14 Days)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Hours logged via Pomodoro sessions and manual entries
          </p>
          <BarChartSVG
            data={dailyStudyBars}
            unit="h"
            height={220}
          />
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
            Weekly Study Volume (Last 8 Weeks)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            7-day rolling study hours per week
          </p>
          <BarChartSVG
            data={weeklyStudyBars}
            unit="h"
            height={220}
          />
        </section>
      </div>

      {/* Row 3: Test Performance + Completed Chapters Over Time + Revision Milestones */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
            Test Performance Graph (%)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Chronological test score progression
          </p>
          <LineChartSVG
            points={testTrend}
            maxValue={100}
            unit="%"
            color="#8B5CF6"
            emptyText="Log test scores in Marks & Tests to view your performance curve."
          />
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
            Completed Chapters Over Time
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Cumulative count of chapters reaching 100%
          </p>
          <LineChartSVG
            points={completedOverTime}
            maxValue={Math.max(10, state.chapters.length)}
            unit=" ch"
            color="#10B981"
            emptyText="Mark chapters as 100% completed to chart your completion velocity."
          />
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
            Revision & Readiness Milestones
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Percentage of total chapters across key checkpoints
          </p>
          <BarChartSVG data={revisionStats} maxValue={100} unit="%" height={220} />
        </section>
      </div>
    </div>
  );
};
