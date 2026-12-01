import type { ReactElement } from 'react'
import _ from 'underscore'
import StatCard from '@/components/home/statCard'
import { TreatmentTypeEnum } from '@/lib/db/treatments'
import { filterTreatments } from '@/lib/helpers'
import { useTreatmentsQuery } from '@/lib/hooks/useTreatmentsQuery'

const COST_OF_FACTOR = 1.66

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

interface StatsProps {
  filterYear: string
}

export default function Stats(props: StatsProps): ReactElement {
  const { filterYear } = props
  const { data, isLoading, isError, error, refetch } = useTreatmentsQuery()

  const filteredTreatments = filterTreatments(data, filterYear)

  if (isLoading) {
    return (
      <div className='grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4'>
        <StatCard value='' label='' loading />
        <StatCard value='' label='' loading />
        <StatCard value='' label='' loading />
        <StatCard value='' label='' loading />
        <StatCard value='' label='' loading />
        <StatCard value='' label='' loading />
        <StatCard value='' label='' loading />
      </div>
    )
  }

  if (isError || error) {
    return (
      <div className='note note-urgent flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <div className='note-title'>Couldn't load insights</div>
          <p className='text-sm text-slate'>
            The database didn't respond. Try again in a moment.
          </p>
        </div>
        <button
          type='button'
          onClick={() => refetch()}
          className='btn btn-secondary btn-sm shrink-0 self-start sm:self-center'
        >
          Try again
        </button>
      </div>
    )
  }

  const numberOfTreatments = filteredTreatments.length
  const affectedAreas = filteredTreatments.map((entry) => entry.sites)
  const causes = filteredTreatments.map((entry) => entry.cause)
  const numberOfBleeds = filteredTreatments.filter(
    (entry) => entry.type === TreatmentTypeEnum.BLEED
  ).length

  let mostAffectedArea: string | undefined
  let biggestCause: string | undefined
  try {
    const areaResult = _.chain(affectedAreas)
      .compact()
      .countBy()
      .pairs()
      .max(_.last)
      .head()
      .value()
    mostAffectedArea = typeof areaResult === 'string' ? areaResult : undefined
  } catch (err) {
    if (err instanceof Error) {
      throw err
    }
    throw new Error('Unknown error calculating most affected area')
  }

  try {
    const causeResult = _.chain(causes)
      .compact()
      .countBy()
      .pairs()
      .max(_.last)
      .head()
      .value()
    biggestCause = typeof causeResult === 'string' ? causeResult : undefined
  } catch (err) {
    if (err instanceof Error) {
      throw err
    }
    throw new Error('Unknown error calculating biggest cause')
  }

  const consecutiveProphyTreatments = (): number => {
    let longestStreak = 0
    let currentStreak = 0

    for (const entry of filteredTreatments) {
      const isProphy = entry.type === TreatmentTypeEnum.PROPHY

      if (isProphy) {
        currentStreak++
      } else {
        currentStreak = 0
      }

      if (currentStreak > longestStreak) {
        longestStreak = currentStreak
      }
    }

    return longestStreak
  }

  const totalUnits = filteredTreatments.reduce(
    (sum, entry) => sum + (entry.medication.units || 0),
    0
  )
  const estimatedTotalCost = totalUnits * COST_OF_FACTOR
  const costLabel =
    filterYear === 'All time'
      ? 'Estimated cost (all time)'
      : `Estimated cost (${filterYear})`

  return (
    <div className='grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4'>
      <StatCard value={numberOfTreatments} label='Treatments' />
      <StatCard
        value={numberOfBleeds}
        label='Bleeds'
        accent={
          numberOfBleeds > 0
            ? 'bleed'
            : numberOfTreatments > 0
              ? 'clear'
              : 'none'
        }
        sublabel={
          numberOfBleeds === 0 && numberOfTreatments > 0
            ? 'Bleed-free'
            : undefined
        }
      />
      <StatCard
        value={consecutiveProphyTreatments()}
        label='Consecutive prophy treatments'
      />
      <StatCard
        value={mostAffectedArea || '—'}
        label='Most affected area'
        sublabel={mostAffectedArea ? undefined : 'No bleed sites logged'}
        muted={!mostAffectedArea}
      />
      <StatCard
        value={biggestCause || '—'}
        label='Biggest cause'
        sublabel={biggestCause ? undefined : 'No bleed causes logged'}
        muted={!biggestCause}
      />
      <StatCard
        value={`${totalUnits.toLocaleString()} IU`}
        label='Units of factor'
      />
      {/* Factor cost estimates range between $1.19 and $1.66 per IU:
          https://www.ashclinicalnews.org/spotlight/feature-articles/high-price-hemophilia/ */}
      <StatCard
        value={currencyFormatter.format(estimatedTotalCost)}
        label={costLabel}
        sublabel='~$1.66 / IU'
      />
    </div>
  )
}
