import {
  createInitialAppState,
  DEFAULT_EXAM_DATES,
  DEFAULT_PROFILE,
  DEFAULT_SUBJECTS,
  STORAGE_KEY,
  SUBJECT_ORDER,
} from '../data/syllabusData';
import { AppState, Chapter, SubjectId } from '../types/tracker';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateReadable(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function daysBetweenDates(fromISO: string, toISO: string): number {
  const a = new Date(fromISO.length === 10 ? `${fromISO}T00:00:00` : fromISO);
  const b = new Date(toISO.length === 10 ? `${toISO}T00:00:00` : toISO);
  const diffMs = b.getTime() - a.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function daysSinceISO(isoTimestamp: string | null): number | null {
  if (!isoTimestamp) return null;
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  return Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
}

export function addDaysISO(dateISO: string, days: number): string {
  const base = new Date(`${dateISO}T00:00:00`);
  base.setDate(base.getDate() + days);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAppState();
    const parsed = JSON.parse(raw);
    return sanitizeImportedState(parsed);
  } catch {
    return createInitialAppState();
  }
}

export function saveAppState(state: AppState): AppState {
  const updated: AppState = {
    ...state,
    lastSavedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to persist state to localStorage:', err);
  }
  return updated;
}

export function sanitizeImportedState(raw: unknown): AppState {
  const fallback = createInitialAppState();
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid backup file format.');
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.chapters)) {
    throw new Error('Backup is missing chapters array.');
  }

  const subjects = { ...DEFAULT_SUBJECTS };
  if (obj.subjects && typeof obj.subjects === 'object') {
    const rawSub = obj.subjects as Record<string, Record<string, unknown>>;
    for (const sid of SUBJECT_ORDER) {
      if (rawSub[sid] && typeof rawSub[sid].color === 'string') {
        subjects[sid] = {
          ...subjects[sid],
          color: rawSub[sid].color as string,
        };
      }
    }
  }

  const chapters: Chapter[] = obj.chapters.map((c: unknown, index: number) => {
    const ch = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
    const subjectId: SubjectId =
      ch.subjectId === 'physics' ||
      ch.subjectId === 'chemistry' ||
      ch.subjectId === 'biology' ||
      ch.subjectId === 'pe'
        ? ch.subjectId
        : 'physics';

    const progress =
      typeof ch.progress === 'number'
        ? Math.min(100, Math.max(0, Math.round(ch.progress)))
        : 0;

    return {
      id: typeof ch.id === 'string' ? ch.id : `imported-ch-${index + 1}`,
      subjectId,
      order: typeof ch.order === 'number' ? ch.order : index + 1,
      title: typeof ch.title === 'string' && ch.title.trim() ? ch.title : `Chapter ${index + 1}`,
      unit: typeof ch.unit === 'string' ? ch.unit : 'Unit',
      marksWeightage: typeof ch.marksWeightage === 'number' ? ch.marksWeightage : 5,
      subtopics: Array.isArray(ch.subtopics)
        ? ch.subtopics.map((st: unknown, stIdx: number) => {
            const s = (st && typeof st === 'object' ? st : {}) as Record<string, unknown>;
            return {
              id: typeof s.id === 'string' ? s.id : `st-${index}-${stIdx}`,
              title: typeof s.title === 'string' ? s.title : 'Topic',
              completed: Boolean(s.completed),
            };
          })
        : [],
      progress,
      ncertRead: Boolean(ch.ncertRead),
      lectureDone: Boolean(ch.lectureDone),
      revision1: Boolean(ch.revision1),
      revision2: Boolean(ch.revision2),
      revision3: Boolean(ch.revision3),
      pyqDone: Boolean(ch.pyqDone),
      mockTestDone: Boolean(ch.mockTestDone),
      practiceCount: typeof ch.practiceCount === 'number' ? Math.max(0, ch.practiceCount) : 0,
      revisionNotes: typeof ch.revisionNotes === 'string' ? ch.revisionNotes : '',
      weakTopicNotes: typeof ch.weakTopicNotes === 'string' ? ch.weakTopicNotes : '',
      isWeak: Boolean(ch.isWeak),
      revisionDueDate: typeof ch.revisionDueDate === 'string' ? ch.revisionDueDate : '',
      lastStudiedAt: typeof ch.lastStudiedAt === 'string' ? ch.lastStudiedAt : null,
      lastRevisedAt: typeof ch.lastRevisedAt === 'string' ? ch.lastRevisedAt : null,
      completedAt: typeof ch.completedAt === 'string' ? ch.completedAt : null,
    };
  });

  return {
    version: 1,
    profile: {
      ...DEFAULT_PROFILE,
      ...(obj.profile && typeof obj.profile === 'object' ? (obj.profile as Partial<typeof DEFAULT_PROFILE>) : {}),
    },
    subjects,
    chapters,
    tests: Array.isArray(obj.tests) ? obj.tests : [],
    examDates: Array.isArray(obj.examDates) && obj.examDates.length > 0 ? obj.examDates : DEFAULT_EXAM_DATES,
    tasks: Array.isArray(obj.tasks) ? obj.tasks : [],
    studyLogs: Array.isArray(obj.studyLogs) ? obj.studyLogs : [],
    settings: {
      ...fallback.settings,
      ...(obj.settings && typeof obj.settings === 'object' ? (obj.settings as Partial<typeof fallback.settings>) : {}),
      pomodoro: {
        ...fallback.settings.pomodoro,
        ...(obj.settings &&
        typeof obj.settings === 'object' &&
        (obj.settings as Record<string, unknown>).pomodoro &&
        typeof (obj.settings as Record<string, unknown>).pomodoro === 'object'
          ? ((obj.settings as Record<string, unknown>).pomodoro as Partial<typeof fallback.settings.pomodoro>)
          : {}),
      },
    },
    lastSavedAt: typeof obj.lastSavedAt === 'string' ? obj.lastSavedAt : new Date().toISOString(),
  };
}

