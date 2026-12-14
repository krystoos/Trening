import React, { useMemo, useState } from 'react';
import { WorkoutLog, WorkoutTemplate } from '../types/workout';
import {
  calcExerciseBest1RM,
  calcExerciseMaxWeight,
  calcExerciseTotalReps,
  calcExerciseVolume,
  formatPolishDate,
  formatRepsPattern,
  formatWeight,
} from '../utils/workoutMath';

interface ProgressViewProps {
  logs: WorkoutLog[];
  templates: WorkoutTemplate[];
}

type MetricMode = 'maxWeight' | 'e1rm' | 'volume' | 'totalReps';

const METRIC_LABELS: Record<MetricMode, { label: string; unit: string }> = {
  maxWeight: { label: 'Maks. ciężar', unit: 'kg' },
  e1rm: { label: 'Szacowane 1RM', unit: 'kg' },
  volume: { label: 'Objętość', unit: 'kg' },
  totalReps: { label: 'Suma powtórzeń', unit: 'powt.' },
};

export const ProgressView: React.FC<ProgressViewProps> = ({ logs, templates }) => {
  const exerciseCatalog = useMemo(() => {
    const seen = new Map<string, { name: string; day: string }>();
    for (const tpl of templates) {
      for (const ex of tpl.exercises) {
        if (ex.isMobility) continue;
        const key = ex.name.trim().toLowerCase();
        if (!seen.has(key)) {
          seen.set(key, { name: ex.name, day: tpl.name });
        }
      }
    }
    for (const log of logs) {
      for (const ex of log.exercises) {
        if (ex.isMobility) continue;
        const key = ex.name.trim().toLowerCase();
        if (!seen.has(key)) {
          seen.set(key, { name: ex.name, day: log.templateName });
        }
      }
    }
    return Array.from(seen.values());
  }, [templates, logs]);

  const [selectedName, setSelectedName] = useState<string>(
    exerciseCatalog.find((e) => e.name.toLowerCase().includes('martwy'))?.name ??
      exerciseCatalog[0]?.name ??
      ''
  );
  const [metric, setMetric] = useState<MetricMode>('maxWeight');
  const [activePointIdx, setActivePointIdx] = useState<number | null>(null);

  const seriesPoints = useMemo(() => {
    const target = selectedName.trim().toLowerCase();
    const sorted = [...logs].sort(
      (a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)
    );

    const points: {
      date: string;
      dayName: string;
      maxWeight: number;
      e1rm: number;
      volume: number;
      totalReps: number;
      repsPattern: string;
      note?: string;
    }[] = [];

    for (const log of sorted) {
      const ex = log.exercises.find((item) => item.name.trim().toLowerCase() === target);
      if (!ex) continue;
      points.push({
        date: log.date,
        dayName: log.templateName,
        maxWeight: calcExerciseMaxWeight(ex),
        e1rm: calcExerciseBest1RM(ex),
        volume: Math.round(calcExerciseVolume(ex)),
        totalReps: calcExerciseTotalReps(ex),
        repsPattern: formatRepsPattern(ex.sets),
        note: ex.note,
      });
    }
    return points;
  }, [logs, selectedName]);

  const summary = useMemo(() => {
    if (seriesPoints.length === 0) {
      return { latest: 0, best: 0, diffFromFirst: 0, diffFromPrev: 0 };
    }
    const vals = seriesPoints.map((p) => p[metric]);
    const latest = vals[vals.length - 1];
    const first = vals[0];
    const prev = vals.length > 1 ? vals[vals.length - 2] : latest;
    return {
      latest,
      best: Math.max(...vals),
      diffFromFirst: Math.round((latest - first) * 10) / 10,
      diffFromPrev: Math.round((latest - prev) * 10) / 10,
    };
  }, [seriesPoints, metric]);

  const chartDimensions = { width: 720, height: 260, padX: 46, padY: 24 };
  const chartData = useMemo(() => {
    if (seriesPoints.length === 0) return null;
    const vals = seriesPoints.map((p) => p[metric]);
    const minRaw = Math.min(...vals);
    const maxRaw = Math.max(...vals);
    const spread = maxRaw - minRaw;
    const minVal = Math.max(0, minRaw - (spread > 0 ? spread * 0.25 : 5));
    const maxVal = maxRaw + (spread > 0 ? spread * 0.2 : 5);
    const range = maxVal - minVal || 1;

    const plotW = chartDimensions.width - chartDimensions.padX * 2;
    const plotH = chartDimensions.height - chartDimensions.padY * 2;

    const coords = seriesPoints.map((p, idx) => {
      const x =
        seriesPoints.length === 1
          ? chartDimensions.padX + plotW / 2
          : chartDimensions.padX + (idx / (seriesPoints.length - 1)) * plotW;
      const y =
        chartDimensions.padY + plotH - ((p[metric] - minVal) / range) * plotH;
      return { x, y, point: p, value: p[metric] };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const areaPath =
      coords.length > 1
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(
            chartDimensions.height - chartDimensions.padY
          ).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(
            chartDimensions.height - chartDimensions.padY
          ).toFixed(1)} Z`
        : '';

    const yTicks = [0, 0.5, 1].map((t) => {
      const val = minVal + t * range;
      const y = chartDimensions.padY + plotH - t * plotH;
      return { val: Math.round(val * 10) / 10, y };
    });

    return { coords, linePath, areaPath, yTicks };
  }, [seriesPoints, metric]);

  const highlightedIndex =
    activePointIdx !== null && activePointIdx < seriesPoints.length
      ? activePointIdx
      : seriesPoints.length - 1;
  const highlightedPoint =
    highlightedIndex >= 0 ? seriesPoints[highlightedIndex] : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Krzywa siły, szacowane 1RM oraz objętość w czasie
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 mt-1">
            Progres i wykresy
          </h1>
        </div>

        <div className="w-full sm:w-80">
          <label htmlFor="exercise-select" className="sr-only">
            Wybierz ćwiczenie
          </label>
          <select
            id="exercise-select"
            value={selectedName}
            onChange={(e) => {
              setSelectedName(e.target.value);
              setActivePointIdx(null);
            }}
            className="w-full min-h-[44px] px-3.5 text-sm font-medium rounded-xl bg-white dark:bg-[#12161F] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            {exerciseCatalog.map((item) => (
              <option key={item.name} value={item.name}>
                {item.day} — {item.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161F] p-4 sm:p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Ostatni wynik</div>
          <div className="font-mono text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums mt-1">
            {formatWeight(summary.latest)}{' '}
            <span className="text-sm font-normal text-slate-500">{METRIC_LABELS[metric].unit}</span>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161F] p-4 sm:p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Rekord (PB)</div>
          <div className="font-mono text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums mt-1">
            {formatWeight(summary.best)}{' '}
            <span className="text-sm font-normal text-slate-500">{METRIC_LABELS[metric].unit}</span>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161F] p-4 sm:p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Zmiana vs ostatnia</div>
          <div
            className={`font-mono text-2xl font-bold tabular-nums mt-1 ${
              summary.diffFromPrev > 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : summary.diffFromPrev < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-900 dark:text-slate-50'
            }`}
          >
            {summary.diffFromPrev > 0 ? '+' : ''}
            {formatWeight(summary.diffFromPrev)}{' '}
            <span className="text-sm font-normal text-slate-500">{METRIC_LABELS[metric].unit}</span>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161F] p-4 sm:p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Progres od początku</div>
          <div
            className={`font-mono text-2xl font-bold tabular-nums mt-1 ${
              summary.diffFromFirst > 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-900 dark:text-slate-50'
            }`}
          >
            {summary.diffFromFirst > 0 ? '+' : ''}
            {formatWeight(summary.diffFromFirst)}{' '}
            <span className="text-sm font-normal text-slate-500">{METRIC_LABELS[metric].unit}</span>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161F] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
              {selectedName || 'Wybierz ćwiczenie'}
            </h2>
            {highlightedPoint && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                {formatPolishDate(highlightedPoint.date)} ·{' '}
                {formatWeight(highlightedPoint[metric])} {METRIC_LABELS[metric].unit} · serie{' '}
                {highlightedPoint.repsPattern}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
            {(Object.keys(METRIC_LABELS) as MetricMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setMetric(mode)}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  metric === mode
                    ? 'bg-white dark:bg-[#1B2230] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {METRIC_LABELS[mode].label}
              </button>
            ))}
          </div>
        </div>

        {!chartData || seriesPoints.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            Brak zapisanych sesji dla tego ćwiczenia.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartDimensions.width} ${chartDimensions.height}`}
              className="w-full min-w-[500px] h-64 overflow-visible"
              role="img"
              aria-label={`Wykres progresji dla ${selectedName}`}
            >
              <defs>
                <linearGradient id="progressAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {chartData.yTicks.map((tick, idx) => (
                <g key={idx}>
                  <line
                    x1={chartDimensions.padX}
                    y1={tick.y}
                    x2={chartDimensions.width - chartDimensions.padX}
                    y2={tick.y}
                    stroke="currentColor"
                    className="text-slate-200 dark:text-slate-800"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={chartDimensions.padX - 10}
                    y={tick.y + 4}
                    textAnchor="end"
                    className="fill-slate-400 dark:fill-slate-500 font-mono text-[11px]"
                  >
                    {formatWeight(tick.val)}
                  </text>
                </g>
              ))}

              {chartData.areaPath && (
                <path d={chartData.areaPath} fill="url(#progressAreaGrad)" />
              )}

              {chartData.coords.length > 1 && (
                <path
                  d={chartData.linePath}
                  fill="none"
                  stroke="#3B82F6"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {chartData.coords.map((c, idx) => {
                const isSelected = idx === highlightedIndex;
                return (
                  <g key={c.point.date + idx}>
                    <text
                      x={c.x}
                      y={chartDimensions.height - 4}
                      textAnchor="middle"
                      className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px]"
                    >
                      {c.point.date.slice(5)}
                    </text>
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r={isSelected ? 6 : 4.5}
                      className={`cursor-pointer transition-all ${
                        isSelected
                          ? 'fill-blue-500 stroke-white dark:stroke-[#12161F] stroke-2'
                          : 'fill-white dark:fill-[#12161F] stroke-blue-500 stroke-2'
                      }`}
                      onMouseEnter={() => setActivePointIdx(idx)}
                      onClick={() => setActivePointIdx(idx)}
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>

      {seriesPoints.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161F] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Historia ćwiczenia
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-[#0D1017] text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-5 font-medium">Data</th>
                  <th className="py-3 px-4 font-medium">Serie i powtórzenia</th>
                  <th className="py-3 px-4 font-medium text-right">Maks. ciężar</th>
                  <th className="py-3 px-4 font-medium text-right">Szac. 1RM</th>
                  <th className="py-3 px-5 font-medium text-right">Objętość</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono text-xs sm:text-sm tabular-nums">
                {[...seriesPoints].reverse().map((p, idx) => (
                  <tr
                    key={p.date + idx}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-3 px-5 font-sans text-slate-800 dark:text-slate-200">
                      {formatPolishDate(p.date)}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                      {p.repsPattern}
                      {p.note ? (
                        <span className="font-sans text-xs text-slate-400 ml-2">
                          ({p.note})
                        </span>
                      ) : null}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-900 dark:text-slate-100">
                      {p.maxWeight > 0 ? `${formatWeight(p.maxWeight)} kg` : 'MC'}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-600 dark:text-slate-300">
                      {p.e1rm > 0 ? `${formatWeight(p.e1rm)} kg` : '—'}
                    </td>
                    <td className="py-3 px-5 text-right text-slate-600 dark:text-slate-300">
                      {p.volume > 0 ? `${p.volume.toLocaleString('pl-PL')} kg` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
