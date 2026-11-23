export const INITIAL_PROFILES = [
  {
    id: 'profile_1',
    isDefault: true,
    name: 'Александр Волков',
    username: 'alex_wolf',
    avatarEmoji: '⚡',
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
  },
  {
    id: 'profile_2',
    isDefault: false,
    name: 'Елена Соколова',
    username: 'elena_fit',
    avatarEmoji: '🥊',
    avatarColor: '#bbf276',
    badge: 'Фитнес-атлет',
    goal: 'Похудение и рельеф',
    bio: 'Функциональный тренинг, круговые тренировки и дефицит калорий. Цель: стройность, энергия и тонус.',
    gender: 'Женский',
    age: 24,
    height: 168,
    currentWeight: 56.4,
    startWeight: 61.0,
    targetWeight: 54.0,
    bodyFat: 18.2,
    joinedDate: 'Август 2025',
    stats: {
      totalWorkouts: 94,
      totalTonnageKg: 18600,
      totalSets: 1140,
      trainingHours: 72,
      currentStreak: 12,
    },
    measurements: {
      chest: 88,
      biceps: 27.5,
      waist: 63,
      hips: 94,
      shoulders: 101,
      neck: 33,
      calves: 34,
      lastUpdated: '19 нояб. 2026',
    },
    measurementHistory: [
      { date: '19.11.2026', weight: 56.4, chest: 88, biceps: 27.5, waist: 63 },
      { date: '05.11.2026', weight: 57.2, chest: 88.5, biceps: 27.8, waist: 64 },
      { date: '20.10.2026', weight: 58.5, chest: 89, biceps: 28, waist: 65.5 },
    ],
    personalRecords: [
      { id: 'pr_21', exercise: 'Приседания со штангой', weight: 75, reps: 8, date: '14 нояб. 2026', category: 'Ноги' },
      { id: 'pr_22', exercise: 'Ягодичный мост', weight: 110, reps: 10, date: '17 нояб. 2026', category: 'Ноги' },
      { id: 'pr_23', exercise: 'Румынская тяга', weight: 50, reps: 10, date: '10 нояб. 2026', category: 'Ноги' },
      { id: 'pr_24', exercise: 'Жим гантелей сидя', weight: 14, reps: 10, date: '12 нояб. 2026', category: 'Плечи' },
    ],
    muscleDistribution: [
      { name: 'Ноги и ягодицы', workouts: 42, sets: 180, percent: 45 },
      { name: 'Кор и пресс', workouts: 22, sets: 88, percent: 22 },
      { name: 'Спина', workouts: 18, sets: 72, percent: 18 },
      { name: 'Плечи и руки', workouts: 15, sets: 60, percent: 15 },
    ],
    activityCalendar: [
      [1, 0, 1, 0, 1, 0, 0],
      [1, 1, 0, 1, 0, 1, 0],
      [0, 1, 0, 1, 0, 1, 0],
      [1, 0, 1, 0, 1, 1, 0],
    ],
    activePlanName: 'Фитнес-рельеф (Full Body)',
    activePlanDays: 4,
    nutritionTarget: {
      calories: 1650,
      proteins: 115,
      fats: 45,
      carbs: 170,
    },
  },
  {
    id: 'profile_3',
    isDefault: false,
    name: 'Дмитрий Морозов',
    username: 'dmitry_power',
    avatarEmoji: '🦾',
    avatarColor: '#7fff00',
    badge: 'Пауэрлифтер',
    goal: 'Максимальная сила',
    bio: 'Тройка движений: присед, жим, становая. Работа на субмаксимальных весах с прогрессией нагрузки.',
    gender: 'Мужской',
    age: 31,
    height: 178,
    currentWeight: 92.0,
    startWeight: 88.0,
    targetWeight: 93.0,
    bodyFat: 16.5,
    joinedDate: 'Май 2025',
    stats: {
      totalWorkouts: 210,
      totalTonnageKg: 84200,
      totalSets: 2350,
      trainingHours: 142,
      currentStreak: 25,
    },
    measurements: {
      chest: 116,
      biceps: 43.0,
      waist: 87,
      hips: 66,
      shoulders: 132,
      neck: 43,
      calves: 41,
      lastUpdated: '22 нояб. 2026',
    },
    measurementHistory: [
      { date: '22.11.2026', weight: 92.0, chest: 116, biceps: 43.0, waist: 87 },
      { date: '01.11.2026', weight: 91.2, chest: 115.5, biceps: 42.5, waist: 86.5 },
    ],
    personalRecords: [
      { id: 'pr_31', exercise: 'Становая тяга классика', weight: 230, reps: 1, date: '21 нояб. 2026', category: 'Спина' },
      { id: 'pr_32', exercise: 'Приседания со штангой', weight: 200, reps: 2, date: '16 нояб. 2026', category: 'Ноги' },
      { id: 'pr_33', exercise: 'Жим штанги лёжа', weight: 150, reps: 2, date: '19 нояб. 2026', category: 'Грудь' },
    ],
    muscleDistribution: [
      { name: 'Ноги и ягодицы', workouts: 85, sets: 360, percent: 40 },
      { name: 'Грудные мышцы', workouts: 60, sets: 240, percent: 30 },
      { name: 'Спина и широчайшие', workouts: 45, sets: 180, percent: 20 },
      { name: 'Плечи и кор', workouts: 20, sets: 80, percent: 10 },
    ],
    activityCalendar: [
      [1, 0, 1, 0, 1, 0, 0],
      [1, 0, 1, 0, 1, 0, 0],
      [1, 0, 1, 0, 1, 0, 0],
      [1, 0, 1, 0, 1, 0, 0],
    ],
    activePlanName: 'Пауэрлифтинг 3 дня (Тяга/Присед/Жим)',
    activePlanDays: 3,
    nutritionTarget: {
      calories: 3100,
      proteins: 190,
      fats: 85,
      carbs: 380,
    },
  },
]

export const AVATAR_OPTIONS = ['⚡', '🏋️‍♂️', '🦾', '🥊', '🏃‍♂️', '🥇', '🦁', '🔥']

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
