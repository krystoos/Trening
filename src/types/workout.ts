export interface SetEntry {
  id: string;
  weight: number;
  reps: number;
  done: boolean;
}

export interface ExerciseTemplate {
  id: string;
  name: string;
  defaultWeight: number;
  defaultSets: number[];
  progressionStep?: number; // np. 2.5 kg dla "Dokładać po 2,5"
  note?: string;
  isBodyweight?: boolean;
  isMobility?: boolean;
  isSuperset?: boolean;
}

export interface WorkoutTemplate {
  id: string;
  name: string; // np. "Trening 1", "Trening 2", "Trening 3"
  warmupNote?: string;
  exercises: ExerciseTemplate[];
}

export interface LoggedExercise {
  id: string;
  templateExerciseId?: string;
  name: string;
  sets: SetEntry[];
  note?: string;
  progressionStep?: number;
  isBodyweight?: boolean;
  isMobility?: boolean;
  isSuperset?: boolean;
}

export interface WorkoutLog {
  id: string;
  templateId: string;
  templateName: string;
  date: string; // ISO YYYY-MM-DD
  createdAt: string; // ISO timestamp
  sessionNote?: string;
  exercises: LoggedExercise[];
  isStarterSample?: boolean;
}

export interface ActiveWorkoutDraft {
  templateId: string;
  templateName: string;
  date: string;
  startedAt: string;
  sessionNote: string;
  exercises: LoggedExercise[];
}

export type AppView = 'workout' | 'history' | 'progress' | 'plan';
