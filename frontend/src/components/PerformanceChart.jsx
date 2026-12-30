import { useId, useMemo, useState } from 'react'
import { BarChart3, AlertCircle } from 'lucide-react'
import EmptyState from './EmptyState'
import StatusBadge from './StatusBadge'

const SVG_WIDTH = 700
const SVG_HEIGHT = 200
const PAD_Y = 12

function buildSmoothPath(points) {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`

  let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`
  for (let i = 0; i < points.length - 1; i += 1) {
    const current = points[i]
    const next = points[i + 1]
    const controlX = ((current.x + next.x) / 2).toFixed(2)
    path += ` C ${controlX} ${current.y.toFixed(2)}, ${controlX} ${next.y.toFixed(2)}, ${next.x.toFixed(2)} ${next.y.toFixed(2)}`
  }
  return path
}

function formatMetricValue(metric, value) {
  if (value === null || value === undefined) return 'Unavailable'
  if (metric === 'engagement') {
    return `${Number(value).toFixed(1)}%`
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}K`
  }
  return String(value)
}

export default function PerformanceChart({
  data = [],
  available = false,
  loading = false,
  error = null,
  onRetry,
  title = 'Channel Performance',
  subtitle = 'Real analytics time-series from connected YouTube channels',
}) {
  const gradientId = useId()
  const [metric, setMetric] = useState('views')
  const [activeIndex, setActiveIndex] = useState(0)

  const hasData = available && Array.isArray(data) && data.length > 0

  const chartModel = useMemo(() => {
    if (!hasData) {
      return {
        points: [],
        linePath: '',
        areaPath: '',
        yTicks: [],
        summaryValue: 'Unavailable',
      }
    }

    const values = data.map((item) => Number(item[metric] ?? 0))
    const maxRaw = Math.max(...values)
    const minRaw = Math.min(...values)

    const yMax =
      metric === 'engagement'
        ? Math.ceil((maxRaw + 0.6) * 2) / 2
        : Math.max(100, Math.ceil((maxRaw * 1.15) / 100) * 100)
    const yMin =
      metric === 'engagement'
        ? Math.max(0, Math.floor((minRaw - 0.8) * 2) / 2)
        : 0

    const range = Math.max(yMax - yMin, 1)
    const innerHeight = SVG_HEIGHT - PAD_Y * 2
    const baselineY = SVG_HEIGHT - PAD_Y

    const points = data.map((item, idx) => {
      const ratioX = (idx + 0.5) / data.length
      const x = ratioX * SVG_WIDTH
      const val = Number(item[metric] ?? 0)
      const normalizedY = (val - yMin) / range
      const y = baselineY - normalizedY * innerHeight
      return {
        ...item,
        x,
        y,
        xPercent: ratioX * 100,
        yPercent: (y / SVG_HEIGHT) * 100,
        value: val,
      }
    })

    const linePath = buildSmoothPath(points)
    const areaPath =
      points.length > 0
        ? `${linePath} L ${points[points.length - 1].x.toFixed(2)} ${baselineY.toFixed(2)} L ${points[0].x.toFixed(2)} ${baselineY.toFixed(2)} Z`
        : ''

    const tickSteps = 3
    const yTicks = Array.from({ length: tickSteps + 1 }, (_, index) => {
      const fraction = index / tickSteps
      const tickValue = yMax - fraction * range
      const y = PAD_Y + fraction * innerHeight
      return {
        label: formatMetricValue(metric, tickValue),
        y,
        yPercent: (y / SVG_HEIGHT) * 100,
      }
    })

    const summaryValue =
      metric === 'views'
        ? formatMetricValue(
            'views',
            values.reduce((acc, val) => acc + val, 0),
          )
        : `${(values.reduce((acc, val) => acc + val, 0) / values.length).toFixed(1)}%`

    return { points, linePath, areaPath, yTicks, summaryValue }
  }, [data, hasData, metric])

  const safeIndex = Math.min(activeIndex, Math.max(chartModel.points.length - 1, 0))
  const activePoint = chartModel.points[safeIndex] ?? null
  const strokeColor = metric === 'views' ? '#6366f1' : '#10b981'

  return (
    <section
      aria-label={title}
      className="surface-card card-elevation flex flex-col rounded-xl border border-hairline"
    >
      <div className="flex flex-col gap-3 border-b border-hairline px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-100">
              {title}
            </h2>
            <StatusBadge
              status={
                loading
                  ? 'disconnected'
                  : error
                    ? 'unavailable'
                    : hasData
                      ? 'live'
                      : 'unavailable'
              }
              label={
                loading
                  ? 'Checking'
                  : error
                    ? 'Backend Unavailable'
                    : hasData
                      ? 'YouTube Connected'
                      : 'Unavailable'
              }
            />
          </div>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{subtitle}</p>
        </div>

        {hasData && (
          <div
            role="group"
            aria-label="Chart metric selector"
            className="inline-flex shrink-0 self-start rounded-lg border border-hairline surface-subtle p-0.5 sm:self-auto"
          >
            <button
              type="button"
              onClick={() => setMetric('views')}
              aria-pressed={metric === 'views'}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                metric === 'views'
                  ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Views
            </button>
            <button
              type="button"
              onClick={() => setMetric('engagement')}
              aria-pressed={metric === 'engagement'}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                metric === 'engagement'
                  ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Engagement
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-center p-5">
        {loading ? (
          <div className="space-y-3 py-8">
            <div className="h-5 w-40 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-44 w-full animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />
          </div>
        ) : error ? (
          <EmptyState
            icon={AlertCircle}
            badgeLabel="Backend Unavailable"
            badgeStatus="unavailable"
            title="Unable to verify analytics availability"
            description={error}
            onAction={onRetry}
            actionLabel={onRetry ? 'Retry Connection' : undefined}
          />
        ) : !hasData ? (
          <EmptyState
            icon={BarChart3}
            badgeLabel="YouTube Channel Not Connected"
            badgeStatus="disconnected"
            title="Analytics not available"
            description="Connect a YouTube channel in a future milestone to ingest genuine views, retention, and engagement trends. No sample metrics are displayed."
            action={{ label: 'View Channels Status', to: '/channels' }}
          />
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  {metric === 'views' ? 'Total Views' : 'Average Engagement'}
                </span>
                <p className="mt-0.5 text-2xl font-semibold tracking-tight tabular-nums text-zinc-950 dark:text-zinc-50">
                  {chartModel.summaryValue}
                </p>
              </div>

              {activePoint && (
                <div className="inline-flex items-center gap-2 rounded-lg border border-hairline surface-subtle px-3 py-1.5 text-xs">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: strokeColor }}
                    aria-hidden="true"
                  />
                  <span className="font-medium text-zinc-700 dark:text-zinc-200">
                    {activePoint.fullDay ?? activePoint.day}:
                  </span>
                  <span className="font-semibold tabular-nums text-zinc-950 dark:text-white">
                    {formatMetricValue(metric, activePoint.value)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <div className="relative h-48 w-10 shrink-0 sm:h-56">
                {chartModel.yTicks.map((tick) => (
                  <span
                    key={tick.label}
                    style={{ top: `${tick.yPercent}%` }}
                    className="absolute right-0 -translate-y-1/2 text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500"
                  >
                    {tick.label}
                  </span>
                ))}
              </div>

              <div className="min-w-0 flex-1">
                <div className="relative h-48 w-full sm:h-56">
                  <svg
                    viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
                    preserveAspectRatio="none"
                    className="block h-full w-full"
                    role="img"
                    aria-label={`Channel analytics ${metric} line chart`}
                  >
                    <defs>
                      <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={strokeColor} stopOpacity="0.26" />
                        <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {chartModel.yTicks.map((tick) => (
                      <line
                        key={tick.label}
                        x1={0}
                        x2={SVG_WIDTH}
                        y1={tick.y}
                        y2={tick.y}
                        stroke="currentColor"
                        strokeDasharray="4 4"
                        vectorEffect="non-scaling-stroke"
                        className="text-zinc-200 dark:text-zinc-800"
                      />
                    ))}

                    {activePoint && (
                      <line
                        x1={activePoint.x}
                        x2={activePoint.x}
                        y1={PAD_Y}
                        y2={SVG_HEIGHT - PAD_Y}
                        stroke={strokeColor}
                        strokeOpacity="0.4"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                        vectorEffect="non-scaling-stroke"
                      />
                    )}

                    {chartModel.areaPath && (
                      <path d={chartModel.areaPath} fill={`url(#${gradientId})`} />
                    )}

                    {chartModel.linePath && (
                      <path
                        d={chartModel.linePath}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    )}
                  </svg>

                  <div className="pointer-events-none absolute inset-0">
                    {chartModel.points.map((point, index) => {
                      const isSelected = index === safeIndex
                      return (
                        <span
                          key={point.day}
                          style={{
                            left: `${point.xPercent}%`,
                            top: `${point.yPercent}%`,
                          }}
                          className="absolute -translate-x-1/2 -translate-y-1/2"
                        >
                          {isSelected && (
                            <span
                              className="absolute inset-0 -m-1.5 rounded-full opacity-20"
                              style={{ backgroundColor: strokeColor }}
                            />
                          )}
                          <span
                            className={`relative block rounded-full border-2 transition-transform duration-150 ${
                              isSelected ? 'h-3 w-3 scale-110' : 'h-2 w-2'
                            }`}
                            style={{
                              backgroundColor: strokeColor,
                              borderColor: 'var(--surface-card)',
                            }}
                          />
                        </span>
                      )
                    })}
                  </div>

                  <div
                    className="absolute inset-0 grid"
                    style={{
                      gridTemplateColumns: `repeat(${Math.max(chartModel.points.length, 1)}, minmax(0, 1fr))`,
                    }}
                  >
                    {chartModel.points.map((point, index) => (
                      <button
                        key={point.day}
                        type="button"
                        aria-label={`${point.fullDay ?? point.day}: ${formatMetricValue(metric, point.value)}`}
                        onMouseEnter={() => setActiveIndex(index)}
                        onFocus={() => setActiveIndex(index)}
                        onClick={() => setActiveIndex(index)}
                        className="h-full w-full cursor-pointer bg-transparent focus-visible:ring-1 focus-visible:ring-indigo-500/60 focus-visible:outline-none"
                      />
                    ))}
                  </div>
                </div>

                <div
                  className="mt-2 grid"
                  style={{
                    gridTemplateColumns: `repeat(${Math.max(chartModel.points.length, 1)}, minmax(0, 1fr))`,
                  }}
                >
                  {chartModel.points.map((point, index) => {
                    const isSelected = index === safeIndex
                    return (
                      <button
                        key={point.day}
                        type="button"
                        onClick={() => setActiveIndex(index)}
                        onFocus={() => setActiveIndex(index)}
                        className={`rounded-md py-1 text-center text-xs font-medium tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none ${
                          isSelected
                            ? 'bg-zinc-100 text-zinc-950 dark:bg-white/[0.08] dark:text-zinc-100'
                            : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                        }`}
                      >
                        {point.day}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
