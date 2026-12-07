import React, { useRef, useState } from 'react';
import {
  Check,
  Download,
  FileCode2,
  Printer,
  RotateCcw,
  Save,
  Upload,
} from 'lucide-react';
import { COLOR_SWATCHES, SUBJECT_ORDER } from '../data/syllabusData';
import { AppState, StudentProfile, SubjectId } from '../types/tracker';
import { sanitizeImportedState } from '../utils/storage';
import {
  downloadJsonBackup,
  downloadPreparationReportHtml,
} from '../utils/reportExport';
import { ConfirmDialog } from './Modals';

interface SettingsBackupViewProps {
  state: AppState;
  onUpdateProfile: (profile: StudentProfile) => void;
  onUpdateSubjectColor: (subjectId: SubjectId, color: string) => void;
  onUpdateStaleDays: (days: number) => void;
  onImportState: (nextState: AppState) => void;
  onResetAllData: () => void;
}

export const SettingsBackupView: React.FC<SettingsBackupViewProps> = ({
  state,
  onUpdateProfile,
  onUpdateSubjectColor,
  onUpdateStaleDays,
  onImportState,
  onResetAllData,
}) => {
  const [profile, setProfile] = useState<StudentProfile>(state.profile);
  const [profileSaved, setProfileSaved] = useState(false);
  const [importStatus, setImportStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...profile,
      name: profile.name.trim() || 'Class 12 Scholar',
      targetPercentage: Math.min(100, Math.max(33, Number(profile.targetPercentage) || 95)),
      dailyGoalHours: Math.min(18, Math.max(0.5, Number(profile.dailyGoalHours) || 6)),
      weeklyGoalHours: Math.min(110, Math.max(1, Number(profile.weeklyGoalHours) || 40)),
    });
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2000);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const sanitized = sanitizeImportedState(parsed);
        onImportState(sanitized);
        setProfile(sanitized.profile);
        setImportStatus({
          type: 'ok',
          text: `Backup restored cleanly (${sanitized.chapters.length} chapters, ${sanitized.tests.length} tests).`,
        });
      } catch (err) {
        setImportStatus({
          type: 'err',
          text: err instanceof Error ? err.message : 'Could not parse JSON backup file.',
        });
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Editable Student Profile */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Student Profile & Study Targets
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                All details are stored locally in your browser and included in exported reports.
              </p>
            </div>
            {profileSaved && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <Check className="w-3.5 h-3.5" /> Saved
              </span>
            )}
          </div>

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Student Name
                </label>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  School Name
                </label>
                <input
                  type="text"
                  value={profile.school}
                  onChange={(e) => setProfile({ ...profile, school: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Target %
                </label>
                <input
                  type="number"
                  min="33"
                  max="100"
                  value={profile.targetPercentage}
                  onChange={(e) =>
                    setProfile({ ...profile, targetPercentage: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2.5 rounded-lg text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Daily Goal (hrs)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="18"
                  value={profile.dailyGoalHours}
                  onChange={(e) =>
                    setProfile({ ...profile, dailyGoalHours: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2.5 rounded-lg text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Weekly Goal (hrs)
                </label>
                <input
                  type="number"
                  step="1"
                  min="1"
                  max="110"
                  value={profile.weeklyGoalHours}
                  onChange={(e) =>
                    setProfile({ ...profile, weeklyGoalHours: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2.5 rounded-lg text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Stale Rev Alert (days)
                </label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={state.settings.staleRevisionDays}
                  onChange={(e) => onUpdateStaleDays(Math.max(1, Number(e.target.value) || 10))}
                  className="w-full px-3 py-2.5 rounded-lg text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Personal Study Goal / Strategy Note
              </label>
              <textarea
                rows={2}
                value={profile.personalGoalNote}
                onChange={(e) => setProfile({ ...profile, personalGoalNote: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg text-xs leading-relaxed bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950 hover:opacity-90"
              >
                <Save className="w-3.5 h-3.5" /> Save Profile
              </button>
            </div>
          </form>
        </section>

        {/* Customizable Subject Colors */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white pb-4 border-b border-slate-200 dark:border-slate-800">
            Subject Accent Colours
          </h3>
          <div className="mt-4 space-y-5">
            {SUBJECT_ORDER.map((sid) => {
              const sub = state.subjects[sid];
              return (
                <div key={sid} className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {sub.name} ({sub.code})
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400">{sub.color}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        aria-label={`Set ${sub.name} color to ${sw.name}`}
                        onClick={() => onUpdateSubjectColor(sid, sw.hex)}
                        className={`w-6 h-6 rounded-md transition-transform ${
                          sub.color === sw.hex
                            ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#0F172A] scale-110'
                            : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                    <input
                      type="color"
                      aria-label={`Custom color for ${sub.name}`}
                      value={sub.color}
                      onChange={(e) => onUpdateSubjectColor(sid, e.target.value)}
                      className="w-7 h-7 rounded cursor-pointer bg-transparent border-0 p-0"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Backup, Reports & Data Management */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F172A] p-6 space-y-5">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Local Storage, Backups & Printable Reports
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            All changes auto-save offline to your browser’s localStorage. Export JSON backups regularly or download a standalone HTML preparation report.
          </p>
        </div>

        {importStatus && (
          <div
            className={`p-3 rounded-lg text-xs border ${
              importStatus.type === 'ok'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
            }`}
          >
            {importStatus.text}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <button
            type="button"
            onClick={() => downloadJsonBackup(state)}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
          >
            <Download className="w-4 h-4 text-cyan-500" />
            Export JSON Backup
          </button>

          <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer">
            <Upload className="w-4 h-4 text-violet-500" />
            Import JSON Backup
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={() => downloadPreparationReportHtml(state)}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
          >
            <FileCode2 className="w-4 h-4 text-emerald-500" />
            Download HTML Report
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
          >
            <Printer className="w-4 h-4 text-amber-500" />
            Print Progress Report
          </button>

          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-xs font-semibold border border-rose-500/30 bg-rose-500/5 text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reset All Data
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmReset}
        title="Reset All Preparation Data?"
        message="This will erase all chapter progress, revision notes, test scores, tasks, and study logs, restoring the fresh CBSE 2026–27 syllabus. Export a JSON backup first if you want to keep a copy."
        confirmLabel="Yes, Reset Everything"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          onResetAllData();
          setConfirmReset(false);
          setImportStatus({ type: 'ok', text: 'All data reset to initial CBSE 2027 defaults.' });
        }}
      />
    </div>
  );
};
