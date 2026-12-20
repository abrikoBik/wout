export const profile = '/profile'
export const records = '/profile/records'
export const measurements = '/profile/measurements'
const activity = '/profile/activity?days=35'
const goals = '/nutrition/goals'
const days = '/nutrition/days'
const recipes = '/recipes'

export function resolvePath(path, aliases) {
  return path.split('/').map(part => Object.hasOwn(aliases, part) ? aliases[part] : part).join('/')
}

export function snapshot(cache, path) {
  if (path.startsWith(days + '?')) {
    const query = new URLSearchParams(path.split('?')[1])
    return Object.values(cache[days] || {}).filter(day =>
      day.date >= query.get('from') && day.date <= query.get('to'))
  }
  if (path.startsWith(days + '/')) return cache[days]?.[path.split('/')[3]]
  if (/^\/recipes\/[^/]+$/.test(path)) {
    return cache[recipes]?.find(recipe => recipe.id === path.split('/')[2]) || cache[path]
  }
  return cache[path]
}

export function remember(cache, path, value) {
  if (path.startsWith(days + '?')) {
    cache[days] ||= {}
    for (const day of snapshot(cache, path)) delete cache[days][day.date]
    for (const day of value) cache[days][day.date] = day
  } else {
    cache[path] = value
  }
}

export function applyChange(cache, path, op, user) {
  const { body, method, createdAt, key } = op
  const created = { ...body, id: 'local-' + key, createdAt, userId: user.id }
  const parts = path.split('/')
  if (method === 'DELETE') {
    const id = parts.pop()
    if (path.startsWith('/nutrition/meals/')) {
      for (const day of Object.values(cache[days] || {})) {
        for (const [meal, items] of Object.entries(day.meals)) {
          day.meals[meal] = (items || []).filter(item => item.id !== id)
        }
      }
    } else {
      const list = parts.join('/')
      cache[list] = (cache[list] || []).filter(item => item.id !== id)
    }
    return null
  }
  if (path === profile) {
    const updated = { ...cache[profile], ...body }
    if (body.clearAvatar) updated.avatarUrl = null
    return (cache[profile] = updated)
  }
  if (path === goals) return (cache[path] = body)
  if (path === measurements || path === records) {
    if (path === measurements) cache[profile].currentWeight = body.weight
    else created.estimated1rm = body.reps > 1 ? Math.round(body.weight * (1 + body.reps / 30)) : body.weight
    cache[path] ||= []
    cache[path].unshift(created)
    return created
  }
  if (path.startsWith('/profile/activity/') || path.startsWith(days + '/')) {
    const date = parts[3]
    cache[days] ||= {}
    const logs = cache[activity] ||= []
    const log = logs.find(item => item.date === date)
    const day = cache[days][date] ||= {
      date, isWorkout: Boolean(log?.workoutsCount), meals: { breakfast: [], lunch: [], dinner: [], other: [] },
    }
    if (parts[4] === 'meals') {
      day.meals[body.mealType] ||= []
      day.meals[body.mealType].push(created)
      return created
    }
    day.isWorkout = !day.isWorkout
    if (log) log.workoutsCount = Number(day.isWorkout)
    else logs.push({ date, workoutsCount: Number(day.isWorkout) })
    return day
  }
  if (path === recipes) {
    Object.assign(created, { authorId: user.id, author: user.name, rating: 0 })
    cache[recipes] ||= []
    cache[recipes].unshift(created)
    return created
  }
  if (parts[3] === 'image') {
    const recipe = snapshot(cache, recipes + '/' + parts[2])
    recipe.image = body.image
    return recipe
  }
  if (parts[3] === 'comments') {
    Object.assign(created, { recipeId: parts[2], authorName: user.name, username: user.username, avatarUrl: user.avatarUrl })
    cache[path] ||= []
    cache[path].unshift(created)
    return created
  }
  throw new Error('Неизвестный тип записи')
}

// A view may still hold a temporary ID after upload. Resolve it for future
// requests as well as for changes already queued against that object.
export function acknowledge(state, op, saved) {
  const temp = 'local-' + op.key
  const cache = state.cache
  if (saved?.id && op.method === 'POST') {
    state.aliases[temp] = saved.id
    const replace = list => {
      const item = list?.find(entry => entry.id === temp)
      if (item) item.id = saved.id
    }
    for (const [path, value] of Object.entries(cache)) {
      if (Array.isArray(value)) replace(value)
      if (path.includes('/' + temp + '/')) {
        cache[resolvePath(path, state.aliases)] = value
        delete cache[path]
      }
    }
    for (const day of Object.values(cache[days] || {})) {
      for (const items of Object.values(day.meals)) replace(items)
    }
  }
  state.queue = state.queue.filter(item => item.key !== op.key)
  state.revision++
}

