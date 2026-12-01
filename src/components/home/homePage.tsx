'use client'

import { IconFilter } from '@tabler/icons-react'
import dynamic from 'next/dynamic'
import type { ReactElement } from 'react'
import { useEffect, useMemo, useState } from 'react'
import Stats from '@/components/home/stats'
import TreatmentTable from '@/components/home/treatmentTable'
import { treatmentCalendarYear } from '@/lib/helpers'
import { useTreatmentsQuery } from '@/lib/hooks/useTreatmentsQuery'

const Chart = dynamic(() => import('@/components/home/chart'), {
  ssr: false,
  loading: () => (
    <div
      className='surface h-[304px] w-full animate-pulse p-4 sm:p-5'
      aria-hidden='true'
    />
  ),
})

const ALL_TIME = 'All time'

const HomePage = (): ReactElement => {
  const { data, isLoading, isError, error, refetch } = useTreatmentsQuery()

  const treatmentYears = useMemo(
    () =>
      data
        ? data
            .filter((d) => d?.date)
            .map((d) => treatmentCalendarYear(d.date))
            .filter((year): year is number => year !== null)
            .filter((item, index, arr) => arr.indexOf(item) === index)
            .sort((a, b) => b - a)
        : [],
    [data]
  )

  const currentYear = new Date().getFullYear().toString()
  const [filterYear, setFilterYear] = useState(currentYear)
  const [hasChosenYear, setHasChosenYear] = useState(false)

  // If the current year has no entries yet, fall back once to the most recent
  // year with data so returning users don't land on an all-zero dashboard.
  useEffect(() => {
    if (isLoading || hasChosenYear || treatmentYears.length === 0) {
      return
    }
    const currentYearNum = Number.parseInt(currentYear, 10)
    if (!treatmentYears.includes(currentYearNum)) {
      setFilterYear(String(treatmentYears[0]))
    }
  }, [isLoading, hasChosenYear, treatmentYears, currentYear])

  const handleYearChange = (nextYear: string) => {
    setHasChosenYear(true)
    setFilterYear(nextYear)
  }

  return (
    <>
      <div className='flex flex-col gap-3 pb-6 sm:flex-row sm:items-end sm:justify-between'>
        <div>
          <h1 className='m-0 font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl'>
            Dashboard
          </h1>
          <p className='mt-1 text-sm text-slate'>
            Showing insights, monthly activity, and logs for{' '}
            <span className='font-medium text-ink'>
              {filterYear === ALL_TIME ? 'all time' : filterYear}
            </span>
            .
          </p>
        </div>
        <div className='flex items-center gap-2 self-start sm:self-auto'>
          <IconFilter size={16} className='text-slate' aria-hidden='true' />
          <select
            aria-label='Filter by year'
            className='field min-h-[40px] w-auto py-2 text-sm'
            disabled={treatmentYears.length < 1}
            value={filterYear}
            onChange={(e) => handleYearChange(e.target.value)}
          >
            <option value={ALL_TIME}>{ALL_TIME}</option>
            {!treatmentYears.includes(Number.parseInt(currentYear, 10)) && (
              <option value={currentYear} key={currentYear}>
                {currentYear}
              </option>
            )}
            {treatmentYears.map((year) => (
              <option value={year.toString()} key={year}>
                {year}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isError || error ? (
        <div className='note note-urgent flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <div>
            <div className='note-title'>Couldn't load your treatments</div>
            <p className='text-sm text-slate'>
              The database didn't respond. Try again or refresh the page.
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
      ) : (
        <>
          <section aria-labelledby='insights-heading'>
            <h2
              id='insights-heading'
              className='m-0 pb-3 font-sans text-lg font-medium tracking-tight text-ink'
            >
              Insights
            </h2>
            <Stats filterYear={filterYear} />
          </section>

          <section aria-labelledby='overview-heading' className='mt-12'>
            <h2
              id='overview-heading'
              className='font-sans text-lg font-medium tracking-tight text-ink'
            >
              Annual overview ({filterYear})
            </h2>
            <p className='mt-1 text-sm text-slate'>
              {filterYear === ALL_TIME
                ? 'Monthly totals across all years. Select a category to isolate it.'
                : 'Monthly treatments stacked by type. Select a category to isolate it.'}
            </p>
            <div className='home-annual-chart mt-4'>
              <Chart filterYear={filterYear} />
            </div>
          </section>

          <section aria-labelledby='treatments-heading' className='mt-12'>
            <h2
              id='treatments-heading'
              className='font-sans text-lg font-medium tracking-tight text-ink'
            >
              Treatments
            </h2>
            <div className='mt-4'>
              <TreatmentTable
                filterYear={filterYear}
                showFilters
                onShowAllTime={() => handleYearChange(ALL_TIME)}
              />
            </div>
          </section>
        </>
      )}
    </>
  )
}

export default HomePage
