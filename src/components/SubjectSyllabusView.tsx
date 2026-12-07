import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Chapter, SubjectConfig, SubjectId, Subtopic } from '../types/tracker';
import { formatDateReadable, getTodayISO } from '../utils/storage';
import { ConfirmDialog } from './Modals';

interface SubjectSyllabusViewProps {
  subject: SubjectConfig;
  chapters: Chapter[];
  onUpdateChapter: (chapterId: string, updater: (ch: Chapter) => Chapter) => void;
  onAddChapter: (subjectId: SubjectId, payload: { title: string; unit: string; marksWeightage: number; subtopics: string[] }) => void;
  onDeleteChapter: (chapterId: string) => void;
}

type StatusFilter = 'all' | 'completed' | 'in_progress' | 'not_started';
type SortOption = 'order' | 'progress_desc' | 'progress_asc' | 'title' | 'weightage';

export const SubjectSyllabusView: React.FC<SubjectSyllabusViewProps> = ({
  subject,
  chapters,
  onUpdateChapter,
  onAddChapter,
  onDeleteChapter,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('order');
  const [expandedId, setExpandedId] = useState<string | null>(chapters[0]?.id || null);

  // Add / Edit Chapter Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formUnit, setFormUnit] = useState('');
  const [formMarks, setFormMarks] = useState('5');
  const [formTopicsText, setFormTopicsText] = useState('');
  const [formError, setFormError] = useState('');

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<Chapter | null>(null);

  const subjectChapters = useMemo(
    () => chapters.filter((c) => c.subjectId === subject.id),
    [chapters, subject.id]
  );

  const subjectPct = useMemo(() => {
    if (subjectChapters.length === 0) return 0;
    return Math.round(subjectChapters.reduce((s, c) => s + c.progress, 0) / subjectChapters.length);
  }, [subjectChapters]);

  const completedCount = subjectChapters.filter((c) => c.progress === 100).length;
  const inProgressCount = subjectChapters.filter((c) => c.progress > 0 && c.progress < 100).length;

  const filteredChapters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjectChapters
      .filter((ch) => {
        if (filter === 'completed' && ch.progress !== 100) return false;
        if (filter === 'in_progress' && (ch.progress === 0 || ch.progress === 100)) return false;
        if (filter === 'not_started' && ch.progress !== 0) return false;
        if (!q) return true;
        return (
          ch.title.toLowerCase().includes(q) ||
          ch.unit.toLowerCase().includes(q) ||
          ch.subtopics.some((st) => st.title.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortBy === 'progress_desc') return b.progress - a.progress;
        if (sortBy === 'progress_asc') return a.progress - b.progress;
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'weightage') return b.marksWeightage - a.marksWeightage;
        return a.order - b.order;
      });
  }, [subjectChapters, search, filter, sortBy]);

  const openAddModal = () => {
    setEditingChapter(null);
    setFormTitle('');
    setFormUnit('Custom Unit');
    setFormMarks('5');
    setFormTopicsText('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (ch: Chapter) => {
    setEditingChapter(ch);
    setFormTitle(ch.title);
    setFormUnit(ch.unit);
    setFormMarks(String(ch.marksWeightage));
    setFormTopicsText(ch.subtopics.map((s) => s.title).join('\n'));
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveChapterModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      setFormError('Chapter title is required.');
      return;
    }
    const marks = Math.max(0, Number(formMarks) || 0);
    const lines = formTopicsText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    if (editingChapter) {
      onUpdateChapter(editingChapter.id, (prev) => {
        const existingMap = new Map<string, Subtopic>();
        prev.subtopics.forEach((s) => existingMap.set(s.title.toLowerCase(), s));
        const nextSubtopics: Subtopic[] = lines.map((line, i) => {
          const match = existingMap.get(line.toLowerCase());
          return match
            ? { ...match, title: line }
            : { id: `${prev.id}-st-${Date.now()}-${i}`, title: line, completed: false };
        });
        return {
          ...prev,
          title: formTitle.trim(),
          unit: formUnit.trim() || 'Unit',
          marksWeightage: marks,
          subtopics: nextSubtopics,
        };
      });
    } else {
      onAddChapter(subject.id, {
        title: formTitle.trim(),
        unit: formUnit.trim() || 'Custom Unit',
        marksWeightage: marks,
        subtopics: lines,
      });
    }
    setModalOpen(false);
  };

  const setChapterProgress = (chId: string, pct: number) => {
    const clamped = Math.min(100, Math.max(0, Math.round(pct)));
    const nowIso = new Date().toISOString();
    onUpdateChapter(chId, (ch) => ({
      ...ch,
      progress: clamped,
      lastStudiedAt: clamped > 0 ? nowIso : ch.lastStudiedAt,
      completedAt: clamped === 100 ? ch.completedAt || nowIso : null,
    }));
  };

  return (
    <div className="space-y-6">
      {/* Subject Header Banner */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span
                className="w-3 h-3 rounded-xs shrink-0"
                style={{ backgroundColor: subject.color }}
              />
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {subject.name}
              </h2>
            </div>
            <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              CBSE Code {subject.code} · Theory {subject.theoryMarks} Marks + Practical {subject.practicalMarks} Marks · {completedCount}/{subjectChapters.length} Completed · {inProgressCount} In Progress
            </div>
          </div>

          <div className="flex items-center gap-5">
            <div className="text-right">
              <div className="text-xs text-slate-500 dark:text-slate-400">Subject Completion</div>
              <div className="font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {subjectPct}%
              </div>
            </div>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950 hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Plus className="w-4 h-4" /> Add Chapter
            </button>
          </div>
        </div>

        <div className="mt-5 w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${subjectPct}%`, backgroundColor: subject.color }}
          />
        </div>
      </section>

      {/* Search, Filter, Sort Controls */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chapters or CBSE subtopics..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {[
              { id: 'all' as const, label: 'All' },
              { id: 'not_started' as const, label: 'Not Started' },
              { id: 'in_progress' as const, label: 'In Progress' },
              { id: 'completed' as const, label: 'Completed' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort chapters"
            className="px-3 py-2 rounded-lg text-xs font-medium bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
          >
            <option value="order">Sort: Syllabus Order</option>
            <option value="progress_desc">Sort: Highest Progress</option>
            <option value="progress_asc">Sort: Lowest Progress</option>
            <option value="weightage">Sort: Marks Weightage</option>
            <option value="title">Sort: Alphabetical</option>
          </select>
        </div>
      </section>

      {/* Chapter Cards */}
      {filteredChapters.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-10 text-center">
          <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
            No chapters match your current filter
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Try clearing the search query or switching back to All chapters.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredChapters.map((ch) => {
            const isExpanded = expandedId === ch.id;
            const statusText =
              ch.progress === 0
                ? 'Not Started'
                : ch.progress === 100
                ? 'Completed'
                : 'In Progress';
            const completedSubtopics = ch.subtopics.filter((s) => s.completed).length;

            return (
              <div
                key={ch.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] overflow-hidden transition-colors"
              >
                {/* Chapter Summary Row */}
                <div className="p-5">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {ch.unit} · {ch.marksWeightage} Marks Weightage · {statusText}
                        {ch.isWeak ? ' · Weak Focus' : ''}
                      </div>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : ch.id)}
                        className="mt-1 text-left font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-white hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors flex items-center gap-2"
                      >
                        <span>
                          {ch.order}. {ch.title}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 shrink-0 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 shrink-0 text-slate-400" />
                        )}
                      </button>
                    </div>

                    {/* Quick Status Buttons + Custom % */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        {[0, 25, 50, 75, 100].map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setChapterProgress(ch.id, val)}
                            className={`px-2.5 py-1 rounded-md font-mono text-xs font-medium tabular-nums transition-colors ${
                              ch.progress === val
                                ? 'bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {val}%
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          aria-label={`Custom progress percentage for ${ch.title}`}
                          value={ch.progress}
                          onChange={(e) => setChapterProgress(ch.id, Number(e.target.value))}
                          className="w-16 px-2.5 py-1.5 rounded-lg font-mono text-xs text-center bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 tabular-nums"
                        />
                        <span className="text-xs text-slate-400">%</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => openEditModal(ch)}
                        aria-label={`Edit ${ch.title}`}
                        className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(ch)}
                        aria-label={`Delete ${ch.title}`}
                        className="p-2 rounded-lg text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Individual Chapter Progress Bar */}
                  <div className="mt-4 flex items-center gap-3">
                    <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${ch.progress}%`,
                          backgroundColor: ch.progress === 100 ? '#10B981' : subject.color,
                        }}
                      />
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums w-10 text-right">
                      {ch.progress}%
                    </span>
                  </div>
                </div>

                {/* Expanded Chapter Tracking Details */}
                {isExpanded && (
                  <div className="px-5 pb-6 pt-5 border-t border-slate-200 dark:border-slate-800/80 space-y-6 bg-slate-50/50 dark:bg-[#0B1120]/50">
                    {/* Study Milestones Checklist */}
                    <div>
                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-3">
                        Preparation Milestones
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
                        {[
                          { key: 'ncertRead' as const, label: 'NCERT Reading' },
                          { key: 'lectureDone' as const, label: 'Lectures' },
                          { key: 'revision1' as const, label: '1st Revision' },
                          { key: 'revision2' as const, label: '2nd Revision' },
                          { key: 'revision3' as const, label: '3rd Revision' },
                          { key: 'pyqDone' as const, label: 'CBSE PYQs' },
                          { key: 'mockTestDone' as const, label: 'Mock Test' },
                        ].map((m) => {
                          const checked = ch[m.key];
                          return (
                            <label
                              key={m.key}
                              className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                                checked
                                  ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
                                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const nextVal = e.target.checked;
                                  const nowIso = new Date().toISOString();
                                  const isRev =
                                    m.key === 'revision1' ||
                                    m.key === 'revision2' ||
                                    m.key === 'revision3';
                                  onUpdateChapter(ch.id, (prev) => ({
                                    ...prev,
                                    [m.key]: nextVal,
                                    lastStudiedAt: nextVal ? nowIso : prev.lastStudiedAt,
                                    lastRevisedAt: isRev && nextVal ? nowIso : prev.lastRevisedAt,
                                  }));
                                }}
                                className="w-3.5 h-3.5 rounded text-cyan-500 focus:ring-cyan-500"
                              />
                              <span className="truncate">{m.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* Practice Questions + Weak Flag + Revision Due Date */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                          Practice Questions Solved
                        </label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateChapter(ch.id, (p) => ({
                                ...p,
                                practiceCount: Math.max(0, p.practiceCount - 5),
                              }))
                            }
                            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] text-xs font-mono hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            -5
                          </button>
                          <input
                            type="number"
                            min="0"
                            value={ch.practiceCount}
                            onChange={(e) =>
                              onUpdateChapter(ch.id, (p) => ({
                                ...p,
                                practiceCount: Math.max(0, Number(e.target.value) || 0),
                              }))
                            }
                            className="w-full px-3 py-2 rounded-lg text-sm font-mono text-center bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateChapter(ch.id, (p) => ({
                                ...p,
                                practiceCount: p.practiceCount + 10,
                                lastStudiedAt: new Date().toISOString(),
                              }))
                            }
                            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] text-xs font-mono hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            +10
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                          Next Revision Due Date
                        </label>
                        <input
                          type="date"
                          value={ch.revisionDueDate}
                          min={getTodayISO()}
                          onChange={(e) =>
                            onUpdateChapter(ch.id, (p) => ({
                              ...p,
                              revisionDueDate: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 rounded-lg text-sm font-mono bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                        />
                      </div>

                      <div className="flex flex-col justify-end">
                        <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={ch.isWeak}
                            onChange={(e) =>
                              onUpdateChapter(ch.id, (p) => ({ ...p, isWeak: e.target.checked }))
                            }
                            className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500"
                          />
                          <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                            Flag as Weak / High-Priority Chapter
                          </span>
                        </label>
                      </div>
                    </div>

                    {/* CBSE 2026-27 Subtopics Checklist */}
                    <div>
                      <div className="flex items-center justify-between mb-2.5">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          CBSE 2026–27 Syllabus Subtopics ({completedSubtopics}/{ch.subtopics.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => openEditModal(ch)}
                          className="text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline"
                        >
                          Edit Topics
                        </button>
                      </div>
                      {ch.subtopics.length === 0 ? (
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          No subtopics added. Click “Edit Topics” to add syllabus subtopics.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {ch.subtopics.map((st) => (
                            <label
                              key={st.id}
                              className="flex items-start gap-2.5 p-2.5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800/80 cursor-pointer hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                            >
                              <input
                                type="checkbox"
                                checked={st.completed}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  onUpdateChapter(ch.id, (prev) => ({
                                    ...prev,
                                    lastStudiedAt: checked ? new Date().toISOString() : prev.lastStudiedAt,
                                    subtopics: prev.subtopics.map((item) =>
                                      item.id === st.id ? { ...item, completed: checked } : item
                                    ),
                                  }));
                                }}
                                className="mt-0.5 w-3.5 h-3.5 rounded text-cyan-500 focus:ring-cyan-500 shrink-0"
                              />
                              <span
                                className={`text-xs leading-relaxed ${
                                  st.completed
                                    ? 'line-through text-slate-400 dark:text-slate-500'
                                    : 'text-slate-700 dark:text-slate-200'
                                }`}
                              >
                                {st.title}
                              </span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Personal Revision Notes & Weak-Topic Notes */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                          Personal Revision Notes
                        </label>
                        <textarea
                          rows={3}
                          value={ch.revisionNotes}
                          onChange={(e) =>
                            onUpdateChapter(ch.id, (p) => ({
                              ...p,
                              revisionNotes: e.target.value,
                            }))
                          }
                          placeholder="Key derivations, NCERT page numbers, formulas, diagrams to memorize..."
                          className="w-full px-3.5 py-2.5 rounded-lg text-xs leading-relaxed bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                          Weak-Topic Notes & Mistakes Log
                        </label>
                        <textarea
                          rows={3}
                          value={ch.weakTopicNotes}
                          onChange={(e) =>
                            onUpdateChapter(ch.id, (p) => ({
                              ...p,
                              weakTopicNotes: e.target.value,
                            }))
                          }
                          placeholder="Concepts that need re-reading, tricky numerical patterns, common sign errors..."
                          className="w-full px-3.5 py-2.5 rounded-lg text-xs leading-relaxed bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                        />
                      </div>
                    </div>

                    <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap gap-4 tabular-nums">
                      <span>
                        Last Studied: {ch.lastStudiedAt ? formatDateReadable(ch.lastStudiedAt) : 'Not recorded'}
                      </span>
                      <span>
                        Last Revised: {ch.lastRevisedAt ? formatDateReadable(ch.lastRevisedAt) : 'Not revised'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Chapter Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {editingChapter ? 'Edit Chapter & Subtopics' : `Add Chapter to ${subject.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveChapterModal} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Chapter Title
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Enter chapter name"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Unit Name
                  </label>
                  <input
                    type="text"
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    placeholder="e.g., Unit I: Electrostatics"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Marks Weightage
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="70"
                    value={formMarks}
                    onChange={(e) => setFormMarks(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  CBSE Subtopics (one topic per line)
                </label>
                <textarea
                  rows={6}
                  value={formTopicsText}
                  onChange={(e) => setFormTopicsText(e.target.value)}
                  placeholder="Enter one subtopic per line..."
                  className="w-full px-3.5 py-2.5 rounded-lg text-xs leading-relaxed bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950"
                >
                  Save Chapter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Chapter?"
        message={`Are you sure you want to remove "${deleteTarget?.title || ''}" from ${subject.name}? Your notes and progress for this chapter will be lost.`}
        confirmLabel="Delete Chapter"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteChapter(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
