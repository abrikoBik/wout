import { localRequest } from './offline'
import { readLocal, writeLocal } from './storage'
import { apiRequest } from './client'

export const authApi = {
  register: (payload) =>
    apiRequest('/api/v1/auth/register', { method: 'POST', body: payload, auth: false }),
  login: (payload) =>
    apiRequest('/api/v1/auth/login', { method: 'POST', body: payload, auth: false }),
}

export const profileApi = {
  getProfile: () => localRequest('/api/v1/profile'),
  updateProfile: (payload) =>
    localRequest('/api/v1/profile', { method: 'PATCH', body: payload }),
  listMeasurements: () => localRequest('/api/v1/profile/measurements'),
  addMeasurement: (payload) =>
    localRequest('/api/v1/profile/measurements', { method: 'POST', body: payload }),
  listRecords: () => localRequest('/api/v1/profile/records'),
  addRecord: (payload) =>
    localRequest('/api/v1/profile/records', { method: 'POST', body: payload }),
  deleteRecord: (id) =>
    localRequest(`/api/v1/profile/records/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  listActivity: (days = 28) =>
    localRequest(`/api/v1/profile/activity?days=${days}`),
  toggleActivity: (date) =>
    localRequest(`/api/v1/profile/activity/${encodeURIComponent(date)}/toggle`, { method: 'POST' }),
}

export const workoutApi = {
  listMuscles: () => apiRequest('/api/v1/muscles', { auth: false }),
  async listExercises(muscleGroup = '') {
    const key = 'wout_exercises'
    let items
    try {
      items = readLocal(key)
      if (!items || navigator.onLine) items = await apiRequest('/api/v1/exercises', { auth: false })
      if (Array.isArray(items)) writeLocal(key, items)
    } catch (error) {
      items = readLocal(key)
      if (!items) throw error
    }
    return muscleGroup ? items.filter(item => item.muscleGroup === muscleGroup) : items
  },
  async getExercise(id) {
    const cached = readLocal('wout_exercises')?.find(item => item.id === id)
    return cached || apiRequest(`/api/v1/exercises/${encodeURIComponent(id)}`, { auth: false })
  },
  listPlans: () => apiRequest('/api/v1/plans'),
  getPlan: (id) => apiRequest(`/api/v1/plans/${encodeURIComponent(id)}`),
  createPlan: (payload, key) =>
    apiRequest('/api/v1/plans', { method: 'POST', body: payload, headers: { 'Idempotency-Key': key } }),
  updatePlan: (id, payload) =>
    apiRequest(`/api/v1/plans/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  deletePlan: (id) =>
    apiRequest(`/api/v1/plans/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}

export const nutritionApi = {
  getGoals: () => localRequest('/api/v1/nutrition/goals'),
  updateGoals: (payload) =>
    localRequest('/api/v1/nutrition/goals', { method: 'PUT', body: payload }),
  listPresets: () => localRequest('/api/v1/nutrition/presets'),
  listDays: (from, to) =>
    localRequest(`/api/v1/nutrition/days?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`),
  getDay: (date) =>
    localRequest(`/api/v1/nutrition/days/${encodeURIComponent(date)}`),
  toggleWorkoutDay: (date) =>
    localRequest(`/api/v1/nutrition/days/${encodeURIComponent(date)}/toggle-workout`, { method: 'POST' }),
  addMealEntry: (date, payload) =>
    localRequest(`/api/v1/nutrition/days/${encodeURIComponent(date)}/meals`, { method: 'POST', body: payload }),
  deleteMealEntry: (entryId) =>
    localRequest(`/api/v1/nutrition/meals/${encodeURIComponent(entryId)}`, { method: 'DELETE' }),
}

export const recipeApi = {
  list: ({ category = '', difficulty = 0, q = '' } = {}) => {
    const params = new URLSearchParams()
    if (category && category !== 'Все') params.set('category', category)
    if (difficulty) params.set('difficulty', String(difficulty))
    if (q.trim()) params.set('q', q.trim())
    const qs = params.toString()
    return localRequest(`/api/v1/recipes${qs ? `?${qs}` : ''}`, { auth: false })
  },
  get: (id) => localRequest(`/api/v1/recipes/${encodeURIComponent(id)}`, { auth: false }),
  create: (payload) => localRequest('/api/v1/recipes', { method: 'POST', body: payload }),
  updateImage: (id, image) =>
    localRequest(`/api/v1/recipes/${encodeURIComponent(id)}/image`, {
      method: 'PATCH',
      body: { image },
    }),
  listComments: (id) =>
    localRequest(`/api/v1/recipes/${encodeURIComponent(id)}/comments`, { auth: false }),
  addComment: (id, payload) =>
    localRequest(`/api/v1/recipes/${encodeURIComponent(id)}/comments`, { method: 'POST', body: payload }),
  deleteComment: (recipeId, commentId) =>
    localRequest(
      `/api/v1/recipes/${encodeURIComponent(recipeId)}/comments/${encodeURIComponent(commentId)}`,
      { method: 'DELETE' }
    ),
}
