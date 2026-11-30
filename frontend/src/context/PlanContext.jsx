/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from 'react'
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
  const [planTitle, setPlanTitle] = useState('Мой тренировочный план')
  const [activeDay, setActiveDay] = useState(0)
  const [days, setDays] = useState([{ name: 'День 1', exercises: [] }])
  const [activeMuscles, setActiveMuscles] = useState([])
  const [prevAuth, setPrevAuth] = useState(isAuthenticated)

  if (prevAuth !== isAuthenticated) {
    setPrevAuth(isAuthenticated)
    if (!isAuthenticated) {
      setPlanId(null)
      setPlanTitle('Мой тренировочный план')
      setDays([{ name: 'День 1', exercises: [] }])
      setActiveDay(0)
    }
  }

  useEffect(() => {
    if (!isAuthenticated) {
      return
    }

    let cancelled = false
    workoutApi
      .listPlans()
      .then((plans) => {
        if (cancelled || !Array.isArray(plans) || plans.length === 0) return
        const active = plans.find((p) => p.isActive) || plans[0]
        setPlanId(active.id)
        setPlanTitle(active.title || 'Мой тренировочный план')
        setDays(mapServerPlanToDays(active))
        setActiveDay(0)
      })
      .catch((err) => {
        console.error('Failed to load workout plans:', err)
      })

    return () => {
      cancelled = true
    }
  }, [isAuthenticated])

  const persistPlanToServer = useCallback(
    async (nextTitle, nextDays) => {
      if (!isAuthenticated) return null
      const payload = serializeDaysForApi(nextTitle, nextDays)
      const saved = planId
        ? await workoutApi.updatePlan(planId, payload)
        : await workoutApi.createPlan(payload)
      if (saved?.id) setPlanId(saved.id)
      return saved
    },
    [isAuthenticated, planId]
  )

  const savePlan = useCallback(async () => {
    if (!isAuthenticated) {
      return { ok: true, localOnly: true }
    }
    try {
      await persistPlanToServer(planTitle, days)
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err.message || 'Не удалось сохранить план' }
    }
  }, [isAuthenticated, persistPlanToServer, planTitle, days])

  const addExerciseToPlan = (exercise, customSets) => {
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

    setDays((prev) => {
      const next = prev.map((day, idx) =>
        idx === activeDay ? { ...day, exercises: [...day.exercises, newExercise] } : day
      )
      persistPlanToServer(planTitle, next).catch((e) => console.error('Plan sync failed:', e))
      return next
    })
  }

  const removeExercise = (dayIdx, exIdx) => {
    setDays((prev) => {
      const next = prev.map((day, idx) =>
        idx === dayIdx
          ? { ...day, exercises: day.exercises.filter((_, i) => i !== exIdx) }
          : day
      )
      persistPlanToServer(planTitle, next).catch((e) => console.error('Plan sync failed:', e))
      return next
    })
  }

  const toggleExpandExercise = (dayIdx, exIdx) => {
    setDays((prev) =>
      prev.map((day, idx) => {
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
    )
  }

  const updateSetInExercise = (dayIdx, exIdx, setIdx, field, value) => {
    setDays((prev) =>
      prev.map((day, idx) => {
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
    )
  }

  const addSetToExercise = (dayIdx, exIdx, newSet) => {
    setDays((prev) => {
      const next = prev.map((day, idx) => {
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
      persistPlanToServer(planTitle, next).catch((e) => console.error('Plan sync failed:', e))
      return next
    })
  }

  const removeSetFromExercise = (dayIdx, exIdx, setIdx) => {
    setDays((prev) => {
      const next = prev.map((day, idx) => {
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
      persistPlanToServer(planTitle, next).catch((e) => console.error('Plan sync failed:', e))
      return next
    })
  }

  const addDay = () => {
    setDays((prev) => {
      if (prev.length >= 7) return prev
      const next = [...prev, { name: `День ${prev.length + 1}`, exercises: [] }]
      persistPlanToServer(planTitle, next).catch((e) => console.error('Plan sync failed:', e))
      return next
    })
  }

  const removeDay = (dayIdx) => {
    setDays((prev) => {
      if (prev.length <= 1) return prev
      const updated = prev.filter((_, idx) => idx !== dayIdx)
      const next = updated.map((d, i) => ({
        ...d,
        name: `День ${i + 1}`,
      }))
      persistPlanToServer(planTitle, next).catch((e) => console.error('Plan sync failed:', e))
      return next
    })
    setActiveDay((prevActive) => {
      if (prevActive === dayIdx) {
        return Math.max(0, dayIdx - 1)
      }
      if (prevActive > dayIdx) {
        return prevActive - 1
      }
      return prevActive
    })
  }

  const resetPlan = () => {
    const emptyDays = [{ name: 'День 1', exercises: [] }]
    setDays(emptyDays)
    setActiveDay(0)
    setActiveMuscles([])
    persistPlanToServer(planTitle, emptyDays).catch((e) => console.error('Plan sync failed:', e))
  }

  return (
    <PlanContext.Provider
      value={{
        planId,
        planTitle,
        setPlanTitle,
        activeDay,
        setActiveDay,
        days,
        activeMuscles,
        setActiveMuscles,
        addExerciseToPlan,
        removeExercise,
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
