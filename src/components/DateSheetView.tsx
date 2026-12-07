import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Edit3, ExternalLink, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { Chapter, ExamDateEntry, SubjectConfig, SubjectId } from '../types/tracker';
import {
  calculateSubjectCompletion,
  daysBetweenDates,
  formatDateReadable,
  getTodayISO,
} from '../utils/storage';
import { ConfirmDialog } from './Modals';

interface DateSheetViewProps {
  examDates: ExamDateEntry[];
  subjects: Record<SubjectId, SubjectConfig>;
  chapters: Chapter[];
  onSaveExam: (entry: ExamDateEntry) => void;
  onDeleteExam: (id: string) => void;
  onResetDates: () => void;
}

export const DateSheetView: React.FC<DateSheetViewProps> = ({
  examDates,
  subjects,
  chapters,
  onSaveExam,
  onDeleteExam,
  onResetDates,
}) => {
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ExamDateEntry | null>(null);
  const [subjectId, setSubjectId] = useState<SubjectId | 'other'>('physics');
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [date, setDate] = useState('2027-02-16');
  const [time, setTime] = useState('10:30 AM – 01:30 PM');
  const [venueOrNotes, setVenueOrNotes] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ExamDateEntry | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNowTick(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const today = getTodayISO();

  const sortedExams = useMemo(
    () => [...examDates].sort((a, b) => a.date.localeCompare(b.date)),
    [examDates]
  );

  const openEdit = (entry: ExamDateEntry) => {
    setEditing(entry);
    setSubjectId(entry.subjectId);
    setSubjectName(entry.subjectName);
    setSubjectCode(entry.subjectCode);
    setDate(entry.date);
    setTime(entry.time);
    setVenueOrNotes(entry.venueOrNotes);
    setModalOpen(true);
  };

  const openAdd = () => {
    setEditing(null);
    setSubjectId('other');
    setSubjectName('English Core');
    setSubjectCode('301');
    setDate('2027-02-20');
    setTime('10:30 AM – 01:30 PM');
    setVenueOrNotes('Optional Additional Subject');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectName.trim() || !date) return;
    onSaveExam({
      id: editing ? editing.id : `exam-${Date.now()}`,
      subjectId,
      subjectName: subjectName.trim(),
      subjectCode: subjectCode.trim() || '—',
      date,
      time: time.trim() || '10:30 AM – 01:30 PM',
      venueOrNotes: venueOrNotes.trim(),
    });
    setModalOpen(false);
  };

  const getCountdownParts = (examDateISO: string) => {
    const target = new Date(`${examDateISO}T10:30:00`).getTime();
    const diff = target - nowTick;
    if (diff <= 0) return { days: 0, hours: 0, mins: 0, passed: true };
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    return { days, hours, mins, passed: false };
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-cyan-500" />
            CBSE Class 12 Board Examination Date Sheet 2027
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track live countdowns, exam timings, syllabus readiness, or edit dates manually as official circulars update.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href="https://www.cbse.gov.in/cbsenew/cbse.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Official CBSE Portal <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950 hover:opacity-90"
          >
            <Plus className="w-3.5 h-3.5" /> Add Exam
          </button>
        </div>
      </section>

      {/* Exam Countdown Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sortedExams.map((ex) => {
          const daysRem = daysBetweenDates(today, ex.date);
          const cd = getCountdownParts(ex.date);
          const color =
            ex.subjectId !== 'other' && subjects[ex.subjectId]
              ? subjects[ex.subjectId].color
              : '#64748B';
          const readiness =
            ex.subjectId !== 'other'
              ? calculateSubjectCompletion(chapters, ex.subjectId)
              : null;

          const statusLabel =
            daysRem < 0 ? 'Completed' : daysRem === 0 ? 'Exam Today' : 'Upcoming';
          const statusColor =
            daysRem < 0
              ? 'text-emerald-600 dark:text-emerald-400'
              : daysRem <= 14
              ? 'text-amber-600 dark:text-amber-400'
              : 'text-cyan-600 dark:text-cyan-400';

          return (
            <div
              key={ex.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6 flex flex-col justify-between gap-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: color }} />
                    <span>Code {ex.subjectCode}</span>
                    <span>·</span>
                    <span className={`font-semibold ${statusColor}`}>{statusLabel}</span>
                  </div>
                  <h3 className="mt-1.5 font-display text-xl font-bold text-slate-900 dark:text-white">
                    {ex.subjectName}
                  </h3>
                  <div className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                    {formatDateReadable(ex.date)} · {ex.time}
                  </div>
                  {ex.venueOrNotes && (
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {ex.venueOrNotes}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(ex)}
                    aria-label={`Edit ${ex.subjectName} exam date`}
                    className="p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(ex)}
                    aria-label={`Delete ${ex.subjectName} exam`}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Countdown + Readiness Footer */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-baseline gap-4 font-mono tabular-nums">
                  {cd.passed ? (
                    <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                      Examination date reached
                    </span>
                  ) : (
                    <>
                      <div>
                        <span className="text-2xl font-bold text-slate-900 dark:text-white">
                          {daysRem}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">days</span>
                      </div>
                      <div>
                        <span className="text-lg font-semibold text-slate-700 dark:text-slate-200">
                          {cd.hours}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">hrs</span>
                      </div>
                      <div>
                        <span className="text-lg font-semibold text-slate-700 dark:text-slate-200">
                          {cd.mins}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">min</span>
                      </div>
                    </>
                  )}
                </div>

                {readiness !== null && (
                  <div className="text-right">
                    <div className="text-xs text-slate-500 dark:text-slate-400">Syllabus Readiness</div>
                    <div className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                      {readiness}%
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* Edit / Add Exam Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {editing ? 'Edit Exam Date' : 'Add Examination'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Subject Name
                  </label>
                  <input
                    type="text"
                    required
                    value={subjectName}
                    onChange={(e) => setSubjectName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Code
                  </label>
                  <input
                    type="text"
                    value={subjectCode}
                    onChange={(e) => setSubjectCode(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Exam Date
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Exam Time
                  </label>
                  <input
                    type="text"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Notes / Paper Details
                </label>
                <input
                  type="text"
                  value={venueOrNotes}
                  onChange={(e) => setVenueOrNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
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
                  Save Date
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmReset}
        title="Reset Exam Dates?"
        message="Restore the official 2027 CBSE dates (Physics 16 Feb, PE 18 Feb, Chemistry 27 Feb, Biology 25 Mar)?"
        confirmLabel="Restore Defaults"
        destructive={false}
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          onResetDates();
          setConfirmReset(false);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Examination Entry?"
        message={`Remove ${deleteTarget?.subjectName || ''} from your Date Sheet?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteExam(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
