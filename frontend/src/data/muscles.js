import chestOverlay from '../assets/ChestPicked.svg'
import shouldersOverlay from '../assets/ShouldersPicked.svg'
import bicepsOverlay from '../assets/BicepsPicked.svg'
import forearmsOverlay from '../assets/ForearmsPicked.svg'
import coreOverlay from '../assets/CorePicked.svg'
import quadsOverlay from '../assets/QuadsPicked.svg'
import trapsOverlay from '../assets/TrapsPicked.svg'
import latsOverlay from '../assets/LatsPicked.svg'
import tricepsOverlay from '../assets/TricepsPicked.svg'
import glutesOverlay from '../assets/GlutesPicked.svg'
import hamstringsOverlay from '../assets/HamstringsPicked.svg'
import calvesOverlay from '../assets/CalvesPicked.svg'

export const MUSCLE_GROUPS = [
  {
    id: 'chest',
    label: 'Грудь',
    labelEn: 'CHEST',
    view: 'front',
    zIndex: 3,
    overlay: chestOverlay,
    overlayStyle: { top: '21%', left: '30.5%', width: '32.2%' },
    labelStyle: { top: '22%', left: '64%' },
  },
  {
    id: 'shoulders',
    label: 'Плечи',
    labelEn: 'SHOULDERS',
    view: 'front',
    zIndex: 2,
    overlay: shouldersOverlay,
    overlayStyle: { top: '19.2%', left: '22%', width: '47.5%' },
    labelStyle: { top: '18%', left: '68%' },
  },
  {
    id: 'biceps',
    label: 'Бицепс',
    labelEn: 'BICEPS',
    view: 'front',
    zIndex: 1,
    overlay: bicepsOverlay,
    overlayStyle: { top: '25.5%', left: '20.8%', width: '49.5%' },
    labelStyle: { top: '28%', left: '72%' },
  },
  {
    id: 'forearms',
    label: 'Предплечья',
    labelEn: 'FOREARMS',
    view: 'front',
    zIndex: 1,
    overlay: forearmsOverlay,
    overlayStyle: { top: '34%', left: '16.8%', width: '56%' },
    labelStyle: { top: '38%', left: '74%' },
  },
  {
    id: 'core',
    label: 'Кор',
    labelEn: 'CORE',
    view: 'front',
    zIndex: 3,
    overlay: coreOverlay,
    overlayStyle: { top: '29.2%', left: '35.8%', width: '21%' },
    labelStyle: { top: '36%', left: '58%' },
  },
  {
    id: 'quads',
    label: 'Квадрицепсы',
    labelEn: 'QUADS',
    view: 'front',
    zIndex: 2,
    overlay: quadsOverlay,
    overlayStyle: { top: '47.5%', left: '29.5%', width: '33%' },
    labelStyle: { top: '54%', left: '64%' },
  },
  {
    id: 'traps',
    label: 'Трапеции',
    labelEn: 'TRAPS',
    view: 'back',
    zIndex: 3,
    overlay: trapsOverlay,
    overlayStyle: { top: '16.5%', left: '33%', width: '30%' },
    labelStyle: { top: '17%', left: '64%' },
  },
  {
    id: 'lats',
    label: 'Спина',
    labelEn: 'LATS',
    view: 'back',
    zIndex: 2,
    overlay: latsOverlay,
    overlayStyle: { top: '28%', left: '30%', width: '36%' },
    labelStyle: { top: '28%', left: '68%' },
  },
  {
    id: 'triceps',
    label: 'Трицепс',
    labelEn: 'TRICEPS',
    view: 'back',
    zIndex: 1,
    overlay: tricepsOverlay,
    overlayStyle: { top: '23.8%', left: '20%', width: '56.5%' },
    labelStyle: { top: '26%', left: '77%' },
  },
  {
    id: 'glutes',
    label: 'Ягодицы',
    labelEn: 'GLUTES',
    view: 'back',
    zIndex: 3,
    overlay: glutesOverlay,
    overlayStyle: { top: '40.5%', left: '31.5%', width: '34%' },
    labelStyle: { top: '43%', left: '67%' },
  },
  {
    id: 'hamstrings',
    label: 'Бицепс бедра',
    labelEn: 'HAMSTRINGS',
    view: 'back',
    zIndex: 2,
    overlay: hamstringsOverlay,
    overlayStyle: { top: '49%', left: '29.2%', width: '38.1%' },
    labelStyle: { top: '55%', left: '68%' },
  },
  {
    id: 'calves',
    label: 'Икры',
    labelEn: 'CALVES',
    view: 'back',
    zIndex: 2,
    overlay: calvesOverlay,
    overlayStyle: { top: '65%', left: '31.4%', width: '31.2%' },
    labelStyle: { top: '71%', left: '64%' },
  },
]

export function getMuscleGroup(id) {
  return MUSCLE_GROUPS.find((m) => m.id === id)
}
