import { profileKey, readLocal, writeLocal } from '../api/storage'
/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { getAuthToken, setAuthToken } from '../api/client'
import { authApi, profileApi, nutritionApi, workoutApi } from '../api/woutApi'

const AuthContext = createContext(null)

function formatShortRuDate(isoOrDate) {
  if (!isoOrDate) return 'Сегодня'
  const d = new Date(isoOrDate)
  if (Number.isNaN(d.getTime())) return String(isoOrDate)
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatNumericRuDate(isoOrDate) {
  if (!isoOrDate) return new Date().toLocaleDateString('ru-RU')
  const d = new Date(isoOrDate)
  if (Number.isNaN(d.getTime())) return String(isoOrDate)
  return d.toLocaleDateString('ru-RU')
}

function buildActivityGrid(activityLogs = []) {
  const byDate = new Map(activityLogs.map((l) => [l.date, l.workoutsCount > 0 ? 1 : 0]))
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Align columns strictly to Monday (0) .. Sunday (6) matching WEEKDAY_NAMES
  const todayWeekdayIdx = (today.getDay() + 6) % 7
  const currentWeekMonday = new Date(today)
  currentWeekMonday.setDate(today.getDate() - todayWeekdayIdx)

  const matrix = []
  const dates = []
  // 4 Monday-to-Sunday weeks ending with the current week
  for (let w = 0; w < 4; w++) {
    const row = []
    const dateRow = []
    for (let d = 0; d < 7; d++) {
      const cellDate = new Date(currentWeekMonday)
      cellDate.setDate(currentWeekMonday.getDate() - (3 - w) * 7 + d)
      const iso = `${cellDate.getFullYear()}-${String(cellDate.getMonth() + 1).padStart(2, '0')}-${String(cellDate.getDate()).padStart(2, '0')}`
      row.push(byDate.get(iso) || 0)
      dateRow.push(iso)
    }
    matrix.push(row)
    dates.push(dateRow)
  }
  return { matrix, dates }
}

const MUSCLE_LABELS = {
  chest: 'Грудные мышцы',
  lats: 'Спина и широчайшие',
  traps: 'Трапеции и верх спины',
  shoulders: 'Дельты и плечи',
  biceps: 'Бицепс',
  triceps: 'Трицепс',
  forearms: 'Предплечья',
  core: 'Кор и пресс',
  quads: 'Квадрицепсы',
  hamstrings: 'Бицепс бедра',
  glutes: 'Ягодицы',
  calves: 'Икры',
}

function computeMuscleDistribution(plans = []) {
  const activePlan = plans.find((p) => p.isActive) || plans[0]
  if (!activePlan) {
    return [
      { name: 'Грудные мышцы', workouts: 0, sets: 0, percent: 25 },
      { name: 'Спина и широчайшие', workouts: 0, sets: 0, percent: 25 },
      { name: 'Дельты и плечи', workouts: 0, sets: 0, percent: 25 },
      { name: 'Руки и кор', workouts: 0, sets: 0, percent: 25 },
    ]
  }

  const counts = {}
  let totalSets = 0
  for (const day of activePlan.days || []) {
    const seenDayMuscles = new Set()
    for (const ex of day.exercises || []) {
      const mg = ex.muscleGroup || 'chest'
      if (!counts[mg]) counts[mg] = { workouts: 0, sets: 0 }
      if (!seenDayMuscles.has(mg)) {
        counts[mg].workouts += 1
        seenDayMuscles.add(mg)
      }
      const setsCount = (ex.sets || []).length
      counts[mg].sets += setsCount
      totalSets += setsCount
    }
  }

  const entries = Object.entries(counts)
  if (entries.length === 0 || totalSets === 0) {
    return [
      { name: 'Грудные мышцы', workouts: 0, sets: 0, percent: 25 },
      { name: 'Спина и широчайшие', workouts: 0, sets: 0, percent: 25 },
      { name: 'Дельты и плечи', workouts: 0, sets: 0, percent: 25 },
      { name: 'Руки и кор', workouts: 0, sets: 0, percent: 25 },
    ]
  }

  return entries
    .map(([mg, val]) => ({
      name: MUSCLE_LABELS[mg] || mg,
      workouts: val.workouts,
      sets: val.sets,
      percent: Math.round((val.sets / totalSets) * 100),
    }))
    .sort((a, b) => b.sets - a.sets)
}

function hydrateProfile(baseProfile, measurements = [], records = [], activity = [], plans = [], goals = null) {
  const latest = measurements[0] || {}
  const activePlan = plans.find((p) => p.isActive) || plans[0]
  const { matrix, dates } = buildActivityGrid(activity)

  return {
    ...baseProfile,
    measurements: {
      chest: latest.chest ?? 100,
      biceps: latest.biceps ?? 35,
      waist: latest.waist ?? 80,
      hips: latest.hips ?? 95,
      shoulders: latest.shoulders ?? 115,
      neck: latest.neck ?? 38,
      calves: latest.calves ?? 36,
      lastUpdated: latest.measuredAt ? formatShortRuDate(latest.measuredAt) : 'Сегодня',
    },
    measurementHistory: measurements.map((m) => ({
      id: m.id,
      date: formatNumericRuDate(m.measuredAt),
      weight: m.weight,
      chest: m.chest ?? 0,
      biceps: m.biceps ?? 0,
      waist: m.waist ?? 0,
    })),
    personalRecords: records.map((r) => ({
      id: r.id,
      exercise: r.exercise,
      category: r.category,
      weight: r.weight,
      reps: r.reps,
      estimated1rm: r.estimated1rm,
      date: formatShortRuDate(r.recordedAt),
    })),
    activityCalendar: matrix,
    activityDates: dates,
    muscleDistribution: computeMuscleDistribution(plans),
    activePlanName: activePlan?.title || 'Мой тренировочный план',
    activePlanDays: activePlan?.days?.length || 1,
    nutritionTarget: goals || { calories: 2200, proteins: 140, fats: 50, carbs: 200 },
  }
}

export function AuthProvider({ children }) {
  const [initialPlans, setInitialPlans] = useState(null)
  const [profile, setProfile] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(() => Boolean(getAuthToken()))

  const loadFullProfile = useCallback(async (initialProfile = null) => {
    const token = getAuthToken()
    if (initialProfile) writeLocal(profileKey, initialProfile)
    if (!readLocal(profileKey)?.id) {
      const firstProfile = await profileApi.getProfile()
      if (token !== getAuthToken()) return
      writeLocal(profileKey, firstProfile)
    }
    const [base, measurements, records, activity, plans, goals] = await Promise.all([
      profileApi.getProfile().catch(error => {
        if (initialProfile && !error.status) return initialProfile
        throw error
      }),
      profileApi.listMeasurements().catch(() => []),
      profileApi.listRecords().catch(() => []),
      profileApi.listActivity(35).catch(() => []),
      navigator.onLine ? workoutApi.listPlans().catch(() => null) : null,
      nutritionApi.getGoals().catch(() => null),
    ])

    const draft = readLocal('wout_plan_' + base.id)
    const activePlans = draft && (draft.pending || !plans) ? [draft] : plans
    const hydrated = hydrateProfile(base, measurements, records, activity, activePlans || [], goals)
    if (token !== getAuthToken()) return
    writeLocal(profileKey, hydrated)
    setInitialPlans(plans)
    setProfile(hydrated)
    setIsAuthenticated(true)
    return hydrated
  }, [])

  useEffect(() => {
    const token = getAuthToken()
    if (!token) {
      return
    }

    let cancelled = false
    loadFullProfile()
      .catch((error) => {
        if (cancelled || token !== getAuthToken()) return
        if (error.status === 401 || error.status === 403) {
          setAuthToken('')
          return
        }
        const cached = readLocal(profileKey)
        if (cached?.id) {
          setProfile(cached)
          setIsAuthenticated(true)
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [loadFullProfile])

  const register = useCallback(
    async ({ name, username, email, password, avatarUrl, goal, height, currentWeight }) => {
      const normalizedEmail = (email || '').trim().toLowerCase()
      const cleanUsername = (username || '').trim()

      if (!name?.trim()) {
        return { ok: false, error: 'Введите имя и фамилию.' }
      }
      if (!normalizedEmail || !normalizedEmail.includes('@')) {
        return { ok: false, error: 'Введите корректный email.' }
      }
      if (!password || password.length < 6) {
        return { ok: false, error: 'Пароль должен содержать не менее 6 символов.' }
      }

      try {
        const res = await authApi.register({
          name: name.trim(),
          username: cleanUsername || normalizedEmail.split('@')[0],
          email: normalizedEmail,
          password,
          avatarUrl: avatarUrl || null,
          goal,
          height: Number(height) || 178,
          currentWeight: Number(currentWeight) || 75,
        })
        setAuthToken(res.token)
        await loadFullProfile(res.profile)
        return { ok: true }
      } catch (err) {
        return { ok: false, error: err.message || 'Ошибка регистрации.' }
      }
    },
    [loadFullProfile]
  )

  const login = useCallback(
    async ({ identifier, password }) => {
      if (!identifier?.trim() || !password) {
        return { ok: false, error: 'Заполните email/никнейм и пароль.' }
      }
      try {
        const res = await authApi.login({ identifier: identifier.trim(), password })
        setAuthToken(res.token)
        await loadFullProfile(res.profile)
        return { ok: true }
      } catch (err) {
        return { ok: false, error: err.message || 'Неверный логин или пароль.' }
      }
    },
    [loadFullProfile]
  )

  const logout = useCallback(() => {
    setAuthToken('')
    setInitialPlans(null)
    setProfile(null)
    setIsAuthenticated(false)
  }, [])

  const updateProfile = useCallback(async (patchOrUpdater) => {
    const patch =
      typeof patchOrUpdater === 'function' ? patchOrUpdater(profile || {}) : patchOrUpdater

    const payload = {
      name: patch.name,
      username: patch.username,
      avatarUrl: patch.avatarUrl ?? undefined,
      clearAvatar: patch.avatarUrl === null,
      badge: patch.badge,
      goal: patch.goal,
      bio: patch.bio,
      gender: patch.gender,
      age: patch.age !== undefined ? Number(patch.age) : undefined,
      height: patch.height !== undefined ? Number(patch.height) : undefined,
      currentWeight: patch.currentWeight !== undefined ? Number(patch.currentWeight) : undefined,
      startWeight: patch.startWeight !== undefined ? Number(patch.startWeight) : undefined,
      targetWeight: patch.targetWeight !== undefined ? Number(patch.targetWeight) : undefined,
      bodyFat: patch.bodyFat !== undefined ? Number(patch.bodyFat) : undefined,
    }

    const updated = await profileApi.updateProfile(payload)
    if (readLocal(profileKey)?.id === updated.id) writeLocal(profileKey, { ...profile, ...updated })
    setProfile((prev) => (prev ? { ...prev, ...updated } : updated))
    return updated
  }, [profile])

  const addMeasurement = useCallback(async (measurementPayload) => {
    const created = await profileApi.addMeasurement(measurementPayload)
    await loadFullProfile()
    return created
  }, [loadFullProfile])

  const addPersonalRecord = useCallback(async (recordPayload) => {
    const created = await profileApi.addRecord(recordPayload)
    await loadFullProfile()
    return created
  }, [loadFullProfile])

  const deletePersonalRecord = useCallback(async (recordId) => {
    await profileApi.deleteRecord(recordId)
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            personalRecords: (prev.personalRecords || []).filter((r) => r.id !== recordId),
          }
        : prev
    )
  }, [])

  const toggleActivityDate = useCallback(async (dateStr) => {
    await profileApi.toggleActivity(dateStr)
    await loadFullProfile()
  }, [loadFullProfile])

  const refreshProfile = useCallback(() => loadFullProfile(), [loadFullProfile])

  return (
    <AuthContext.Provider
      value={{
        initialPlans,
        isAuthenticated,
        isLoading,
        hasAccount: Boolean(profile),
        accountEmail: profile?.email || null,
        profile,
        register,
        login,
        logout,
        updateProfile,
        addMeasurement,
        addPersonalRecord,
        deletePersonalRecord,
        toggleActivityDate,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
