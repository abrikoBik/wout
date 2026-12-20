import { getAuthToken } from '../api/client'
import { readLocal, writeLocal } from '../api/storage'
/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { useAuth } from './AuthContext'
import { workoutApi } from '../api/woutApi'

const PlanContext = createContext(null)

function mapServerPlanToDays(plan) {
  if (!plan?.days?.length) {
    return [{ name: 'День 1', exercises: [] }]
  }
  return plan.days.map((d, idx) => ({
    id: d.id,
    name: d.name || `День ${idx + 1}`,
    exercises: (d.exercises || []).map((ex) => ({
      id: ex.id,
      exerciseId: ex.exerciseId,
      muscleGroup: ex.muscleGroup || 'chest',
      name: ex.name,
      isExpanded: false,
      sets: (ex.sets || []).map((s) => ({
        reps: Number(s.reps) || 0,
        weight: Number(s.weight) || 0,
      })),
    })),
  }))
}

function serializeDaysForApi(title, days) {
  return {
    title: title || 'Мой тренировочный план',
    isActive: true,
    days: days.map((d, idx) => ({
      name: d.name || `День ${idx + 1}`,
      exercises: (d.exercises || []).map((ex) => ({
        exerciseId: ex.exerciseId,
        muscleGroup: ex.muscleGroup || 'chest',
        name: ex.name,
        sets: (ex.sets || []).map((s) => ({
          reps: Number(s.reps) || 0,
          weight: Number(s.weight) || 0,
        })),
      })),
    })),
  }
}

export function PlanProvider({ children }) {
  const { profile, initialPlans } = useAuth()
  return (
    <UserPlan key={profile?.id} userId={profile?.id} plans={initialPlans}>
      {children}
    </UserPlan>
  )
}

