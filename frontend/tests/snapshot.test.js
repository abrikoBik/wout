import test from 'node:test'
import assert from 'node:assert/strict'
import { applyChange, acknowledge, remember, resolvePath, snapshot } from '../src/api/snapshot.js'

const user = { id: 'alice', name: 'Алиса' }
const day = '/nutrition/days/2026-12-19'
const range = '/nutrition/days?from=2026-12-01&to=2026-12-31'
const state = () => ({ cache: { '/profile': { ...user } }, queue: [], aliases: {}, revision: 0 })

test('deleting a meal before upload keeps it deleted after the create response', () => {
  const data = state()
  const op = { key: 'a', method: 'POST', body: { mealType: 'lunch', name: 'Суп' } }
  const meal = applyChange(data.cache, day + '/meals', op, user)
  const path = '/nutrition/meals/' + meal.id
  const deletion = { key: 'b', method: 'DELETE', path }
  data.queue.push(op, deletion)
  applyChange(data.cache, path, deletion, user)
  acknowledge(data, op, { id: 'server-id' })
  assert.equal(resolvePath(path, data.aliases), '/nutrition/meals/server-id')
  assert.deepEqual(data.queue, [deletion])
  assert.deepEqual(snapshot(data.cache, range)[0].meals.lunch, [])
})

test('calendar and nutrition share a workout flag across month views', () => {
  const { cache } = state()
  remember(cache, range, [])
  applyChange(cache, '/profile/activity/2026-12-19/toggle', {}, user)
  assert.equal(snapshot(cache, day).isWorkout, true)
  applyChange(cache, day + '/toggle-workout', {}, user)
  assert.equal(snapshot(cache, '/profile/activity?days=35')[0].workoutsCount, 0)
  assert.deepEqual(snapshot(cache, range.replaceAll('-12-', '-11-')), [])
})

test('recipe and dependent comments receive their server IDs', () => {
  const data = state()
  const recipe = { key: 'r', method: 'POST', body: { title: 'Суп' } }
  const comment = { key: 'c', method: 'POST', body: { text: 'Тест' } }
  applyChange(data.cache, '/recipes', recipe, user)
  applyChange(data.cache, '/recipes/local-r/comments', comment, user)
  acknowledge(data, recipe, { id: 'soup' })
  acknowledge(data, comment, { id: 'comment' })
  assert.equal(snapshot(data.cache, '/recipes/soup').title, 'Суп')
  assert.equal(snapshot(data.cache, '/recipes/soup/comments')[0].id, 'comment')
})

test('measurement keeps its original date and updates profile weight', () => {
  const { cache } = state()
  const body = { weight: 84, measuredAt: '2026-12-19T13:00:00Z' }
  applyChange(cache, '/profile/measurements', { key: 'm', body }, user)
  assert.equal(cache['/profile'].currentWeight, 84)
  assert.equal(cache['/profile/measurements'][0].measuredAt, body.measuredAt)
})
