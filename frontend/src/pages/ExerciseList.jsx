import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import AnatomyPanel from '../components/ui/AnatomyPanel'
import ExerciseIcon from '../components/ui/ExerciseIcon'
import { workoutApi } from '../api/woutApi'
import styles from './ExerciseList.module.css'

function ExerciseList() {
  const { muscleGroup } = useParams()
  const navigate = useNavigate()
  const [exercises, setExercises] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedIndex, setSelectedIndex] = useState(0)

  useEffect(() => {
    let cancelled = false
    workoutApi
      .listExercises(muscleGroup)
      .then((list) => {
        if (!cancelled) {
          setExercises(Array.isArray(list) ? list : [])
          setSelectedIndex(0)
        }
      })
      .catch((err) => {
        console.error('Failed to load exercises:', err)
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [muscleGroup])

  return (
    <div className={styles.page}>
      {/* Left — anatomy panel */}
      <div className={styles.anatomySide}>
        <AnatomyPanel muscleGroupId={muscleGroup} />
      </div>

      {/* Right — exercise list */}
      <div className={styles.listSide}>
        <div className={styles.listWrapper}>
          <div className={styles.topGradient} />

          <div className={styles.itemsColumn}>
            {isLoading ? (
              <div style={{ color: '#dcebcc', padding: '24px' }}>Загрузка упражнений...</div>
            ) : (
              exercises.map((ex, i) => {
                const isActive = selectedIndex === i
                return (
                  <button
                    key={ex.id}
                    type="button"
                    className={`${styles.exerciseItem} ${isActive ? styles.exerciseItemActive : ''}`}
                    onMouseEnter={() => setSelectedIndex(i)}
                    onClick={() => navigate(`/exercise/${muscleGroup}/${ex.id}`)}
                  >
                    <ExerciseIcon
                      size={isActive ? 50 : 38}
                      color="#040900"
                      className={styles.exerciseIcon}
                      exerciseId={ex.id}
                      muscleGroup={muscleGroup}
                    />
                    <span className={styles.exerciseName}>{ex.name}</span>
                  </button>
                )
              })
            )}
          </div>

          <div className={styles.bottomGradient} />
        </div>
      </div>
    </div>
  )
}

export default ExerciseList
