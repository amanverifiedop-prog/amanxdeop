import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { SUBJECT_ORDER } from '../data/syllabusData';
import { Chapter, SubjectConfig, SubjectId, TaskPriority } from '../types/tracker';
import { getTodayISO } from '../utils/storage';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  destructive = true,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className={`p-2 rounded-lg shrink-0 ${destructive ? 'bg-rose-500/10 text-rose-500' : 'bg-cyan-500/10 text-cyan-500'}`}>
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
              {title}
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {message}
            </p>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              destructive
                ? 'bg-rose-600 text-white hover:bg-rose-500'
                : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

interface QuickAddModalProps {
  open: boolean;
  onClose: () => void;
  subjects: Record<SubjectId, SubjectConfig>;
  chapters: Chapter[];
  onAddTask: (task: {
    title: string;
    subjectId: SubjectId | 'general';
    priority: TaskPriority;
    plannedMinutes: number;
    date: string;
  }) => void;
  onAddStudyLog: (log: {
    subjectId: SubjectId | 'general';
    date: string;
    minutes: number;
    note: string;
  }) => void;
  onAddTest: (test: {
    subjectId: SubjectId;
    chapterName: string;
    obtainedMarks: number;
    maxMarks: number;
    date: string;
    remarks: string;
  }) => void;
}

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  open,
  onClose,
  subjects,
  chapters,
  onAddTask,
  onAddStudyLog,
  onAddTest,
}) => {
  const [tab, setTab] = useState<'task' | 'study' | 'test'>('task');
  const [error, setError] = useState('');

  // Task state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState<SubjectId | 'general'>('physics');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('high');
  const [taskMinutes, setTaskMinutes] = useState('45');
  const [taskDate, setTaskDate] = useState(getTodayISO());

  // Study log state
  const [logSubject, setLogSubject] = useState<SubjectId | 'general'>('physics');
  const [logMinutes, setLogMinutes] = useState('60');
  const [logDate, setLogDate] = useState(getTodayISO());
  const [logNote, setLogNote] = useState('');

  // Test state
  const [testSubject, setTestSubject] = useState<SubjectId>('physics');
  const [testChapter, setTestChapter] = useState('Full Syllabus');
  const [obtainedMarks, setObtainedMarks] = useState('');
  const [maxMarks, setMaxMarks] = useState('70');
  const [testDate, setTestDate] = useState(getTodayISO());
  const [testRemarks, setTestRemarks] = useState('');

  if (!open) return null;

  const subjectChapters = chapters
    .filter((c) => c.subjectId === testSubject)
    .sort((a, b) => a.order - b.order);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (tab === 'task') {
      if (!taskTitle.trim()) {
        setError('Please enter a task title.');
        return;
      }
      const mins = Number(taskMinutes);
      if (!Number.isFinite(mins) || mins <= 0) {
        setError('Planned duration must be greater than 0 minutes.');
        return;
      }
      onAddTask({
        title: taskTitle.trim(),
        subjectId: taskSubject,
        priority: taskPriority,
        plannedMinutes: Math.round(mins),
        date: taskDate || getTodayISO(),
      });
      setTaskTitle('');
      onClose();
      return;
    }

    if (tab === 'study') {
      const mins = Number(logMinutes);
      if (!Number.isFinite(mins) || mins <= 0 || mins > 1440) {
        setError('Study duration must be between 1 and 1440 minutes.');
        return;
      }
      onAddStudyLog({
        subjectId: logSubject,
        date: logDate || getTodayISO(),
        minutes: Math.round(mins),
        note: logNote.trim(),
      });
      setLogNote('');
      onClose();
      return;
    }

    const obt = Number(obtainedMarks);
    const max = Number(maxMarks);
    if (!Number.isFinite(max) || max <= 0) {
      setError('Maximum marks must be greater than 0.');
      return;
    }
    if (!Number.isFinite(obt) || obt < 0 || obt > max) {
      setError(`Obtained marks must be between 0 and ${max}.`);
      return;
    }
    onAddTest({
      subjectId: testSubject,
      chapterName: testChapter.trim() || 'Full Syllabus',
      obtainedMarks: obt,
      maxMarks: max,
      date: testDate || getTodayISO(),
      remarks: testRemarks.trim(),
    });
    setObtainedMarks('');
    setTestRemarks('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
            Quick Add Entry
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick add modal"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 pt-4">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {[
              { id: 'task' as const, label: 'Study Task' },
              { id: 'study' as const, label: 'Study Hours' },
              { id: 'test' as const, label: 'Test Score' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setError('');
                }}
                className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
              {error}
            </div>
          )}

          {tab === 'task' && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Task Title
                </label>
                <input
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g., Solve Electrostatics NCERT Exemplar"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Subject
                  </label>
                  <select
                    value={taskSubject}
                    onChange={(e) => setTaskSubject(e.target.value as SubjectId | 'general')}
                    className="w-full px-3 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    {SUBJECT_ORDER.map((sid) => (
                      <option key={sid} value={sid}>
                        {subjects[sid].name}
                      </option>
                    ))}
                    <option value="general">General / All Subjects</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Priority
                  </label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="high">High Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="low">Low Priority</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Planned Minutes
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="600"
                    value={taskMinutes}
                    onChange={(e) => setTaskMinutes(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    value={taskDate}
                    onChange={(e) => setTaskDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </>
          )}

          {tab === 'study' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Subject
                  </label>
                  <select
                    value={logSubject}
                    onChange={(e) => setLogSubject(e.target.value as SubjectId | 'general')}
                    className="w-full px-3 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    {SUBJECT_ORDER.map((sid) => (
                      <option key={sid} value={sid}>
                        {subjects[sid].name}
                      </option>
                    ))}
                    <option value="general">General Revision</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="1440"
                    value={logMinutes}
                    onChange={(e) => setLogMinutes(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Date
                </label>
                <input
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Session Note (Optional)
                </label>
                <input
                  type="text"
                  value={logNote}
                  onChange={(e) => setLogNote(e.target.value)}
                  placeholder="e.g., Solved 35 PYQs on Organic Conversions"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </>
          )}

          {tab === 'test' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Subject
                  </label>
                  <select
                    value={testSubject}
                    onChange={(e) => {
                      setTestSubject(e.target.value as SubjectId);
                      setTestChapter('Full Syllabus');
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
                    value={testDate}
                    onChange={(e) => setTestDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Chapter / Scope
                </label>
                <select
                  value={testChapter}
                  onChange={(e) => setTestChapter(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="Full Syllabus">Full Syllabus Sample Paper</option>
                  <option value="Pre-Board Examination">Pre-Board Examination</option>
                  {subjectChapters.map((ch) => (
                    <option key={ch.id} value={ch.title}>
                      Ch {ch.order}: {ch.title}
                    </option>
                  ))}
                </select>
              </div>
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
                    placeholder="e.g., 64"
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
                  Remarks (Optional)
                </label>
                <input
                  type="text"
                  value={testRemarks}
                  onChange={(e) => setTestRemarks(e.target.value)}
                  placeholder="e.g., Silly calculation error in Q14"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-cyan-400 transition-colors"
            >
              Save Entry
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
