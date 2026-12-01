import { type ReactElement, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { TreatmentTypeEnum } from '@/lib/db/treatments'
import { filterTreatments } from '@/lib/helpers'
import { useTreatmentsQuery } from '@/lib/hooks/useTreatmentsQuery'
import { TREATMENT_TYPE_STYLES } from '@/lib/treatmentStyles'

type ChartSeriesKey = 'bleed' | 'prophy' | 'preventative' | 'antibody'

type ChartDataEntry = {
  month: string
  bleed: number
  prophy: number
  preventative: number
  antibody: number
}

interface ChartProps {
  filterYear: string
}

// Bleed stays anchored to y=0 for easy month-to-month comparison, with calm
// clinical slate steps stacked cleanly above it.
const CHART_SERIES = [
  { key: 'bleed' as const, type: TreatmentTypeEnum.BLEED },
  { key: 'prophy' as const, type: TreatmentTypeEnum.PROPHY },
  { key: 'preventative' as const, type: TreatmentTypeEnum.PREVENTATIVE },
  { key: 'antibody' as const, type: TreatmentTypeEnum.ANTIBODY },
]

interface TooltipPayloadItem {
  dataKey?: string
  value?: number
}

interface RoundedSegmentProps {
  x?: number
  y?: number
  width?: number
  height?: number
  fill?: string
}

/** Draws a capsule-rounded bar segment with a genuine 2px vertical gap so stacked segments never touch or clash. */
function RoundedBarSegment({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  fill,
}: RoundedSegmentProps): ReactElement | null {
  if (height <= 0 || width <= 0) {
    return null
  }

  const gapInset = height > 4 ? 1 : 0
  const insetY = y + gapInset
  const insetHeight = Math.max(height - gapInset * 2, 2)
  const radius = Math.min(4, insetHeight / 2, width / 2)

  return (
    <rect
      x={x}
      y={insetY}
      width={width}
      height={insetHeight}
      rx={radius}
      ry={radius}
      fill={fill}
    />
  )
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: string
}): ReactElement | null {
  if (!active || !payload?.length) {
    return null
  }

  const rows = CHART_SERIES.map((series) => {
    const match = payload.find((item) => item.dataKey === series.key)
    const count = Number(match?.value ?? 0)
    return {
      ...series,
      count,
      meta: TREATMENT_TYPE_STYLES[series.type],
    }
  }).filter((row) => row.count > 0)

  const total = rows.reduce((sum, row) => sum + row.count, 0)

  return (
    <div className='surface min-w-[168px] px-3 py-2.5 text-xs shadow-md'>
      <div className='flex items-center justify-between gap-4 border-b border-line pb-1.5 font-medium text-ink'>
        <span>{label}</span>
        <span className='font-mono'>
          {total} {total === 1 ? 'log' : 'logs'}
        </span>
      </div>
      {rows.length === 0 ? (
        <div className='pt-1.5 text-slate'>No treatments</div>
      ) : (
        <ul className='mt-1.5 space-y-1'>
          {rows.map((row) => (
            <li
              key={row.key}
              className='flex items-center justify-between gap-4 text-slate'
            >
              <span className='inline-flex items-center gap-1.5'>
                <span className={`h-2 w-2 rounded-full ${row.meta.dotClass}`} />
                {row.meta.label}
              </span>
              <span className='font-mono font-medium text-ink'>
                {row.count}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function Chart(props: ChartProps): ReactElement {
  const { filterYear } = props
  const { data, isLoading } = useTreatmentsQuery()
  const [activeSeries, setActiveSeries] = useState<ChartSeriesKey | null>(null)

  if (isLoading) {
    return (
      <div
        className='surface flex h-[304px] w-full flex-col justify-between p-4 sm:p-5'
        aria-hidden='true'
      >
        <div className='flex gap-2 animate-pulse'>
          <div className='h-7 w-20 rounded-full bg-line/70' />
          <div className='h-7 w-22 rounded-full bg-line/70' />
          <div className='h-7 w-28 rounded-full bg-line/70' />
        </div>
        <div className='flex h-[210px] items-end gap-3 animate-pulse sm:gap-5'>
          {[42, 68, 54, 82, 48, 72, 60, 44, 76, 52, 64, 38].map((pct, i) => (
            <div
              key={`bar-skeleton-${
                // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton bars
                i
              }`}
              className='mx-auto w-full max-w-[24px] rounded-md bg-line/70'
              style={{ height: `${pct}%` }}
            />
          ))}
        </div>
      </div>
    )
  }

  const filteredTreatments = filterTreatments(data, filterYear)

  if (filteredTreatments.length === 0) {
    return (
      <div className='surface flex h-[304px] w-full flex-col items-center justify-center px-6 text-center'>
        <p className='text-sm font-medium text-ink'>
          No chart data for{' '}
          {filterYear === 'All time' ? 'any year' : filterYear}
        </p>
        <p className='mt-1 text-sm text-slate'>
          Logged treatments will appear here grouped by month.
        </p>
      </div>
    )
  }

  const bleeds = filteredTreatments
    .filter((entry) => entry.type === TreatmentTypeEnum.BLEED)
    .map((bleed) => bleed.date)

  const preventative = filteredTreatments
    .filter((entry) => entry.type === TreatmentTypeEnum.PREVENTATIVE)
    .map((item) => item.date)

  const prophy = filteredTreatments
    .filter((entry) => entry.type === TreatmentTypeEnum.PROPHY)
    .map((item) => item.date)

  const antibody = filteredTreatments
    .filter((entry) => entry.type === TreatmentTypeEnum.ANTIBODY)
    .map((item) => item.date)

  const totals: Record<ChartSeriesKey, number> = {
    bleed: bleeds.length,
    prophy: prophy.length,
    preventative: preventative.length,
    antibody: antibody.length,
  }

  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ]

  const chartData: ChartDataEntry[] = monthNames.map((month) => ({
    month,
    bleed: 0,
    prophy: 0,
    preventative: 0,
    antibody: 0,
  }))

  const distributeTreatments = (treatments: string[], type: ChartSeriesKey) => {
    for (const treatment of treatments) {
      const monthIndex = Number.parseInt(treatment.split('-')[1], 10) - 1
      if (monthIndex >= 0 && monthIndex < 12) {
        chartData[monthIndex][type] = chartData[monthIndex][type] + 1
      }
    }
  }

  distributeTreatments(bleeds, 'bleed')
  distributeTreatments(prophy, 'prophy')
  distributeTreatments(preventative, 'preventative')
  distributeTreatments(antibody, 'antibody')

  const visibleSeries = activeSeries
    ? CHART_SERIES.filter((series) => series.key === activeSeries)
    : CHART_SERIES

  const maxY = Math.max(
    ...chartData.map((entry) =>
      visibleSeries.reduce((sum, series) => sum + entry[series.key], 0)
    ),
    1
  )

  const toggleSeries = (key: ChartSeriesKey) => {
    setActiveSeries((current) => (current === key ? null : key))
  }

  return (
    <div className='surface w-full px-3 pt-4 pb-3 sm:px-5 sm:pt-5'>
      <div className='mb-4 flex flex-wrap items-center justify-between gap-2'>
        <fieldset
          aria-label='Filter chart by treatment type'
          className='m-0 flex flex-wrap items-center gap-1.5 border-0 p-0'
        >
          {CHART_SERIES.map((series) => {
            const meta = TREATMENT_TYPE_STYLES[series.type]
            const count = totals[series.key]
            const isSelected = activeSeries === series.key
            const isDimmed = activeSeries !== null && !isSelected

            return (
              <button
                key={series.key}
                type='button'
                aria-pressed={isSelected}
                onClick={() => toggleSeries(series.key)}
                className={`inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-all ${
                  isSelected
                    ? 'bg-paper text-ink ring-1 ring-ink/25'
                    : 'bg-paper/60 text-slate hover:bg-paper hover:text-ink'
                } ${isDimmed ? 'opacity-45' : count === 0 ? 'opacity-60' : ''}`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${meta.dotClass}`}
                  aria-hidden='true'
                />
                <span>{meta.label}</span>
                <span className='font-mono text-[11px] text-ink/80'>
                  {count}
                </span>
              </button>
            )
          })}
        </fieldset>

        {activeSeries ? (
          <button
            type='button'
            onClick={() => setActiveSeries(null)}
            className='cursor-pointer text-xs font-medium text-slate transition-colors hover:text-ink'
          >
            Show all
          </button>
        ) : null}
      </div>

      <ResponsiveContainer width='100%' height={236}>
        <BarChart
          data={chartData}
          barCategoryGap='24%'
          margin={{ top: 6, right: 6, left: 0, bottom: 0 }}
        >
          <CartesianGrid
            stroke='var(--color-line)'
            strokeDasharray='2 4'
            strokeOpacity={0.85}
            vertical={false}
          />
          <XAxis
            dataKey='month'
            axisLine={false}
            tickLine={false}
            tickMargin={8}
            tick={{ fill: 'var(--color-slate)', fontSize: 12 }}
          />
          <YAxis
            domain={[0, maxY]}
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            width={28}
            tick={{
              fill: 'var(--color-slate)',
              fontSize: 11,
              fontFamily: 'var(--font-mono)',
            }}
          />
          <Tooltip
            cursor={{ fill: 'var(--color-paper)', fillOpacity: 0.7, radius: 8 }}
            content={<ChartTooltip />}
          />
          {visibleSeries.map((series) => (
            <Bar
              key={series.key}
              dataKey={series.key}
              stackId='a'
              maxBarSize={26}
              fill={TREATMENT_TYPE_STYLES[series.type].chartColor}
              shape={<RoundedBarSegment />}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
