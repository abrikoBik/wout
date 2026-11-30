import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import anatomyFront from '../assets/AnatomyFront.png'
import anatomyBack from '../assets/AnatomyBack.png'
import chestOverlay from '../assets/ChestPicked.svg'
import latsOverlay from '../assets/LatsPicked.svg'
import styles from './MusclePicker.module.css'

const MUSCLE_GROUPS = [
  {
    id: 'chest',
    label: 'ГРУДЬ',
    view: 'front',
    overlay: chestOverlay,
    overlayStyle: {
      top: '21%',
      left: '30.5%',
      width: '32.2%',
    },
    labelStyle: {
      top: '22%',
      left: '64%',
    },
  },
  {
    id: 'lats',
    label: 'СПИНА',
    view: 'back',
    overlay: latsOverlay,
    overlayStyle: {
      top: '28%',
      left: '30%',
      width: '36%',
    },
    labelStyle: {
      top: '25%',
      left: '68%',
    },
  },
]

function MusclePicker({ onSelect }) {
  const [view, setView] = useState('front')
  const [hovered, setHovered] = useState(null)
  const navigate = useNavigate()

  const visibleMuscles = MUSCLE_GROUPS.filter((m) => m.view === view)

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>ВЫБЕРИТЕ ГРУППУ МЫШЦ</h1>

      <div className={styles.bodyWrapper}>
        {/* Anatomy base image */}
        <img
          src={view === 'front' ? anatomyFront : anatomyBack}
          alt={`Anatomy ${view} view`}
          className={styles.anatomy}
        />

        {/* SVG muscle overlays */}
        {visibleMuscles.map((muscle) => (
          <button
            key={muscle.id}
            className={styles.overlayBtn}
            style={muscle.overlayStyle}
            onMouseEnter={() => setHovered(muscle.id)}
            onMouseLeave={() => setHovered(null)}
            onClick={() => {
              onSelect?.(muscle)
              navigate(`/exercises/${muscle.id}`)
            }}
            aria-label={muscle.label}
          >
            <img
              src={muscle.overlay}
              alt=""
              className={`${styles.overlayImg} ${hovered === muscle.id ? styles.overlayImgHover : ''}`}
            />
          </button>
        ))}

        {/* Hover label badges */}
        {visibleMuscles.map(
          (muscle) =>
            hovered === muscle.id && (
              <span
                key={`label-${muscle.id}`}
                className={styles.muscleBadge}
                style={muscle.labelStyle}
              >
                {muscle.label}
              </span>
            )
        )}
      </div>

      {/* Rotation arrows — fixed to viewport sides */}
      <button
        className={`${styles.rotateBtn} ${styles.rotateBtnLeft}`}
        onClick={() => setView((v) => (v === 'front' ? 'back' : 'front'))}
        aria-label="Повернуть налево"
      >
        <RotateIcon />
      </button>
      <button
        className={`${styles.rotateBtn} ${styles.rotateBtnRight}`}
        onClick={() => setView((v) => (v === 'front' ? 'back' : 'front'))}
        aria-label="Повернуть направо"
      >
        <RotateIcon mirrored />
      </button>
    </div>
  )
}

function RotateIcon({ mirrored }) {
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={mirrored ? { transform: 'scaleX(-1)' } : undefined}
    >
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <circle cx="20" cy="20" r="16" fill="rgba(220,255,200,0.07)" />
      <path
        d="M8 20C8 13.373 13.373 8 20 8c4.3 0 8.1 2.1 10.4 5.3"
        stroke="#d4f5b0"
        strokeWidth="2.5"
        strokeLinecap="round"
        filter="url(#glow)"
      />
      <polyline
        points="26,5 30.4,13.3 22,14"
        fill="none"
        stroke="#d4f5b0"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter="url(#glow)"
      />
      <path
        d="M32 20C32 26.627 26.627 32 20 32c-4.3 0-8.1-2.1-10.4-5.3"
        stroke="#d4f5b0"
        strokeWidth="2.5"
        strokeLinecap="round"
        filter="url(#glow)"
      />
    </svg>
  )
}

export default MusclePicker
