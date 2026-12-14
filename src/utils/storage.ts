import { DEFAULT_TEMPLATES, STARTER_HISTORY } from '../data/defaultPlan';
import { ActiveWorkoutDraft, WorkoutLog, WorkoutTemplate } from '../types/workout';

const KEYS = {
  TEMPLATES: 'progres_silowy_templates_v3',
  LOGS: 'progres_silowy_logs_v3',
  DRAFT: 'progres_silowy_draft_v3',
  THEME: 'progres_silowy_theme_v1',
};

export function loadTemplates(): WorkoutTemplate[] {
  try {
    const raw = localStorage.getItem(KEYS.TEMPLATES);
    if (!raw) return DEFAULT_TEMPLATES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_TEMPLATES;
  } catch {
    return DEFAULT_TEMPLATES;
  }
}

export function saveTemplates(templates: WorkoutTemplate[]): void {
  localStorage.setItem(KEYS.TEMPLATES, JSON.stringify(templates));
}

export function loadLogs(): WorkoutLog[] {
  try {
    const raw = localStorage.getItem(KEYS.LOGS);
    if (!raw) return STARTER_HISTORY;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : STARTER_HISTORY;
  } catch {
    return STARTER_HISTORY;
  }
}

export function saveLogs(logs: WorkoutLog[]): void {
  localStorage.setItem(KEYS.LOGS, JSON.stringify(logs));
}

export function loadDraft(): ActiveWorkoutDraft | null {
  try {
    const raw = localStorage.getItem(KEYS.DRAFT);
    if (!raw) return null;
    return JSON.parse(raw) as ActiveWorkoutDraft;
  } catch {
    return null;
  }
}

export function saveDraft(draft: ActiveWorkoutDraft | null): void {
  if (!draft) {
    localStorage.removeItem(KEYS.DRAFT);
  } else {
    localStorage.setItem(KEYS.DRAFT, JSON.stringify(draft));
  }
}

export function loadTheme(): 'dark' | 'light' {
  try {
    const raw = localStorage.getItem(KEYS.THEME);
    return raw === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: 'dark' | 'light'): void {
  localStorage.setItem(KEYS.THEME, theme);
}

export function exportAllDataAsJson(templates: WorkoutTemplate[], logs: WorkoutLog[]): void {
  const payload = {
    app: 'Progres Siłowy',
    exportedAt: new Date().toISOString(),
    templates,
    logs,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `progres-silowy-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportLogsAsCsv(logs: WorkoutLog[]): void {
  const header = ['Data', 'Dzień', 'Ćwiczenie', 'Seria', 'Ciężar (kg)', 'Powtórzenia', 'Notatka'];
  const rows: string[][] = [];

  for (const log of logs) {
    for (const ex of log.exercises) {
      ex.sets.forEach((s, idx) => {
        rows.push([
          log.date,
          log.templateName,
          `"${ex.name.replace(/"/g, '""')}"`,
          String(idx + 1),
          String(s.weight),
          String(s.reps),
          `"${(ex.note || '').replace(/"/g, '""')}"`,
        ]);
      });
    }
  }

  const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `progres-silowy-historia-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
