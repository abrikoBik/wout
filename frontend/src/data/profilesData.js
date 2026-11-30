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
