export type SubjectId = 'physics' | 'chemistry' | 'biology' | 'pe';

export type NavView =
  | 'dashboard'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'pe'
  | 'marks'
  | 'datesheet'
  | 'planner'
  | 'revision'
  | 'analytics'
  | 'settings';

export interface SubjectConfig {
  id: SubjectId;
  name: string;
  shortName: string;
  code: string;
  theoryMarks: number;
  practicalMarks: number;
  color: string;
}

export interface Subtopic {
  id: string;
  title: string;
  completed: boolean;
}

export interface Chapter {
  id: string;
  subjectId: SubjectId;
  order: number;
  title: string;
  unit: string;
  marksWeightage: number;
  subtopics: Subtopic[];
  progress: number; // 0 - 100
  ncertRead: boolean;
  lectureDone: boolean;
  revision1: boolean;
  revision2: boolean;
  revision3: boolean;
  pyqDone: boolean;
  mockTestDone: boolean;
  practiceCount: number;
  revisionNotes: string;
  weakTopicNotes: string;
  isWeak: boolean;
  revisionDueDate: string; // YYYY-MM-DD or ''
  lastStudiedAt: string | null; // ISO timestamp
  lastRevisedAt: string | null; // ISO timestamp
  completedAt: string | null; // ISO timestamp
}

export interface TestRecord {
  id: string;
  subjectId: SubjectId;
  chapterName: string;
  obtainedMarks: number;
  maxMarks: number;
  percentage: number;
  date: string; // YYYY-MM-DD
  remarks: string;
  createdAt: string;
}

export interface ExamDateEntry {
  id: string;
  subjectId: SubjectId | 'other';
  subjectName: string;
  subjectCode: string;
  date: string; // YYYY-MM-DD
  time: string;
  venueOrNotes: string;
}

export type TaskPriority = 'high' | 'medium' | 'low';

export interface StudyTask {
  id: string;
  title: string;
  subjectId: SubjectId | 'general';
  priority: TaskPriority;
  plannedMinutes: number;
  date: string; // YYYY-MM-DD
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
}

export interface StudySessionLog {
  id: string;
  subjectId: SubjectId | 'general';
  date: string; // YYYY-MM-DD
  minutes: number;
  source: 'pomodoro' | 'manual' | 'task';
  note: string;
  createdAt: string;
}

export interface StudentProfile {
  name: string;
  school: string;
  board: string;
  className: string;
  stream: string;
  examYear: number;
  targetPercentage: number;
  dailyGoalHours: number;
  weeklyGoalHours: number;
  weeklyChapterTarget: number;
  personalGoalNote: string;
}

export interface PomodoroSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  soundEnabled: boolean;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  staleRevisionDays: number;
  pomodoro: PomodoroSettings;
}

export interface AppState {
  version: number;
  profile: StudentProfile;
  subjects: Record<SubjectId, SubjectConfig>;
  chapters: Chapter[];
  tests: TestRecord[];
  examDates: ExamDateEntry[];
  tasks: StudyTask[];
  studyLogs: StudySessionLog[];
  settings: AppSettings;
  lastSavedAt: string;
}
