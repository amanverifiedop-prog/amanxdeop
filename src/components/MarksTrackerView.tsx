import React, { useMemo, useState } from 'react';
import { Award, ClipboardCheck, Edit3, Plus, Trash2, TrendingUp } from 'lucide-react';
import { SUBJECT_ORDER } from '../data/syllabusData';
import { Chapter, SubjectConfig, SubjectId, TestRecord } from '../types/tracker';
import { formatDateReadable, getTodayISO } from '../utils/storage';
import { BarChartSVG, LineChartSVG } from './Charts';
import { ConfirmDialog } from './Modals';

interface MarksTrackerViewProps {
  tests: TestRecord[];
  subjects: Record<SubjectId, SubjectConfig>;
  chapters: Chapter[];
  onAddTest: (payload: Omit<TestRecord, 'id' | 'percentage' | 'createdAt'>) => void;
  onUpdateTest: (id: string, payload: Omit<TestRecord, 'id' | 'percentage' | 'createdAt'>) => void;
  onDeleteTest: (id: string) => void;
}

export const MarksTrackerView: React.FC<MarksTrackerViewProps> = ({
  tests,
  subjects,
  chapters,
  onAddTest,
  onUpdateTest,
  onDeleteTest,
}) => {
  const [subjectId, setSubjectId] = useState<SubjectId>('physics');
  const [chapterName, setChapterName] = useState('Full Syllabus');
  const [customChapter, setCustomChapter] = useState('');
  const [obtainedMarks, setObtainedMarks] = useState('');
  const [maxMarks, setMaxMarks] = useState('70');
  const [date, setDate] = useState(getTodayISO());
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [filterSubject, setFilterSubject] = useState<SubjectId | 'all'>('all');
  const [deleteTarget, setDeleteTarget] = useState<TestRecord | null>(null);

  const subjectChapters = useMemo(
    () =>
      chapters
        .filter((c) => c.subjectId === subjectId)
        .sort((a, b) => a.order - b.order),
    [chapters, subjectId]
  );

  const computedPreviewPct = useMemo(() => {
    const obt = Number(obtainedMarks);
    const max = Number(maxMarks);
    if (!Number.isFinite(obt) || !Number.isFinite(max) || max <= 0 || obt < 0 || obt > max) {
      return null;
    }
    return ((obt / max) * 100).toFixed(1);
  }, [obtainedMarks, maxMarks]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const obt = Number(obtainedMarks);
    const max = Number(maxMarks);

    if (!Number.isFinite(max) || max <= 0) {
      setError('Maximum marks must be greater than 0.');
      return;
    }
    if (obtainedMarks.trim() === '' || !Number.isFinite(obt) || obt < 0 || obt > max) {
      setError(`Obtained marks must be a valid number between 0 and ${max}.`);
      return;
    }

    const finalChapter =
      chapterName === '__custom__'
        ? customChapter.trim() || 'Custom Test'
        : chapterName;

    const payload = {
      subjectId,
      chapterName: finalChapter,
      obtainedMarks: obt,
      maxMarks: max,
      date: date || getTodayISO(),
      remarks: remarks.trim(),
    };

    if (editingId) {
      onUpdateTest(editingId, payload);
      setEditingId(null);
    } else {
      onAddTest(payload);
    }

    setObtainedMarks('');
    setRemarks('');
    setCustomChapter('');
  };

  const startEdit = (t: TestRecord) => {
    setEditingId(t.id);
    setSubjectId(t.subjectId);
    const matchesExisting = chapters.some(
      (c) => c.subjectId === t.subjectId && c.title === t.chapterName
    );
    if (
      matchesExisting ||
      t.chapterName === 'Full Syllabus' ||
      t.chapterName === 'Pre-Board Examination'
    ) {
      setChapterName(t.chapterName);
      setCustomChapter('');
    } else {
      setChapterName('__custom__');
      setCustomChapter(t.chapterName);
    }
    setObtainedMarks(String(t.obtainedMarks));
    setMaxMarks(String(t.maxMarks));
    setDate(t.date);
    setRemarks(t.remarks);
    setError('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setObtainedMarks('');
    setRemarks('');
    setError('');
  };

  const filteredTests = useMemo(() => {
    return tests
      .filter((t) => (filterSubject === 'all' ? true : t.subjectId === filterSubject))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [tests, filterSubject]);

  const summary = useMemo(() => {
    if (tests.length === 0) {
      return { total: 0, avg: '—', highest: '—', highestSub: 'No tests yet' };
    }
    const avg = (tests.reduce((s, t) => s + t.percentage, 0) / tests.length).toFixed(1);
    const top = [...tests].sort((a, b) => b.percentage - a.percentage)[0];
    return {
      total: tests.length,
      avg: `${avg}%`,
      highest: `${top.percentage.toFixed(1)}%`,
      highestSub: `${subjects[top.subjectId].name} (${top.obtainedMarks}/${top.maxMarks})`,
    };
  }, [tests, subjects]);

  const subjectAvgData = useMemo(() => {
    return SUBJECT_ORDER.map((sid) => {
      const list = tests.filter((t) => t.subjectId === sid);
      const avg =
        list.length > 0
          ? Number((list.reduce((s, t) => s + t.percentage, 0) / list.length).toFixed(1))
          : 0;
      return {
        label: subjects[sid].shortName,
        value: avg,
        color: subjects[sid].color,
      };
    });
  }, [tests, subjects]);

  const trendPoints = useMemo(() => {
    return [...filteredTests]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-15)
      .map((t) => ({
        label: t.date.slice(5),
        value: Number(t.percentage.toFixed(1)),
        detail: subjects[t.subjectId].shortName,
      }));
  }, [filteredTests, subjects]);

  return (
    <div className="space-y-6">
      {/* KPI Summary */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Tests Attempted</div>
          <div className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {summary.total}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">All subjects combined</div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Average Score</div>
          <div className="mt-1.5 font-display text-2xl font-bold text-cyan-600 dark:text-cyan-400 tabular-nums">
            {summary.avg}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Overall mean percentage</div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Highest Score</div>
          <div className="mt-1.5 font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {summary.highest}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
            {summary.highestSub}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Subject Benchmark</div>
          <div className="mt-2 space-y-1 text-xs tabular-nums">
            {SUBJECT_ORDER.map((sid) => {
              const d = subjectAvgData.find((x) => x.label === subjects[sid].shortName);
              const count = tests.filter((t) => t.subjectId === sid).length;
              return (
                <div key={sid} className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">{subjects[sid].shortName}</span>
                  <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                    {count > 0 ? `${d?.value}%` : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Add Test Form + Performance Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-cyan-500" />
              {editingId ? 'Edit Test Record' : 'Record New Test Score'}
            </h3>
            {computedPreviewPct !== null && (
              <span className="font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400 tabular-nums">
                {computedPreviewPct}%
              </span>
            )}
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Subject
                </label>
                <select
                  value={subjectId}
                  onChange={(e) => {
                    setSubjectId(e.target.value as SubjectId);
                    setChapterName('Full Syllabus');
                  }}
                  className="w-full px-3 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                >
                  {SUBJECT_ORDER.map((sid) => (
                    <option key={sid} value={sid}>
                      {subjects[sid].name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Test Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Chapter / Exam Scope
              </label>
              <select
                value={chapterName}
                onChange={(e) => setChapterName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
              >
                <option value="Full Syllabus">Full Syllabus Sample Paper</option>
                <option value="Pre-Board Examination">Pre-Board Examination</option>
                {subjectChapters.map((c) => (
                  <option key={c.id} value={c.title}>
                    {c.order}. {c.title}
                  </option>
                ))}
                <option value="__custom__">Custom Chapter / Unit Test...</option>
              </select>
            </div>

            {chapterName === '__custom__' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Custom Chapter Name
                </label>
                <input
                  type="text"
                  value={customChapter}
                  onChange={(e) => setCustomChapter(e.target.value)}
                  placeholder="e.g., Unit I + Unit II Combined Test"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Obtained Marks
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={obtainedMarks}
                  onChange={(e) => setObtainedMarks(e.target.value)}
                  placeholder="e.g., 63"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Maximum Marks
                </label>
                <input
                  type="number"
                  step="1"
                  value={maxMarks}
                  onChange={(e) => setMaxMarks(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Remarks / Error Analysis
              </label>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="e.g., Lost 3 marks in Case Study Q32"
                className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="w-full sm:w-auto px-5 py-2.5 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950 hover:opacity-90 transition-opacity"
              >
                {editingId ? 'Update Test Score' : 'Add Test Score'}
              </button>
            </div>
          </form>
        </section>

        {/* Charts Column */}
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
              <TrendingUp className="w-4 h-4 text-violet-500" />
              Score Trend Over Time (%)
            </h3>
            <LineChartSVG
              points={trendPoints}
              maxValue={100}
              unit="%"
              color="#8B5CF6"
              emptyText="Record your first test score to plot your performance trend."
            />
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
              <Award className="w-4 h-4 text-cyan-500" />
              Subject-Wise Average Comparison (%)
            </h3>
            <BarChartSVG
              data={tests.length > 0 ? subjectAvgData : []}
              maxValue={100}
              unit="%"
              emptyText="Add subject tests to compare average percentages across Physics, Chemistry, Biology, and PE."
            />
          </section>
        </div>
      </div>

      {/* Test History Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-cyan-500" />
            Test History ({filteredTests.length})
          </h3>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
            <button
              type="button"
              onClick={() => setFilterSubject('all')}
              className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                filterSubject === 'all'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              All
            </button>
            {SUBJECT_ORDER.map((sid) => (
              <button
                key={sid}
                type="button"
                onClick={() => setFilterSubject(sid)}
                className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                  filterSubject === sid
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {subjects[sid].shortName}
              </button>
            ))}
          </div>
        </div>

        {filteredTests.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
            No test records found. Use the form above to log your practice tests, pre-boards, or sample papers.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium">Subject</th>
                  <th className="py-3 px-4 font-medium">Chapter / Paper</th>
                  <th className="py-3 px-4 font-medium text-right">Marks</th>
                  <th className="py-3 px-4 font-medium text-right">Percentage</th>
                  <th className="py-3 px-4 font-medium">Remarks</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredTests.map((t) => {
                  const sub = subjects[t.subjectId];
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="py-3 px-5 text-xs font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        {formatDateReadable(t.date)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200">
                          <span
                            className="w-2 h-2 rounded-xs"
                            style={{ backgroundColor: sub.color }}
                          />
                          {sub.name}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-slate-900 dark:text-slate-100">
                        {t.chapterName}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-right text-slate-700 dark:text-slate-200 tabular-nums whitespace-nowrap">
                        {t.obtainedMarks} / {t.maxMarks}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono font-semibold text-right tabular-nums whitespace-nowrap">
                        <span
                          className={
                            t.percentage >= 85
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : t.percentage >= 65
                              ? 'text-cyan-600 dark:text-cyan-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }
                        >
                          {t.percentage.toFixed(1)}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 max-w-xs truncate">
                        {t.remarks || '—'}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => startEdit(t)}
                          aria-label="Edit test record"
                          className="p-1.5 rounded text-slate-400 hover:text-slate-900 dark:hover:text-white"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(t)}
                          aria-label="Delete test record"
                          className="p-1.5 rounded text-slate-400 hover:text-rose-500 ml-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Test Record?"
        message={`Remove the ${deleteTarget ? subjects[deleteTarget.subjectId].name : ''} test (${deleteTarget?.chapterName || ''}) from your history?`}
        confirmLabel="Delete Test"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteTest(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
