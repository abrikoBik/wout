import { apiRequest } from './client'

export const authApi = {
  register: (payload) =>
    apiRequest('/api/v1/auth/register', { method: 'POST', body: payload, auth: false }),
  login: (payload) =>
    apiRequest('/api/v1/auth/login', { method: 'POST', body: payload, auth: false }),
}

export const profileApi = {
  getProfile: () => apiRequest('/api/v1/profile'),
  updateProfile: (payload) =>
    apiRequest('/api/v1/profile', { method: 'PATCH', body: payload }),
  listMeasurements: () => apiRequest('/api/v1/profile/measurements'),
  addMeasurement: (payload) =>
    apiRequest('/api/v1/profile/measurements', { method: 'POST', body: payload }),
  listRecords: () => apiRequest('/api/v1/profile/records'),
  addRecord: (payload) =>
    apiRequest('/api/v1/profile/records', { method: 'POST', body: payload }),
  deleteRecord: (id) =>
    apiRequest(`/api/v1/profile/records/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  listActivity: (days = 28) =>
    apiRequest(`/api/v1/profile/activity?days=${days}`),
  toggleActivity: (date) =>
    apiRequest(`/api/v1/profile/activity/${encodeURIComponent(date)}/toggle`, { method: 'POST' }),
}

export const workoutApi = {
  listMuscles: () => apiRequest('/api/v1/muscles', { auth: false }),
  listExercises: (muscleGroup = '') => {
    const q = muscleGroup ? `?muscleGroup=${encodeURIComponent(muscleGroup)}` : ''
    return apiRequest(`/api/v1/exercises${q}`, { auth: false })
  },
  getExercise: (id) =>
    apiRequest(`/api/v1/exercises/${encodeURIComponent(id)}`, { auth: false }),
  listPlans: () => apiRequest('/api/v1/plans'),
  getPlan: (id) => apiRequest(`/api/v1/plans/${encodeURIComponent(id)}`),
  createPlan: (payload) =>
    apiRequest('/api/v1/plans', { method: 'POST', body: payload }),
  updatePlan: (id, payload) =>
    apiRequest(`/api/v1/plans/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  deletePlan: (id) =>
    apiRequest(`/api/v1/plans/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}

export const nutritionApi = {
  getGoals: () => apiRequest('/api/v1/nutrition/goals'),
  updateGoals: (payload) =>
    apiRequest('/api/v1/nutrition/goals', { method: 'PUT', body: payload }),
  listPresets: () => apiRequest('/api/v1/nutrition/presets'),
  listDays: (from, to) =>
    apiRequest(`/api/v1/nutrition/days?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`),
  getDay: (date) =>
    apiRequest(`/api/v1/nutrition/days/${encodeURIComponent(date)}`),
  toggleWorkoutDay: (date) =>
    apiRequest(`/api/v1/nutrition/days/${encodeURIComponent(date)}/toggle-workout`, { method: 'POST' }),
  addMealEntry: (date, payload) =>
    apiRequest(`/api/v1/nutrition/days/${encodeURIComponent(date)}/meals`, { method: 'POST', body: payload }),
  deleteMealEntry: (entryId) =>
    apiRequest(`/api/v1/nutrition/meals/${encodeURIComponent(entryId)}`, { method: 'DELETE' }),
}

export const recipeApi = {
  list: ({ category = '', difficulty = 0, q = '' } = {}) => {
    const params = new URLSearchParams()
    if (category && category !== 'Все') params.set('category', category)
    if (difficulty) params.set('difficulty', String(difficulty))
    if (q.trim()) params.set('q', q.trim())
    const qs = params.toString()
    return apiRequest(`/api/v1/recipes${qs ? `?${qs}` : ''}`, { auth: false })
  },
  get: (id) => apiRequest(`/api/v1/recipes/${encodeURIComponent(id)}`, { auth: false }),
  create: (payload) => apiRequest('/api/v1/recipes', { method: 'POST', body: payload }),
  updateImage: (id, image) =>
    apiRequest(`/api/v1/recipes/${encodeURIComponent(id)}/image`, {
      method: 'PATCH',
      body: { image },
    }),
  listComments: (id) =>
    apiRequest(`/api/v1/recipes/${encodeURIComponent(id)}/comments`, { auth: false }),
  addComment: (id, payload) =>
    apiRequest(`/api/v1/recipes/${encodeURIComponent(id)}/comments`, { method: 'POST', body: payload }),
  deleteComment: (recipeId, commentId) =>
    apiRequest(
      `/api/v1/recipes/${encodeURIComponent(recipeId)}/comments/${encodeURIComponent(commentId)}`,
      { method: 'DELETE' }
    ),
}
