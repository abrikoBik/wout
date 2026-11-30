const EXERCISE_ICON_MAP = {
  'bench-press': 'bench',
  'incline-press': 'bench',
  'close-grip-bench': 'bench',
  'cable-fly': 'fly',
  'pec-deck': 'fly',
  'rear-delt-fly': 'fly',
  dips: 'dips',
  'push-ups': 'pushups',
  'overhead-press': 'overhead',
  'dumbbell-shoulder-press': 'overhead',
  'overhead-tricep-extension': 'overhead',
  'lateral-raise': 'lateral',
  'pull-ups': 'pullup',
  'hanging-leg-raise': 'pullup',
  'lat-pulldown': 'pulldown',
  'tricep-pushdown': 'pulldown',
  'cable-crunch': 'pulldown',
  'face-pull': 'pulldown',
  'barbell-row': 'row',
  'seated-cable-row': 'row',
  'single-arm-dumbbell-row': 'row',
  'upright-row': 'row',
  deadlift: 'deadlift',
  'romanian-deadlift': 'deadlift',
  'good-morning': 'deadlift',
  'barbell-curl': 'curl',
  'hammer-curl': 'curl',
  'incline-dumbbell-curl': 'curl',
  'preacher-curl': 'curl',
  'reverse-barbell-curl': 'curl',
  'wrist-curl': 'curl',
  'reverse-wrist-curl': 'curl',
  'skull-crushers': 'curl',
  'barbell-squat': 'squat',
  'hack-squat': 'squat',
  'bulgarian-split-squat': 'squat',
  'sumo-squat': 'squat',
  'step-ups': 'squat',
  'leg-press': 'legpress',
  'leg-extension': 'legpress',
  'lying-leg-curl': 'legpress',
  'seated-leg-curl': 'legpress',
  'hip-thrust': 'hipthrust',
  'glute-cable-kickback': 'hipthrust',
  'standing-calf-raise': 'calves',
  'seated-calf-raise': 'calves',
  'donkey-calf-raise': 'calves',
  plank: 'core',
  'russian-twist': 'core',
  'ab-wheel-rollout': 'core',
  'farmers-walk': 'carry',
  'barbell-shrugs': 'carry',
  'dumbbell-shrugs': 'carry',
}

const MUSCLE_FALLBACK_ICON = {
  chest: 'bench',
  shoulders: 'overhead',
  biceps: 'curl',
  triceps: 'pulldown',
  forearms: 'curl',
  core: 'core',
  lats: 'pullup',
  traps: 'carry',
  quads: 'squat',
  hamstrings: 'deadlift',
  glutes: 'hipthrust',
  calves: 'calves',
}

function getIconKind(exerciseId, muscleGroup) {
  if (exerciseId && EXERCISE_ICON_MAP[exerciseId]) {
    return EXERCISE_ICON_MAP[exerciseId]
  }
  if (muscleGroup && MUSCLE_FALLBACK_ICON[muscleGroup]) {
    return MUSCLE_FALLBACK_ICON[muscleGroup]
  }
  return 'bench'
}

