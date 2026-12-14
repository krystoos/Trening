import { LoggedExercise, SetEntry, WorkoutLog, WorkoutTemplate } from '../types/workout';

export function formatWeight(w: number): string {
  if (Number.isInteger(w)) return `${w}`;
  return w.toString().replace('.', ',');
}

export function formatRepsPattern(sets: SetEntry[]): string {
  if (sets.length === 0) return '0';
  const reps = sets.map((s) => s.reps);
  const allSame = reps.every((r) => r === reps[0]);
  if (allSame && reps.length > 1) {
    return `${reps.length}×${reps[0]}`;
  }
  return reps.join('·');
}

export function calcExerciseVolume(ex: LoggedExercise): number {
  if (ex.isMobility) return 0;
  return ex.sets.reduce((sum, s) => sum + (s.weight > 0 ? s.weight * s.reps : 0), 0);
}

export function calcExerciseTotalReps(ex: LoggedExercise): number {
  if (ex.isMobility) return 0;
  return ex.sets.reduce((sum, s) => sum + s.reps, 0);
}

export function calcExerciseMaxWeight(ex: LoggedExercise): number {
  if (ex.sets.length === 0) return 0;
  return Math.max(...ex.sets.map((s) => s.weight));
}

// Wzór Epleya na szacowane 1RM
export function calcEstimated1RM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

export function calcExerciseBest1RM(ex: LoggedExercise): number {
  if (ex.isMobility || ex.isBodyweight) return 0;
  let best = 0;
  for (const s of ex.sets) {
    const e1rm = calcEstimated1RM(s.weight, s.reps);
    if (e1rm > best) best = e1rm;
  }
  return best;
}

export function calcWorkoutVolume(log: WorkoutLog): number {
  return log.exercises.reduce((sum, ex) => sum + calcExerciseVolume(ex), 0);
}

export function calcWorkoutCompletedSets(log: WorkoutLog): number {
  return log.exercises.reduce(
    (sum, ex) => sum + (ex.isMobility ? 0 : ex.sets.filter((s) => s.done).length),
    0
  );
}

export function findLastExerciseLog(
  logs: WorkoutLog[],
  exerciseName: string,
  templateExerciseId?: string,
  excludeLogId?: string
): { log: WorkoutLog; exercise: LoggedExercise } | null {
  const sorted = [...logs]
    .filter((l) => l.id !== excludeLogId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

  const normalizedName = exerciseName.trim().toLowerCase();

  for (const log of sorted) {
    const found = log.exercises.find(
      (ex) =>
        (templateExerciseId && ex.templateExerciseId === templateExerciseId) ||
        ex.name.trim().toLowerCase() === normalizedName
    );
    if (found) {
      return { log, exercise: found };
    }
  }
  return null;
}

export function createDraftExercisesFromTemplate(
  template: WorkoutTemplate,
  logs: WorkoutLog[]
): LoggedExercise[] {
  return template.exercises.map((tplEx, idx) => {
    const previous = findLastExerciseLog(logs, tplEx.name, tplEx.id);
    const prevSets = previous?.exercise.sets;
    const baseSets: SetEntry[] =
      prevSets && prevSets.length > 0
        ? prevSets.map((s, sIdx) => ({
            id: `set-${idx}-${sIdx}-${Date.now()}`,
            weight: s.weight,
            reps: s.reps,
            done: false,
          }))
        : tplEx.defaultSets.map((reps, sIdx) => ({
            id: `set-${idx}-${sIdx}-${Date.now()}`,
            weight: tplEx.defaultWeight,
            reps,
            done: false,
          }));

    return {
      id: `ex-${idx}-${Date.now()}`,
      templateExerciseId: tplEx.id,
      name: tplEx.name,
      sets: baseSets,
      note: previous?.exercise.note ?? tplEx.note,
      progressionStep: tplEx.progressionStep,
      isBodyweight: tplEx.isBodyweight,
      isMobility: tplEx.isMobility,
      isSuperset: tplEx.isSuperset,
    };
  });
}

export function formatPolishDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('pl-PL', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getExerciseDelta(
  current: LoggedExercise,
  previous?: LoggedExercise
): { weightDiff: number; repsDiff: number; volumeDiff: number } | null {
  if (!previous || current.isMobility) return null;
  const currMax = calcExerciseMaxWeight(current);
  const prevMax = calcExerciseMaxWeight(previous);
  const currReps = calcExerciseTotalReps(current);
  const prevReps = calcExerciseTotalReps(previous);
  const currVol = calcExerciseVolume(current);
  const prevVol = calcExerciseVolume(previous);

  return {
    weightDiff: Math.round((currMax - prevMax) * 100) / 100,
    repsDiff: currReps - prevReps,
    volumeDiff: Math.round(currVol - prevVol),
  };
}

// Parser tekstu z notatnika (np. "1. Martwy ciąg 117,5 4x6", "2. Czwórki 89kg 10x9x9x9")
export function parseNotesToExercises(rawText: string): LoggedExercise[] {
  const lines = rawText
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const parsed: LoggedExercise[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^(wtorek|czwartek|niedziela|poniedziałek|środa|piątek|sobota|trening\s*\d+)$/i.test(line)) {
      continue;
    }
    if (/^dokładać po/i.test(line)) {
      if (parsed.length > 0) {
        parsed[parsed.length - 1].progressionStep = 2.5;
        parsed[parsed.length - 1].note = line;
      }
      continue;
    }

    // Usuwamy początkowy numer np. "1. "
    const cleaned = line.replace(/^\d+\.\s*/, '');

    // Szukamy wzorca serii: np. 4x10 albo 10x9x9x9 albo 7x7x6
    const multiRepsMatch = cleaned.match(/(\d+(?:x\d+){2,})/i);
    const simpleSetMatch = cleaned.match(/(\d+)\s*[x×]\s*(\d+)/i);

    let setsReps: number[] = [10, 10, 10];
    let textWithoutSets = cleaned;

    if (multiRepsMatch) {
      setsReps = multiRepsMatch[1].toLowerCase().split('x').map(Number);
      textWithoutSets = cleaned.replace(multiRepsMatch[0], ' ');
    } else if (simpleSetMatch) {
      const a = Number(simpleSetMatch[1]);
      const b = Number(simpleSetMatch[2]);
      const count = a <= 10 ? a : 3;
      const reps = a <= 10 ? b : a;
      setsReps = Array.from({ length: count }, () => reps);
      textWithoutSets = cleaned.replace(simpleSetMatch[0], ' ');
    }

    // Szukamy ciężaru np. 97,5 lub 89kg lub 28.75
    const weightMatch = textWithoutSets.match(/(\d+(?:[.,]\d+)?)\s*(?:kg)?/i);
    let weight = 0;
    let name = textWithoutSets;

    if (weightMatch) {
      weight = parseFloat(weightMatch[1].replace(',', '.'));
      name = textWithoutSets.replace(weightMatch[0], ' ').replace(/\s+/g, ' ').trim();
    }

    const isMobility = /rolowanie|rozciąganie|rozciaganie/i.test(cleaned);
    if (isMobility) {
      weight = 0;
      setsReps = [1];
    }

    if (!name) name = cleaned;

    parsed.push({
      id: `imp-${i}-${Date.now()}`,
      name: name.replace(/\s+/g, ' ').trim(),
      isMobility,
      isBodyweight: weight === 0 && !isMobility,
      sets: setsReps.map((r, sIdx) => ({
        id: `imp-s-${i}-${sIdx}-${Date.now()}`,
        weight,
        reps: r,
        done: true,
      })),
    });
  }

  return parsed;
}
