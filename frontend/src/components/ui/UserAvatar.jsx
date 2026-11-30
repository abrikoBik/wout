import { getInitials } from '../../utils/avatar'
import styles from './UserAvatar.module.css'

function UserAvatar({
  src,
  name,
  username,
  size = 32,
  className = '',
  variant = 'dark',
}) {
  const initials = getInitials(name, username)

  return (
    <span
      className={`${styles.avatar} ${variant === 'mint' ? styles.mint : styles.dark} ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.38)),
      }}
      aria-label={name || username || 'Аватар'}
    >
      {src ? (
        <img src={src} alt={name || username || 'Аватар'} className={styles.img} />
      ) : (
        <span className={styles.initials}>{initials}</span>
      )}
    </span>
  )
}

export default UserAvatar
