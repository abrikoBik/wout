export const DEFAULT_PROFILE_TEMPLATE = {
  id: 'user_profile',
  name: 'Александр Волков',
  username: 'alex_wolf',
  email: 'alex@wout.app',
  avatarUrl: null,
  avatarColor: '#54f00b',
  badge: 'PRO Атлет',
  goal: 'Набор сухой массы',
  bio: 'Силовые тренировки 4 раза в неделю. Базовый тренинг, строгий контроль КБЖУ и дисциплина.',
  gender: 'Мужской',
  age: 26,
  height: 182,
  currentWeight: 78.5,
  startWeight: 73.0,
  targetWeight: 83.0,
  bodyFat: 13.8,
  joinedDate: 'Сентябрь 2025',
  stats: {
    totalWorkouts: 148,
    totalTonnageKg: 52400,
    totalSets: 1820,
    trainingHours: 96,
    currentStreak: 18,
  },
  measurements: {
    chest: 108,
    biceps: 39.5,
    waist: 79,
    hips: 59,
    shoulders: 124,
    neck: 40.5,
    calves: 38.5,
    lastUpdated: '21 нояб. 2026',
  },
  measurementHistory: [
    { date: '21.11.2026', weight: 78.5, chest: 108, biceps: 39.5, waist: 79 },
    { date: '07.11.2026', weight: 77.8, chest: 107.5, biceps: 39.0, waist: 79.5 },
    { date: '23.10.2026', weight: 76.9, chest: 106.5, biceps: 38.5, waist: 80.0 },
    { date: '01.10.2026', weight: 75.5, chest: 105.0, biceps: 38.0, waist: 80.5 },
  ],
  personalRecords: [
    { id: 'pr_1', exercise: 'Жим штанги лёжа', weight: 115, reps: 4, date: '18 нояб. 2026', category: 'Грудь' },
    { id: 'pr_2', exercise: 'Приседания со штангой', weight: 145, reps: 5, date: '12 нояб. 2026', category: 'Ноги' },
    { id: 'pr_3', exercise: 'Становая тяга классика', weight: 185, reps: 2, date: '05 нояб. 2026', category: 'Спина' },
    { id: 'pr_4', exercise: 'Армейский жим стоя', weight: 75, reps: 5, date: '15 нояб. 2026', category: 'Плечи' },
    { id: 'pr_5', exercise: 'Подтягивания с весом', weight: 27.5, reps: 6, date: '20 нояб. 2026', category: 'Спина' },
    { id: 'pr_6', exercise: 'Брусья с отягощением', weight: 35, reps: 8, date: '10 нояб. 2026', category: 'Руки' },
  ],
  muscleDistribution: [
    { name: 'Грудные мышцы', workouts: 38, sets: 152, percent: 26 },
    { name: 'Спина и широчайшие', workouts: 34, sets: 140, percent: 24 },
    { name: 'Ноги и ягодицы', workouts: 30, sets: 126, percent: 21 },
    { name: 'Дельты и плечи', workouts: 26, sets: 104, percent: 17 },
    { name: 'Руки (бицепс/трицепс)', workouts: 20, sets: 80, percent: 12 },
  ],
  activityCalendar: [
    [1, 1, 0, 1, 0, 1, 0],
    [1, 0, 1, 1, 0, 1, 0],
    [1, 1, 0, 1, 1, 0, 0],
    [1, 0, 1, 1, 0, 1, 1],
  ],
  activePlanName: '3-дневный сплит на массу',
  activePlanDays: 3,
  nutritionTarget: {
    calories: 2200,
    proteins: 140,
    fats: 50,
    carbs: 200,
  },
}

