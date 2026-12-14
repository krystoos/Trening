import { useEffect, useRef, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { HistoryView } from './components/HistoryView';
import { NotesImportModal } from './components/NotesImportModal';
import { PlanAndGitView } from './components/PlanAndGitView';
import { ProgressView } from './components/ProgressView';
import { TopNav } from './components/TopNav';
import { WorkoutSessionView } from './components/WorkoutSessionView';
import { DEFAULT_TEMPLATES, STARTER_HISTORY } from './data/defaultPlan';
import {
  ActiveWorkoutDraft,
  AppView,
  WorkoutLog,
  WorkoutTemplate,
} from './types/workout';
import {
  loadDraft,
  loadLogs,
  loadTemplates,
  loadTheme,
  saveDraft,
  saveLogs,
  saveTemplates,
  saveTheme,
} from './utils/storage';
import { createDraftExercisesFromTemplate } from './utils/workoutMath';

interface UndoEntry {
  label: string;
  templates: WorkoutTemplate[];
  logs: WorkoutLog[];
  draft: ActiveWorkoutDraft | null;
}

interface ToastState {
  message: string;
  canUndo: boolean;
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('workout');
  const [templates, setTemplates] = useState<WorkoutTemplate[]>(() => loadTemplates());
  const [logs, setLogs] = useState<WorkoutLog[]>(() => loadLogs());
  const [draft, setDraft] = useState<ActiveWorkoutDraft | null>(() => loadDraft());
  const [theme, setTheme] = useState<'dark' | 'light'>(() => loadTheme());
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveTemplates(templates);
  }, [templates]);

  useEffect(() => {
    saveLogs(logs);
  }, [logs]);

  useEffect(() => {
    saveDraft(draft);
  }, [draft]);

  const showToast = (message: string, canUndo = false) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, canUndo });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, canUndo ? 10000 : 3500);
  };

  const pushUndoSnapshot = (label: string) => {
    const snapshot: UndoEntry = {
      label,
      templates: structuredClone(templates),
      logs: structuredClone(logs),
      draft: draft ? structuredClone(draft) : null,
    };
    setUndoStack((prev) => [snapshot, ...prev].slice(0, 15));
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const [latest, ...rest] = undoStack;
    setTemplates(latest.templates);
    setLogs(latest.logs);
    setDraft(latest.draft);
    setUndoStack(rest);
    showToast(`Cofnięto: ${latest.label}`, false);
  };

  const handleFinishWorkout = (finishedDraft: ActiveWorkoutDraft) => {
    const newLog: WorkoutLog = {
      id: `log-${Date.now()}`,
      templateId: finishedDraft.templateId,
      templateName: finishedDraft.templateName,
      date: finishedDraft.date,
      createdAt: new Date().toISOString(),
      sessionNote: finishedDraft.sessionNote.trim() || undefined,
      exercises: finishedDraft.exercises,
    };
    pushUndoSnapshot(`Zapisano ${finishedDraft.templateName}`);
    setLogs((prev) => [newLog, ...prev]);
    setDraft(null);
    setActiveView('history');
    showToast(`Zapisano trening: ${finishedDraft.templateName}`, true);
  };

  const handlePrimaryHeaderAction = () => {
    if (draft) {
      handleFinishWorkout(draft);
      return;
    }

    // Dobierz kolejny trening z cyklu na podstawie ostatniego zapisanego wpisu
    const lastLog = [...logs].sort(
      (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
    )[0];
    let nextTemplate = templates[0];
    if (lastLog && templates.length > 1) {
      const lastIdx = templates.findIndex((t) => t.id === lastLog.templateId);
      if (lastIdx >= 0) {
        nextTemplate = templates[(lastIdx + 1) % templates.length];
      }
    }

    if (nextTemplate) {
      setDraft({
        templateId: nextTemplate.id,
        templateName: nextTemplate.name,
        date: new Date().toISOString().slice(0, 10),
        startedAt: new Date().toISOString(),
        sessionNote: nextTemplate.warmupNote ?? '',
        exercises: createDraftExercisesFromTemplate(nextTemplate, logs),
      });
      setActiveView('workout');
    }
  };

  const handleRepeatLog = (log: WorkoutLog) => {
    setDraft({
      templateId: log.templateId,
      templateName: log.templateName,
      date: new Date().toISOString().slice(0, 10),
      startedAt: new Date().toISOString(),
      sessionNote: log.sessionNote ?? '',
      exercises: log.exercises.map((ex, idx) => ({
        ...ex,
        id: `rep-ex-${idx}-${Date.now()}`,
        sets: ex.sets.map((s, sIdx) => ({
          ...s,
          id: `rep-set-${idx}-${sIdx}-${Date.now()}`,
          done: false,
        })),
      })),
    });
    setActiveView('workout');
  };

  const handleDeleteLog = (logId: string) => {
    const target = logs.find((l) => l.id === logId);
    const label = target ? `Usunięcie wpisu (${target.templateName})` : 'Usunięcie wpisu';
    pushUndoSnapshot(label);
    setLogs((prev) => prev.filter((l) => l.id !== logId));
    showToast(`Usunięto wpis: ${target?.templateName ?? 'trening'}`, true);
  };

  const handleCancelDraft = () => {
    if (!draft) return;
    pushUndoSnapshot(`Anulowanie sesji (${draft.templateName})`);
    const name = draft.templateName;
    setDraft(null);
    showToast(`Anulowano sesję: ${name}`, true);
  };

  const handleRemoveDraftExercise = (exId: string) => {
    if (!draft) return;
    const ex = draft.exercises.find((item) => item.id === exId);
    pushUndoSnapshot(`Usunięcie ćwiczenia (${ex?.name ?? ''})`);
    setDraft({
      ...draft,
      exercises: draft.exercises.filter((item) => item.id !== exId),
    });
    showToast(`Usunięto ćwiczenie: ${ex?.name ?? ''}`, true);
  };

  const handleUpdateTemplates = (nextTemplates: WorkoutTemplate[], undoLabel?: string) => {
    if (undoLabel) {
      pushUndoSnapshot(undoLabel);
      setTemplates(nextTemplates);
      showToast(undoLabel, true);
    } else {
      setTemplates(nextTemplates);
    }
  };

  const handleRestoreMissingDefaults = () => {
    const missingTemplates = DEFAULT_TEMPLATES.filter(
      (defTpl) => !templates.some((t) => t.id === defTpl.id || t.name === defTpl.name)
    );
    const missingLogs = STARTER_HISTORY.filter(
      (defLog) => !logs.some((l) => l.id === defLog.id)
    );

    if (missingTemplates.length === 0 && missingLogs.length === 0) {
      showToast('Wszystkie domyślne treningi (1–3) są już obecne.', false);
      return;
    }

    pushUndoSnapshot('Przywrócenie domyślnych treningów');
    if (missingTemplates.length > 0) {
      setTemplates((prev) => [...prev, ...missingTemplates]);
    }
    if (missingLogs.length > 0) {
      setLogs((prev) => [...prev, ...missingLogs]);
    }
    showToast('Przywrócono brakujące domyślne treningi.', true);
  };

  const handleImportNoteLog = (newLog: WorkoutLog) => {
    pushUndoSnapshot(`Import z notatnika (${newLog.templateName})`);
    setLogs((prev) => [newLog, ...prev]);
    setActiveView('history');
    showToast(`Zaimportowano trening: ${newLog.templateName}`, true);
  };

  const handleClearStarterSamples = () => {
    pushUndoSnapshot('Usunięcie przykładowej historii');
    setLogs((prev) => prev.filter((l) => !l.isStarterSample));
    showToast('Usunięto przykładową historię startową.', true);
  };

  const handleImportBackup = (newTemplates: WorkoutTemplate[], newLogs: WorkoutLog[]) => {
    pushUndoSnapshot('Import kopii zapasowej');
    setTemplates(newTemplates);
    setLogs(newLogs);
    showToast('Przywrócono kopię zapasową.', true);
  };

  const handleResetDefaults = () => {
    pushUndoSnapshot('Reset do domyślnej bazy');
    setTemplates(DEFAULT_TEMPLATES);
    setLogs(STARTER_HISTORY);
    setDraft(null);
    showToast('Przywrócono domyślny plan i bazę.', true);
  };

  const latestUndoLabel = undoStack[0]?.label ?? null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0D11] text-slate-900 dark:text-slate-100">
      <TopNav
        activeView={activeView}
        onSelectView={setActiveView}
        hasDraft={Boolean(draft)}
        onPrimaryAction={handlePrimaryHeaderAction}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-24 md:pb-12">
        {toast && (
          <div
            role="status"
            className="mb-6 px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151A24] text-slate-800 dark:text-slate-100 text-sm font-medium flex items-center justify-between gap-4 shadow-sm"
          >
            <span>{toast.message}</span>
            <div className="flex items-center gap-2 shrink-0">
              {toast.canUndo && undoStack.length > 0 && (
                <button
                  type="button"
                  onClick={handleUndo}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Cofnij
                </button>
              )}
              <button
                type="button"
                onClick={() => setToast(null)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                aria-label="Zamknij powiadomienie"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {activeView === 'workout' && (
          <WorkoutSessionView
            templates={templates}
            logs={logs}
            draft={draft}
            onUpdateDraft={setDraft}
            onCancelDraft={handleCancelDraft}
            onRemoveDraftExercise={handleRemoveDraftExercise}
            onFinishWorkout={handleFinishWorkout}
            onOpenNotesImport={() => setIsImportOpen(true)}
            undoLabel={latestUndoLabel}
            onUndo={handleUndo}
          />
        )}

        {activeView === 'history' && (
          <HistoryView
            logs={logs}
            templates={templates}
            onDeleteLog={handleDeleteLog}
            onRepeatLog={handleRepeatLog}
            onOpenNotesImport={() => setIsImportOpen(true)}
            onClearStarterSamples={handleClearStarterSamples}
            undoLabel={latestUndoLabel}
            onUndo={handleUndo}
          />
        )}

        {activeView === 'progress' && (
          <ProgressView logs={logs} templates={templates} />
        )}

        {activeView === 'plan' && (
          <PlanAndGitView
            templates={templates}
            logs={logs}
            theme={theme}
            onToggleTheme={setTheme}
            onUpdateTemplates={handleUpdateTemplates}
            onImportBackup={handleImportBackup}
            onResetDefaults={handleResetDefaults}
            onRestoreMissingDefaults={handleRestoreMissingDefaults}
            undoLabel={latestUndoLabel}
            onUndo={handleUndo}
          />
        )}
      </main>

      <NotesImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        templates={templates}
        onImportAsLog={handleImportNoteLog}
      />
    </div>
  );
}
