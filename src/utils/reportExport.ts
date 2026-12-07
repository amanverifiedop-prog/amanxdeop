import { SUBJECT_ORDER } from '../data/syllabusData';
import { AppState } from '../types/tracker';
import {
  calculateOverallCompletion,
  calculateStudyStreak,
  calculateSubjectCompletion,
  daysBetweenDates,
  formatDateReadable,
  getTodayISO,
} from './storage';

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export function downloadJsonBackup(state: AppState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cbse-2027-backup-${getTodayISO()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadPreparationReportHtml(state: AppState): void {
  const overall = calculateOverallCompletion(state.chapters);
  const totalChapters = state.chapters.length;
  const completedCount = state.chapters.filter((c) => c.progress === 100).length;
  const inProgressCount = state.chapters.filter((c) => c.progress > 0 && c.progress < 100).length;
  const totalMinutes = state.studyLogs.reduce((s, l) => s + l.minutes, 0);
  const avgTest =
    state.tests.length > 0
      ? (state.tests.reduce((s, t) => s + t.percentage, 0) / state.tests.length).toFixed(1)
      : '—';
  const streak = calculateStudyStreak(state);
  const today = getTodayISO();

  const subjectRows = SUBJECT_ORDER.map((sid) => {
    const sub = state.subjects[sid];
    const chs = state.chapters.filter((c) => c.subjectId === sid);
    const pct = calculateSubjectCompletion(state.chapters, sid);
    const done = chs.filter((c) => c.progress === 100).length;
    return `
      <tr>
        <td><strong>${escapeHtml(sub.name)}</strong> (${escapeHtml(sub.code)})</td>
        <td>${done} / ${chs.length} chapters</td>
        <td><strong>${pct}%</strong></td>
        <td>
          <div class="bar-bg"><div class="bar-fill" style="width:${pct}%;background:${escapeHtml(sub.color)}"></div></div>
        </td>
      </tr>
    `;
  }).join('');

  const examRows = [...state.examDates]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((ex) => {
      const days = daysBetweenDates(today, ex.date);
      const status = days < 0 ? 'Completed' : days === 0 ? 'Today' : `${days} days left`;
      return `
        <tr>
          <td><strong>${escapeHtml(ex.subjectName)}</strong> (${escapeHtml(ex.subjectCode)})</td>
          <td>${escapeHtml(formatDateReadable(ex.date))}</td>
          <td>${escapeHtml(ex.time)}</td>
          <td>${escapeHtml(status)}</td>
        </tr>
      `;
    })
    .join('');

  const chapterSections = SUBJECT_ORDER.map((sid) => {
    const sub = state.subjects[sid];
    const chs = state.chapters
      .filter((c) => c.subjectId === sid)
      .sort((a, b) => a.order - b.order);
    const rows = chs
      .map(
        (c) => `
      <tr>
        <td>${c.order}. ${escapeHtml(c.title)}</td>
        <td>${c.progress}%</td>
        <td>${c.ncertRead ? 'Yes' : 'No'}</td>
        <td>${c.pyqDone ? 'Yes' : 'No'}</td>
        <td>${[c.revision1 ? 'R1' : '', c.revision2 ? 'R2' : '', c.revision3 ? 'R3' : ''].filter(Boolean).join(', ') || '—'}</td>
        <td>${c.practiceCount} Qs</td>
      </tr>
    `
      )
      .join('');

    return `
      <h3>${escapeHtml(sub.name)} (${escapeHtml(sub.code)}) — ${calculateSubjectCompletion(state.chapters, sid)}%</h3>
      <table>
        <thead>
          <tr><th>Chapter</th><th>Progress</th><th>NCERT</th><th>PYQs</th><th>Revisions</th><th>Practice</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }).join('');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>CBSE Class 12 Preparation Report 2027 - ${escapeHtml(state.profile.name)}</title>
<style>
  body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background: #0b1120; color: #e2e8f0; margin: 0; padding: 32px; line-height: 1.5; }
  .wrap { max-width: 980px; margin: 0 auto; background: #0f172a; border: 1px solid #1e293b; border-radius: 16px; padding: 32px; }
  h1 { margin: 0 0 6px; font-size: 26px; color: #f8fafc; }
  .meta { color: #94a3b8; font-size: 13px; margin-bottom: 24px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 14px; margin-bottom: 28px; }
  .kpi { background: #131c31; border: 1px solid #1e293b; border-radius: 12px; padding: 16px; }
  .kpi-label { font-size: 12px; color: #94a3b8; }
  .kpi-val { font-size: 24px; font-weight: 700; color: #f8fafc; margin-top: 4px; font-variant-numeric: tabular-nums; }
  h2 { font-size: 18px; margin: 28px 0 12px; color: #f8fafc; border-bottom: 1px solid #1e293b; padding-bottom: 8px; }
  h3 { font-size: 15px; margin: 20px 0 8px; color: #cbd5e1; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 16px; }
  th, td { text-align: left; padding: 9px 10px; border-bottom: 1px solid #1e293b; font-variant-numeric: tabular-nums; }
  th { color: #94a3b8; font-weight: 600; font-size: 12px; }
  .bar-bg { width: 140px; height: 8px; background: #1e293b; border-radius: 999px; overflow: hidden; }
  .bar-fill { height: 100%; border-radius: 999px; }
  @media print {
    body { background: #fff; color: #0f172a; padding: 0; }
    .wrap { border: none; background: #fff; padding: 12px; }
    .kpi { background: #f8fafc; border-color: #cbd5e1; }
    .kpi-val, h1, h2, h3 { color: #0f172a; }
    th, td { border-color: #e2e8f0; }
  }
</style>
</head>
<body>
  <div class="wrap">
    <h1>CBSE Class 12 Board Exam Preparation Report 2027</h1>
    <div class="meta">
      ${escapeHtml(state.profile.name)} · ${escapeHtml(state.profile.school)} · ${escapeHtml(state.profile.stream)} · Generated ${escapeHtml(formatDateReadable(today))}
    </div>
    <div class="grid">
      <div class="kpi"><div class="kpi-label">Overall Syllabus</div><div class="kpi-val">${overall}%</div></div>
      <div class="kpi"><div class="kpi-label">Chapters Completed</div><div class="kpi-val">${completedCount} / ${totalChapters}</div></div>
      <div class="kpi"><div class="kpi-label">In Progress</div><div class="kpi-val">${inProgressCount}</div></div>
      <div class="kpi"><div class="kpi-label">Total Study Hours</div><div class="kpi-val">${(totalMinutes / 60).toFixed(1)} hrs</div></div>
      <div class="kpi"><div class="kpi-label">Average Test Score</div><div class="kpi-val">${avgTest}${avgTest === '—' ? '' : '%'}</div></div>
      <div class="kpi"><div class="kpi-label">Study Streak</div><div class="kpi-val">${streak} days</div></div>
    </div>

    <h2>Subject-Wise Overview</h2>
    <table>
      <thead><tr><th>Subject</th><th>Completed</th><th>Progress</th><th>Completion Bar</th></tr></thead>
      <tbody>${subjectRows}</tbody>
    </table>

    <h2>Board Examination Date Sheet 2027</h2>
    <table>
      <thead><tr><th>Subject</th><th>Date</th><th>Time</th><th>Status</th></tr></thead>
      <tbody>${examRows}</tbody>
    </table>

    <h2>Chapter-Wise Syllabus Breakdown</h2>
    ${chapterSections}
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cbse-class12-preparation-report-${today}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