export function createInitialProfile({
  name,
  username,
  email,
  avatarUrl = null,
  goal = 'Набор сухой массы',
  height = 178,
  currentWeight = 75,
}) {
  const cleanName = (name || 'Атлет WOUT').trim()
  const cleanUsername = (username || cleanName.toLowerCase().replace(/\s+/g, '_')).trim()
  const weightNum = Number(currentWeight) || 75
  const heightNum = Number(height) || 178

  return {
    id: `user_${Date.now()}`,
    name: cleanName,
    username: cleanUsername,
    email: (email || '').trim().toLowerCase(),
    avatarUrl,
    avatarColor: '#54f00b',
    badge: 'Новичок (до 1 года)',
    goal,
    bio: 'Новый аккаунт в WOUT. Начинаем путь к лучшей форме.',
    gender: 'Мужской',
    age: 25,
    height: heightNum,
    currentWeight: weightNum,
    startWeight: weightNum,
    targetWeight: weightNum,
    bodyFat: 15,
    joinedDate: new Date().toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' }),
    stats: {
      totalWorkouts: 0,
      totalTonnageKg: 0,
      totalSets: 0,
      trainingHours: 0,
      currentStreak: 0,
    },
    measurements: {
      chest: 100,
      biceps: 35,
      waist: 80,
      hips: 95,
      shoulders: 115,
      neck: 38,
      calves: 36,
      lastUpdated: 'Сегодня',
    },
    measurementHistory: [
      {
        date: new Date().toLocaleDateString('ru-RU'),
        weight: weightNum,
        chest: 100,
        biceps: 35,
        waist: 80,
      },
    ],
    personalRecords: [],
    muscleDistribution: [
      { name: 'Грудные мышцы', workouts: 0, sets: 0, percent: 25 },
      { name: 'Спина и широчайшие', workouts: 0, sets: 0, percent: 25 },
      { name: 'Ноги и ягодицы', workouts: 0, sets: 0, percent: 25 },
      { name: 'Плечи и руки', workouts: 0, sets: 0, percent: 25 },
    ],
    activityCalendar: [
      [0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0],
    ],
    activePlanName: 'Базовый план WOUT',
    activePlanDays: 3,
    nutritionTarget: {
      calories: 2200,
      proteins: 140,
      fats: 50,
      carbs: 200,
    },
  }
}

export const GOAL_OPTIONS = [
  'Набор сухой массы',
  'Похудение и рельеф',
  'Максимальная сила',
  'Поддержание формы',
  'Выносливость и тонус',
]

export const LEVEL_OPTIONS = [
  'Новичок (до 1 года)',
  'Средний атлет (1-3 года)',
  'Продвинутый (3-5 лет)',
  'PRO Атлет (5+ лет)',
  'Пауэрлифтер',
  'Фитнес-атлет',
]

export const COMMON_EXERCISES = [
  { name: 'Жим штанги лёжа', category: 'Грудь' },
  { name: 'Приседания со штангой', category: 'Ноги' },
  { name: 'Становая тяга классика', category: 'Спина' },
  { name: 'Армейский жим стоя', category: 'Плечи' },
  { name: 'Подтягивания с весом', category: 'Спина' },
  { name: 'Брусья с отягощением', category: 'Руки' },
  { name: 'Тяга штанги в наклоне', category: 'Спина' },
  { name: 'Жим гантелей на наклонной', category: 'Грудь' },
  { name: 'Подъём штанги на бицепс', category: 'Руки' },
  { name: 'Французский жим', category: 'Руки' },
  { name: 'Ягодичный мост со штангой', category: 'Ноги' },
  { name: 'Жим ногами в тренажере', category: 'Ноги' },
]

// Epley 1RM Formula: 1RM = weight * (1 + reps / 30)
export function calculate1RM(weight, reps) {
  const w = parseFloat(weight) || 0
  const r = parseInt(reps, 10) || 1
  if (w <= 0) return 0
  if (r <= 1) return w
  return Math.round(w * (1 + r / 30))
}

// Calculate BMI (Body Mass Index)
export function calculateBMI(weightKg, heightCm) {
  const w = parseFloat(weightKg) || 0
  const h = (parseFloat(heightCm) || 0) / 100
  if (w <= 0 || h <= 0) return { value: 0, category: '—', statusClass: '' }
  const bmi = parseFloat((w / (h * h)).toFixed(1))

  if (bmi < 18.5) return { value: bmi, category: 'Дефицит веса', statusClass: 'warning' }
  if (bmi < 25.0) return { value: bmi, category: 'Нормальный вес', statusClass: 'good' }
  if (bmi < 30.0) return { value: bmi, category: 'Избыточный вес', statusClass: 'warning' }
  return { value: bmi, category: 'Высокий вес / Масса', statusClass: 'danger' }
}