function ExerciseIcon({ size = 48, color = 'currentColor', className, exerciseId, muscleGroup }) {
  const kind = getIconKind(exerciseId, muscleGroup)

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {kind === 'bench' && (
        <>
          <rect x="14" y="33" width="36" height="2.5" rx="1.25" fill={color} />
          <rect x="16" y="35.5" width="2.5" height="8" rx="1" fill={color} />
          <rect x="45.5" y="35.5" width="2.5" height="8" rx="1" fill={color} />
          <rect x="44" y="8" width="2.5" height="27" rx="1" fill={color} />
          <rect x="46" y="8" width="6" height="2.5" rx="1" fill={color} />
          <rect x="4" y="11" width="56" height="2" rx="1" fill={color} />
          <rect x="2" y="7" width="5" height="10" rx="1.5" fill={color} />
          <rect x="57" y="7" width="5" height="10" rx="1.5" fill={color} />
          <ellipse cx="30" cy="30" rx="13" ry="3" fill={color} />
          <circle cx="44" cy="27.5" r="3.5" fill={color} />
          <line x1="22" y1="28" x2="18" y2="13" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="38" y1="28" x2="42" y2="13" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="18" y1="31" x2="12" y2="40" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="19" y1="31" x2="15" y2="42" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {kind === 'fly' && (
        <>
          <rect x="6" y="4" width="2.5" height="40" rx="1" fill={color} />
          <rect x="55.5" y="4" width="2.5" height="40" rx="1" fill={color} />
          <circle cx="32" cy="11" r="4" fill={color} />
          <rect x="27" y="16" width="10" height="15" rx="3" fill={color} />
          <line x1="28" y1="31" x2="26" y2="44" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <line x1="36" y1="31" x2="38" y2="44" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <line x1="27" y1="18" x2="13" y2="21" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="37" y1="18" x2="51" y2="21" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="8.5" y1="10" x2="13" y2="21" stroke={color} strokeWidth="1.5" strokeDasharray="2 2" />
          <line x1="55.5" y1="10" x2="51" y2="21" stroke={color} strokeWidth="1.5" strokeDasharray="2 2" />
        </>
      )}

      {kind === 'dips' && (
        <>
          <rect x="14" y="22" width="36" height="2.5" rx="1.2" fill={color} />
          <rect x="16" y="24" width="2.5" height="20" rx="1" fill={color} />
          <rect x="45.5" y="24" width="2.5" height="20" rx="1" fill={color} />
          <circle cx="32" cy="9" r="4" fill={color} />
          <rect x="28" y="14" width="8" height="14" rx="3" fill={color} />
          <line x1="28" y1="16" x2="22" y2="22" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="36" y1="16" x2="42" y2="22" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="30" y1="28" x2="29" y2="39" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <line x1="34" y1="28" x2="35" y2="39" stroke={color} strokeWidth="3" strokeLinecap="round" />
        </>
      )}

      {kind === 'pushups' && (
        <>
          <line x1="4" y1="40" x2="60" y2="40" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <circle cx="48" cy="21" r="4" fill={color} />
          <line x1="14" y1="36" x2="45" y2="24" stroke={color} strokeWidth="5.5" strokeLinecap="round" />
          <line x1="44" y1="26" x2="47" y2="39" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="14" y1="36" x2="11" y2="39" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}

      {kind === 'overhead' && (
        <>
          <rect x="10" y="9" width="44" height="2.2" rx="1" fill={color} />
          <rect x="7" y="5.5" width="4.5" height="9" rx="1.2" fill={color} />
          <rect x="52.5" y="5.5" width="4.5" height="9" rx="1.2" fill={color} />
          <circle cx="32" cy="17" r="3.8" fill={color} />
          <rect x="27" y="21.5" width="10" height="12" rx="3" fill={color} />
          <line x1="27" y1="22" x2="21" y2="10" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="37" y1="22" x2="43" y2="10" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="29.5" y1="33.5" x2="27" y2="44" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <line x1="34.5" y1="33.5" x2="37" y2="44" stroke={color} strokeWidth="3" strokeLinecap="round" />
        </>
      )}

      {kind === 'lateral' && (
        <>
          <circle cx="32" cy="11" r="4" fill={color} />
          <rect x="27" y="16" width="10" height="14" rx="3" fill={color} />
          <line x1="27" y1="18" x2="10" y2="18" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="37" y1="18" x2="54" y2="18" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <rect x="5" y="15" width="4.5" height="6" rx="1.2" fill={color} />
          <rect x="54.5" y="15" width="4.5" height="6" rx="1.2" fill={color} />
          <line x1="29.5" y1="30" x2="27" y2="44" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <line x1="34.5" y1="30" x2="37" y2="44" stroke={color} strokeWidth="3" strokeLinecap="round" />
        </>
      )}

      {kind === 'pullup' && (
        <>
          <rect x="10" y="5" width="44" height="2.5" rx="1.2" fill={color} />
          <circle cx="32" cy="16" r="3.8" fill={color} />
          <rect x="27.5" y="20.5" width="9" height="13" rx="3" fill={color} />
          <line x1="28" y1="21" x2="21" y2="7" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="36" y1="21" x2="43" y2="7" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="29.5" y1="33.5" x2="27" y2="44" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="34.5" y1="33.5" x2="37" y2="44" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}

      {kind === 'pulldown' && (
        <>
          <rect x="12" y="5" width="40" height="2.5" rx="1.2" fill={color} />
          <line x1="32" y1="7.5" x2="32" y2="16" stroke={color} strokeWidth="1.8" />
          <rect x="21" y="15" width="22" height="2.4" rx="1" fill={color} />
          <circle cx="32" cy="22" r="3.6" fill={color} />
          <rect x="27" y="26.5" width="10" height="11" rx="2.5" fill={color} />
          <line x1="27" y1="27" x2="22" y2="16" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="37" y1="27" x2="42" y2="16" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          <rect x="20" y="38" width="24" height="3" rx="1.2" fill={color} />
        </>
      )}

      {kind === 'row' && (
        <>
          <circle cx="43" cy="16" r="3.8" fill={color} />
          <line x1="21" y1="25" x2="40" y2="19" stroke={color} strokeWidth="6" strokeLinecap="round" />
          <line x1="21" y1="26" x2="18" y2="42" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <line x1="24" y1="26" x2="29" y2="42" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <line x1="38" y1="20" x2="38" y2="33" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <rect x="27" y="33" width="22" height="2.4" rx="1" fill={color} />
          <circle cx="26" cy="34" r="3.5" fill={color} />
          <circle cx="50" cy="34" r="3.5" fill={color} />
        </>
      )}

      {kind === 'deadlift' && (
        <>
          <circle cx="32" cy="11" r="3.8" fill={color} />
          <rect x="27" y="16" width="10" height="13" rx="3" fill={color} />
          <line x1="29" y1="29" x2="25" y2="43" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <line x1="35" y1="29" x2="39" y2="43" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <line x1="27" y1="18" x2="23" y2="33" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="37" y1="18" x2="41" y2="33" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          <rect x="10" y="33" width="44" height="2.4" rx="1" fill={color} />
          <circle cx="10" cy="34" r="5" fill={color} />
          <circle cx="54" cy="34" r="5" fill={color} />
        </>
      )}

      {kind === 'curl' && (
        <>
          <rect x="12" y="21" width="40" height="5" rx="2.5" fill={color} />
          <rect x="8" y="13" width="7" height="21" rx="2" fill={color} />
          <rect x="16" y="16" width="4" height="15" rx="1.5" fill={color} />
          <rect x="49" y="13" width="7" height="21" rx="2" fill={color} />
          <rect x="44" y="16" width="4" height="15" rx="1.5" fill={color} />
        </>
      )}

      {kind === 'squat' && (
        <>
          <rect x="11" y="15" width="42" height="2.4" rx="1" fill={color} />
          <rect x="8" y="11" width="4.5" height="10" rx="1.2" fill={color} />
          <rect x="51.5" y="11" width="4.5" height="10" rx="1.2" fill={color} />
          <circle cx="32" cy="10" r="3.8" fill={color} />
          <rect x="27.5" y="15.5" width="9" height="12" rx="3" fill={color} />
          <polyline points="28,27 21,33 24,43" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="36,27 43,33 40,43" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {kind === 'legpress' && (
        <>
          <line x1="12" y1="38" x2="26" y2="24" stroke={color} strokeWidth="4" strokeLinecap="round" />
          <circle cx="14" cy="24" r="3.6" fill={color} />
          <line x1="16" y1="28" x2="26" y2="35" stroke={color} strokeWidth="5" strokeLinecap="round" />
          <polyline points="26,35 37,26 45,19" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="44" y="11" width="5" height="15" rx="1.5" transform="rotate(-35 44 11)" fill={color} />
          <line x1="8" y1="42" x2="54" y2="42" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}

      {kind === 'hipthrust' && (
        <>
          <rect x="10" y="25" width="12" height="17" rx="2" fill={color} />
          <circle cx="20" cy="19" r="3.6" fill={color} />
          <line x1="22" y1="24" x2="40" y2="24" stroke={color} strokeWidth="5.5" strokeLinecap="round" />
          <polyline points="40,24 47,29 48,42" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="34" cy="21" r="5" fill={color} />
        </>
      )}

      {kind === 'calves' && (
        <>
          <rect x="18" y="38" width="28" height="5" rx="1.5" fill={color} />
          <circle cx="32" cy="9" r="3.8" fill={color} />
          <rect x="27.5" y="14" width="9" height="12" rx="3" fill={color} />
          <line x1="29.5" y1="26" x2="28" y2="38" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <line x1="34.5" y1="26" x2="36" y2="38" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <line x1="25" y1="15" x2="39" y2="15" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}

      {kind === 'core' && (
        <>
          <line x1="6" y1="38" x2="58" y2="38" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <circle cx="48" cy="24" r="3.8" fill={color} />
          <line x1="14" y1="34" x2="44" y2="28" stroke={color} strokeWidth="5" strokeLinecap="round" />
          <polyline points="44,29 46,36 52,36" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="14" y1="34" x2="10" y2="37" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}

      {kind === 'carry' && (
        <>
          <circle cx="32" cy="10" r="4" fill={color} />
          <rect x="27" y="15" width="10" height="14" rx="3" fill={color} />
          <line x1="26" y1="17" x2="19" y2="32" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="38" y1="17" x2="45" y2="32" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <rect x="14" y="32" width="9" height="5" rx="1.5" fill={color} />
          <rect x="41" y="32" width="9" height="5" rx="1.5" fill={color} />
          <line x1="29.5" y1="29" x2="27" y2="43" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <line x1="34.5" y1="29" x2="37" y2="43" stroke={color} strokeWidth="3" strokeLinecap="round" />
        </>
      )}
    </svg>
  )
}

export default ExerciseIcon