export function calculateSubjectCompletion(chapters: Chapter[], subjectId: SubjectId): number {
  const list = chapters.filter((c) => c.subjectId === subjectId);
  if (list.length === 0) return 0;
  const total = list.reduce((sum, c) => sum + c.progress, 0);
  return Math.round(total / list.length);
}

export function calculateOverallCompletion(chapters: Chapter[]): number {
  if (chapters.length === 0) return 0;
  const total = chapters.reduce((sum, c) => sum + c.progress, 0);
  return Math.round(total / chapters.length);
}

export function calculateStudyStreak(state: AppState): number {
  const activeDates = new Set<string>();
  for (const log of state.studyLogs) {
    if (log.minutes > 0 && log.date) activeDates.add(log.date);
  }
  for (const t of state.tasks) {
    if (t.completed && t.date) activeDates.add(t.date);
  }
  if (activeDates.size === 0) return 0;

  const today = getTodayISO();
  let streak = 0;
  let cursor = activeDates.has(today) ? today : addDaysISO(today, -1);

  if (!activeDates.has(cursor)) return 0;

  while (activeDates.has(cursor)) {
    streak += 1;
    cursor = addDaysISO(cursor, -1);
  }
  return streak;
}

export function isChapterStaleRevision(chapter: Chapter, staleDays: number): boolean {
  if (chapter.progress === 0) return false;
  const today = getTodayISO();
  if (chapter.revisionDueDate && chapter.revisionDueDate <= today && !(chapter.revision1 && chapter.revision2 && chapter.revision3)) {
    return true;
  }
  const ref = chapter.lastRevisedAt || chapter.lastStudiedAt;
  if (!ref) return chapter.progress >= 25 && !chapter.revision1;
  const diff = daysSinceISO(ref);
  return diff !== null && diff >= staleDays && !(chapter.revision1 && chapter.revision2 && chapter.revision3);
}
