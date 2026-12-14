import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, Search, Trash2 } from 'lucide-react';
import { WorkoutLog, WorkoutTemplate } from '../types/workout';
import {
  calcExerciseMaxWeight,
  calcWorkoutCompletedSets,
  calcWorkoutVolume,
  findLastExerciseLog,
  formatPolishDate,
  formatRepsPattern,
  formatWeight,
  getExerciseDelta,
} from '../utils/workoutMath';

interface HistoryViewProps {
  logs: WorkoutLog[];
  templates: WorkoutTemplate[];
  onDeleteLog: (logId: string) => void;
  onRepeatLog: (log: WorkoutLog) => void;
  onOpenNotesImport: () => void;
  onClearStarterSamples: () => void;
  undoLabel?: string | null;
  onUndo?: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  logs,
  templates,
  onDeleteLog,
  onRepeatLog,
  onOpenNotesImport,
  onClearStarterSamples,
  undoLabel,
  onUndo,
}) => {
  const [dayFilter, setDayFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(logs[0]?.id ?? null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const hasStarterSamples = useMemo(
    () => logs.some((l) => l.isStarterSample),
    [logs]
  );

  const sortedFilteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...logs]
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
      .filter((log) => {
        if (dayFilter !== 'all' && log.templateName !== dayFilter) return false;
        if (q) {
          const matchesDay = log.templateName.toLowerCase().includes(q);
          const matchesExercise = log.exercises.some((ex) =>
            ex.name.toLowerCase().includes(q)
          );
          return matchesDay || matchesExercise;
        }
        return true;
      });
  }, [logs, dayFilter, searchQuery]);

  const dayNames = useMemo(() => {
    const names = new Set<string>(templates.map((t) => t.name));
    logs.forEach((l) => names.add(l.templateName));
    return Array.from(names);
  }, [templates, logs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Pełne archiwum sesji z porównaniem do poprzednich tygodni
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 mt-1">
            Historia treningów
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {undoLabel && onUndo && (
            <button
              type="button"
              onClick={onUndo}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-lg bg-blue-600/15 text-blue-600 dark:text-blue-400 hover:bg-blue-600/25 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Cofnij zmianę
            </button>
          )}
          {hasStarterSamples && (
            <button
              type="button"
              onClick={onClearStarterSamples}
              className="px-3.5 py-2 min-h-[40px] text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Usuń przykładową historię
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNotesImport}
            className="px-4 py-2 min-h-[40px] text-sm font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
          >
            Wklej z notatnika
          </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <button
            type="button"
            onClick={() => setDayFilter('all')}
            className={`px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              dayFilter === 'all'
                ? 'bg-white dark:bg-[#1B2230] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Wszystkie ({logs.length})
          </button>
          {dayNames.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setDayFilter(name)}
              className={`px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                dayFilter === name
                  ? 'bg-white dark:bg-[#1B2230] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Szukaj ćwiczenia..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full min-h-[42px] pl-10 pr-4 text-sm rounded-xl bg-white dark:bg-[#12161F] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {sortedFilteredLogs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161F] p-10 text-center space-y-3">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
            Brak pasujących treningów
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Rozpocznij nowy trening lub wklej swój dotychczasowy wpis z notatnika, aby zacząć budować ciągłą historię.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedFilteredLogs.map((log) => {
            const isExpanded = expandedId === log.id;
            const totalVol = Math.round(calcWorkoutVolume(log));
            const totalSets = calcWorkoutCompletedSets(log);

            return (
              <article
                key={log.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161F] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : log.id)}
                  className="w-full p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors cursor-pointer"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono tabular-nums">{formatPolishDate(log.date)}</span>
                      {log.isStarterSample && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Wpis startowy</span>
                        </>
                      )}
                    </div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mt-0.5">
                      {log.templateName}
                    </h2>
                    {log.sessionNote && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {log.sessionNote}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-5">
                    <div className="flex items-center gap-3 font-mono text-xs sm:text-sm text-slate-600 dark:text-slate-300 tabular-nums">
                      <span>{log.exercises.length} ćw.</span>
                      <span aria-hidden="true">·</span>
                      <span>{totalSets} serii</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {totalVol.toLocaleString('pl-PL')} kg
                      </span>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-200 dark:border-slate-800">
                    <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                      {log.exercises.map((ex, idx) => {
                        const priorLogs = logs.filter(
                          (other) =>
                            other.id !== log.id &&
                            (other.date < log.date ||
                              (other.date === log.date && other.createdAt < log.createdAt))
                        );
                        const prevMatch = findLastExerciseLog(
                          priorLogs,
                          ex.name,
                          ex.templateExerciseId
                        );
                        const delta = getExerciseDelta(ex, prevMatch?.exercise);
                        const maxW = calcExerciseMaxWeight(ex);

                        return (
                          <div
                            key={ex.id}
                            className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="flex items-baseline gap-2">
                                <span className="font-mono text-xs text-slate-400 tabular-nums">
                                  {String(idx + 1).padStart(2, '0')}.
                                </span>
                                <span className="font-medium text-sm text-slate-900 dark:text-slate-100">
                                  {ex.name}
                                </span>
                              </div>
                              {ex.note && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 pl-6 mt-0.5">
                                  {ex.note}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-3 pl-6 sm:pl-0 font-mono text-xs sm:text-sm tabular-nums shrink-0">
                              {ex.isMobility ? (
                                <span className="text-slate-500 dark:text-slate-400">Wykonano</span>
                              ) : (
                                <>
                                  <span className="text-slate-800 dark:text-slate-200">
                                    {maxW > 0 ? `${formatWeight(maxW)} kg` : 'MC'} ·{' '}
                                    {formatRepsPattern(ex.sets)}
                                  </span>
                                  {delta && (delta.weightDiff !== 0 || delta.repsDiff !== 0) && (
                                    <span
                                      className={`text-xs font-semibold ${
                                        delta.weightDiff > 0 || (delta.weightDiff === 0 && delta.repsDiff > 0)
                                          ? 'text-emerald-600 dark:text-emerald-400'
                                          : 'text-rose-600 dark:text-rose-400'
                                      }`}
                                    >
                                      {delta.weightDiff !== 0
                                        ? `${delta.weightDiff > 0 ? '+' : ''}${formatWeight(delta.weightDiff)} kg`
                                        : `${delta.repsDiff > 0 ? '+' : ''}${delta.repsDiff} powt.`}
                                    </span>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="px-5 py-3.5 bg-slate-50 dark:bg-[#0D1017] border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                      {confirmDeleteId === log.id ? (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-600 dark:text-slate-300">
                            Usunąć ten wpis?
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteLog(log.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                          >
                            Potwierdź
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                          >
                            Anuluj
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(log.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline py-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Usuń wpis
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onRepeatLog(log)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Powtórz ten trening dziś
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
