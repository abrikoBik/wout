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
  const { isAuthenticated } = useAuth()
  const [planId, setPlanId] = useState(null)
  const [planTitle, setPlanTitleState] = useState('Мой тренировочный план')
  const [activeDay, setActiveDay] = useState(0)
  const [days, setDays] = useState([{ name: 'День 1', exercises: [] }])
  const [activeMuscles, setActiveMuscles] = useState([])
  const [isPlanLoading, setIsPlanLoading] = useState(false)
  const [prevAuth, setPrevAuth] = useState(isAuthenticated)

  const planIdRef = useRef(planId)
  const planTitleRef = useRef(planTitle)
  const daysRef = useRef(days)
  const saveChainRef = useRef(Promise.resolve())
  const debounceTimerRef = useRef(null)

  if (prevAuth !== isAuthenticated) {
    setPrevAuth(isAuthenticated)
    if (!isAuthenticated) {
      setPlanId(null)
      setPlanTitleState('Мой тренировочный план')
      setDays([{ name: 'День 1', exercises: [] }])
      setActiveDay(0)
      setIsPlanLoading(false)
    } else {
      setIsPlanLoading(true)
    }
  }

  useEffect(() => {
    if (!isAuthenticated) {
      planIdRef.current = null
      planTitleRef.current = 'Мой тренировочный план'
      daysRef.current = [{ name: 'День 1', exercises: [] }]
      return
    }

    let cancelled = false
    workoutApi
      .listPlans()
      .then((plans) => {
        if (cancelled || !Array.isArray(plans) || plans.length === 0) return
        const active = plans.find((p) => p.isActive) || plans[0]
        const mapped = mapServerPlanToDays(active)
        planIdRef.current = active.id
        planTitleRef.current = active.title || 'Мой тренировочный план'
        daysRef.current = mapped
        setPlanId(active.id)
        setPlanTitleState(planTitleRef.current)
        setDays(mapped)
        setActiveDay(0)
      })
      .catch((err) => {
        console.error('Failed to load workout plans:', err)
      })
      .finally(() => {
        if (!cancelled) setIsPlanLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [isAuthenticated])

  const enqueuePersist = useCallback(
    (nextTitle, nextDays) => {
      if (!isAuthenticated) {
        return Promise.resolve({ ok: false, error: 'Требуется вход в аккаунт' })
      }
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
        debounceTimerRef.current = null
      }

      const task = saveChainRef.current.then(async () => {
        const payload = serializeDaysForApi(nextTitle, nextDays)
        const currentId = planIdRef.current
        const saved = currentId
          ? await workoutApi.updatePlan(currentId, payload)
          : await workoutApi.createPlan(payload)
        if (saved?.id) {
          planIdRef.current = saved.id
          setPlanId(saved.id)
        }
        return { ok: true, plan: saved }
      })

      // Keep chain alive even if one save fails
      saveChainRef.current = task.catch((err) => {
        console.error('Plan sync failed:', err)
      })

      return task.catch((err) => ({
        ok: false,
        error: err.message || 'Не удалось сохранить план',
      }))
    },
    [isAuthenticated]
  )

  const scheduleDebouncedPersist = useCallback(
    (nextTitle, nextDays) => {
      if (!isAuthenticated) return
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
      debounceTimerRef.current = setTimeout(() => {
        debounceTimerRef.current = null
        enqueuePersist(nextTitle, nextDays)
      }, 400)
    },
    [isAuthenticated, enqueuePersist]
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
        isPlanLoading,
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
