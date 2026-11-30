import { useState, useMemo, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { recipeApi } from '../api/woutApi'
import { processRecipeImageFile } from '../utils/avatar'
import {
  RECIPE_CATEGORIES,
  DIFFICULTY_LEVELS,
} from '../data/recipes'
import styles from './Recipes.module.css'

function Recipes() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const imageInputRef = useRef(null)
  const [allRecipes, setAllRecipes] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('Все')
  const [selectedDifficulty, setSelectedDifficulty] = useState(0) // 0 = all
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [createError, setCreateError] = useState('')
  const [brokenImages, setBrokenImages] = useState({})

  // Form state for adding a custom recipe
  const [formTitle, setFormTitle] = useState('')
  const [formCategory, setFormCategory] = useState('Основные')
  const [formDifficulty, setFormDifficulty] = useState(1)
  const [formPrepTime, setFormPrepTime] = useState('25 мин')
  const [formCalories, setFormCalories] = useState('')
  const [formProteins, setFormProteins] = useState('')
  const [formFats, setFormFats] = useState('')
  const [formCarbs, setFormCarbs] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formIngredients, setFormIngredients] = useState('')
  const [formSteps, setFormSteps] = useState('')
  const [formImage, setFormImage] = useState(null)

  useEffect(() => {
    let cancelled = false
    recipeApi
      .list()
      .then((list) => {
        if (!cancelled) {
          setAllRecipes(Array.isArray(list) ? list : [])
          setLoadError('')
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err.message || 'Не удалось загрузить рецепты')
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return allRecipes.filter((recipe) => {
      if (selectedCategory !== 'Все' && recipe.category !== selectedCategory) {
        return false
      }
      if (selectedDifficulty !== 0 && recipe.difficulty !== selectedDifficulty) {
        return false
      }
      if (q) {
        const inTitle = recipe.title.toLowerCase().includes(q)
        const inDesc = (recipe.description || '').toLowerCase().includes(q)
        const inIngr = (recipe.ingredients || []).some((i) => i.toLowerCase().includes(q))
        return inTitle || inDesc || inIngr
      }
      return true
    })
  }, [allRecipes, searchQuery, selectedCategory, selectedDifficulty])

  const handleCreateRecipe = async (e) => {
    e.preventDefault()
    if (!formTitle.trim()) return
    setCreateError('')

    if (!isAuthenticated) {
      navigate('/auth', { state: { from: '/recipes' } })
      return
    }

    const p = Number(formProteins) || 0
    const f = Number(formFats) || 0
    const c = Number(formCarbs) || 0
    const cal = Number(formCalories) || Math.round(p * 4 + f * 9 + c * 4)

    const ingredientsList = formIngredients
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)

    const stepsList = formSteps
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)

    try {
      const created = await recipeApi.create({
        title: formTitle.trim(),
        category: formCategory,
        difficulty: Number(formDifficulty) || 1,
        prepTime: formPrepTime.trim() || '20 мин',
        servings: 2,
        image: formImage || null,
        kbzhu: {
          calories: cal,
          proteins: Number(p.toFixed(1)),
          fats: Number(f.toFixed(1)),
          carbs: Number(c.toFixed(1)),
        },
        description:
          formDescription.trim() ||
          'Авторский фитнес-рецепт, добавленный в вашу личную книгу WOUT.',
        ingredients:
          ingredientsList.length > 0
            ? ingredientsList
            : ['Основные ингредиенты по вкусу'],
        steps:
          stepsList.length > 0
            ? stepsList
            : ['Подготовьте продукты и приготовьте блюдо по своему вкусу.'],
      })

      setAllRecipes((prev) => [created, ...prev])
      setIsAddModalOpen(false)
      setFormTitle('')
      setFormCalories('')
      setFormProteins('')
      setFormFats('')
      setFormCarbs('')
      setFormDescription('')
      setFormIngredients('')
      setFormSteps('')
      setFormImage(null)
      navigate(`/recipes/${created.id}`)
    } catch (err) {
      setCreateError(err.message || 'Не удалось сохранить рецепт')
    }
  }

  const handleRecipeImageChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const dataUrl = await processRecipeImageFile(file)
      setFormImage(dataUrl)
      setCreateError('')
    } catch (err) {
      setCreateError(err.message || 'Не удалось обработать фото.')
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        {/* ── Filter & Search Controls ─────────────────────── */}
        <div className={styles.controlsBar}>
          <div className={styles.categoriesRow}>
            {RECIPE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`${styles.filterPill} ${selectedCategory === cat ? styles.filterPillActive : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className={styles.rightControls}>
            <div className={styles.difficultyGroup}>
              <button
                type="button"
                className={`${styles.diffBtn} ${selectedDifficulty === 0 ? styles.diffBtnActive : ''}`}
                onClick={() => setSelectedDifficulty(0)}
              >
                Все
              </button>
              {[1, 2, 3].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={`${styles.diffBtn} ${selectedDifficulty === lvl ? styles.diffBtnActive : ''}`}
                  onClick={() =>
                    setSelectedDifficulty((prev) => (prev === lvl ? 0 : lvl))
                  }
                >
                  {DIFFICULTY_LEVELS[lvl].label}
                </button>
              ))}
            </div>

            <input
              type="text"
              className={styles.searchInput}
              placeholder="Поиск рецепта..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />

            <button
              type="button"
              className={styles.addRecipeBtn}
              onClick={() => {
                if (!isAuthenticated) {
                  navigate('/auth', { state: { from: '/recipes' } })
                  return
                }
                setCreateError('')
                setIsAddModalOpen(true)
              }}
            >
              + Рецепт
            </button>
          </div>
        </div>

        {/* ── 3-Column Recipe Grid ─────────────────────────── */}
        {isLoading ? (
          <div className={styles.emptyState}>
            <p className={styles.emptyText}>Загрузка рецептов...</p>
          </div>
        ) : loadError ? (
          <div className={styles.emptyState}>
            <p className={styles.emptyText}>{loadError}</p>
          </div>
        ) : filteredRecipes.length === 0 ? (
          <div className={styles.emptyState}>
            <p className={styles.emptyText}>
              По вашему запросу рецепты не найдены.
            </p>
            <button
              type="button"
              className={styles.resetFiltersBtn}
              onClick={() => {
                setSearchQuery('')
                setSelectedCategory('Все')
                setSelectedDifficulty(0)
              }}
            >
              Сбросить фильтры
            </button>
          </div>
        ) : (
          <div className={styles.grid}>
            {filteredRecipes.map((recipe) => (
              <article
                key={recipe.id}
                className={styles.card}
                onClick={() => navigate(`/recipes/${recipe.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    navigate(`/recipes/${recipe.id}`)
                  }
                }}
              >
                <div className={styles.imageWrap}>
                  {recipe.image &&
                  recipe.image !== '/recipes/placeholder.svg' &&
                  !brokenImages[recipe.id] ? (
                    <img
                      src={recipe.image}
                      alt={recipe.title}
                      className={styles.cardImage}
                      loading="lazy"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [recipe.id]: true }))
                      }
                    />
                  ) : (
                    <div className={styles.noImagePlaceholder}>
                      <span>НЕТ ФОТО</span>
                    </div>
                  )}
                  <div className={styles.cardRatingBadge} title="Рейтинг рецепта">
                    <span>{Number(recipe.rating || 0).toFixed(2)}</span>
                    <svg
                      className={styles.cardRatingStar}
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path d="M12 2.2l2.92 6.26 6.88.85-5.08 4.77 1.32 6.82L12 17.52 5.96 20.9l1.32-6.82L2.2 9.31l6.88-.85L12 2.2z" />
                    </svg>
                  </div>
                </div>

                {/* КБЖУ Bar */}
                <div className={styles.kbzhuBar}>
                  <span className={styles.kbzhuLabel}>КБЖУ</span>
                  <span className={styles.kbzhuCalories}>
                    {recipe.kbzhu.calories} ккал
                  </span>
                  <span className={styles.kbzhuProteins}>
                    {recipe.kbzhu.proteins} г
                  </span>
                  <span className={styles.kbzhuFats}>
                    {recipe.kbzhu.fats} г
                  </span>
                  <span className={styles.kbzhuCarbs}>
                    {recipe.kbzhu.carbs} г
                  </span>
                </div>

                {/* Light Mint Title Strip */}
                <div className={styles.titleBar}>
                  <h2 className={styles.cardTitle}>{recipe.title}</h2>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* ── Add Custom Recipe Modal ──────────────────────── */}
      {isAddModalOpen && (
        <div
          className={styles.modalBackdrop}
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            className={styles.modalCard}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Новый рецепт</h3>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setIsAddModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateRecipe} className={styles.recipeForm}>
              {createError && (
                <p style={{ color: '#ff6b6b', margin: '0 0 8px' }}>! {createError}</p>
              )}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Название блюда *</label>
                <input
                  type="text"
                  required
                  placeholder="Например: Творожная запеканка с ягодами"
                  className={styles.formInput}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Фотография блюда (необязательно)</label>
                <div className={styles.imageUploadRow}>
                  {formImage ? (
                    <img
                      src={formImage}
                      alt="Превью рецепта"
                      className={styles.imagePreview}
                    />
                  ) : (
                    <div className={styles.imagePreviewText}>НЕТ ФОТО</div>
                  )}
                  <div className={styles.imageUploadControls}>
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/*"
                      className={styles.hiddenFileInput}
                      onChange={handleRecipeImageChange}
                    />
                    <button
                      type="button"
                      className={styles.uploadPhotoBtn}
                      onClick={() => imageInputRef.current?.click()}
                    >
                      {formImage ? 'Сменить фото' : 'Загрузить фото'}
                    </button>
                    {formImage && (
                      <button
                        type="button"
                        className={styles.removePhotoBtn}
                        onClick={() => setFormImage(null)}
                      >
                        Удалить фото
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className={styles.formRow3Grid}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Категория</label>
                  <select
                    className={styles.formInput}
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                  >
                    {RECIPE_CATEGORIES.filter((c) => c !== 'Все').map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Сложность</label>
                  <select
                    className={styles.formInput}
                    value={formDifficulty}
                    onChange={(e) => setFormDifficulty(Number(e.target.value))}
                  >
                    <option value={1}>ЛЕГКО</option>
                    <option value={2}>СРЕДНЕ</option>
                    <option value={3}>СЛОЖНО</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Время</label>
                  <input
                    type="text"
                    placeholder="25 мин"
                    className={styles.formInput}
                    value={formPrepTime}
                    onChange={(e) => setFormPrepTime(e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.formRow4Grid}>
                <div className={styles.formGroup}>
                  <label className={styles.labelCalories}>Ккал</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="450"
                    className={styles.formInput}
                    value={formCalories}
                    onChange={(e) => setFormCalories(e.target.value)}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.labelProteins}>Белки (г)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="30"
                    className={styles.formInput}
                    value={formProteins}
                    onChange={(e) => setFormProteins(e.target.value)}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.labelFats}>Жиры (г)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="12"
                    className={styles.formInput}
                    value={formFats}
                    onChange={(e) => setFormFats(e.target.value)}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.labelCarbs}>Углеводы (г)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="45"
                    className={styles.formInput}
                    value={formCarbs}
                    onChange={(e) => setFormCarbs(e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Описание</label>
                <textarea
                  rows={2}
                  placeholder="Краткое описание блюда..."
                  className={styles.formTextarea}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                />
              </div>

              <div className={styles.formRow2Grid}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    Ингредиенты (по одному на строке)
                  </label>
                  <textarea
                    rows={4}
                    placeholder={'200 г творога\n2 яйца\n50 г овсянки'}
                    className={styles.formTextarea}
                    value={formIngredients}
                    onChange={(e) => setFormIngredients(e.target.value)}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    Шаги (по одному на строке)
                  </label>
                  <textarea
                    rows={4}
                    placeholder={'Смешайте ингредиенты.\nЗапекайте 25 минут при 180°C.'}
                    className={styles.formTextarea}
                    value={formSteps}
                    onChange={(e) => setFormSteps(e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.cancelBtn}
                  onClick={() => setIsAddModalOpen(false)}
                >
                  Отмена
                </button>
                <button type="submit" className={styles.submitBtn}>
                  Сохранить рецепт
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Recipes