function UserPlan({ children, userId, plans }) {
  const key = 'wout_plan_' + userId
  const [token] = useState(getAuthToken)
  const [initial] = useState(() => {
    const local = readLocal(key)
    if (local?.pending || !plans) return local
    const plan = plans.find(p => p.isActive) || plans[0]
    return { id: plan?.id, title: plan?.title, days: mapServerPlanToDays(plan) }
  })
  const [planId, setPlanId] = useState(initial?.id)
  const [planTitle, setPlanTitleState] = useState(initial?.title || 'Мой тренировочный план')
  const [activeDay, setActiveDay] = useState(0)
  const [days, setDays] = useState(initial?.days || mapServerPlanToDays(null))
  const [activeMuscles, setActiveMuscles] = useState([])
  const [syncMessage, setSyncMessage] = useState(
    initial?.pending ? 'План на устройстве. Ожидается синхронизация' : ''
  )
  const planTitleRef = useRef(planTitle)
  const daysRef = useRef(days)
  const draft = useRef(initial)
  const timer = useRef(null)
  const chain = useRef(Promise.resolve())

  const sync = useCallback(function sync() {
    chain.current = chain.current.then(async () => {
      const current = draft.current
      if (!current?.pending || token !== getAuthToken() || !navigator.onLine) return
      try {
        if (!current.id && !current.creation) {
          current.creation = { key: crypto.randomUUID(), payload: serializeDaysForApi(current.title, current.days) }
          writeLocal(key, current)
        }
        const payload = serializeDaysForApi(current.title, current.days)
        const saved = current.id
          ? await workoutApi.updatePlan(current.id, payload)
          : await workoutApi.createPlan(current.creation.payload, current.creation.key)
        if (!saved?.id) throw new Error('Сервер не подтвердил сохранение')
        // Edits made during the request still need sending, now with the server ID.
        const pending = draft.current !== current || (!current.id && JSON.stringify(payload) !== JSON.stringify(current.creation.payload))
        draft.current = { ...draft.current, id: saved.id, pending }
        delete draft.current.creation
        setPlanId(saved.id)
        const stored = writeLocal(key, draft.current)
        if (!stored) setSyncMessage('Не удалось обновить копию на устройстве')
        else if (!pending) setSyncMessage('')
        if (pending) setTimeout(sync, 0)
      } catch (error) {
        if (error.status === 401) setSyncMessage('Для синхронизации войдите снова')
        else if (error.status) setSyncMessage('Сервер не сохранил план. Повторите сохранение.')
      }
    })
    return chain.current
  }, [key, token])

  const cacheInitialPlan = useCallback(() => {
    if (initial && !initial.pending && !writeLocal(key, initial)) {
      setSyncMessage('Не удалось сохранить копию на устройстве')
    }
  }, [initial, key])

  useEffect(() => {
    if (!userId) return
    workoutApi.listExercises().catch(() => {})
    cacheInitialPlan()
    sync()
    window.addEventListener('online', sync)
    window.addEventListener('focus', sync)
    window.addEventListener('pageshow', sync)
    const retry = setInterval(sync, 30000)
    return () => {
      clearTimeout(timer.current)
      clearInterval(retry)
      window.removeEventListener('online', sync)
      window.removeEventListener('focus', sync)
      window.removeEventListener('pageshow', sync)
    }
  }, [userId, cacheInitialPlan, sync])

  const enqueuePersist = useCallback((title, nextDays, delay = 0) => {
    if (!userId || token !== getAuthToken()) return { ok: false, error: 'Войдите снова' }
    clearTimeout(timer.current)
    draft.current = { id: draft.current?.id, creation: draft.current?.creation, title, days: nextDays, pending: true }
    const stored = writeLocal(key, draft.current)
    setSyncMessage(stored
      ? 'План на устройстве. Ожидается синхронизация'
      : 'Не удалось сохранить план на устройстве')
    if (delay) timer.current = setTimeout(sync, delay)
    else sync()
    return { ok: stored, error: stored ? null : 'Проверьте свободное место на устройстве' }
  }, [key, sync, userId, token])

  const scheduleDebouncedPersist = useCallback(
    (title, nextDays) => enqueuePersist(title, nextDays, 400),
    [enqueuePersist]
  )

  const setPlanTitle = useCallback(
    (nextTitle) => {
      planTitleRef.current = nextTitle
      setPlanTitleState(nextTitle)
      scheduleDebouncedPersist(nextTitle, daysRef.current)
    },
    [scheduleDebouncedPersist]
  )

  const savePlan = useCallback(async () => {
    return enqueuePersist(planTitleRef.current, daysRef.current)
  }, [enqueuePersist])

  const addExerciseToPlan = useCallback(
    (exercise, customSets) => {
      const newExercise = {
        id: `${exercise.id}-${Date.now()}`,
        exerciseId: exercise.id,
        muscleGroup: exercise.muscleGroup || 'chest',
        name: exercise.name,
        isExpanded: false,
        sets:
          customSets && customSets.length > 0
            ? customSets
            : exercise.defaultSets || [{ reps: 10, weight: 50 }],
      }

      const next = daysRef.current.map((day, idx) =>
        idx === activeDay ? { ...day, exercises: [...day.exercises, newExercise] } : day
      )
      daysRef.current = next
      setDays(next)
      enqueuePersist(planTitleRef.current, next)
    },
    [activeDay, enqueuePersist]
  )

  const removeExercise = useCallback(
    (dayIdx, exIdx) => {
      const next = daysRef.current.map((day, idx) =>
        idx === dayIdx
          ? { ...day, exercises: day.exercises.filter((_, i) => i !== exIdx) }
          : day
      )
      daysRef.current = next
      setDays(next)
      enqueuePersist(planTitleRef.current, next)
    },
    [enqueuePersist]
  )

  const reorderExercises = useCallback(
    (dayIdx, fromIdx, toIdx) => {
      const targetDay = daysRef.current[dayIdx]
      if (!targetDay) return
      const list = targetDay.exercises || []
      if (
        fromIdx === toIdx ||
        fromIdx < 0 ||
        toIdx < 0 ||
        fromIdx >= list.length ||
        toIdx >= list.length
      ) {
        return
      }
      const reordered = [...list]
      const [moved] = reordered.splice(fromIdx, 1)
      reordered.splice(toIdx, 0, moved)

      const next = daysRef.current.map((day, idx) =>
        idx === dayIdx ? { ...day, exercises: reordered } : day
      )
      daysRef.current = next
      setDays(next)
      enqueuePersist(planTitleRef.current, next)
    },
    [enqueuePersist]
  )

  const toggleExpandExercise = useCallback((dayIdx, exIdx) => {
    const next = daysRef.current.map((day, idx) => {
      if (idx === dayIdx) {
        return {
          ...day,
          exercises: day.exercises.map((ex, i) =>
            i === exIdx ? { ...ex, isExpanded: !ex.isExpanded } : ex
          ),
        }
      }
      return day
    })
    daysRef.current = next
    setDays(next)
  }, [])

  const updateSetInExercise = useCallback(
    (dayIdx, exIdx, setIdx, field, value) => {
      const next = daysRef.current.map((day, idx) => {
        if (idx === dayIdx) {
          return {
            ...day,
            exercises: day.exercises.map((ex, i) => {
              if (i === exIdx) {
                return {
                  ...ex,
                  sets: ex.sets.map((s, sI) =>
                    sI === setIdx ? { ...s, [field]: Number(value) || 0 } : s
                  ),
                }
              }
              return ex
            }),
          }
        }
        return day
      })
      daysRef.current = next
      setDays(next)
      scheduleDebouncedPersist(planTitleRef.current, next)
    },
    [scheduleDebouncedPersist]
  )

  const addSetToExercise = useCallback(
    (dayIdx, exIdx, newSet) => {
      const next = daysRef.current.map((day, idx) => {
        if (idx === dayIdx) {
          return {
            ...day,
            exercises: day.exercises.map((ex, i) => {
              if (i === exIdx) {
                const lastSet = ex.sets[ex.sets.length - 1] || { reps: 10, weight: 50 }
                return {
                  ...ex,
                  sets: [...ex.sets, newSet || { ...lastSet }],
                }
              }
              return ex
            }),
          }
        }
        return day
      })
      daysRef.current = next
      setDays(next)
      enqueuePersist(planTitleRef.current, next)
    },
    [enqueuePersist]
  )

  const removeSetFromExercise = useCallback(
    (dayIdx, exIdx, setIdx) => {
      const next = daysRef.current.map((day, idx) => {
        if (idx === dayIdx) {
          return {
            ...day,
            exercises: day.exercises.map((ex, i) => {
              if (i === exIdx && ex.sets.length > 1) {
                return {
                  ...ex,
                  sets: ex.sets.filter((_, sI) => sI !== setIdx),
                }
              }
              return ex
            }),
          }
        }
        return day
      })
      daysRef.current = next
      setDays(next)
      enqueuePersist(planTitleRef.current, next)
    },
    [enqueuePersist]
  )

  const addDay = useCallback(() => {
    if (daysRef.current.length >= 7) return
    const next = [...daysRef.current, { name: `День ${daysRef.current.length + 1}`, exercises: [] }]
    daysRef.current = next
    setDays(next)
    enqueuePersist(planTitleRef.current, next)
  }, [enqueuePersist])

  const removeDay = useCallback(
    (dayIdx) => {
      if (daysRef.current.length <= 1) return
      const updated = daysRef.current.filter((_, idx) => idx !== dayIdx)
      const next = updated.map((d, i) => ({
        ...d,
        name: `День ${i + 1}`,
      }))
      daysRef.current = next
      setDays(next)
      setActiveDay((prevActive) => {
        if (prevActive === dayIdx) return Math.max(0, dayIdx - 1)
        if (prevActive > dayIdx) return prevActive - 1
        return prevActive
      })
      enqueuePersist(planTitleRef.current, next)
    },
    [enqueuePersist]
  )

  const resetPlan = useCallback(() => {
    const emptyDays = [{ name: 'День 1', exercises: [] }]
    daysRef.current = emptyDays
    setDays(emptyDays)
    setActiveDay(0)
    setActiveMuscles([])
    enqueuePersist(planTitleRef.current, emptyDays)
  }, [enqueuePersist])

  return (
    <PlanContext.Provider
      value={{
        planId,
        syncMessage,
        planTitle,
        setPlanTitle,
        activeDay,
        setActiveDay,
        days,
        activeMuscles,
        setActiveMuscles,
        addExerciseToPlan,
        removeExercise,
        reorderExercises,
        toggleExpandExercise,
        updateSetInExercise,
        addSetToExercise,
        removeSetFromExercise,
        addDay,
        removeDay,
        resetPlan,
        savePlan,
      }}
    >
      {children}
    </PlanContext.Provider>
  )
}

export function usePlan() {
  const context = useContext(PlanContext)
  if (!context) {
    throw new Error('usePlan must be used within a PlanProvider')
  }
  return context
}
