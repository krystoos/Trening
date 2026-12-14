import React, { useState } from 'react';
import { X } from 'lucide-react';
import { WorkoutLog, WorkoutTemplate } from '../types/workout';
import { formatRepsPattern, formatWeight, parseNotesToExercises } from '../utils/workoutMath';

interface NotesImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  templates: WorkoutTemplate[];
  onImportAsLog: (log: WorkoutLog) => void;
}

const EXAMPLE_TEXT = `Trening 1
1. Narciarz 42 4x10
2. Czwórki 89kg 10x9x9x9
3. Dwójki 81kg 7x6x6x6
4. Wyciskanie 97,5x5x5x5`;

export const NotesImportModal: React.FC<NotesImportModalProps> = ({
  isOpen,
  onClose,
  templates,
  onImportAsLog,
}) => {
  const [rawText, setRawText] = useState('');
  const [dayName, setDayName] = useState(templates[0]?.name ?? 'Trening 1');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  if (!isOpen) return null;

  const previewExercises = rawText.trim() ? parseNotesToExercises(rawText) : [];

  const handleConfirmImport = () => {
    if (previewExercises.length === 0) return;
    const matchedTemplate = templates.find(
      (t) => t.name.toLowerCase() === dayName.trim().toLowerCase()
    );
    const newLog: WorkoutLog = {
      id: `log-import-${Date.now()}`,
      templateId: matchedTemplate?.id ?? 'custom',
      templateName: dayName.trim() || 'Trening',
      date,
      createdAt: new Date().toISOString(),
      sessionNote: 'Zaimportowano z notatnika',
      exercises: previewExercises,
    };
    onImportAsLog(newLog);
    setRawText('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notes-import-title"
    >
      <div className="w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161F] p-5 sm:p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div>
            <h2
              id="notes-import-title"
              className="text-lg font-bold text-slate-900 dark:text-slate-50"
            >
              Wklej wpis z Notatnika
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Aplikacja automatycznie rozpozna nazwę ćwiczenia, ciężar i serie (np. 89kg 10x9x9x9).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Zamknij okno"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Dzień / Nazwa planu
            </label>
            <input
              type="text"
              value={dayName}
              onChange={(e) => setDayName(e.target.value)}
              className="w-full min-h-[42px] px-3.5 text-sm rounded-xl bg-slate-50 dark:bg-[#0D1017] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Data treningu
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[42px] px-3.5 font-mono text-sm rounded-xl bg-slate-50 dark:bg-[#0D1017] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Treść z notatnika
            </label>
            <button
              type="button"
              onClick={() => setRawText(EXAMPLE_TEXT)}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Wstaw przykład
            </button>
          </div>
          <textarea
            rows={6}
            placeholder={EXAMPLE_TEXT}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            className="w-full p-3.5 font-mono text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-[#0D1017] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {previewExercises.length > 0 && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1017] p-4 space-y-2">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Rozpoznane ćwiczenia ({previewExercises.length})
            </div>
            <div className="divide-y divide-slate-200/70 dark:divide-slate-800 text-xs">
              {previewExercises.map((ex) => (
                <div key={ex.id} className="py-2 flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-800 dark:text-slate-200">{ex.name}</span>
                  <span className="font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                    {ex.isMobility
                      ? 'Mobilność'
                      : `${ex.sets[0]?.weight ? `${formatWeight(ex.sets[0].weight)} kg` : 'MC'} · ${formatRepsPattern(ex.sets)}`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 min-h-[44px] text-sm font-medium rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            Anuluj
          </button>
          <button
            type="button"
            disabled={previewExercises.length === 0}
            onClick={handleConfirmImport}
            className="px-5 py-2.5 min-h-[44px] text-sm font-semibold rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white transition-colors cursor-pointer"
          >
            Dodaj do historii
          </button>
        </div>
      </div>
    </div>
  );
};
