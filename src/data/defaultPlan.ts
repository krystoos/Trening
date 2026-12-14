import { WorkoutLog, WorkoutTemplate } from '../types/workout';

export const DEFAULT_TEMPLATES: WorkoutTemplate[] = [
  {
    id: 'tpl-wtorek',
    name: 'Trening 1',
    exercises: [
      {
        id: 'wt-narciarz',
        name: 'Narciarz',
        defaultWeight: 42,
        defaultSets: [10, 10, 10, 10],
      },
      {
        id: 'wt-czworki',
        name: 'Czwórki',
        defaultWeight: 89,
        defaultSets: [10, 9, 9, 9],
      },
      {
        id: 'wt-dwojki',
        name: 'Dwójki',
        defaultWeight: 81,
        defaultSets: [7, 6, 6, 6],
      },
      {
        id: 'wt-wyciskanie',
        name: 'Wyciskanie',
        defaultWeight: 97.5,
        defaultSets: [5, 5, 5, 5],
        progressionStep: 2.5,
      },
      {
        id: 'wt-brzuch-nogi',
        name: 'Brzuch unoszenie nóg',
        defaultWeight: 0,
        defaultSets: [22, 22, 22],
        isBodyweight: true,
      },
      {
        id: 'wt-wyciskanie-hantli',
        name: 'Wyciskanie hantli',
        defaultWeight: 32,
        defaultSets: [8, 8, 8],
      },
      {
        id: 'wt-triceps-francuzy',
        name: 'Triceps Francuzy',
        defaultWeight: 35,
        defaultSets: [10, 10, 10, 10],
      },
      {
        id: 'wt-triceps-wyciag',
        name: 'Triceps na wyciągu',
        defaultWeight: 28.75,
        defaultSets: [10, 10, 10, 10],
      },
      {
        id: 'wt-face-pull',
        name: 'Face pull matiego 2 ruchy',
        defaultWeight: 12.5,
        defaultSets: [11, 11, 11],
      },
      {
        id: 'wt-biceps-modlitewnik',
        name: 'Biceps modlitewnik',
        defaultWeight: 40,
        defaultSets: [10, 9, 7, 7],
      },
      {
        id: 'wt-rolowanie',
        name: 'Rolowanie',
        defaultWeight: 0,
        defaultSets: [1],
        isMobility: true,
      },
    ],
  },
  {
    id: 'tpl-czwartek',
    name: 'Trening 2',
    warmupNote: 'Ćwiczenie na odpalanie pośladka',
    exercises: [
      {
        id: 'cz-martwy-ciag',
        name: 'Martwy ciąg',
        defaultWeight: 117.5,
        defaultSets: [6, 6, 6, 6],
        progressionStep: 2.5,
        note: 'Dokładać po 2,5 kg',
      },
      {
        id: 'cz-wykroki',
        name: 'Wykroki z rotacją wsteczną (skręt brzucha)',
        defaultWeight: 25,
        defaultSets: [6, 6, 6],
        note: 'Każda noga',
      },
      {
        id: 'cz-podciaganie-szeroko',
        name: 'Podciąganie szeroko',
        defaultWeight: 0,
        defaultSets: [7, 7, 6],
        isBodyweight: true,
      },
      {
        id: 'cz-podciaganie-wasko',
        name: 'Podciąganie wąsko',
        defaultWeight: 0,
        defaultSets: [7, 7, 6],
        isBodyweight: true,
      },
      {
        id: 'cz-przyciaganie-plecy',
        name: 'Przyciąganie na plecy na wyciągu szeroko',
        defaultWeight: 82,
        defaultSets: [8, 7, 7],
      },
      {
        id: 'cz-klatka-objetosc',
        name: 'Klatka objętość',
        defaultWeight: 60,
        defaultSets: [15, 15, 15],
      },
      {
        id: 'cz-rozciaganie',
        name: 'Rozciąganie + rolowanie',
        defaultWeight: 0,
        defaultSets: [1],
        isMobility: true,
      },
    ],
  },
  {
    id: 'tpl-niedziela',
    name: 'Trening 3',
    exercises: [
      {
        id: 'nd-przysiady',
        name: 'Przysiady',
        defaultWeight: 85,
        defaultSets: [8, 8, 8, 8],
        progressionStep: 2.5,
        note: 'Dokładać po 2,5 kg',
      },
      {
        id: 'nd-wznosy-brama',
        name: 'Wznosy ramion na bramie na barki',
        defaultWeight: 7.5,
        defaultSets: [12, 12, 12, 12, 12, 12],
        note: '6 serii',
      },
      {
        id: 'nd-wznosy-ramion',
        name: 'Wznosy ramion',
        defaultWeight: 12,
        defaultSets: [9, 9, 9],
        isSuperset: true,
        note: 'Superseria',
      },
      {
        id: 'nd-unoszenie-nad-glowe',
        name: 'Unoszenie hantli nad głowę',
        defaultWeight: 22,
        defaultSets: [10, 10, 10],
      },
      {
        id: 'nd-triceps-lokcie',
        name: 'Triceps w oparciu łokci o wyciąg (miejsce na kolana)',
        defaultWeight: 20,
        defaultSets: [9, 9, 9, 9],
      },
      {
        id: 'nd-biceps-kamil',
        name: 'Biceps na wyciągu a la Kamil',
        defaultWeight: 28.75,
        defaultSets: [10, 10, 10, 10],
      },
      {
        id: 'nd-herkulesy',
        name: 'Herkulesy',
        defaultWeight: 12.5,
        defaultSets: [9, 9, 9],
      },
      {
        id: 'nd-odwrocone-brzuszki',
        name: 'Odwrócone brzuszki',
        defaultWeight: 0,
        defaultSets: [10, 10, 10],
        isBodyweight: true,
      },
      {
        id: 'nd-brzuch-mata',
        name: 'Brzuch na macie — scyzoryki z nogami w górze',
        defaultWeight: 0,
        defaultSets: [5, 5, 5],
        isBodyweight: true,
        note: 'Ostatnio udało się 5x 3 serie',
      },
      {
        id: 'nd-rozciaganie',
        name: 'Rozciąganie + rolowanie',
        defaultWeight: 0,
        defaultSets: [1],
        isMobility: true,
      },
    ],
  },
];

