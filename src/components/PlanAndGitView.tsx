import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { DEFAULT_TEMPLATES } from '../data/defaultPlan';
import { ExerciseTemplate, WorkoutLog, WorkoutTemplate } from '../types/workout';
import { exportAllDataAsJson, exportLogsAsCsv } from '../utils/storage';

interface PlanAndGitViewProps {
  templates: WorkoutTemplate[];
  logs: WorkoutLog[];
  theme: 'dark' | 'light';
  onToggleTheme: (theme: 'dark' | 'light') => void;
  onUpdateTemplates: (templates: WorkoutTemplate[], undoLabel?: string) => void;
  onImportBackup: (templates: WorkoutTemplate[], logs: WorkoutLog[]) => void;
  onResetDefaults: () => void;
  onRestoreMissingDefaults: () => void;
  undoLabel?: string | null;
  onUndo?: () => void;
}

export const PlanAndGitView: React.FC<PlanAndGitViewProps> = ({
  templates,
  logs,
  theme,
  onToggleTheme,
  onUpdateTemplates,
  onImportBackup,
  onResetDefaults,
  onRestoreMissingDefaults,
  undoLabel,
  onUndo,
}) => {
  const [selectedDayId, setSelectedDayId] = useState<string>(templates[0]?.id ?? '');
  const [newDayName, setNewDayName] = useState('');
  const [newExName, setNewExName] = useState('');
  const [newExWeight, setNewExWeight] = useState('20');
  const [newExSets, setNewExSets] = useState('3');
  const [newExReps, setNewExReps] = useState('10');
  const [newExStep, setNewExStep] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [confirmDeleteDayId, setConfirmDeleteDayId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const hasMissingDefaults = DEFAULT_TEMPLATES.some(
    (defTpl) => !templates.some((t) => t.id === defTpl.id || t.name === defTpl.name)
  );

  const activeTemplate =
    templates.find((t) => t.id === selectedDayId) ?? templates[0];

  const handleAddDay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDayName.trim()) return;
    const newTpl: WorkoutTemplate = {
      id: `tpl-${Date.now()}`,
      name: newDayName.trim(),
      exercises: [],
    };
    const next = [...templates, newTpl];
    onUpdateTemplates(next);
    setSelectedDayId(newTpl.id);
    setNewDayName('');
  };

  const handleDeleteDay = (id: string) => {
    if (templates.length <= 1) return;
    const target = templates.find((t) => t.id === id);
    const next = templates.filter((t) => t.id !== id);
    onUpdateTemplates(next, `Usunięto plan: ${target?.name ?? 'trening'}`);
    setConfirmDeleteDayId(null);
    if (selectedDayId === id) {
      setSelectedDayId(next[0]?.id ?? '');
    }
  };

  const updateTemplate = (
    tplId: string,
    updater: (tpl: WorkoutTemplate) => WorkoutTemplate,
    undoMsg?: string
  ) => {
    onUpdateTemplates(
      templates.map((t) => (t.id === tplId ? updater(t) : t)),
      undoMsg
    );
  };

  const handleAddExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTemplate || !newExName.trim()) return;
    const setsCount = Math.max(1, Math.min(12, parseInt(newExSets, 10) || 3));
    const repsCount = Math.max(1, parseInt(newExReps, 10) || 10);
    const weight = Math.max(0, parseFloat(newExWeight.replace(',', '.')) || 0);
    const step = parseFloat(newExStep.replace(',', '.'));

    const newEx: ExerciseTemplate = {
      id: `ex-${Date.now()}`,
      name: newExName.trim(),
      defaultWeight: weight,
      defaultSets: Array.from({ length: setsCount }, () => repsCount),
      progressionStep: !isNaN(step) && step > 0 ? step : undefined,
      isBodyweight: weight === 0,
    };

    updateTemplate(activeTemplate.id, (tpl) => ({
      ...tpl,
      exercises: [...tpl.exercises, newEx],
    }));

    setNewExName('');
    setNewExStep('');
  };

  const handleMoveExercise = (index: number, dir: -1 | 1) => {
    if (!activeTemplate) return;
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= activeTemplate.exercises.length) return;
    const copy = [...activeTemplate.exercises];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    updateTemplate(activeTemplate.id, (tpl) => ({ ...tpl, exercises: copy }));
  };

  const handleRemoveExercise = (exId: string) => {
    if (!activeTemplate) return;
    const targetEx = activeTemplate.exercises.find((ex) => ex.id === exId);
    updateTemplate(
      activeTemplate.id,
      (tpl) => ({
        ...tpl,
        exercises: tpl.exercises.filter((ex) => ex.id !== exId),
      }),
      `Usunięto ćwiczenie: ${targetEx?.name ?? ''}`
    );
  };

  const handleJsonFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed.templates) && Array.isArray(parsed.logs)) {
          onImportBackup(parsed.templates, parsed.logs);
          setImportStatus(`Przywrócono ${parsed.logs.length} sesji z kopii zapasowej.`);
        } else {
          setImportStatus('Nieprawidłowy format pliku kopii JSON.');
        }
      } catch {
        setImportStatus('Nie udało się odczytać pliku JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const copyCommand = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedCmd(id);
    window.setTimeout(() => setCopiedCmd(null), 1800);
  };

  const gitInitSnippet = `git init
git add .
git commit -m "Pierwsza wersja dziennika treningowego"
git branch -M main
git remote add origin https://github.com/TWOJ-LOGIN/progres-silowy.git
git push -u origin main`;

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Edycja planu, kopie zapasowe JSON/CSV oraz publikacja na GitHub / GitLab Pages
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 mt-1">
            Plan treningowy i GitHub
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          {undoLabel && onUndo && (
            <button
              type="button"
              onClick={onUndo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] text-xs font-semibold rounded-xl bg-blue-600/15 text-blue-600 dark:text-blue-400 hover:bg-blue-600/25 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Cofnij zmianę
            </button>
          )}

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => onToggleTheme('dark')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                theme === 'dark'
                  ? 'bg-white dark:bg-[#1B2230] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Ciemny
            </button>
            <button
              type="button"
              onClick={() => onToggleTheme('light')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'bg-white dark:bg-[#1B2230] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Jasny
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161F] p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                  Szablony treningów
                </h2>
                {hasMissingDefaults && (
                  <button
                    type="button"
                    onClick={onRestoreMissingDefaults}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Przywróć brakujące (1–3)
                  </button>
                )}
              </div>

              <form onSubmit={handleAddDay} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Nowy dzień (np. Piątek)"
                  value={newDayName}
                  onChange={(e) => setNewDayName(e.target.value)}
                  className="w-40 min-h-[38px] px-3 text-xs rounded-lg bg-slate-50 dark:bg-[#0D1017] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  className="px-3 min-h-[38px] text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
                >
                  Dodaj dzień
                </button>
              </form>
            </div>

            <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
              {templates.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedDayId(t.id)}
                  className={`px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    t.id === activeTemplate?.id
                      ? 'bg-white dark:bg-[#1B2230] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>

            {activeTemplate && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex-1">
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      Notatka / rozgrzewka dla dnia {activeTemplate.name}
                    </label>
                    <input
                      type="text"
                      placeholder="np. Ćwiczenie na odpalanie pośladka"
                      value={activeTemplate.warmupNote ?? ''}
                      onChange={(e) =>
                        updateTemplate(activeTemplate.id, (tpl) => ({
                          ...tpl,
                          warmupNote: e.target.value,
                        }))
                      }
                      className="w-full min-h-[38px] px-3 text-xs rounded-lg bg-slate-50 dark:bg-[#0D1017] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  {templates.length > 1 && (
                    <div className="self-end pb-1">
                      {confirmDeleteDayId === activeTemplate.id ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDeleteDay(activeTemplate.id)}
                            className="px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                          >
                            Potwierdź usunięcie
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteDayId(null)}
                            className="px-2.5 py-1.5 min-h-[34px] text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                          >
                            Anuluj
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteDayId(activeTemplate.id)}
                          className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline py-1 cursor-pointer"
                        >
                          Usuń dzień
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {activeTemplate.exercises.map((ex, idx) => (
                    <div
                      key={ex.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-sm text-slate-900 dark:text-slate-100 truncate">
                          {idx + 1}. {ex.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                          {ex.isMobility
                            ? 'Mobilność'
                            : `${ex.defaultWeight > 0 ? `${ex.defaultWeight} kg` : 'MC'} · ${ex.defaultSets.length}×${ex.defaultSets[0]}`}
                          {ex.progressionStep ? ` · +${ex.progressionStep} kg` : ''}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveExercise(idx, -1)}
                          disabled={idx === 0}
                          className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30 cursor-pointer"
                          aria-label="Przesuń w górę"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveExercise(idx, 1)}
                          disabled={idx === activeTemplate.exercises.length - 1}
                          className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30 cursor-pointer"
                          aria-label="Przesuń w dół"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveExercise(ex.id)}
                          className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                          aria-label="Usuń ćwiczenie"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleAddExercise}
                  className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3"
                >
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Dodaj ćwiczenie do dnia {activeTemplate.name}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
                    <input
                      type="text"
                      placeholder="Nazwa ćwiczenia"
                      value={newExName}
                      onChange={(e) => setNewExName(e.target.value)}
                      className="col-span-2 sm:col-span-6 min-h-[40px] px-3 text-sm rounded-lg bg-slate-50 dark:bg-[#0D1017] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                    />
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] text-slate-500 mb-1">Ciężar (kg)</label>
                      <input
                        type="text"
                        value={newExWeight}
                        onChange={(e) => setNewExWeight(e.target.value)}
                        className="w-full min-h-[38px] px-3 font-mono text-xs rounded-lg bg-slate-50 dark:bg-[#0D1017] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Serie</label>
                      <input
                        type="number"
                        value={newExSets}
                        onChange={(e) => setNewExSets(e.target.value)}
                        className="w-full min-h-[38px] px-3 font-mono text-xs rounded-lg bg-slate-50 dark:bg-[#0D1017] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Powt.</label>
                      <input
                        type="number"
                        value={newExReps}
                        onChange={(e) => setNewExReps(e.target.value)}
                        className="w-full min-h-[38px] px-3 font-mono text-xs rounded-lg bg-slate-50 dark:bg-[#0D1017] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Skok (+kg)</label>
                      <input
                        type="text"
                        placeholder="np. 2,5"
                        value={newExStep}
                        onChange={(e) => setNewExStep(e.target.value)}
                        className="w-full min-h-[38px] px-3 font-mono text-xs rounded-lg bg-slate-50 dark:bg-[#0D1017] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        type="submit"
                        className="w-full min-h-[38px] inline-flex items-center justify-center gap-1 px-3 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Dodaj
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161F] p-5 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
              Kopia zapasowa i eksport
            </h2>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Dane zapisują się lokalnie w pamięci przeglądarki telefonu (<code className="font-mono">localStorage</code>). Raz na jakiś czas wyeksportuj plik JSON, aby mieć pełną kopię bezpieczeństwa lub przenieść dane na inne urządzenie.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => exportAllDataAsJson(templates, logs)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Eksportuj JSON
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Importuj JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleJsonFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => exportLogsAsCsv(logs)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-medium rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Eksportuj CSV (Excel)
              </button>

              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetDefaults();
                      setConfirmReset(false);
                    }}
                    className="flex-1 min-h-[44px] px-3 text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                  >
                    Potwierdź reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[44px] px-3 text-xs font-medium rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    Anuluj
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-medium rounded-xl border border-rose-300/60 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Resetuj do bazy
                </button>
              )}
            </div>

            {importStatus && (
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {importStatus}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161F] p-5 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
              Jak wrzucić na GitHub / GitLab i używać na telefonie
            </h2>

            <ol className="space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300 list-decimal pl-4">
              <li>
                <strong>Gotowe pliki CI/CD w repozytorium:</strong> Projekt zawiera już{' '}
                <code className="font-mono text-slate-900 dark:text-slate-100">.github/workflows/deploy.yml</code>{' '}
                (GitHub Pages) oraz{' '}
                <code className="font-mono text-slate-900 dark:text-slate-100">.gitlab-ci.yml</code>{' '}
                (GitLab Pages) oraz względną ścieżkę <code className="font-mono">base: &apos;./&apos;</code>.
              </li>
              <li>
                <strong>Utwórz prywatne lub publiczne repozytorium</strong> na GitHubie lub GitLabie i wypchnij kod:
                <div className="relative mt-2">
                  <pre className="p-3 rounded-xl bg-slate-950 text-slate-200 font-mono text-[11px] overflow-x-auto">
                    {gitInitSnippet}
                  </pre>
                  <button
                    type="button"
                    onClick={() => copyCommand('git', gitInitSnippet)}
                    className="absolute top-2 right-2 p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                    aria-label="Kopiuj komendy Git"
                  >
                    {copiedCmd === 'git' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </li>
              <li>
                <strong>Włącz Pages:</strong> Na GitHubie wejdź w{' '}
                <em>Settings → Pages → Source: GitHub Actions</em>. Po ~60 sekundach dostaniesz adres{' '}
                <code className="font-mono">https://twoj-login.github.io/progres-silowy/</code>.
              </li>
              <li>
                <strong>Dodaj do ekranu głównego iPhone&apos;a:</strong> Otwórz ten link w Safari → przycisk Udostępnij →{' '}
                <em>„Do ekranu początkowego”</em>. Aplikacja otwiera się wtedy na pełnym ekranie jak natywna apka na siłowni.
              </li>
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
};
