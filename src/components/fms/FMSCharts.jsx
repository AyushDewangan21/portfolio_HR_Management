import React, { useState } from 'react'
import { formatINR } from '../../lib/fmsStore'

export function TrendLineChart({
  data = [],
  series = [],
  height = 220,
  valueFormatter = (v) => formatINR(v, true)
}) {
  const [hoverIdx, setHoverIdx] = useState(null)
  if (!data.length || !series.length) return null

  const w = 640
  const padL = 50
  const padR = 16
  const padT = 18
  const padB = 28
  const innerW = w - padL - padR
  const innerH = height - padT - padB

  const allValues = data.flatMap(d => series.map(s => Number(d[s.key]) || 0))
  const maxVal = Math.max(1, ...allValues) * 1.12
  const getX = (i) => padL + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW)
  const getY = (v) => padT + innerH - (v / maxVal) * innerH

  const ticks = [0, 0.5, 1]

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${w} ${height}`} className="w-full overflow-visible" style={{ maxHeight: `${height}px` }}>
        {ticks.map((t, i) => {
          const val = maxVal * t
          const y = getY(val)
          return (
            <g key={i}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#f1f5f9" strokeWidth="1" />
              <text x={padL - 8} y={y + 3} textAnchor="end" fontSize="10" fill="#a3a3a3">
                {valueFormatter(val)}
              </text>
            </g>
          )
        })}

        {series.map((s) => {
          const pts = data.map((d, i) => `${getX(i)},${getY(Number(d[s.key]) || 0)}`).join(' ')
          const areaPath = `M ${getX(0)},${padT + innerH} L ${data.map((d, i) => `${getX(i)},${getY(Number(d[s.key]) || 0)}`).join(' L ')} L ${getX(data.length - 1)},${padT + innerH} Z`
          return (
            <g key={s.key}>
              {s.fill && <path d={areaPath} fill={s.fill} opacity="0.14" />}
              <polyline fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" points={pts} />
              {data.map((d, i) => {
                const x = getX(i)
                const y = getY(Number(d[s.key]) || 0)
                return (
                  <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r={hoverIdx === i ? 4.5 : 2.5}
                    fill={s.color}
                    stroke="#ffffff"
                    strokeWidth="1.5"
                    className="transition-all duration-150"
                  />
                )
              })}
            </g>
          )
        })}

        {hoverIdx !== null && (
          <line x1={getX(hoverIdx)} y1={padT} x2={getX(hoverIdx)} y2={padT + innerH} stroke="#d4d4d4" strokeDasharray="3 3" />
        )}

        {data.map((d, i) => (
          <g key={i} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)} className="cursor-pointer">
            <rect
              x={getX(i) - innerW / Math.max(2, data.length) / 2}
              y={0}
              width={innerW / Math.max(1, data.length)}
              height={height}
              fill="transparent"
            />
            <text x={getX(i)} y={height - 6} textAnchor="middle" fontSize="10" fill={hoverIdx === i ? '#171717' : '#a3a3a3'} fontWeight={hoverIdx === i ? '600' : '400'}>
              {d.label}
            </text>
          </g>
        ))}
      </svg>

      {hoverIdx !== null && data[hoverIdx] && (
        <div
          className="absolute top-1 bg-white/95 backdrop-blur-sm border border-neutral-200 rounded-lg px-3 py-2 text-[11px] pointer-events-none z-10"
          style={{
            left: `${Math.min(72, Math.max(10, ((hoverIdx + 0.5) / data.length) * 100 - 12))}%`
          }}
        >
          <p className="font-semibold text-neutral-900 mb-1">{data[hoverIdx].label}</p>
          <div className="space-y-0.5">
            {series.map(s => (
              <div key={s.key} className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-1.5 text-neutral-500">
                  <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                  {s.label}
                </span>
                <span className="font-medium text-neutral-900 tabular-nums">{valueFormatter(data[hoverIdx][s.key])}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4 mt-2">
        {series.map(s => (
          <span key={s.key} className="inline-flex items-center gap-1.5 text-[11px] text-neutral-600">
            <span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  )
}

export function VerticalBarChart({
  data = [],
  series = [],
  height = 210,
  valueFormatter = (v) => formatINR(v, true),
  onBarClick
}) {
  const [hoverIdx, setHoverIdx] = useState(null)
  if (!data.length || !series.length) return null

  const w = 640
  const padL = 50
  const padR = 16
  const padT = 18
  const padB = 30
  const innerW = w - padL - padR
  const innerH = height - padT - padB
  const maxVal = Math.max(1, ...data.flatMap(d => series.map(s => Number(d[s.key]) || 0))) * 1.12
  const groupW = innerW / data.length
  const barW = Math.min(28, (groupW * 0.68) / series.length)

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${w} ${height}`} className="w-full overflow-visible" style={{ maxHeight: `${height}px` }}>
        {[0, 0.5, 1].map((t, i) => {
          const y = padT + innerH - t * innerH
          return (
            <g key={i}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#f1f5f9" strokeWidth="1" />
              <text x={padL - 8} y={y + 3} textAnchor="end" fontSize="10" fill="#a3a3a3">
                {valueFormatter(maxVal * t)}
              </text>
            </g>
          )
        })}

        {data.map((d, gi) => {
          const cx = padL + gi * groupW + groupW / 2
          const totalGroupBarsW = series.length * barW + (series.length - 1) * 4
          return (
            <g
              key={gi}
              onMouseEnter={() => setHoverIdx(gi)}
              onMouseLeave={() => setHoverIdx(null)}
              onClick={() => onBarClick?.(d, gi)}
              className={onBarClick ? 'cursor-pointer' : ''}
            >
              {series.map((s, si) => {
                const v = Number(d[s.key]) || 0
                const bh = Math.max(2, (v / maxVal) * innerH)
                const x = cx - totalGroupBarsW / 2 + si * (barW + 4)
                const y = padT + innerH - bh
                return (
                  <rect
                    key={s.key}
                    x={x}
                    y={y}
                    width={barW}
                    height={bh}
                    rx="4"
                    fill={s.color}
                    opacity={hoverIdx === null || hoverIdx === gi ? 1 : 0.45}
                    className="transition-all duration-200"
                  />
                )
              })}
              <text x={cx} y={height - 8} textAnchor="middle" fontSize="10" fill={hoverIdx === gi ? '#171717' : '#a3a3a3'} fontWeight={hoverIdx === gi ? '600' : '400'}>
                {d.label}
              </text>
            </g>
          )
        })}
      </svg>

      {hoverIdx !== null && data[hoverIdx] && (
        <div
          className="absolute top-1 bg-white/95 border border-neutral-200 rounded-lg px-3 py-2 text-[11px] pointer-events-none z-10"
          style={{ left: `${Math.min(72, Math.max(10, ((hoverIdx + 0.5) / data.length) * 100 - 10))}%` }}
        >
          <p className="font-semibold text-neutral-900 mb-1">{data[hoverIdx].label}</p>
          {series.map(s => (
            <div key={s.key} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-neutral-500">
                <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                {s.label}
              </span>
              <span className="font-medium text-neutral-900 tabular-nums">{valueFormatter(data[hoverIdx][s.key])}</span>
            </div>
          ))}
        </div>
      )}

      {series.length > 1 && (
        <div className="flex flex-wrap items-center gap-4 mt-2">
          {series.map(s => (
            <span key={s.key} className="inline-flex items-center gap-1.5 text-[11px] text-neutral-600">
              <span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export function PieChart360({
  slices = [],
  size = 160,
  donut = false,
  selectedKey = null,
  onSelect,
  centerLabel,
  centerValue,
  valueFormatter = (v) => formatINR(v, true)
}) {
  const [hovered, setHovered] = useState(null)
  const total = Math.max(1, slices.reduce((acc, s) => acc + (Number(s.value) || 0), 0))
  const cx = 90
  const cy = 90
  const r = 74
  let cumulative = -90

  const describeWedge = (startDeg, endDeg) => {
    const diff = endDeg - startDeg
    if (diff >= 359.99) {
      return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
    }
    const rad1 = (startDeg * Math.PI) / 180
    const rad2 = (endDeg * Math.PI) / 180
    const x1 = cx + r * Math.cos(rad1)
    const y1 = cy + r * Math.sin(rad1)
    const x2 = cx + r * Math.cos(rad2)
    const y2 = cy + r * Math.sin(rad2)
    const largeArc = diff > 180 ? 1 : 0
    return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`
  }

  const activeSlice = hovered ? slices.find(s => s.key === hovered) : null

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 180 180" className="w-full h-full">
          {slices.map(s => {
            const val = Number(s.value) || 0
            if (val <= 0) return null
            const sweep = (val / total) * 360
            const start = cumulative
            const end = cumulative + sweep
            cumulative = end
            const isSel = selectedKey === s.key
            const isHov = hovered === s.key
            return (
              <path
                key={s.key}
                d={describeWedge(start, end)}
                fill={s.color}
                stroke="#ffffff"
                strokeWidth="2"
                className="cursor-pointer transition-all duration-200"
                style={{
                  transformOrigin: `${cx}px ${cy}px`,
                  transform: isHov || isSel ? 'scale(1.045)' : 'scale(1)',
                  opacity: selectedKey && selectedKey !== 'ALL' && !isSel ? 0.42 : 1
                }}
                onMouseEnter={() => setHovered(s.key)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onSelect?.(s.key)}
              />
            )
          })}
          {donut && <circle cx={cx} cy={cy} r="44" fill="#ffffff" />}
        </svg>
        {donut && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-2">
            <span className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">
              {activeSlice ? activeSlice.label : (centerLabel || 'Total')}
            </span>
            <span className="text-sm font-semibold text-neutral-900 tabular-nums mt-0.5">
              {activeSlice ? valueFormatter(activeSlice.value) : (centerValue || valueFormatter(total))}
            </span>
          </div>
        )}
      </div>

      <div className="flex-1 w-full space-y-2">
        {slices.map(s => {
          const pct = Math.round(((Number(s.value) || 0) / total) * 100)
          const isSel = selectedKey === s.key
          return (
            <button
              key={s.key}
              onClick={() => onSelect?.(s.key)}
              onMouseEnter={() => setHovered(s.key)}
              onMouseLeave={() => setHovered(null)}
              className={`w-full flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                isSel ? 'bg-neutral-100' : 'hover:bg-neutral-50'
              }`}
            >
              <span className="flex items-center gap-2 text-xs text-neutral-700 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: s.color }} />
                <span className="truncate font-medium">{s.label}</span>
              </span>
              <span className="flex items-center gap-2 shrink-0 text-xs tabular-nums">
                <span className="font-semibold text-neutral-900">{valueFormatter(s.value)}</span>
                <span className="text-[10px] text-neutral-400 w-8 text-right">{pct}%</span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function HorizontalBarList({ items = [], valueFormatter = (v) => formatINR(v, true) }) {
  const max = Math.max(1, ...items.map(i => Number(i.value) || 0))
  const total = Math.max(1, items.reduce((a, i) => a + (Number(i.value) || 0), 0))
  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const val = Number(item.value) || 0
        const pct = Math.round((val / max) * 100)
        const share = Math.round((val / total) * 100)
        return (
          <div key={item.label || idx} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-neutral-700 font-medium truncate">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: item.color || '#10b981' }} />
                <span className="truncate">{item.label}</span>
              </span>
              <span className="flex items-center gap-2 tabular-nums shrink-0">
                <span className="font-semibold text-neutral-900">{valueFormatter(val)}</span>
                <span className="text-[10px] text-neutral-400 w-8 text-right">{share}%</span>
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden">
              <div
                className="h-full rounded-full animate-grow-x"
                style={{ width: `${Math.max(4, pct)}%`, background: item.color || '#10b981' }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function Sparkline({ points = [], color = '#10b981', height = 34 }) {
  if (!points.length) return null
  const w = 140
  const max = Math.max(...points)
  const min = Math.min(...points)
  const range = Math.max(1, max - min)
  const coords = points.map((p, i) => {
    const x = points.length === 1 ? w / 2 : (i / (points.length - 1)) * w
    const y = 4 + (1 - (p - min) / range) * (height - 8)
    return `${x},${y}`
  })
  const area = `M 0,${height} L ${coords.join(' L ')} L ${w},${height} Z`
  return (
    <svg viewBox={`0 0 ${w} ${height}`} className="w-full h-9 overflow-visible">
      <path d={area} fill={color} opacity="0.12" />
      <polyline fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={coords.join(' ')} />
    </svg>
  )
}

export function SegmentedBar({ segments = [] }) {
  const total = Math.max(1, segments.reduce((a, s) => a + (Number(s.value) || 0), 0))
  return (
    <div className="flex h-2 w-full rounded-full overflow-hidden bg-neutral-100 gap-0.5">
      {segments.map((s, i) => {
        const w = ((Number(s.value) || 0) / total) * 100
        if (w <= 0) return null
        return (
          <div
            key={s.label || i}
            className="h-full animate-grow-x"
            style={{ width: `${w}%`, background: s.color }}
            title={`${s.label}: ${formatINR(s.value)} (${Math.round(w)}%)`}
          />
        )
      })}
    </div>
  )
}

