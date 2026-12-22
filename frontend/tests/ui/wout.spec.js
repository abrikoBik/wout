import { test, expect } from 'playwright/test'

const button = (page, name) => page.getByRole('button', { name, exact: true })

test.beforeEach(async ({ page }) => {
  await page.route('**/api/v1/**', route => {
    const req = route.request()
    const path = new URL(req.url()).pathname
    if (path === '/api/v1/profile') {
      return route.fulfill({ json: { id: 'ui', name: 'Иван', username: 'ivan' } })
    }
    if (path.startsWith('/api/v1/plans') && req.method() !== 'GET') {
      return route.fulfill({ json: { ...req.postDataJSON(), id: 'demo' } })
    }
    return route.fulfill({ json: [] })
  })
})

test('U1 Гостю открывается форма входа вместо редактора', async ({ page }) => {
  await page.goto('/create-plan')
  await expect(page).toHaveURL(/\/auth$/)
  await expect(button(page, 'Войти')).toBeVisible()
  await expect(button(page, 'СОХРАНИТЬ')).toHaveCount(0)
})

test('U2 Пароль можно показать и снова скрыть', async ({ page }) => {
  await page.goto('/login')
  const field = page.getByPlaceholder('Введите пароль')
  await field.fill('demo123')
  await expect(field).toHaveAttribute('type', 'password')
  await button(page, 'Показать').click()
  await expect(field).toHaveAttribute('type', 'text')
  await button(page, 'Скрыть').click()
  await expect(field).toHaveAttribute('type', 'password')
  await expect(field).toHaveValue('demo123')
})

test('U3 Разные пароли останавливают регистрацию', async ({ page }) => {
  const sent = []
  page.on('request', req => {
    if (req.url().endsWith('/auth/register')) sent.push(req.url())
  })
  await page.goto('/login')
  await button(page, 'Регистрация').click()
  await page.getByPlaceholder('Иван Смирнов').fill('Иван Смирнов')
  await page.getByPlaceholder('ivan_fit').fill('ivan_fit')
  await page.getByPlaceholder('ivan@example.com').fill('ivan@example.org')
  await page.getByPlaceholder('Минимум 6 символов').fill('demo123')
  await page.getByPlaceholder('Повторите пароль').fill('demo321')
  await button(page, 'Создать аккаунт').click()
  await expect(page.getByText('Пароли не совпадают.')).toBeVisible()
  expect(sent).toHaveLength(0)
  await test.info().attach('Ошибка регистрации', {
    body: await page.screenshot({ fullPage: true }), contentType: 'image/png',
  })
  await button(page, 'Вход').click()
  await expect(page.getByText('Пароли не совпадают.')).toHaveCount(0)
})

test.describe('Редактор плана', () => {
  const days = page => page.getByRole('button', { name: /^День \d+$/ })
  const add = page => page.getByTitle('Добавить тренировочный день')

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('wout_auth_token_v1', 'demo'))
    await page.goto('/create-plan')
    await expect(days(page)).toHaveText(['День 1'])
  })

  test('U4 Нельзя добавить восьмой день', async ({ page }) => {
    for (let i = 1; i < 7; i++) await add(page).click()
    await expect(days(page)).toHaveCount(7)
    await expect(add(page)).toHaveCount(0)
    await expect(page.getByText('Макс. (7 дней)')).toBeVisible()
    const fits = await days(page).evaluateAll(tabs => tabs.every(tab => {
      const box = tab.getBoundingClientRect()
      return box.left >= 0 && box.right <= window.innerWidth
    }))
    expect(fits, 'Все семь вкладок должны помещаться по ширине').toBe(true)
  })

  test('U5 После удаления дни перенумеровываются', async ({ page }) => {
    await add(page).click()
    await add(page).click()
    await expect(days(page)).toHaveCount(3)
    await page.getByTitle('Удалить День 2').click()
    await expect(days(page)).toHaveText(['День 1', 'День 2'])
  })

  test('U6 После сброса остаётся один день без кнопки удаления', async ({ page }) => {
    await add(page).click()
    await expect(days(page)).toHaveCount(2)
    await button(page, 'СБРОСИТЬ').click()
    await expect(days(page)).toHaveText(['День 1'])
    await expect(page.getByTitle(/^Удалить День/)).toHaveCount(0)
    await expect(add(page)).toBeVisible()
  })
})
