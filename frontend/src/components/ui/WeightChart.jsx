import { useState, useMemo } from 'react'
import styles from './WeightChart.module.css'

/**
 * WeightChart
 * Interactive SVG line & area chart showing weight dynamics over measurement history
 * along with start, current, and target weight reference lines.
 */
function WeightChart({
  history = [],
  startWeight = 75,
  currentWeight = 75,
  targetWeight = 75,
  progressPct = 0,
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null)

  const points = useMemo(() => {
    // measurementHistory arrives newest-first from backend; reverse to chronological order
    const chronological = [...history]
      .filter((item) => typeof item.weight === 'number' && item.weight > 0)
      .reverse()

    if (chronological.length === 0) {
      return [
        { date: 'Старт', weight: Number(startWeight) || 75 },
        { date: 'Сейчас', weight: Number(currentWeight) || 75 },
      ]
    }
    if (chronological.length === 1) {
      const only = chronological[0]
      if (Math.abs((Number(startWeight) || only.weight) - only.weight) > 0.05) {
        return [
          { date: 'Старт', weight: Number(startWeight) },
          { date: only.date, weight: only.weight },
        ]
      }
      return [
        { date: only.date, weight: only.weight },
        { date: 'Сейчас', weight: Number(currentWeight) || only.weight },
      ]
    }
    return chronological
  }, [history, startWeight, currentWeight])

  const width = 760
  const height = 220
  const pad = { top: 22, right: 24, bottom: 32, left: 48 }
  const plotW = width - pad.left - pad.right
  const plotH = height - pad.top - pad.bottom

  const allWeights = [...points.map((p) => p.weight)]
  if (targetWeight > 0) allWeights.push(Number(targetWeight))
  const rawMin = Math.min(...allWeights)
  const rawMax = Math.max(...allWeights)
  const span = Math.max(2, rawMax - rawMin)
  const minY = Math.floor((rawMin - span * 0.2) * 2) / 2
  const maxY = Math.ceil((rawMax + span * 0.2) * 2) / 2
  const yRange = Math.max(1, maxY - minY)

  const toX = (idx) => {
    if (points.length <= 1) return pad.left + plotW / 2
    return pad.left + (idx / (points.length - 1)) * plotW
  }

  const toY = (w) => pad.top + plotH - ((w - minY) / yRange) * plotH

  const coords = points.map((p, idx) => ({
    ...p,
    x: toX(idx),
    y: toY(p.weight),
  }))

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ')

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`
      : ''

  const yTicks = [0, 0.33, 0.66, 1].map((t) => {
    const val = minY + yRange * (1 - t)
    return { val: Number(val.toFixed(1)), y: pad.top + plotH * t }
  })

  const targetY = targetWeight > 0 ? toY(Number(targetWeight)) : null
  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : coords[coords.length - 1]

  return (
    <div className={styles.wrapper}>
      <div className={styles.summaryRow}>
        <div className={styles.metricPill}>
          <span className={styles.metricLabel}>Начальный</span>
          <span className={styles.metricValue}>{startWeight} кг</span>
        </div>
        <div className={styles.metricPill}>
          <span className={styles.metricLabel}>Текущий</span>
          <span className={`${styles.metricValue} ${styles.metricHighlight}`}>
            {currentWeight} кг
          </span>
        </div>
        <div className={styles.metricPill}>
          <span className={styles.metricLabel}>Целевой</span>
          <span className={styles.metricValue}>{targetWeight} кг</span>
        </div>
        <div className={styles.metricPill}>
          <span className={styles.metricLabel}>Прогресс</span>
          <span className={`${styles.metricValue} ${styles.metricHighlight}`}>
            {progressPct}%
          </span>
        </div>
      </div>

      <div className={styles.chartCard}>
        <div className={styles.chartMeta}>
          <span className={styles.chartLegend}>
            <span className={styles.legendLine} /> Динамика веса
            <span className={styles.legendTarget} /> Цель ({targetWeight} кг)
          </span>
          {activePoint && (
            <span className={styles.tooltipReadout}>
              {activePoint.date}: <strong>{activePoint.weight} кг</strong>
            </span>
          )}
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className={styles.svg}
          role="img"
          aria-label="График динамики веса"
        >
          <defs>
            <linearGradient id="woutWeightArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#54f00b" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#54f00b" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines */}
          {yTicks.map((tick, idx) => (
            <g key={idx}>
              <line
                x1={pad.left}
                y1={tick.y}
                x2={width - pad.right}
                y2={tick.y}
                className={styles.gridLine}
              />
              <text
                x={pad.left - 8}
                y={tick.y + 4}
                textAnchor="end"
                className={styles.axisText}
              >
                {tick.val}
              </text>
            </g>
          ))}

          {/* Target weight dashed reference line */}
          {targetY !== null && targetY >= pad.top - 4 && targetY <= pad.top + plotH + 4 && (
            <line
              x1={pad.left}
              y1={targetY}
              x2={width - pad.right}
              y2={targetY}
              className={styles.targetLine}
            />
          )}

          {/* Area under weight curve */}
          {areaPath && <path d={areaPath} fill="url(#woutWeightArea)" />}

          {/* Main weight curve */}
          {linePath && <path d={linePath} className={styles.curveLine} />}

          {/* Data points & X-axis labels */}
          {coords.map((pt, idx) => {
            const isHovered = hoveredIdx === idx
            const showDateLabel =
              idx === 0 ||
              idx === coords.length - 1 ||
              (coords.length > 4 && idx === Math.floor(coords.length / 2))
            return (
              <g key={`${pt.date}-${idx}`}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 6.5 : 4.5}
                  className={`${styles.point} ${isHovered ? styles.pointActive : ''}`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
                {showDateLabel && (
                  <text
                    x={pt.x}
                    y={height - 8}
                    textAnchor={
                      idx === 0 ? 'start' : idx === coords.length - 1 ? 'end' : 'middle'
                    }
                    className={styles.axisText}
                  >
                    {pt.date}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

export default WeightChart
