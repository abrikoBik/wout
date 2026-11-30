/**
 * Compresses an uploaded image File into a square-cropped or aspect-fit JPEG Data URL
 * suitable for storing in localStorage (max 256x256).
 */
export function processAvatarFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Выберите файл изображения (JPG, PNG, WebP).'))
      return
    }

    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Не удалось прочитать файл.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Некорректное изображение.'))
      img.onload = () => {
        const size = 256
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(String(reader.result))
          return
        }

        // Center-crop to square
        const minSide = Math.min(img.width, img.height)
        const sx = (img.width - minSide) / 2
        const sy = (img.height - minSide) / 2
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size)

        resolve(canvas.toDataURL('image/jpeg', 0.85))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

/**
 * Resizes and compresses a recipe photo preserving aspect ratio (max 960x640 JPEG Data URL).
 */
export function processRecipeImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Выберите файл изображения (JPG, PNG, WebP).'))
      return
    }

    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Не удалось прочитать файл.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Некорректное изображение.'))
      img.onload = () => {
        const maxW = 960
        const maxH = 640
        const scale = Math.min(1, maxW / img.width, maxH / img.height)
        const targetW = Math.max(1, Math.round(img.width * scale))
        const targetH = Math.max(1, Math.round(img.height * scale))

        const canvas = document.createElement('canvas')
        canvas.width = targetW
        canvas.height = targetH
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(String(reader.result))
          return
        }
        ctx.drawImage(img, 0, 0, targetW, targetH)
        resolve(canvas.toDataURL('image/jpeg', 0.84))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export function getInitials(name, username) {
  const source = (name || username || 'W').trim()
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}
