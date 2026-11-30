import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import UserAvatar from '../components/ui/UserAvatar'
import { processAvatarFile } from '../utils/avatar'
import { GOAL_OPTIONS } from '../data/profilesData'
import styles from './Auth.module.css'

function Auth({ initialMode = 'login' }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated, hasAccount, profile, login, register, loginAsDemo } = useAuth()
  const regFileInputRef = useRef(null)

  const [mode, setMode] = useState(
    location.pathname === '/register' ? 'register' : initialMode
  )
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Login form state
  const [identifier, setIdentifier] = useState('')
  const [loginPassword, setLoginPassword] = useState('')

  // Register form state
  const [regName, setRegName] = useState('')
  const [regUsername, setRegUsername] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [regConfirmPassword, setRegConfirmPassword] = useState('')
  const [regAvatarUrl, setRegAvatarUrl] = useState(null)
  const [regGoal, setRegGoal] = useState(GOAL_OPTIONS[0])
  const [regHeight, setRegHeight] = useState('178')
  const [regWeight, setRegWeight] = useState('75')

  const redirectTo = location.state?.from || '/profile'

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTo, { replace: true })
    }
  }, [isAuthenticated, navigate, redirectTo])

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setError('')
  }

  const handleLoginSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const res = await login({ identifier, password: loginPassword })
    if (!res.ok) {
      setError(res.error)
      return
    }
    navigate(redirectTo, { replace: true })
  }

  const handleRegisterSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (regPassword !== regConfirmPassword) {
      setError('Пароли не совпадают.')
      return
    }

    const res = await register({
      name: regName,
      username: regUsername,
      email: regEmail,
      password: regPassword,
      avatarUrl: regAvatarUrl,
      goal: regGoal,
      height: regHeight,
      currentWeight: regWeight,
    })

    if (!res.ok) {
      setError(res.error)
      return
    }
    navigate('/profile', { replace: true })
  }

  const handleRegAvatarChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const dataUrl = await processAvatarFile(file)
      setRegAvatarUrl(dataUrl)
      setError('')
    } catch (err) {
      setError(err.message || 'Не удалось загрузить фото.')
    }
  }

  const handleDemoLogin = async () => {
    setError('')
    const res = await loginAsDemo()
    if (res && !res.ok) {
      setError(res.error)
      return
    }
    navigate(redirectTo, { replace: true })
  }

  return (
    <div className={styles.page}>
      <div className={styles.authWrapper}>
        <div className={styles.brandBlock}>
          <span className={styles.brandBadge}>WOUT ACCOUNT</span>
          <h1 className={styles.pageTitle}>
            {mode === 'login' ? 'ВХОД В АККАУНТ' : 'РЕГИСТРАЦИЯ'}
          </h1>
          <p className={styles.pageSubtitle}>
            Единый личный профиль атлета: тренировки, антропометрия, рекорды 1RM и дневник питания.
          </p>
        </div>

        <div className={styles.authCard}>
          {/* Tabs */}
          <div className={styles.tabsRow}>
            <button
              type="button"
              className={`${styles.tabBtn} ${mode === 'login' ? styles.tabBtnActive : ''}`}
              onClick={() => switchMode('login')}
            >
              Вход
            </button>
            <button
              type="button"
              className={`${styles.tabBtn} ${mode === 'register' ? styles.tabBtnActive : ''}`}
              onClick={() => switchMode('register')}
            >
              Регистрация
            </button>
          </div>

          {error && <div className={styles.errorBanner}>! {error}</div>}

          {/* ── LOGIN FORM ──────────────────────────────────── */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className={styles.form}>
              <div className={styles.formGroup}>
                <label className={styles.label}>Email или никнейм</label>
                <input
                  type="text"
                  required
                  placeholder={hasAccount && profile ? profile.email : 'alex@wout.app'}
                  className={styles.input}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Пароль</label>
                <div className={styles.passwordWrap}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Введите пароль"
                    className={styles.input}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className={styles.togglePwdBtn}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? 'Скрыть' : 'Показать'}
                  </button>
                </div>
              </div>

              <button type="submit" className={styles.primaryBtn}>
                Войти
              </button>

              <div className={styles.dividerRow}>
                <span className={styles.dividerLine} />
                <span className={styles.dividerText}>или</span>
                <span className={styles.dividerLine} />
              </div>

              <button
                type="button"
                className={styles.demoBtn}
                onClick={handleDemoLogin}
              >
                {hasAccount && profile
                  ? `Быстрый вход (@${profile.username})`
                  : 'Войти как демо-атлет (alex_wolf)'}
              </button>

              {!hasAccount && (
                <p className={styles.hintText}>
                  Демо-доступ: <code>alex@wout.app</code> / <code>demo1234</code>
                </p>
              )}
            </form>
          )}

          {/* ── REGISTER FORM ───────────────────────────────── */}
          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className={styles.form}>
              {hasAccount && profile && (
                <div className={styles.noticeBanner}>
                  В приложении поддерживается только 1 профиль. Новая регистрация заменит текущий локальный аккаунт <strong>@{profile.username}</strong>.
                </div>
              )}

              <div className={styles.avatarUploadRow}>
                <UserAvatar
                  src={regAvatarUrl}
                  name={regName || 'WOUT'}
                  username={regUsername}
                  size={56}
                />
                <div className={styles.avatarUploadControls}>
                  <span className={styles.label}>Фото профиля (необязательно)</span>
                  <div className={styles.avatarUploadBtns}>
                    <input
                      ref={regFileInputRef}
                      type="file"
                      accept="image/*"
                      className={styles.hiddenFileInput}
                      onChange={handleRegAvatarChange}
                    />
                    <button
                      type="button"
                      className={styles.uploadPhotoBtn}
                      onClick={() => regFileInputRef.current?.click()}
                    >
                      {regAvatarUrl ? 'Сменить фото' : 'Загрузить фото'}
                    </button>
                    {regAvatarUrl && (
                      <button
                        type="button"
                        className={styles.removePhotoBtn}
                        onClick={() => setRegAvatarUrl(null)}
                      >
                        Сбросить фото
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className={styles.row2}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Имя и фамилия *</label>
                  <input
                    type="text"
                    required
                    placeholder="Иван Смирнов"
                    className={styles.input}
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Никнейм</label>
                  <input
                    type="text"
                    placeholder="ivan_fit"
                    className={styles.input}
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Email *</label>
                <input
                  type="email"
                  required
                  placeholder="ivan@example.com"
                  className={styles.input}
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                />
              </div>

              <div className={styles.row2}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Пароль *</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={4}
                    placeholder="Минимум 4 символа"
                    className={styles.input}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Повтор пароля *</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={4}
                    placeholder="Повторите пароль"
                    className={styles.input}
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.row3}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Цель</label>
                  <select
                    className={styles.input}
                    value={regGoal}
                    onChange={(e) => setRegGoal(e.target.value)}
                  >
                    {GOAL_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Рост (см)</label>
                  <input
                    type="number"
                    min="100"
                    max="250"
                    className={styles.input}
                    value={regHeight}
                    onChange={(e) => setRegHeight(e.target.value)}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Вес (кг)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="30"
                    max="250"
                    className={styles.input}
                    value={regWeight}
                    onChange={(e) => setRegWeight(e.target.value)}
                  />
                </div>
              </div>

              <button type="submit" className={styles.primaryBtn}>
                Создать аккаунт
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

export default Auth