function makeSets(weight: number, repsList: number[]) {
  return repsList.map((reps, idx) => ({
    id: `s-${idx}-${Math.random().toString(36).slice(2, 7)}`,
    weight,
    reps,
    done: true,
  }));
}

function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

// Ostatnie treningi z notatnika użytkownika (punkt wyjścia dla ciągłości historii)
export const STARTER_HISTORY: WorkoutLog[] = [
  {
    id: 'log-starter-wt-3',
    templateId: 'tpl-wtorek',
    templateName: 'Trening 1',
    date: daysAgo(5),
    createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    exercises: [
      { id: 'e31', templateExerciseId: 'wt-narciarz', name: 'Narciarz', sets: makeSets(42, [10, 10, 10, 10]) },
      { id: 'e32', templateExerciseId: 'wt-czworki', name: 'Czwórki', sets: makeSets(89, [10, 9, 9, 9]) },
      { id: 'e33', templateExerciseId: 'wt-dwojki', name: 'Dwójki', sets: makeSets(81, [7, 6, 6, 6]) },
      { id: 'e34', templateExerciseId: 'wt-wyciskanie', name: 'Wyciskanie', sets: makeSets(97.5, [5, 5, 5, 5]), progressionStep: 2.5 },
      { id: 'e35', templateExerciseId: 'wt-brzuch-nogi', name: 'Brzuch unoszenie nóg', sets: makeSets(0, [22, 22, 22]), isBodyweight: true },
      { id: 'e36', templateExerciseId: 'wt-wyciskanie-hantli', name: 'Wyciskanie hantli', sets: makeSets(32, [8, 8, 8]) },
      { id: 'e37', templateExerciseId: 'wt-triceps-francuzy', name: 'Triceps Francuzy', sets: makeSets(35, [10, 10, 10, 10]) },
      { id: 'e38', templateExerciseId: 'wt-triceps-wyciag', name: 'Triceps na wyciągu', sets: makeSets(28.75, [10, 10, 10, 10]) },
      { id: 'e39', templateExerciseId: 'wt-face-pull', name: 'Face pull matiego 2 ruchy', sets: makeSets(12.5, [11, 11, 11]) },
      { id: 'e310', templateExerciseId: 'wt-biceps-modlitewnik', name: 'Biceps modlitewnik', sets: makeSets(40, [10, 9, 7, 7]) },
      { id: 'e311', templateExerciseId: 'wt-rolowanie', name: 'Rolowanie', sets: makeSets(0, [1]), isMobility: true },
    ],
  },
  {
    id: 'log-starter-cz-3',
    templateId: 'tpl-czwartek',
    templateName: 'Trening 2',
    date: daysAgo(3),
    createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    sessionNote: 'Ćwiczenie na odpalanie pośladka',
    exercises: [
      { id: 'c31', templateExerciseId: 'cz-martwy-ciag', name: 'Martwy ciąg', sets: makeSets(117.5, [6, 6, 6, 6]), progressionStep: 2.5, note: 'Dokładać po 2,5 kg' },
      { id: 'c32', templateExerciseId: 'cz-wykroki', name: 'Wykroki z rotacją wsteczną (skręt brzucha)', sets: makeSets(25, [6, 6, 6]), note: 'Każda noga' },
      { id: 'c33', templateExerciseId: 'cz-podciaganie-szeroko', name: 'Podciąganie szeroko', sets: makeSets(0, [7, 7, 6]), isBodyweight: true },
      { id: 'c34', templateExerciseId: 'cz-podciaganie-wasko', name: 'Podciąganie wąsko', sets: makeSets(0, [7, 7, 6]), isBodyweight: true },
      { id: 'c35', templateExerciseId: 'cz-przyciaganie-plecy', name: 'Przyciąganie na plecy na wyciągu szeroko', sets: makeSets(82, [8, 7, 7]) },
      { id: 'c36', templateExerciseId: 'cz-klatka-objetosc', name: 'Klatka objętość', sets: makeSets(60, [15, 15, 15]) },
      { id: 'c37', templateExerciseId: 'cz-rozciaganie', name: 'Rozciąganie + rolowanie', sets: makeSets(0, [1]), isMobility: true },
    ],
  },
  {
    id: 'log-starter-nd-3',
    templateId: 'tpl-niedziela',
    templateName: 'Trening 3',
    date: daysAgo(1),
    createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
    exercises: [
      { id: 'n31', templateExerciseId: 'nd-przysiady', name: 'Przysiady', sets: makeSets(85, [8, 8, 8, 8]), progressionStep: 2.5, note: 'Dokładać po 2,5 kg' },
      { id: 'n32', templateExerciseId: 'nd-wznosy-brama', name: 'Wznosy ramion na bramie na barki', sets: makeSets(7.5, [12, 12, 12, 12, 12, 12]) },
      { id: 'n33', templateExerciseId: 'nd-wznosy-ramion', name: 'Wznosy ramion', sets: makeSets(12, [9, 9, 9]), isSuperset: true, note: 'Superseria' },
      { id: 'n34', templateExerciseId: 'nd-unoszenie-nad-glowe', name: 'Unoszenie hantli nad głowę', sets: makeSets(22, [10, 10, 10]) },
      { id: 'n35', templateExerciseId: 'nd-triceps-lokcie', name: 'Triceps w oparciu łokci o wyciąg (miejsce na kolana)', sets: makeSets(20, [9, 9, 9, 9]) },
      { id: 'n36', templateExerciseId: 'nd-biceps-kamil', name: 'Biceps na wyciągu a la Kamil', sets: makeSets(28.75, [10, 10, 10, 10]) },
      { id: 'n37', templateExerciseId: 'nd-herkulesy', name: 'Herkulesy', sets: makeSets(12.5, [9, 9, 9]) },
      { id: 'n38', templateExerciseId: 'nd-odwrocone-brzuszki', name: 'Odwrócone brzuszki', sets: makeSets(0, [10, 10, 10]), isBodyweight: true },
      { id: 'n39', templateExerciseId: 'nd-brzuch-mata', name: 'Brzuch na macie — scyzoryki z nogami w górze', sets: makeSets(0, [5, 5, 5]), isBodyweight: true, note: 'Udało się 5x 3 serie' },
      { id: 'n310', templateExerciseId: 'nd-rozciaganie', name: 'Rozciąganie + rolowanie', sets: makeSets(0, [1]), isMobility: true },
    ],
  },
];
