import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, RefreshCw } from 'lucide-react';
import { SUBJECT_ORDER } from '../data/syllabusData';
import { Chapter, SubjectConfig, SubjectId } from '../types/tracker';
import {
  addDaysISO,
  daysSinceISO,
  formatDateReadable,
  getTodayISO,
  isChapterStaleRevision,
} from '../utils/storage';

interface RevisionHubViewProps {
  chapters: Chapter[];
  subjects: Record<SubjectId, SubjectConfig>;
  staleRevisionDays: number;
  onUpdateChapter: (chapterId: string, updater: (ch: Chapter) => Chapter) => void;
  onNavigateSubject: (sid: SubjectId) => void;
}

type RevisionTab = 'all_due' | 'weak' | 'stale' | 'completed';

export const RevisionHubView: React.FC<RevisionHubViewProps> = ({
  chapters,
  subjects,
  staleRevisionDays,
  onUpdateChapter,
  onNavigateSubject,
}) => {
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>('all');
  const [tab, setTab] = useState<RevisionTab>('all_due');
  const today = getTodayISO();

  const stats = useMemo(() => {
    const active = chapters.filter((c) => c.progress > 0);
    const r1 = chapters.filter((c) => c.revision1).length;
    const r2 = chapters.filter((c) => c.revision2).length;
    const r3 = chapters.filter((c) => c.revision3).length;
    const weak = chapters.filter((c) => c.isWeak || c.weakTopicNotes.trim().length > 0).length;
    const stale = chapters.filter((c) => isChapterStaleRevision(c, staleRevisionDays)).length;
    return {
      total: chapters.length,
      started: active.length,
      r1,
      r2,
      r3,
      weak,
      stale,
    };
  }, [chapters, staleRevisionDays]);

  const filteredList = useMemo(() => {
    return chapters
      .filter((c) => (subjectFilter === 'all' ? true : c.subjectId === subjectFilter))
      .filter((c) => {
        const isWeak = c.isWeak || c.weakTopicNotes.trim().length > 0;
        const isStale = isChapterStaleRevision(c, staleRevisionDays);
        const allThreeDone = c.revision1 && c.revision2 && c.revision3;

        if (tab === 'weak') return isWeak;
        if (tab === 'stale') return isStale;
        if (tab === 'completed') return allThreeDone;
        return c.progress > 0 && !allThreeDone;
      })
      .sort((a, b) => {
        const staleA = isChapterStaleRevision(a, staleRevisionDays) ? 1 : 0;
        const staleB = isChapterStaleRevision(b, staleRevisionDays) ? 1 : 0;
        if (staleA !== staleB) return staleB - staleA;
        if (a.isWeak !== b.isWeak) return a.isWeak ? -1 : 1;
        return a.order - b.order;
      });
  }, [chapters, subjectFilter, tab, staleRevisionDays]);

  const toggleRevision = (ch: Chapter, key: 'revision1' | 'revision2' | 'revision3', checked: boolean) => {
    const nowIso = new Date().toISOString();
    const suggestedDue =
      key === 'revision1' && checked
        ? addDaysISO(today, 5)
        : key === 'revision2' && checked
        ? addDaysISO(today, 10)
        : '';

    onUpdateChapter(ch.id, (prev) => ({
      ...prev,
      [key]: checked,
      lastRevisedAt: checked ? nowIso : prev.lastRevisedAt,
      revisionDueDate: checked && suggestedDue ? suggestedDue : prev.revisionDueDate,
    }));
  };

  return (
    <div className="space-y-6">
      {/* Revision KPI Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {[
          { label: 'Active Chapters', value: `${stats.started}/${stats.total}`, sub: 'Started or completed' },
          { label: '1st Revision', value: String(stats.r1), sub: `${Math.round((stats.r1 / Math.max(1, stats.total)) * 100)}% of syllabus` },
          { label: '2nd Revision', value: String(stats.r2), sub: `${Math.round((stats.r2 / Math.max(1, stats.total)) * 100)}% of syllabus` },
          { label: '3rd Revision', value: String(stats.r3), sub: `${Math.round((stats.r3 / Math.max(1, stats.total)) * 100)}% mastered`, accent: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Weak Chapters', value: String(stats.weak), sub: 'Need extra focus', accent: 'text-amber-600 dark:text-amber-400' },
          { label: 'Revision Overdue', value: String(stats.stale), sub: `>${staleRevisionDays}d or due passed`, accent: 'text-rose-600 dark:text-rose-400' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-4"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</div>
            <div className={`mt-1.5 font-display text-2xl font-bold tabular-nums ${kpi.accent || 'text-slate-900 dark:text-white'}`}>
              {kpi.value}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">{kpi.sub}</div>
          </div>
        ))}
      </section>

      {/* Filter Controls */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          {[
            { id: 'all_due' as const, label: 'Requiring Revision' },
            { id: 'stale' as const, label: `Not Revised Recently (${stats.stale})` },
            { id: 'weak' as const, label: `Weak Chapters (${stats.weak})` },
            { id: 'completed' as const, label: 'All 3 Revisions Done' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value as SubjectId | 'all')}
          className="px-3 py-2 rounded-lg text-xs font-medium bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
        >
          <option value="all">All Subjects</option>
          {SUBJECT_ORDER.map((sid) => (
            <option key={sid} value={sid}>
              {subjects[sid].name}
            </option>
          ))}
        </select>
      </section>

      {/* Revision Table / List */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] overflow-hidden">
        {filteredList.length === 0 ? (
          <div className="p-10 text-center">
            <RefreshCw className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {tab === 'all_due'
                ? 'No active chapters waiting for revision yet'
                : 'No chapters in this revision view'}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Start studying chapters in Physics, Chemistry, Biology, or Physical Education to schedule revisions here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
            {filteredList.map((ch) => {
              const sub = subjects[ch.subjectId];
              const isStale = isChapterStaleRevision(ch, staleRevisionDays);
              const daysAgo = daysSinceISO(ch.lastRevisedAt || ch.lastStudiedAt);
              const duePassed = Boolean(ch.revisionDueDate && ch.revisionDueDate <= today);

              return (
                <div
                  key={ch.id}
                  className={`p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 transition-colors ${
                    isStale ? 'bg-amber-500/[0.04]' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                        <span
                          className="w-2 h-2 rounded-xs"
                          style={{ backgroundColor: sub.color }}
                        />
                        {sub.name}
                      </span>
                      <span>·</span>
                      <span className="tabular-nums">Progress {ch.progress}%</span>
                      {isStale && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                            <AlertCircle className="w-3.5 h-3.5" />
                            {duePassed
                              ? 'Revision due today/overdue'
                              : daysAgo !== null
                              ? `Not revised in ${daysAgo}d`
                              : 'Needs 1st revision'}
                          </span>
                        </>
                      )}
                      {ch.isWeak && (
                        <>
                          <span>·</span>
                          <span className="font-semibold text-rose-600 dark:text-rose-400">
                            Weak Chapter
                          </span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigateSubject(ch.subjectId)}
                      className="font-display text-base font-semibold text-slate-900 dark:text-white hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors text-left"
                    >
                      {ch.order}. {ch.title}
                    </button>

                    {ch.weakTopicNotes.trim() && (
                      <div className="text-xs text-slate-600 dark:text-slate-300">
                        Weak focus: {ch.weakTopicNotes}
                      </div>
                    )}
                  </div>

                  {/* Revision Checkboxes + Due Date */}
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    {(
                      [
                        { key: 'revision1', label: '1st Rev' },
                        { key: 'revision2', label: '2nd Rev' },
                        { key: 'revision3', label: '3rd Rev' },
                      ] as const
                    ).map((rev) => {
                      const active = ch[rev.key];
                      return (
                        <label
                          key={rev.key}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                            active
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={(e) => toggleRevision(ch, rev.key, e.target.checked)}
                            className="w-3.5 h-3.5 rounded text-emerald-500 focus:ring-emerald-500"
                          />
                          <span>{rev.label}</span>
                        </label>
                      );
                    })}

                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <input
                        type="date"
                        aria-label={`Revision due date for ${ch.title}`}
                        value={ch.revisionDueDate}
                        onChange={(e) =>
                          onUpdateChapter(ch.id, (p) => ({ ...p, revisionDueDate: e.target.value }))
                        }
                        className="px-2.5 py-1.5 rounded-lg text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onUpdateChapter(ch.id, (p) => ({ ...p, isWeak: !p.isWeak }))
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        ch.isWeak
                          ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {ch.isWeak ? 'Weak Flagged' : 'Flag Weak'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
        <span>
          Checking 1st or 2nd Revision automatically schedules your next revision due date (+5 days / +10 days), which you can customize anytime. Last updated chapters reflect immediately across the Dashboard.
        </span>
        {filteredList.length > 0 && (
          <span className="hidden sm:inline tabular-nums">
            · Threshold: {staleRevisionDays} days ({formatDateReadable(today)})
          </span>
        )}
      </div>
    </div>
  );
};
