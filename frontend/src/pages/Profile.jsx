import { useState, useMemo, useRef } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import UserAvatar from '../components/ui/UserAvatar'
import { processAvatarFile } from '../utils/avatar'
import {
  GOAL_OPTIONS,
  LEVEL_OPTIONS,
  COMMON_EXERCISES,
  calculate1RM,
  calculateBMI,
} from '../data/profilesData'
import styles from './Profile.module.css'

const WEEKDAY_NAMES = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

export default function Profile() {
  const navigate = useNavigate()
  const { isAuthenticated, profile: currentProfile, updateProfile, logout } = useAuth()
  const heroFileInputRef = useRef(null)
  const modalFileInputRef = useRef(null)

  // Active tab: 'overview' | 'metrics' | 'records'
  const [activeTab, setActiveTab] = useState('overview')

  // Toast notice
  const [toastMessage, setToastMessage] = useState('')
  const showToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(''), 3000)
  }

  // Modals state
  const [isEditingProfile, setIsEditingProfile] = useState(false)
  const [isAddingMeasurement, setIsAddingMeasurement] = useState(false)
  const [isAddingRecord, setIsAddingRecord] = useState(false)

  // Forms temp state
  const [profileFormData, setProfileFormData] = useState({})
  const [measureFormData, setMeasureFormData] = useState({
    weight: '',
    chest: '',
    biceps: '',
    waist: '',
    hips: '',
    shoulders: '',
    neck: '',
    calves: '',
  })
  const [recordFormData, setRecordFormData] = useState({
    exercise: COMMON_EXERCISES[0].name,
    weight: 100,
    reps: 5,
    category: COMMON_EXERCISES[0].category,
  })

  // Weight goal progress percent
  const weightProgress = useMemo(() => {
    if (!currentProfile) return 0
    const cur = currentProfile.currentWeight || 75
    const start = currentProfile.startWeight || 70
    const target = currentProfile.targetWeight || 80
    const totalDiff = Math.abs(target - start)
    if (totalDiff === 0) return 100
    const progressDiff = Math.abs(cur - start)
    return Math.min(100, Math.round((progressDiff / totalDiff) * 100))
  }, [currentProfile])

  if (!isAuthenticated || !currentProfile) {
    return <Navigate to="/auth" state={{ from: '/profile' }} replace />
  }

  const handleLogout = () => {
    logout()
    navigate('/auth', { replace: true })
  }

  const handleHeroAvatarUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const dataUrl = await processAvatarFile(file)
      updateProfile((prev) => ({ ...prev, avatarUrl: dataUrl }))
      showToast('Фото профиля обновлено!')
    } catch (err) {
      showToast(err.message || 'Не удалось загрузить фото')
    }
  }

  const handleHeroAvatarReset = () => {
    updateProfile((prev) => ({ ...prev, avatarUrl: null }))
    showToast('Фото профиля сброшено')
  }

  const handleModalAvatarUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const dataUrl = await processAvatarFile(file)
      setProfileFormData((prev) => ({ ...prev, avatarUrl: dataUrl }))
    } catch (err) {
      showToast(err.message || 'Не удалось загрузить фото')
    }
  }

  // ── Handlers: Update Profile ─────────────────────────────────
  const openEditModal = () => {
    setProfileFormData({
      name: currentProfile.name,
      username: currentProfile.username,
      avatarUrl: currentProfile.avatarUrl || null,
      badge: currentProfile.badge,
      goal: currentProfile.goal,
      bio: currentProfile.bio,
      gender: currentProfile.gender,
      age: currentProfile.age,
      height: currentProfile.height,
      currentWeight: currentProfile.currentWeight,
      startWeight: currentProfile.startWeight,
      targetWeight: currentProfile.targetWeight,
      bodyFat: currentProfile.bodyFat || 15,
    })
    setIsEditingProfile(true)
  }

  const handleSaveProfile = (e) => {
    e.preventDefault()
    updateProfile((prev) => ({
      ...prev,
      ...profileFormData,
      age: Number(profileFormData.age) || prev.age,
      height: Number(profileFormData.height) || prev.height,
      currentWeight: Number(profileFormData.currentWeight) || prev.currentWeight,
      startWeight: Number(profileFormData.startWeight) || prev.startWeight,
      targetWeight: Number(profileFormData.targetWeight) || prev.targetWeight,
      bodyFat: Number(profileFormData.bodyFat) || prev.bodyFat,
    }))
    setIsEditingProfile(false)
    showToast('Профиль успешно обновлен!')
  }

  // ── Handlers: Measurements ───────────────────────────────────
  const openMeasurementModal = () => {
    setMeasureFormData({
      weight: currentProfile.currentWeight || '',
      chest: currentProfile.measurements?.chest || '',
      biceps: currentProfile.measurements?.biceps || '',
      waist: currentProfile.measurements?.waist || '',
      hips: currentProfile.measurements?.hips || '',
      shoulders: currentProfile.measurements?.shoulders || '',
      neck: currentProfile.measurements?.neck || '',
      calves: currentProfile.measurements?.calves || '',
    })
    setIsAddingMeasurement(true)
  }

  const handleSaveMeasurements = (e) => {
    e.preventDefault()
    const nowStr = new Date().toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })

    const newWeight = Number(measureFormData.weight) || currentProfile.currentWeight
    const newMeasurements = {
      chest: Number(measureFormData.chest) || currentProfile.measurements.chest,
      biceps: Number(measureFormData.biceps) || currentProfile.measurements.biceps,
      waist: Number(measureFormData.waist) || currentProfile.measurements.waist,
      hips: Number(measureFormData.hips) || currentProfile.measurements.hips,
      shoulders: Number(measureFormData.shoulders) || currentProfile.measurements.shoulders,
      neck: Number(measureFormData.neck) || currentProfile.measurements.neck,
      calves: Number(measureFormData.calves) || currentProfile.measurements.calves,
      lastUpdated: nowStr,
    }

    const newHistoryEntry = {
      date: new Date().toLocaleDateString('ru-RU'),
      weight: newWeight,
      chest: newMeasurements.chest,
      biceps: newMeasurements.biceps,
      waist: newMeasurements.waist,
    }

    updateProfile((prev) => ({
      ...prev,
      currentWeight: newWeight,
      measurements: newMeasurements,
      measurementHistory: [newHistoryEntry, ...(prev.measurementHistory || [])],
    }))
    setIsAddingMeasurement(false)
    showToast('Замеры успешно зафиксированы!')
  }

  // ── Handlers: Personal Records ───────────────────────────────
  const openRecordModal = () => {
    setRecordFormData({
      exercise: COMMON_EXERCISES[0].name,
      weight: 100,
      reps: 5,
      category: COMMON_EXERCISES[0].category,
    })
    setIsAddingRecord(true)
  }

  const handleSaveRecord = (e) => {
    e.preventDefault()
    const nowStr = new Date().toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })

    const newRecord = {
      id: `pr_${Date.now()}`,
      exercise: recordFormData.exercise,
      weight: Number(recordFormData.weight) || 50,
      reps: Number(recordFormData.reps) || 1,
      date: nowStr,
      category: recordFormData.category || 'Общее',
    }

    updateProfile((prev) => ({
      ...prev,
      personalRecords: [newRecord, ...(prev.personalRecords || [])],
    }))
    setIsAddingRecord(false)
    showToast('Силовой рекорд добавлен!')
  }

  const handleDeleteRecord = (recordId) => {
    updateProfile((prev) => ({
      ...prev,
      personalRecords: (prev.personalRecords || []).filter((r) => r.id !== recordId),
    }))
    showToast('Рекорд удален')
  }

  // ── Toggle Activity Day in Heatmap ───────────────────────────
  const toggleActivityCell = (weekIdx, dayIdx) => {
    updateProfile((prev) => {
      const cal = [...(prev.activityCalendar || [[0, 0, 0, 0, 0, 0, 0]])]
      const row = [...(cal[weekIdx] || [0, 0, 0, 0, 0, 0, 0])]
      row[dayIdx] = row[dayIdx] === 1 ? 0 : 1
      cal[weekIdx] = row

      const workoutsCount = cal.flat().filter((v) => v === 1).length
      return {
        ...prev,
        activityCalendar: cal,
        stats: {
          ...prev.stats,
          totalWorkouts: Math.max(workoutsCount, prev.stats?.totalWorkouts || 0),
        },
      }
    })
  }

  const bmiData = calculateBMI(currentProfile.currentWeight, currentProfile.height)
  const current1RMPreview = calculate1RM(recordFormData.weight, recordFormData.reps)

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        {/* ── Top Header Row ──────────────────────────────────── */}
        <div className={styles.headerRow}>
          <div>
            <h1 className={styles.pageTitle}>ПРОФИЛЬ</h1>
            <span className={styles.headerSub}>
              Личный аккаунт атлета • WOUT PERFORMANCE
            </span>
          </div>

          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.logoutBtn}
              onClick={handleLogout}
              title="Выйти из аккаунта"
            >
              Выйти
            </button>
          </div>
        </div>

        {/* ── Hero Profile Card ──────────────────────────────── */}
        <div className={styles.heroCard}>
          <div className={styles.avatarCol}>
            <div
              className={styles.avatarUploadTrigger}
              onClick={() => heroFileInputRef.current?.click()}
              title="Нажмите, чтобы загрузить фото профиля"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  heroFileInputRef.current?.click()
                }
              }}
            >
              <UserAvatar
                src={currentProfile.avatarUrl}
                name={currentProfile.name}
                username={currentProfile.username}
                size={92}
              />
            </div>
            <input
              ref={heroFileInputRef}
              type="file"
              accept="image/*"
              className={styles.hiddenFileInput}
              onChange={handleHeroAvatarUpload}
            />
            <button
              type="button"
              className={styles.avatarChangeBtn}
              onClick={() => heroFileInputRef.current?.click()}
            >
              {currentProfile.avatarUrl ? 'Сменить фото' : 'Загрузить фото'}
            </button>
            {currentProfile.avatarUrl && (
              <button
                type="button"
                className={styles.avatarResetBtn}
                onClick={handleHeroAvatarReset}
              >
                Сбросить фото
              </button>
            )}
          </div>

          <div className={styles.heroInfo}>
            <div className={styles.nameRow}>
              <span className={styles.athleteName}>{currentProfile.name}</span>
              <span className={styles.verifiedBadge} title="Верифицированный профиль">✓</span>
              <span className={styles.usernameText}>@{currentProfile.username}</span>
              {currentProfile.email && (
                <span className={styles.usernameText}>• {currentProfile.email}</span>
              )}
            </div>

            <div className={styles.badgesList}>
              <span className={`${styles.badgeChip} ${styles.badgeChipHighlight}`}>
                ⚡ {currentProfile.badge || 'PRO Атлет'}
              </span>
              <span className={styles.badgeChip}>
                🎯 {currentProfile.goal || 'Набор сухой массы'}
              </span>
              <span className={styles.badgeChip}>
                {currentProfile.gender}, {currentProfile.age} лет • {currentProfile.height} см
              </span>
              <span className={styles.badgeChip}>
                🔥 Серия: {currentProfile.stats?.currentStreak || 0} дней
              </span>
            </div>

            <p className={styles.bioText}>
              "{currentProfile.bio || 'Дисциплина бьёт мотивацию.'}"
            </p>
          </div>

          <div className={styles.heroActions}>
            <button
              type="button"
              className={styles.editProfileBtn}
              onClick={openEditModal}
            >
              Редактировать
            </button>
          </div>
        </div>

        {/* ── 4-Col Key Stats Box ────────────────────────────── */}
        <div className={styles.statsCard}>
          <div className={styles.statColumn}>
            <span className={styles.statLabel}>Тренировок</span>
            <span className={styles.statValue}>
              {currentProfile.stats?.totalWorkouts || 0}
            </span>
          </div>

          <div className={styles.statDivider} />

          <div className={styles.statColumn}>
            <span className={styles.statLabel}>Тоннаж</span>
            <span className={styles.statValue}>
              {((currentProfile.stats?.totalTonnageKg || 0) / 1000).toFixed(1)} т
            </span>
          </div>

          <div className={styles.statDivider} />

          <div className={styles.statColumn}>
            <span className={styles.statLabel}>Подходов</span>
            <span className={styles.statValue}>
              {currentProfile.stats?.totalSets || 0}
            </span>
          </div>

          <div className={styles.statDivider} />

          <div className={styles.statColumn}>
            <span className={styles.statLabel}>В зале</span>
            <span className={styles.statValue}>
              {currentProfile.stats?.trainingHours || 0} ч
            </span>
          </div>
        </div>

        {/* ── Navigation Tabs ─────────────────────────────────── */}
        <div className={styles.tabsRow}>
          <button
            type="button"
            className={`${styles.navTab} ${activeTab === 'overview' ? styles.navTabActive : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Обзор и Активность
          </button>
          <button
            type="button"
            className={`${styles.navTab} ${activeTab === 'metrics' ? styles.navTabActive : ''}`}
            onClick={() => setActiveTab('metrics')}
          >
            Антропометрия и Замеры
          </button>
          <button
            type="button"
            className={`${styles.navTab} ${activeTab === 'records' ? styles.navTabActive : ''}`}
            onClick={() => setActiveTab('records')}
          >
            Силовые рекорды (1RM)
          </button>
        </div>

        {/* ── TAB 1: Обзор и Активность ───────────────────────── */}
        {activeTab === 'overview' && (
          <div className={styles.tabContent}>
            <div className={styles.card}>
              <div className={styles.cardHeaderRow}>
                <div>
                  <h3 className={styles.cardTitle}>Матрица активности тренировок</h3>
                  <span className={styles.cardSubTitle}>
                    Последние 4 недели (кликните по дню, чтобы отметить тренировку)
                  </span>
                </div>
                <div className={styles.heatmapLegend}>
                  <div className={styles.legendItem}>
                    <span className={`${styles.legendDot} ${styles.legendDotActive}`} />
                    <span>Тренировка</span>
                  </div>
                  <div className={styles.legendItem}>
                    <span className={`${styles.legendDot} ${styles.legendDotRest}`} />
                    <span>Отдых</span>
                  </div>
                </div>
              </div>

              <div className={styles.heatmapSection}>
                <div className={styles.heatmapWeekDays}>
                  {WEEKDAY_NAMES.map((day) => (
                    <span key={day} className={styles.heatmapDayName}>{day}</span>
                  ))}
                </div>

                <div className={styles.heatmapGrid}>
                  {(currentProfile.activityCalendar || []).map((week, wIdx) =>
                    week.map((isDone, dIdx) => (
                      <div
                        key={`cell-${wIdx}-${dIdx}`}
                        className={`${styles.heatmapCell} ${isDone ? styles.heatmapCellActive : ''}`}
                        onClick={() => toggleActivityCell(wIdx, dIdx)}
                        title={`Неделя ${wIdx + 1}, ${WEEKDAY_NAMES[dIdx]}: ${isDone ? 'Тренировка выполнена' : 'День отдыха'}`}
                      >
                        {isDone ? '✓' : ''}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className={styles.card}>
              <div className={styles.cardHeaderRow}>
                <div>
                  <h3 className={styles.cardTitle}>Фокус мышечных групп</h3>
                  <span className={styles.cardSubTitle}>
                    Распределение тренировочного объёма атлета
                  </span>
                </div>
              </div>

              <div className={styles.muscleDistList}>
                {(currentProfile.muscleDistribution || []).map((m) => (
                  <div key={m.name} className={styles.muscleDistRow}>
                    <div className={styles.muscleDistHeader}>
                      <span className={styles.muscleDistName}>{m.name}</span>
                      <span className={styles.muscleDistMeta}>
                        {m.workouts} трен. • {m.sets} подходов ({m.percent}%)
                      </span>
                    </div>
                    <div className={styles.muscleDistBarBg}>
                      <div
                        className={styles.muscleDistBarFill}
                        style={{ width: `${m.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.quickLinksGrid}>
              <div className={styles.quickLinkCard}>
                <div>
                  <h4 className={styles.quickLinkTitle}>
                    🏋️‍♂️ {currentProfile.activePlanName || 'Тренировочный план'}
                  </h4>
                  <p className={styles.quickLinkDesc}>
                    Сплит рассчитан на {currentProfile.activePlanDays || 3} тренировочных дня в неделю с акцентом на прогрессию нагрузок.
                  </p>
                </div>
                <Link to="/create-plan" className={styles.quickLinkBtn}>
                  Открыть конструктор плана →
                </Link>
              </div>

              <div className={styles.quickLinkCard}>
                <div>
                  <h4 className={styles.quickLinkTitle}>
                    🥗 Дневник питания (КБЖУ)
                  </h4>
                  <p className={styles.quickLinkDesc}>
                    Цель: {currentProfile.nutritionTarget?.calories || 2200} ккал |
                    Б: {currentProfile.nutritionTarget?.proteins || 140}g |
                    Ж: {currentProfile.nutritionTarget?.fats || 50}g |
                    У: {currentProfile.nutritionTarget?.carbs || 200}g
                  </p>
                </div>
                <Link to="/calories" className={styles.quickLinkBtn}>
                  Перейти в дневник КБЖУ →
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: Антропометрия и Замеры ───────────────────── */}
        {activeTab === 'metrics' && (
          <div className={styles.tabContent}>
            <div className={styles.card}>
              <div className={styles.cardHeaderRow}>
                <div>
                  <h3 className={styles.cardTitle}>Динамика веса и цель</h3>
                  <span className={styles.cardSubTitle}>
                    Цель: {currentProfile.goal}
                  </span>
                </div>
                <button
                  type="button"
                  className={styles.editProfileBtn}
                  onClick={openMeasurementModal}
                >
                  + Внести новые замеры
                </button>
              </div>

              <div className={styles.weightGoalBox}>
                <div className={styles.weightMetricCol}>
                  <span className={styles.weightMetricLabel}>Начальный</span>
                  <span className={styles.weightMetricVal}>
                    {currentProfile.startWeight} кг
                  </span>
                </div>

                <div className={styles.weightProgressCol}>
                  <div className={styles.weightProgressLabel}>
                    <span>Текущий: {currentProfile.currentWeight} кг</span>
                    <span>{weightProgress}% к цели</span>
                  </div>
                  <div className={styles.weightProgressBarBg}>
                    <div
                      className={styles.weightProgressBarFill}
                      style={{ width: `${weightProgress}%` }}
                    />
                  </div>
                </div>

                <div className={styles.weightMetricCol}>
                  <span className={styles.weightMetricLabel}>Целевой</span>
                  <span className={styles.weightMetricVal}>
                    {currentProfile.targetWeight} кг
                  </span>
                </div>
              </div>

              <div className={styles.bmiCard}>
                <div>
                  <span className={styles.weightMetricLabel}>Индекс массы тела (ИМТ):</span>
                  <div className={styles.bmiValueGroup}>
                    <span className={styles.bmiVal}>{bmiData.value}</span>
                    <span className={styles.bmiUnit}>кг/м²</span>
                  </div>
                </div>

                <div
                  className={`${styles.bmiBadge} ${
                    bmiData.statusClass === 'good'
                      ? styles.bmiBadgeGood
                      : styles.bmiBadgeWarning
                  }`}
                >
                  {bmiData.category}
                </div>

                <div>
                  <span className={styles.weightMetricLabel}>Процент жира:</span>
                  <div className={styles.bmiValueGroup}>
                    <span className={styles.bmiVal}>~{currentProfile.bodyFat || 14}%</span>
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.card}>
              <div className={styles.cardHeaderRow}>
                <div>
                  <h3 className={styles.cardTitle}>Обхваты тела (см)</h3>
                  <span className={styles.cardSubTitle}>
                    Последнее обновление: {currentProfile.measurements?.lastUpdated || 'Недавно'}
                  </span>
                </div>
              </div>

              <div className={styles.measurementsGrid}>
                <div className={styles.measureTile}>
                  <span className={styles.measureLabel}>Плечи</span>
                  <span className={styles.measureVal}>{currentProfile.measurements?.shoulders || 0}</span>
                  <span className={styles.measureDelta}>см</span>
                </div>
                <div className={styles.measureTile}>
                  <span className={styles.measureLabel}>Грудь</span>
                  <span className={styles.measureVal}>{currentProfile.measurements?.chest || 0}</span>
                  <span className={styles.measureDelta}>см</span>
                </div>
                <div className={styles.measureTile}>
                  <span className={styles.measureLabel}>Бицепс</span>
                  <span className={styles.measureVal}>{currentProfile.measurements?.biceps || 0}</span>
                  <span className={styles.measureDelta}>см</span>
                </div>
                <div className={styles.measureTile}>
                  <span className={styles.measureLabel}>Талия</span>
                  <span className={styles.measureVal}>{currentProfile.measurements?.waist || 0}</span>
                  <span className={styles.measureDelta}>см</span>
                </div>
                <div className={styles.measureTile}>
                  <span className={styles.measureLabel}>Бёдра</span>
                  <span className={styles.measureVal}>{currentProfile.measurements?.hips || 0}</span>
                  <span className={styles.measureDelta}>см</span>
                </div>
                <div className={styles.measureTile}>
                  <span className={styles.measureLabel}>Шея</span>
                  <span className={styles.measureVal}>{currentProfile.measurements?.neck || 0}</span>
                  <span className={styles.measureDelta}>см</span>
                </div>
                <div className={styles.measureTile}>
                  <span className={styles.measureLabel}>Икры</span>
                  <span className={styles.measureVal}>{currentProfile.measurements?.calves || 0}</span>
                  <span className={styles.measureDelta}>см</span>
                </div>
              </div>
            </div>

            <div className={styles.card}>
              <div className={styles.cardHeaderRow}>
                <h3 className={styles.cardTitle}>Журнал контрольных замеров</h3>
              </div>

              <div className={styles.historyTableWrapper}>
                <table className={styles.historyTable}>
                  <thead>
                    <tr>
                      <th>Дата</th>
                      <th>Вес (кг)</th>
                      <th>Грудь (см)</th>
                      <th>Бицепс (см)</th>
                      <th>Талия (см)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(currentProfile.measurementHistory || []).map((row, idx) => (
                      <tr key={idx}>
                        <td>{row.date}</td>
                        <td><strong>{row.weight}</strong></td>
                        <td>{row.chest}</td>
                        <td>{row.biceps}</td>
                        <td>{row.waist}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 3: Силовые рекорды (1RM) ────────────────────── */}
        {activeTab === 'records' && (
          <div className={styles.tabContent}>
            <div className={styles.card}>
              <div className={styles.cardHeaderRow}>
                <div>
                  <h3 className={styles.cardTitle}>Личные силовые рекорды</h3>
                  <span className={styles.cardSubTitle}>
                    Расчет одноповторного максимума (1RM) по формуле Эпли
                  </span>
                </div>
                <button
                  type="button"
                  className={styles.editProfileBtn}
                  onClick={openRecordModal}
                >
                  + Добавить рекорд
                </button>
              </div>

              <div className={styles.formulaInfoBox}>
                <span>Формула 1RM: <code>1RM = Вес × (1 + Повторы / 30)</code></span>
                <span className={styles.formulaHighlight}>
                  Всего рекордов: {(currentProfile.personalRecords || []).length}
                </span>
              </div>

              <div className={styles.recordsGrid}>
                {(currentProfile.personalRecords || []).map((rec) => {
                  const oneRepMax = calculate1RM(rec.weight, rec.reps)
                  return (
                    <div key={rec.id} className={styles.recordCard}>
                      <div className={styles.recordHeaderRow}>
                        <span className={styles.recordExerciseName}>{rec.exercise}</span>
                        <span className={styles.recordCategoryTag}>{rec.category}</span>
                      </div>

                      <div className={styles.recordNumbersRow}>
                        <span className={styles.recordBestSet}>
                          {rec.weight} кг × {rec.reps} повт.
                        </span>
                        <div className={styles.record1RM}>
                          <span className={styles.record1RMLabel}>1RM:</span>
                          <span className={styles.record1RMVal}>{oneRepMax} кг</span>
                        </div>
                      </div>

                      <div className={styles.recordFooterRow}>
                        <span>{rec.date}</span>
                        <button
                          type="button"
                          className={styles.recordDeleteBtn}
                          onClick={() => handleDeleteRecord(rec.id)}
                          title="Удалить этот рекорд"
                        >
                          Удалить
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── MODAL 1: Редактировать профиль ───────────────────── */}
      {isEditingProfile && (
        <div
          className={styles.modalBackdrop}
          onClick={() => setIsEditingProfile(false)}
        >
          <div
            className={styles.modalCard}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Редактирование профиля</h3>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setIsEditingProfile(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className={styles.modalForm}>
              <div className={styles.formGroup}>
                <label>Фото профиля:</label>
                <div className={styles.modalAvatarRow}>
                  <UserAvatar
                    src={profileFormData.avatarUrl}
                    name={profileFormData.name}
                    username={profileFormData.username}
                    size={64}
                  />
                  <div className={styles.modalAvatarActions}>
                    <input
                      ref={modalFileInputRef}
                      type="file"
                      accept="image/*"
                      className={styles.hiddenFileInput}
                      onChange={handleModalAvatarUpload}
                    />
                    <button
                      type="button"
                      className={styles.uploadPhotoBtn}
                      onClick={() => modalFileInputRef.current?.click()}
                    >
                      {profileFormData.avatarUrl ? 'Выбрать другое фото' : 'Загрузить фото'}
                    </button>
                    {profileFormData.avatarUrl && (
                      <button
                        type="button"
                        className={styles.removePhotoBtn}
                        onClick={() =>
                          setProfileFormData({ ...profileFormData, avatarUrl: null })
                        }
                      >
                        Сбросить фото
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className={styles.formRow2}>
                <div className={styles.formGroup}>
                  <label>Имя и фамилия:</label>
                  <input
                    type="text"
                    required
                    className={styles.formInput}
                    value={profileFormData.name}
                    onChange={(e) =>
                      setProfileFormData({ ...profileFormData, name: e.target.value })
                    }
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Никнейм:</label>
                  <input
                    type="text"
                    required
                    className={styles.formInput}
                    value={profileFormData.username}
                    onChange={(e) =>
                      setProfileFormData({ ...profileFormData, username: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className={styles.formRow2}>
                <div className={styles.formGroup}>
                  <label>Уровень подготовки:</label>
                  <select
                    className={styles.formSelect}
                    value={profileFormData.badge}
                    onChange={(e) =>
                      setProfileFormData({ ...profileFormData, badge: e.target.value })
                    }
                  >
                    {LEVEL_OPTIONS.map((lvl) => (
                      <option key={lvl} value={lvl}>{lvl}</option>
                    ))}
                  </select>
                </div>
                <div className={styles.formGroup}>
                  <label>Главная цель:</label>
                  <select
                    className={styles.formSelect}
                    value={profileFormData.goal}
                    onChange={(e) =>
                      setProfileFormData({ ...profileFormData, goal: e.target.value })
                    }
                  >
                    {GOAL_OPTIONS.map((goal) => (
                      <option key={goal} value={goal}>{goal}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.formRow3}>
                <div className={styles.formGroup}>
                  <label>Возраст (лет):</label>
                  <input
                    type="number"
                    min="12"
                    max="100"
                    className={styles.formInput}
                    value={profileFormData.age}
                    onChange={(e) =>
                      setProfileFormData({ ...profileFormData, age: e.target.value })
                    }
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Рост (см):</label>
                  <input
                    type="number"
                    min="100"
                    max="250"
                    className={styles.formInput}
                    value={profileFormData.height}
                    onChange={(e) =>
                      setProfileFormData({ ...profileFormData, height: e.target.value })
                    }
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Текущий вес (кг):</label>
                  <input
                    type="number"
                    step="0.1"
                    min="30"
                    max="250"
                    className={styles.formInput}
                    value={profileFormData.currentWeight}
                    onChange={(e) =>
                      setProfileFormData({ ...profileFormData, currentWeight: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className={styles.formRow2}>
                <div className={styles.formGroup}>
                  <label>Начальный вес (кг):</label>
                  <input
                    type="number"
                    step="0.1"
                    className={styles.formInput}
                    value={profileFormData.startWeight}
                    onChange={(e) =>
                      setProfileFormData({ ...profileFormData, startWeight: e.target.value })
                    }
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Целевой вес (кг):</label>
                  <input
                    type="number"
                    step="0.1"
                    className={styles.formInput}
                    value={profileFormData.targetWeight}
                    onChange={(e) =>
                      setProfileFormData({ ...profileFormData, targetWeight: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label>О себе / девиз:</label>
                <textarea
                  className={styles.formTextarea}
                  value={profileFormData.bio}
                  onChange={(e) =>
                    setProfileFormData({ ...profileFormData, bio: e.target.value })
                  }
                />
              </div>

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.cancelBtn}
                  onClick={() => setIsEditingProfile(false)}
                >
                  Отмена
                </button>
                <button type="submit" className={styles.submitBtn}>
                  Сохранить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 2: Внести новые замеры ─────────────────────── */}
      {isAddingMeasurement && (
        <div
          className={styles.modalBackdrop}
          onClick={() => setIsAddingMeasurement(false)}
        >
          <div
            className={styles.modalCard}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Фиксация замеров тела</h3>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setIsAddingMeasurement(false)}
              >
                ✕
              </button>
            </div>

            <p className={styles.modalSubheading}>
              Введите актуальные параметры в сантиметрах и текущий вес в килограммах.
            </p>

            <form onSubmit={handleSaveMeasurements} className={styles.modalForm}>
              <div className={styles.formRow2}>
                <div className={styles.formGroup}>
                  <label>Текущий вес (кг):</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    className={styles.formInput}
                    value={measureFormData.weight}
                    onChange={(e) =>
                      setMeasureFormData({ ...measureFormData, weight: e.target.value })
                    }
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Обхват груди (см):</label>
                  <input
                    type="number"
                    step="0.5"
                    className={styles.formInput}
                    value={measureFormData.chest}
                    onChange={(e) =>
                      setMeasureFormData({ ...measureFormData, chest: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className={styles.formRow2}>
                <div className={styles.formGroup}>
                  <label>Обхват бицепса (см):</label>
                  <input
                    type="number"
                    step="0.5"
                    className={styles.formInput}
                    value={measureFormData.biceps}
                    onChange={(e) =>
                      setMeasureFormData({ ...measureFormData, biceps: e.target.value })
                    }
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Обхват талии (см):</label>
                  <input
                    type="number"
                    step="0.5"
                    className={styles.formInput}
                    value={measureFormData.waist}
                    onChange={(e) =>
                      setMeasureFormData({ ...measureFormData, waist: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className={styles.formRow2}>
                <div className={styles.formGroup}>
                  <label>Обхват бёдер (см):</label>
                  <input
                    type="number"
                    step="0.5"
                    className={styles.formInput}
                    value={measureFormData.hips}
                    onChange={(e) =>
                      setMeasureFormData({ ...measureFormData, hips: e.target.value })
                    }
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Обхват плеч (см):</label>
                  <input
                    type="number"
                    step="0.5"
                    className={styles.formInput}
                    value={measureFormData.shoulders}
                    onChange={(e) =>
                      setMeasureFormData({ ...measureFormData, shoulders: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className={styles.formRow2}>
                <div className={styles.formGroup}>
                  <label>Обхват шеи (см):</label>
                  <input
                    type="number"
                    step="0.5"
                    className={styles.formInput}
                    value={measureFormData.neck}
                    onChange={(e) =>
                      setMeasureFormData({ ...measureFormData, neck: e.target.value })
                    }
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Обхват икр (см):</label>
                  <input
                    type="number"
                    step="0.5"
                    className={styles.formInput}
                    value={measureFormData.calves}
                    onChange={(e) =>
                      setMeasureFormData({ ...measureFormData, calves: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.cancelBtn}
                  onClick={() => setIsAddingMeasurement(false)}
                >
                  Отмена
                </button>
                <button type="submit" className={styles.submitBtn}>
                  Сохранить замеры
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 3: Добавить силовой рекорд ─────────────────── */}
      {isAddingRecord && (
        <div
          className={styles.modalBackdrop}
          onClick={() => setIsAddingRecord(false)}
        >
          <div
            className={styles.modalCard}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Новый силовой рекорд</h3>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setIsAddingRecord(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveRecord} className={styles.modalForm}>
              <div className={styles.formGroup}>
                <label>Упражнение:</label>
                <select
                  className={styles.formSelect}
                  value={recordFormData.exercise}
                  onChange={(e) => {
                    const found = COMMON_EXERCISES.find((ex) => ex.name === e.target.value)
                    setRecordFormData({
                      ...recordFormData,
                      exercise: e.target.value,
                      category: found ? found.category : 'Общее',
                    })
                  }}
                >
                  {COMMON_EXERCISES.map((ex) => (
                    <option key={ex.name} value={ex.name}>
                      {ex.name} ({ex.category})
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.formRow2}>
                <div className={styles.formGroup}>
                  <label>Вес (кг):</label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    min="1"
                    max="500"
                    className={styles.formInput}
                    value={recordFormData.weight}
                    onChange={(e) =>
                      setRecordFormData({ ...recordFormData, weight: e.target.value })
                    }
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>Повторений:</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="50"
                    className={styles.formInput}
                    value={recordFormData.reps}
                    onChange={(e) =>
                      setRecordFormData({ ...recordFormData, reps: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className={styles.calcLiveBox}>
                <span className={styles.calcLiveLabel}>
                  Расчётный 1RM (одноповторный максимум):
                </span>
                <span className={styles.calcLiveVal}>
                  ~{current1RMPreview} кг
                </span>
              </div>

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.cancelBtn}
                  onClick={() => setIsAddingRecord(false)}
                >
                  Отмена
                </button>
                <button type="submit" className={styles.submitBtn}>
                  Зафиксировать рекорд
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Toast Alert ─────────────────────────────────────── */}
      {toastMessage && (
        <div className={styles.toastNotice}>
          ✓ {toastMessage}
        </div>
      )}
    </div>
  )
}
