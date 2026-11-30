import { useState, useMemo, useEffect, useRef } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import UserAvatar from '../components/ui/UserAvatar'
import { recipeApi } from '../api/woutApi'
import { processRecipeImageFile } from '../utils/avatar'
import { DIFFICULTY_LEVELS } from '../data/recipes'
import styles from './RecipeDetail.module.css'

function formatCommentDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })
}

function RecipeDetail() {
  const { recipeId } = useParams()
  return <RecipeDetailContent key={recipeId} recipeId={recipeId} />
}

function RecipeDetailContent({ recipeId }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated, profile } = useAuth()
  const imageInputRef = useRef(null)

  const [recipe, setRecipe] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [imageError, setImageError] = useState('')
  const [isUpdatingImage, setIsUpdatingImage] = useState(false)
  const [imageLoadFailed, setImageLoadFailed] = useState(false)

  const [checkedIngredients, setCheckedIngredients] = useState({})
  const [completedSteps, setCompletedSteps] = useState({})

  // Comments state
  const [comments, setComments] = useState([])
  const [commentText, setCommentText] = useState('')
  const [commentRating, setCommentRating] = useState(5)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      recipeApi.get(recipeId).catch(() => null),
      recipeApi.listComments(recipeId).catch(() => []),
    ])
      .then(([serverRecipe, serverComments]) => {
        if (cancelled) return
        setRecipe(serverRecipe)
        setComments(
          Array.isArray(serverComments)
            ? serverComments.map((c) => ({
                ...c,
                createdAt: formatCommentDate(c.createdAt),
              }))
            : []
        )
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [recipeId])

  // 0 comments => 0 stars; otherwise average of comment ratings
  const displayedRating = useMemo(() => {
    const rated = comments.filter((c) => typeof c.rating === 'number' && c.rating > 0)
    if (rated.length === 0) return 0
    const sum = rated.reduce((acc, c) => acc + c.rating, 0)
    return sum / rated.length
  }, [comments])

  if (isLoading) {
    return (
      <div className={styles.page}>
        <div className={styles.notFound}>
          <h2>Загрузка рецепта...</h2>
        </div>
      </div>
    )
  }

  if (!recipe) {
    return (
      <div className={styles.page}>
        <div className={styles.notFound}>
          <h2>Рецепт не найден</h2>
          <button
            type="button"
            className={styles.backBtn}
            onClick={() => navigate('/recipes')}
          >
            ← Все рецепты
          </button>
        </div>
      </div>
    )
  }

  const diff = DIFFICULTY_LEVELS[recipe.difficulty] || DIFFICULTY_LEVELS[1]
  const isOwnRecipe = Boolean(
    isAuthenticated &&
      profile?.id &&
      !recipe.isSystem &&
      recipe.authorId === profile.id
  )

  const handleRecipePhotoUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !isOwnRecipe) return
    setImageError('')
    setIsUpdatingImage(true)
    try {
      const dataUrl = await processRecipeImageFile(file)
      const updated = await recipeApi.updateImage(recipeId, dataUrl)
      setImageLoadFailed(false)
      setRecipe(updated)
    } catch (err) {
      setImageError(err.message || 'Не удалось обновить фото рецепта.')
    } finally {
      setIsUpdatingImage(false)
    }
  }

  const handleRecipePhotoReset = async () => {
    if (!isOwnRecipe) return
    setImageError('')
    setIsUpdatingImage(true)
    try {
      const updated = await recipeApi.updateImage(recipeId, null)
      setRecipe(updated)
    } catch (err) {
      setImageError(err.message || 'Не удалось сбросить фото рецепта.')
    } finally {
      setIsUpdatingImage(false)
    }
  }

  const toggleIngredient = (idx) => {
    setCheckedIngredients((prev) => ({ ...prev, [idx]: !prev[idx] }))
  }

  const toggleStep = (idx) => {
    setCompletedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))
  }

  const handleAddComment = async (e) => {
    e.preventDefault()
    if (!isAuthenticated || !profile) return
    const trimmed = commentText.trim()
    if (!trimmed) return

    try {
      const created = await recipeApi.addComment(recipeId, {
        rating: commentRating,
        text: trimmed,
      })
      setComments((prev) => [
        { ...created, createdAt: formatCommentDate(created.createdAt) },
        ...prev,
      ])
      setCommentText('')
      setCommentRating(5)
    } catch (err) {
      console.error('Failed to post comment:', err)
    }
  }

  const handleDeleteComment = async (commentId) => {
    try {
      await recipeApi.deleteComment(recipeId, commentId)
      setComments((prev) => prev.filter((c) => c.id !== commentId))
    } catch (err) {
      console.error('Failed to delete comment:', err)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        {/* Back navigation */}
        <button
          type="button"
          className={styles.backLink}
          onClick={() => navigate('/recipes')}
        >
          ← К рецептам
        </button>

        {/* ── Title & Rating Badge (Screenshot 1) ──────────── */}
        <div className={styles.titleRow}>
          <h1 className={styles.recipeTitle}>{recipe.title}</h1>
          <div className={styles.ratingBadge} title="Рейтинг рецепта">
            <span className={styles.ratingValue}>
              {displayedRating.toFixed(2)}
            </span>
            <svg
              className={styles.ratingStar}
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M12 2.2l2.92 6.26 6.88.85-5.08 4.77 1.32 6.82L12 17.52 5.96 20.9l1.32-6.82L2.2 9.31l6.88-.85L12 2.2z" />
            </svg>
          </div>
        </div>

        {/* ── Hero Bordered Card: Image + Author/Difficulty/Description ── */}
        <section className={styles.heroCard}>
          <div className={styles.heroImageWrap}>
            {recipe.image &&
            recipe.image !== '/recipes/placeholder.svg' &&
            !imageLoadFailed ? (
              <img
                src={recipe.image}
                alt={recipe.title}
                className={styles.heroImage}
                onError={() => setImageLoadFailed(true)}
              />
            ) : (
              <div className={styles.heroNoPhoto}>
                <span>ФОТО ПОКА НЕ ДОБАВЛЕНО</span>
              </div>
            )}
            {isOwnRecipe && (
              <div className={styles.heroImageActions}>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  className={styles.hiddenFileInput}
                  onChange={handleRecipePhotoUpload}
                />
                <button
                  type="button"
                  className={styles.changePhotoBtn}
                  disabled={isUpdatingImage}
                  onClick={() => imageInputRef.current?.click()}
                >
                  {isUpdatingImage
                    ? 'Загрузка...'
                    : recipe.image && recipe.image !== '/recipes/placeholder.svg' && !imageLoadFailed
                      ? 'Сменить фото'
                      : 'Добавить фото'}
                </button>
                {recipe.image && recipe.image !== '/recipes/placeholder.svg' && (
                  <button
                    type="button"
                    className={styles.resetPhotoBtn}
                    disabled={isUpdatingImage}
                    onClick={handleRecipePhotoReset}
                  >
                    Сбросить
                  </button>
                )}
              </div>
            )}
          </div>
          {imageError && (
            <div className={styles.imageErrorBanner}>! {imageError}</div>
          )}

          <div className={styles.heroInfo}>
            <div className={styles.metaHeader}>
              <div className={styles.authorGroup}>
                <UserAvatar
                  name={recipe.author}
                  username={recipe.author}
                  size={24}
                  variant="mint"
                />
                <span className={styles.authorName}>{recipe.author}</span>

                <div className={styles.difficultyBadge}>
                  <span className={styles.dotsRow} aria-hidden="true">
                    {[1, 2, 3].map((dot) => (
                      <span
                        key={dot}
                        className={`${styles.dot} ${
                          dot <= diff.dots ? styles.dotActive : styles.dotInactive
                        }`}
                      />
                    ))}
                  </span>
                  <span className={styles.difficultyLabel}>{diff.label}</span>
                </div>
              </div>

              <span className={styles.prepTime}>{recipe.prepTime}</span>
            </div>

            <p className={styles.description}>{recipe.description}</p>

            {/* Compact KBZHU footer inside hero box */}
            <div className={styles.heroKbzhuRow}>
              <span className={styles.kbzhuTag}>КБЖУ</span>
              <span className={styles.kbzhuCal}>
                {recipe.kbzhu.calories} ккал
              </span>
              <span className={styles.kbzhuP}>Б {recipe.kbzhu.proteins} г</span>
              <span className={styles.kbzhuF}>Ж {recipe.kbzhu.fats} г</span>
              <span className={styles.kbzhuC}>У {recipe.kbzhu.carbs} г</span>
            </div>
          </div>
        </section>

        {/* ── Two-Column Bottom Section: Ингредиенты | Шаги ── */}
        <section className={styles.detailsGrid}>
          <div className={styles.ingredientsCol}>
            <h2 className={styles.sectionTitle}>Ингредиенты</h2>
            <ul className={styles.ingredientsList}>
              {recipe.ingredients.map((item, idx) => {
                const isChecked = Boolean(checkedIngredients[idx])
                return (
                  <li
                    key={idx}
                    className={`${styles.ingredientItem} ${
                      isChecked ? styles.itemChecked : ''
                    }`}
                    onClick={() => toggleIngredient(idx)}
                    title="Нажмите, чтобы отметить"
                  >
                    {item}
                  </li>
                )
              })}
            </ul>
          </div>

          <div className={styles.stepsCol}>
            <h2 className={styles.sectionTitle}>Шаги</h2>
            <ol className={styles.stepsList}>
              {recipe.steps.map((step, idx) => {
                const isDone = Boolean(completedSteps[idx])
                return (
                  <li
                    key={idx}
                    className={`${styles.stepItem} ${
                      isDone ? styles.itemChecked : ''
                    }`}
                    onClick={() => toggleStep(idx)}
                    title="Нажмите, чтобы отметить шаг"
                  >
                    <span className={styles.stepNum}>{idx + 1}.</span>{' '}
                    <span>{step}</span>
                  </li>
                )
              })}
            </ol>
          </div>
        </section>

        {/* ── Comments Section ──────────────────────────────── */}
        <section className={styles.commentsSection}>
          <div className={styles.commentsHeader}>
            <h2 className={styles.sectionTitle}>Комментарии</h2>
            <span className={styles.commentsCountBadge}>{comments.length}</span>
          </div>

          {/* Comment composer or login prompt */}
          {isAuthenticated && profile ? (
            <form onSubmit={handleAddComment} className={styles.commentForm}>
              <div className={styles.composerTopRow}>
                <div className={styles.composerAuthor}>
                  <UserAvatar
                    src={profile.avatarUrl}
                    name={profile.name}
                    username={profile.username}
                    size={28}
                  />
                  <span className={styles.composerName}>{profile.name}</span>
                  <span className={styles.composerUsername}>
                    @{profile.username}
                  </span>
                </div>

                <div className={styles.starPicker}>
                  <span className={styles.starPickerLabel}>Оценка:</span>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      className={`${styles.starBtn} ${
                        star <= commentRating ? styles.starBtnActive : ''
                      }`}
                      onClick={() => setCommentRating(star)}
                      aria-label={`Оценка ${star}`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={3}
                required
                placeholder="Поделитесь впечатлениями от рецепта, заменами ингредиентов или советами по приготовлению..."
                className={styles.commentTextarea}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
              />

              <div className={styles.composerActions}>
                <button type="submit" className={styles.submitCommentBtn}>
                  Отправить комментарий
                </button>
              </div>
            </form>
          ) : (
            <div className={styles.authPromptBox}>
              <p className={styles.authPromptText}>
                Войдите в свой аккаунт WOUT, чтобы оставлять комментарии и оценивать рецепты.
              </p>
              <button
                type="button"
                className={styles.authPromptBtn}
                onClick={() =>
                  navigate('/auth', { state: { from: location.pathname } })
                }
              >
                Войти / Регистрация
              </button>
            </div>
          )}

          {/* Comments list */}
          {comments.length === 0 ? (
            <div className={styles.noComments}>
              Пока нет комментариев. Станьте первым, кто поделится отзывом!
            </div>
          ) : (
            <div className={styles.commentsList}>
              {comments.map((comment) => {
                const isOwn =
                  !comment.isSeed &&
                  isAuthenticated &&
                  profile?.username === comment.username

                return (
                  <article key={comment.id} className={styles.commentCard}>
                    <div className={styles.commentMetaRow}>
                      <div className={styles.commentAuthorGroup}>
                        <UserAvatar
                          src={comment.avatarUrl}
                          name={comment.authorName}
                          username={comment.username}
                          size={28}
                        />
                        <span className={styles.commentAuthorName}>
                          {comment.authorName}
                        </span>
                        <span className={styles.commentUsername}>
                          @{comment.username}
                        </span>
                      </div>

                      <div className={styles.commentRightMeta}>
                        {comment.rating && (
                          <span className={styles.commentRatingBadge}>
                            {comment.rating} ★
                          </span>
                        )}
                        <span className={styles.commentDate}>
                          {comment.createdAt}
                        </span>
                        {isOwn && (
                          <button
                            type="button"
                            className={styles.deleteCommentBtn}
                            onClick={() => handleDeleteComment(comment.id)}
                            title="Удалить комментарий"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>

                    <p className={styles.commentText}>{comment.text}</p>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default RecipeDetail
