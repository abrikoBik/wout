/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { DEFAULT_PROFILE_TEMPLATE, createInitialProfile } from '../data/profilesData'

const STORAGE_ACCOUNT_KEY = 'wout_single_account_v1'
const STORAGE_SESSION_KEY = 'wout_auth_logged_in_v1'

const AuthContext = createContext(null)

function loadStoredAccount() {
  try {
    const saved = localStorage.getItem(STORAGE_ACCOUNT_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      if (parsed && parsed.profile && parsed.email) {
        return parsed
      }
    }
  } catch (e) {
    console.error('Failed to load account:', e)
  }
  return null
}

function loadSessionFlag() {
  try {
    return localStorage.getItem(STORAGE_SESSION_KEY) === 'true'
  } catch {
    return false
  }
}

export function AuthProvider({ children }) {
  // Single user account in the app (null until registered or demo-signed-in)
  const [account, setAccount] = useState(() => loadStoredAccount())
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    const stored = loadStoredAccount()
    return Boolean(stored) && loadSessionFlag()
  })

  useEffect(() => {
    try {
      if (account) {
        localStorage.setItem(STORAGE_ACCOUNT_KEY, JSON.stringify(account))
      }
    } catch (e) {
      console.error('Failed to persist account:', e)
    }
  }, [account])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SESSION_KEY, String(isAuthenticated))
    } catch (e) {
      console.error('Failed to persist session:', e)
    }
  }, [isAuthenticated])

  const register = useCallback(({ name, username, email, password, avatarUrl, goal, height, currentWeight }) => {
    const normalizedEmail = (email || '').trim().toLowerCase()
    const cleanUsername = (username || '').trim()

    if (!name?.trim()) {
      return { ok: false, error: 'Введите имя и фамилию.' }
    }
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      return { ok: false, error: 'Введите корректный email.' }
    }
    if (!password || password.length < 4) {
      return { ok: false, error: 'Пароль должен содержать не менее 4 символов.' }
    }

    const profile = createInitialProfile({
      name,
      username: cleanUsername || normalizedEmail.split('@')[0],
      email: normalizedEmail,
      avatarUrl: avatarUrl || null,
      goal,
      height,
      currentWeight,
    })

    const newAccount = {
      email: normalizedEmail,
      username: profile.username,
      password,
      profile,
    }

    setAccount(newAccount)
    setIsAuthenticated(true)
    return { ok: true }
  }, [])

  const login = useCallback(
    ({ identifier, password }) => {
      const idTrimmed = (identifier || '').trim().toLowerCase()
      if (!idTrimmed || !password) {
        return { ok: false, error: 'Заполните email/никнейм и пароль.' }
      }

      // Check existing single account
      if (account) {
        const matchesIdentifier =
          account.email.toLowerCase() === idTrimmed ||
          account.username.toLowerCase() === idTrimmed

        if (matchesIdentifier && account.password === password) {
          setIsAuthenticated(true)
          return { ok: true }
        }
        return { ok: false, error: 'Неверный логин или пароль.' }
      }

      // Fallback demo credentials if no account was registered yet
      if (
        (idTrimmed === 'alex@wout.app' || idTrimmed === 'alex_wolf') &&
        password === 'demo1234'
      ) {
        const demoAccount = {
          email: DEFAULT_PROFILE_TEMPLATE.email,
          username: DEFAULT_PROFILE_TEMPLATE.username,
          password: 'demo1234',
          profile: DEFAULT_PROFILE_TEMPLATE,
        }
        setAccount(demoAccount)
        setIsAuthenticated(true)
        return { ok: true }
      }

      return {
        ok: false,
        error: 'Аккаунт ещё не создан. Зарегистрируйтесь или используйте демо-вход.',
      }
    },
    [account]
  )

  const loginAsDemo = useCallback(() => {
    if (account) {
      setIsAuthenticated(true)
      return { ok: true }
    }
    const demoAccount = {
      email: DEFAULT_PROFILE_TEMPLATE.email,
      username: DEFAULT_PROFILE_TEMPLATE.username,
      password: 'demo1234',
      profile: DEFAULT_PROFILE_TEMPLATE,
    }
    setAccount(demoAccount)
    setIsAuthenticated(true)
    return { ok: true }
  }, [account])

  const logout = useCallback(() => {
    setIsAuthenticated(false)
  }, [])

  const updateProfile = useCallback((updater) => {
    setAccount((prev) => {
      if (!prev) return prev
      const nextProfile =
        typeof updater === 'function' ? updater(prev.profile) : { ...prev.profile, ...updater }
      return {
        ...prev,
        username: nextProfile.username || prev.username,
        email: nextProfile.email || prev.email,
        profile: nextProfile,
      }
    })
  }, [])

  const resetAccount = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_ACCOUNT_KEY)
      localStorage.removeItem(STORAGE_SESSION_KEY)
    } catch (e) {
      console.error('Failed to clear account:', e)
    }
    setAccount(null)
    setIsAuthenticated(false)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        hasAccount: Boolean(account),
        accountEmail: account?.email || null,
        profile: account?.profile || null,
        register,
        login,
        loginAsDemo,
        logout,
        updateProfile,
        resetAccount,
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
