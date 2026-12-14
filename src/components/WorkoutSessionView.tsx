import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  ActiveWorkoutDraft,
  LoggedExercise,
  WorkoutLog,
  WorkoutTemplate,
} from '../types/workout';
import {
  calcExerciseVolume,
  calcWorkoutCompletedSets,
  createDraftExercisesFromTemplate,
  findLastExerciseLog,
  formatPolishDate,
  formatRepsPattern,
  formatWeight,
} from '../utils/workoutMath';

interface WorkoutSessionViewProps {
  templates: WorkoutTemplate[];
  logs: WorkoutLog[];
  draft: ActiveWorkoutDraft | null;
  onUpdateDraft: (draft: ActiveWorkoutDraft | null) => void;
  onCancelDraft: () => void;
  onRemoveDraftExercise: (exId: string) => void;
  onFinishWorkout: (draft: ActiveWorkoutDraft) => void;
  onOpenNotesImport: () => void;
  undoLabel?: string | null;
  onUndo?: () => void;
}

export const WorkoutSessionView: React.FC<WorkoutSessionViewProps> = ({
  templates,
  logs,
  draft,
  onUpdateDraft,
  onCancelDraft,
  onRemoveDraftExercise,
  onFinishWorkout,
  onOpenNotesImport,
  undoLabel,
  onUndo,
}) => {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    templates[0]?.id ?? ''
  );
  const [newExerciseName, setNewExerciseName] = useState('');
  const [restSeconds, setRestSeconds] = useState<number>(0);
  const [restRunning, setRestRunning] = useState(false);
  const [confirmCancelDraft, setConfirmCancelDraft] = useState(false);

  useEffect(() => {
    if (!restRunning || restSeconds <= 0) {
      if (restSeconds <= 0) setRestRunning(false);
      return;
    }
    const timer = window.setInterval(() => {
      setRestSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [restRunning, restSeconds]);

  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId) ?? templates[0],
    [templates, selectedTemplateId]
  );

  const startRestTimer = (seconds: number) => {
    setRestSeconds(seconds);
    setRestRunning(true);
  };

  const handleStartDraft = (template: WorkoutTemplate) => {
    const today = new Date().toISOString().slice(0, 10);
    const exercises = createDraftExercisesFromTemplate(template, logs);
    onUpdateDraft({
      templateId: template.id,
      templateName: template.name,
      date: today,
      startedAt: new Date().toISOString(),
      sessionNote: template.warmupNote ?? '',
      exercises,
    });
  };

  const updateExercise = (exId: string, updater: (ex: LoggedExercise) => LoggedExercise) => {
    if (!draft) return;
    onUpdateDraft({
      ...draft,
      exercises: draft.exercises.map((ex) => (ex.id === exId ? updater(ex) : ex)),
    });
  };

  const handleToggleSetDone = (exId: string, setId: string) => {
    if (!draft) return;
    let turnedOn = false;
    onUpdateDraft({
      ...draft,
      exercises: draft.exercises.map((ex) => {
        if (ex.id !== exId) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) => {
            if (s.id !== setId) return s;
            turnedOn = !s.done;
            return { ...s, done: !s.done };
          }),
        };
      }),
    });
    if (turnedOn) {
      startRestTimer(120);
    }
  };

  const handleAdjustWeight = (exId: string, setId: string, delta: number) => {
    updateExercise(exId, (ex) => ({
      ...ex,
      sets: ex.sets.map((s) =>
        s.id === setId
          ? { ...s, weight: Math.max(0, Math.round((s.weight + delta) * 100) / 100) }
          : s
      ),
    }));
  };

  const handleAdjustReps = (exId: string, setId: string, delta: number) => {
    updateExercise(exId, (ex) => ({
      ...ex,
      sets: ex.sets.map((s) =>
        s.id === setId ? { ...s, reps: Math.max(0, s.reps + delta) } : s
      ),
    }));
  };

  const handleApplyProgressionToAllSets = (exId: string, step: number) => {
    updateExercise(exId, (ex) => ({
      ...ex,
      sets: ex.sets.map((s) => ({
        ...s,
        weight: Math.round((s.weight + step) * 100) / 100,
      })),
    }));
  };

  const handleCopyPreviousSets = (exId: string, prevExercise: LoggedExercise) => {
    updateExercise(exId, (ex) => ({
      ...ex,
      sets: prevExercise.sets.map((s, idx) => ({
        id: `copy-${idx}-${Date.now()}`,
        weight: s.weight,
        reps: s.reps,
        done: false,
      })),
    }));
  };

  const handleAddSet = (exId: string) => {
    updateExercise(exId, (ex) => {
      const last = ex.sets[ex.sets.length - 1];
      return {
        ...ex,
        sets: [
          ...ex.sets,
          {
            id: `set-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            weight: last ? last.weight : 0,
            reps: last ? last.reps : 10,
            done: false,
          },
        ],
      };
    });
  };

  const handleRemoveSet = (exId: string, setId: string) => {
    updateExercise(exId, (ex) => {
      if (ex.sets.length <= 1) return ex;
      return {
        ...ex,
        sets: ex.sets.filter((s) => s.id !== setId),
      };
    });
  };

  const handleAddCustomExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || !newExerciseName.trim()) return;
    const newEx: LoggedExercise = {
      id: `custom-ex-${Date.now()}`,
      name: newExerciseName.trim(),
      sets: [
        { id: `cs-1-${Date.now()}`, weight: 20, reps: 10, done: false },
        { id: `cs-2-${Date.now()}`, weight: 20, reps: 10, done: false },
        { id: `cs-3-${Date.now()}`, weight: 20, reps: 10, done: false },
      ],
    };
    onUpdateDraft({
      ...draft,
      exercises: [...draft.exercises, newEx],
    });
    setNewExerciseName('');
  };

  const handleRemoveExercise = (exId: string) => {
    onRemoveDraftExercise(exId);
  };

  const draftStats = useMemo(() => {
    if (!draft) return { totalSets: 0, doneSets: 0, volume: 0 };
    let totalSets = 0;
    let doneSets = 0;
    let volume = 0;
    for (const ex of draft.exercises) {
      if (ex.isMobility) continue;
      totalSets += ex.sets.length;
      for (const s of ex.sets) {
        if (s.done) {
          doneSets += 1;
          volume += s.weight * s.reps;
        }
      }
    }
    return { totalSets, doneSets, volume: Math.round(volume) };
  }, [draft]);

  // Ekran wyboru dnia treningowego (brak aktywnej sesji)
  if (!draft) {
    const lastForSelected = activeTemplate
      ? logs
          .filter((l) => l.templateId === activeTemplate.id)
          .sort((a, b) => b.date.localeCompare(a.date))[0]
      : undefined;

    return (
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800/80 pb-6">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Ciągłość zamiast nadpisywania notatek
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 mt-1">
              Wybierz dzień treningowy
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {undoLabel && onUndo && (
              <button
                type="button"
                onClick={onUndo}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] text-xs font-semibold rounded-lg bg-blue-600/15 text-blue-600 dark:text-blue-400 hover:bg-blue-600/25 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Cofnij zmianę
              </button>
            )}
            <button
              type="button"
              onClick={onOpenNotesImport}
              className="px-4 py-2.5 min-h-[44px] text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Wklej wpis z notatnika
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
              {templates.map((tpl) => {
                const isSelected = tpl.id === activeTemplate?.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedTemplateId(tpl.id)}
                    className={`flex-1 min-w-[100px] px-4 py-2.5 min-h-[44px] text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'bg-white dark:bg-[#1B2230] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {tpl.name}
                  </button>
                );
              })}
            </div>

            {activeTemplate && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161F] overflow-hidden">
                <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                      {activeTemplate.name}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
                      <span>{activeTemplate.exercises.length} ćwiczeń</span>
                      {activeTemplate.warmupNote && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Rozgrzewka: {activeTemplate.warmupNote}</span>
                        </>
                      )}
                      {lastForSelected && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Ostatnio: {formatPolishDate(lastForSelected.date)}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleStartDraft(activeTemplate)}
                    className="px-5 py-2.5 min-h-[44px] text-sm font-semibold rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Rozpocznij trening
                  </button>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {activeTemplate.exercises.map((ex, index) => {
                    const prev = findLastExerciseLog(logs, ex.name, ex.id);
                    const prevSets = prev?.exercise.sets ?? [];
                    const prevWeight = prevSets.length > 0 ? Math.max(...prevSets.map((s) => s.weight)) : ex.defaultWeight;
                    const targetNextWeight =
                      ex.progressionStep && prevWeight > 0
                        ? prevWeight + ex.progressionStep
                        : null;

                    return (
                      <div
                        key={ex.id}
                        className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-2.5">
                            <span className="font-mono text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                              {String(index + 1).padStart(2, '0')}.
                            </span>
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              {ex.name}
                            </span>
                          </div>
                          {ex.note && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 pl-7">
                              {ex.note}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-3 pl-7 sm:pl-0 font-mono text-xs sm:text-sm tabular-nums shrink-0">
                          {ex.isMobility ? (
                            <span className="text-slate-500 dark:text-slate-400">Mobilność</span>
                          ) : (
                            <>
                              <span className="text-slate-600 dark:text-slate-300">
                                {prevWeight > 0 ? `${formatWeight(prevWeight)} kg` : 'Masa ciała'}
                                {' · '}
                                {prevSets.length > 0
                                  ? formatRepsPattern(prevSets)
                                  : `${ex.defaultSets.length}×${ex.defaultSets[0]}`}
                              </span>
                              {targetNextWeight && (
                                <span className="text-amber-600 dark:text-amber-400 font-medium">
                                  Cel {formatWeight(targetNextWeight)} kg
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 space-y-5">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161F] p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Podsumowanie ciągłości
              </h3>
              <div className="grid grid-cols-2 gap-4 pt-1">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Zapisane sesje</div>
                  <div className="font-mono text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums mt-0.5">
                    {logs.length}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Ostatnia sesja</div>
                  <div className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-2">
                    {logs.length > 0
                      ? `${[...logs].sort((a, b) => b.date.localeCompare(a.date))[0].templateName}`
                      : 'Brak'}
                  </div>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-4">
                Po rozpoczęciu treningu aplikacja automatycznie podstawia wyniki z Twojej ostatniej sesji, dzięki czemu od razu widzisz, gdzie dołożyć ciężar lub powtórzenie.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161F] p-5 sm:p-6 space-y-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Priorytety progresji
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
                {templates
                  .flatMap((t) =>
                    t.exercises
                      .filter((ex) => ex.progressionStep)
                      .map((ex) => ({ day: t.name, ex }))
                  )
                  .map(({ day, ex }) => {
                    const prev = findLastExerciseLog(logs, ex.name, ex.id);
                    const lastW = prev
                      ? Math.max(...prev.exercise.sets.map((s) => s.weight))
                      : ex.defaultWeight;
                    return (
                      <div key={ex.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-medium text-slate-800 dark:text-slate-200 truncate">
                            {ex.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {day} · +{formatWeight(ex.progressionStep ?? 2.5)} kg na sesję
                          </div>
                        </div>
                        <div className="font-mono text-sm font-semibold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
                          {formatWeight(lastW)} → {formatWeight(lastW + (ex.progressionStep ?? 2.5))} kg
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // Aktywna sesja treningowa
  const progressPct =
    draftStats.totalSets > 0 ? Math.round((draftStats.doneSets / draftStats.totalSets) * 100) : 0;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Aktywny trening</span>
            <span aria-hidden="true">·</span>
            <input
              type="date"
              value={draft.date}
              onChange={(e) => onUpdateDraft({ ...draft, date: e.target.value })}
              className="bg-transparent font-mono text-slate-700 dark:text-slate-200 focus:outline-none focus:underline cursor-pointer"
            />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 mt-1">
            {draft.templateName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {confirmCancelDraft ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onCancelDraft();
                  setConfirmCancelDraft(false);
                }}
                className="px-3.5 py-2.5 min-h-[44px] text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
              >
                Potwierdź anulowanie
              </button>
              <button
                type="button"
                onClick={() => setConfirmCancelDraft(false)}
                className="px-3 py-2.5 min-h-[44px] text-xs font-medium rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Wróć
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmCancelDraft(true)}
              className="px-3.5 py-2.5 min-h-[44px] text-sm font-medium rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Anuluj
            </button>
          )}
          <button
            type="button"
            onClick={() => onFinishWorkout(draft)}
            className="px-5 py-2.5 min-h-[44px] text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            Zapisz do historii
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-5">
          {draft.exercises.map((ex, exIndex) => {
            const previous = findLastExerciseLog(logs, ex.name, ex.templateExerciseId);
            const prevEx = previous?.exercise;
            const prevWeight = prevEx
              ? Math.max(...prevEx.sets.map((s) => s.weight))
              : 0;
            const exVolume = calcExerciseVolume(ex);

            return (
              <section
                key={ex.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161F] p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                        {String(exIndex + 1).padStart(2, '0')}.
                      </span>
                      <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-50">
                        {ex.name}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1 pl-6">
                      {prevEx && !ex.isMobility && (
                        <span>
                          Ostatnio ({formatPolishDate(previous!.log.date)}):{' '}
                          <strong className="font-mono text-slate-700 dark:text-slate-200 font-medium">
                            {prevWeight > 0 ? `${formatWeight(prevWeight)} kg` : 'MC'} ·{' '}
                            {formatRepsPattern(prevEx.sets)}
                          </strong>
                        </span>
                      )}
                      {ex.isSuperset && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-blue-600 dark:text-blue-400 font-medium">Superseria</span>
                        </>
                      )}
                      {exVolume > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            Objętość {exVolume.toLocaleString('pl-PL')} kg
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pl-6 sm:pl-0 shrink-0">
                    {ex.progressionStep && !ex.isBodyweight && !ex.isMobility && (
                      <button
                        type="button"
                        onClick={() =>
                          handleApplyProgressionToAllSets(ex.id, ex.progressionStep ?? 2.5)
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[38px] text-xs font-semibold rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 transition-colors whitespace-nowrap cursor-pointer"
                        title="Dodaj zaplanowany skok ciężaru do wszystkich serii"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        +{formatWeight(ex.progressionStep)} kg
                      </button>
                    )}

                    {prevEx && !ex.isMobility && (
                      <button
                        type="button"
                        onClick={() => handleCopyPreviousSets(ex.id, prevEx)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[38px] text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                        title="Przywróć serie z poprzedniego treningu"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Ostatnie
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleRemoveExercise(ex.id)}
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      aria-label={`Usuń ćwiczenie ${ex.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {ex.isMobility ? (
                  <div className="pl-6">
                    <button
                      type="button"
                      onClick={() => handleToggleSetDone(ex.id, ex.sets[0].id)}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                        ex.sets[0]?.done
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                      {ex.sets[0]?.done ? 'Wykonane' : 'Oznacz jako wykonane'}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-12 gap-2 px-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <div className="col-span-2">Seria</div>
                      <div className="col-span-4 text-center">
                        {ex.isBodyweight ? 'Dod. kg' : 'Ciężar (kg)'}
                      </div>
                      <div className="col-span-4 text-center">Powtórzenia</div>
                      <div className="col-span-2 text-right">Gotowe</div>
                    </div>

                    {ex.sets.map((set, sIdx) => (
                      <div
                        key={set.id}
                        className={`grid grid-cols-12 gap-2 items-center p-1.5 rounded-xl border transition-colors ${
                          set.done
                            ? 'bg-emerald-500/10 border-emerald-500/30 dark:bg-emerald-500/10 dark:border-emerald-500/30'
                            : 'bg-slate-50 dark:bg-[#0D1017] border-slate-200/80 dark:border-slate-800/80'
                        }`}
                      >
                        <div className="col-span-2 flex items-center gap-1 pl-1">
                          <span className="font-mono text-sm font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                            {sIdx + 1}
                          </span>
                          {ex.sets.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveSet(ex.id, set.id)}
                              className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                              aria-label="Usuń serię"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="col-span-4 flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleAdjustWeight(ex.id, set.id, -2.5)}
                            className="min-w-[34px] min-h-[40px] flex items-center justify-center rounded-lg bg-white dark:bg-[#191F2C] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 active:scale-95 cursor-pointer"
                            aria-label="Zmniejsz ciężar o 2.5 kg"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <input
                            type="number"
                            step="0.25"
                            value={set.weight}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              updateExercise(ex.id, (cur) => ({
                                ...cur,
                                sets: cur.sets.map((s) =>
                                  s.id === set.id ? { ...s, weight: isNaN(val) ? 0 : val } : s
                                ),
                              }));
                            }}
                            className="w-14 sm:w-16 h-[40px] text-center font-mono text-sm font-semibold rounded-lg bg-white dark:bg-[#191F2C] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-50 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <button
                            type="button"
                            onClick={() => handleAdjustWeight(ex.id, set.id, 2.5)}
                            className="min-w-[34px] min-h-[40px] flex items-center justify-center rounded-lg bg-white dark:bg-[#191F2C] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 active:scale-95 cursor-pointer"
                            aria-label="Zwiększ ciężar o 2.5 kg"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="col-span-4 flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleAdjustReps(ex.id, set.id, -1)}
                            className="min-w-[34px] min-h-[40px] flex items-center justify-center rounded-lg bg-white dark:bg-[#191F2C] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 active:scale-95 cursor-pointer"
                            aria-label="Zmniejsz liczbę powtórzeń"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <input
                            type="number"
                            step="1"
                            value={set.reps}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10);
                              updateExercise(ex.id, (cur) => ({
                                ...cur,
                                sets: cur.sets.map((s) =>
                                  s.id === set.id ? { ...s, reps: isNaN(val) ? 0 : val } : s
                                ),
                              }));
                            }}
                            className="w-12 sm:w-14 h-[40px] text-center font-mono text-sm font-semibold rounded-lg bg-white dark:bg-[#191F2C] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-50 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <button
                            type="button"
                            onClick={() => handleAdjustReps(ex.id, set.id, 1)}
                            className="min-w-[34px] min-h-[40px] flex items-center justify-center rounded-lg bg-white dark:bg-[#191F2C] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 active:scale-95 cursor-pointer"
                            aria-label="Zwiększ liczbę powtórzeń"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="col-span-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleToggleSetDone(ex.id, set.id)}
                            className={`min-w-[44px] min-h-[40px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                              set.done
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white dark:bg-[#191F2C] border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                            }`}
                            aria-label="Oznacz serię jako wykonaną"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => handleAddSet(ex.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline py-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Dodaj serię
                      </button>

                      <input
                        type="text"
                        placeholder="Notatka do ćwiczenia (np. pauza, tempo)..."
                        value={ex.note ?? ''}
                        onChange={(e) =>
                          updateExercise(ex.id, (cur) => ({ ...cur, note: e.target.value }))
                        }
                        className="flex-1 sm:max-w-xs px-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-[#0D1017] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                )}
              </section>
            );
          })}

          <form
            onSubmit={handleAddCustomExercise}
            className="flex items-center gap-3 p-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700"
          >
            <input
              type="text"
              placeholder="Dodaj dodatkowe ćwiczenie tylko do tej sesji..."
              value={newExerciseName}
              onChange={(e) => setNewExerciseName(e.target.value)}
              className="flex-1 min-h-[44px] px-3.5 text-sm rounded-xl bg-white dark:bg-[#12161F] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="px-4 min-h-[44px] text-sm font-medium rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
            >
              Dodaj
            </button>
          </form>
        </div>

        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161F] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Postęp sesji
              </h3>
              <span className="font-mono text-sm font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {progressPct}%
              </span>
            </div>

            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-4 pt-1">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Wykonane serie</div>
                <div className="font-mono text-xl font-bold text-slate-900 dark:text-slate-50 tabular-nums mt-0.5">
                  {draftStats.doneSets} / {draftStats.totalSets}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Objętość</div>
                <div className="font-mono text-xl font-bold text-slate-900 dark:text-slate-50 tabular-nums mt-0.5">
                  {draftStats.volume.toLocaleString('pl-PL')} kg
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161F] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  Stoper przerwy
                </h3>
              </div>
              {restSeconds > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setRestSeconds(0);
                    setRestRunning(false);
                  }}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              )}
            </div>

            <div className="font-mono text-3xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
              {String(Math.floor(restSeconds / 60)).padStart(2, '0')}:
              {String(restSeconds % 60).padStart(2, '0')}
            </div>

            <div className="grid grid-cols-4 gap-2">
              {[60, 90, 120, 180].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => startRestTimer(sec)}
                  className="py-2 min-h-[40px] font-mono text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161F] p-5 space-y-2">
            <label
              htmlFor="session-note"
              className="block text-sm font-semibold text-slate-900 dark:text-slate-50"
            >
              Notatka do treningu
            </label>
            <textarea
              id="session-note"
              rows={3}
              placeholder="Rozgrzewka, samopoczucie, uwagi na kolejny tydzień..."
              value={draft.sessionNote}
              onChange={(e) => onUpdateDraft({ ...draft, sessionNote: e.target.value })}
              className="w-full p-3 text-sm rounded-xl bg-slate-50 dark:bg-[#0D1017] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </aside>
      </div>
    </div>
  );
};
