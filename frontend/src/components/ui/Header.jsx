import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import UserAvatar from './UserAvatar'
import styles from './Header.module.css'

const navLinks = [
  { label: 'Профиль', to: '/profile' },
  { label: 'Создать план', to: '/create-plan' },
  { label: 'КБЖУ', to: '/calories' },
  { label: 'Рецепты', to: '/recipes' },
]

function Header() {
  const location = useLocation()
  const navigate = useNavigate()
  const { isAuthenticated, profile, logout } = useAuth()

  const isAuthPage =
    location.pathname.startsWith('/auth') ||
    location.pathname.startsWith('/login') ||
    location.pathname.startsWith('/register')

  const handleLogout = () => {
    logout()
    navigate('/auth')
  }

  return (
    <header className={styles.header}>
      <Link to="/" className={styles.logo}>WOUT</Link>
      <nav className={styles.nav}>
        {navLinks.map((link) => (
          <Link
            key={link.label}
            to={link.to}
            className={`${styles.navLink} ${location.pathname.startsWith(link.to) ? styles.navLinkActive : ''}`}
          >
            {link.label}
          </Link>
        ))}
      </nav>

      <div className={styles.authArea}>
        {isAuthenticated && profile ? (
          <>
            <Link to="/profile" className={styles.userPill}>
              <UserAvatar
                src={profile.avatarUrl}
                name={profile.name}
                username={profile.username}
                size={22}
              />
              <span>@{profile.username}</span>
            </Link>
            <button
              type="button"
              className={styles.logoutBtn}
              onClick={handleLogout}
            >
              Выйти
            </button>
          </>
        ) : (
          <Link
            to="/auth"
            className={`${styles.loginLink} ${isAuthPage ? styles.loginLinkActive : ''}`}
          >
            Войти
          </Link>
        )}
      </div>
    </header>
  )
}

export default Header
