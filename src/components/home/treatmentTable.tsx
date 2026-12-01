'use client'

import {
  IconChevronDown,
  IconChevronUp,
  IconSearch,
  IconSelector,
  IconX,
} from '@tabler/icons-react'
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type PaginationState,
  type Row,
  type SortingState,
  useReactTable,
} from '@tanstack/react-table'
import { format, isValid, parseISO } from 'date-fns'
import type { ReactElement } from 'react'
import { useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { Popup } from '@/components/shared/popup'
import { useAuth } from '@/lib/auth'
import type { TreatmentType, TreatmentTypeOptions } from '@/lib/db/treatments'
import { filterTreatments } from '@/lib/helpers'
import { useTreatmentMutations } from '@/lib/hooks/useTreatmentMutations'
import { useTreatmentsQuery } from '@/lib/hooks/useTreatmentsQuery'
import { openTreatmentDialog } from '@/lib/treatmentDialog'
import {
  getTreatmentTypeMeta,
  TREATMENT_TYPE_ORDER,
  TREATMENT_TYPE_STYLES,
} from '@/lib/treatmentStyles'
import ActionMenu from './actionMenu'

interface TreatmentTableProps {
  limit?: number
  uid?: string
  filterYear: string
  // Pre-fetched treatments (e.g. emergency page via API). Skips the client query.
  treatments?: TreatmentType[]
  showFilters?: boolean
  onShowAllTime?: () => void
}

function formatTreatmentDate(dateString: string): string {
  const parsed = parseISO(dateString)
  if (!isValid(parsed)) {
    return dateString || '—'
  }
  return format(parsed, 'MMM d, yyyy')
}

export default function TreatmentTable(
  props: TreatmentTableProps
): ReactElement {
  const {
    limit,
    uid,
    filterYear,
    treatments: preloadedTreatments,
    showFilters = false,
    onShowAllTime,
  } = props
  const query = useTreatmentsQuery({
    limit,
    uid,
    enabled: !preloadedTreatments,
  })
  const treatments = preloadedTreatments ?? query.data
  const isLoading = preloadedTreatments ? false : query.isLoading
  const isError = preloadedTreatments ? false : query.isError
  const error = preloadedTreatments ? null : query.error

  const { user } = useAuth()
  const { deleteTreatment } = useTreatmentMutations()
  const [deleteTarget, setDeleteTarget] = useState<TreatmentType | null>(null)
  const [typeFilter, setTypeFilter] = useState<'ALL' | TreatmentTypeOptions>(
    'ALL'
  )
  const [searchQuery, setSearchQuery] = useState('')
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'date', desc: true },
  ])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 25,
  })

  const yearFilteredTreatments = useMemo(
    () => filterTreatments(treatments, filterYear),
    [treatments, filterYear]
  )

  const filteredTreatments = useMemo(() => {
    let result = yearFilteredTreatments

    if (showFilters && typeFilter !== 'ALL') {
      result = result.filter((entry) => entry.type === typeFilter)
    }

    const needle = showFilters ? searchQuery.trim().toLowerCase() : ''
    if (needle) {
      result = result.filter((entry) => {
        const meta = getTreatmentTypeMeta(entry.type)
        return (
          entry.sites?.toLowerCase().includes(needle) ||
          entry.cause?.toLowerCase().includes(needle) ||
          entry.medication?.brand?.toLowerCase().includes(needle) ||
          entry.medication?.lot?.toLowerCase().includes(needle) ||
          meta.label.toLowerCase().includes(needle) ||
          entry.date?.toLowerCase().includes(needle)
        )
      })
    }

    return result
  }, [yearFilteredTreatments, showFilters, typeFilter, searchQuery])

  const hasActiveLocalFilters =
    showFilters && (typeFilter !== 'ALL' || searchQuery.trim().length > 0)

  const isLoggedInUser = Boolean(user && (!uid || uid === user.uid))

  const requestDeleteRow = (treatment: TreatmentType) => {
    setDeleteTarget(treatment)
  }

  const confirmDeleteRow = () => {
    if (!deleteTarget?.uid) {
      return
    }
    deleteTreatment({
      uid: deleteTarget.uid,
      userUid: user?.uid || '',
    })
    setDeleteTarget(null)
  }

  const editRow = (treatment: TreatmentType) => {
    if (!treatment.uid) {
      toast.error('Cannot edit treatment: missing database ID')
      return
    }
    openTreatmentDialog(treatment)
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: stable handlers via React Compiler
  const columns: ColumnDef<TreatmentType>[] = useMemo(() => {
    const baseColumns: ColumnDef<TreatmentType>[] = [
      {
        accessorKey: 'date',
        header: 'Date',
        cell: ({ getValue }) => {
          const dateString = getValue() as string
          return (
            <span className='font-mono text-[13px]'>
              {formatTreatmentDate(dateString)}
            </span>
          )
        },
        sortingFn: (rowA: Row<TreatmentType>, rowB: Row<TreatmentType>) => {
          const dateA = parseISO(rowA.getValue('date') as string)
          const dateB = parseISO(rowB.getValue('date') as string)
          if (!isValid(dateA) || !isValid(dateB)) {
            return 0
          }
          return dateA.getTime() - dateB.getTime()
        },
      },
      {
        accessorKey: 'type',
        header: 'Reason',
        cell: ({ getValue }) => {
          const type = getValue() as TreatmentTypeOptions
          const meta = getTreatmentTypeMeta(type)

          return (
            <span
              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
            >
              {meta.label}
            </span>
          )
        },
      },
      {
        accessorKey: 'sites',
        header: 'Bleed sites',
        cell: ({ getValue }) => {
          const sites = (getValue() as string)?.trim()
          return sites ? sites : <span className='text-slate/60'>—</span>
        },
      },
      {
        accessorKey: 'cause',
        header: 'Cause',
        cell: ({ getValue }) => {
          const cause = (getValue() as string)?.trim()
          return cause ? cause : <span className='text-slate/60'>—</span>
        },
      },
      {
        accessorKey: 'medication.brand',
        header: 'Medication',
        cell: ({ row }) => {
          const brand = row.original.medication?.brand?.trim()
          const lot = row.original.medication?.lot?.trim()
          return (
            <div>
              <div>{brand || <span className='text-slate/60'>—</span>}</div>
              {lot ? (
                <div className='font-mono text-[11px] text-slate'>
                  Lot {lot}
                </div>
              ) : null}
            </div>
          )
        },
      },
      {
        accessorKey: 'medication.units',
        header: 'Units',
        cell: ({ getValue }) => {
          const units = getValue() as number
          return units ? (
            <span className='font-mono text-[13px]'>
              {units.toLocaleString()} IU
            </span>
          ) : (
            <span className='text-slate/60'>—</span>
          )
        },
      },
    ]

    if (isLoggedInUser) {
      baseColumns.push({
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => {
          const treatment = row.original
          return (
            <div className='flex justify-end'>
              <ActionMenu
                treatment={treatment}
                onEdit={editRow}
                onDelete={requestDeleteRow}
              />
            </div>
          )
        },
      })
    }

    return baseColumns
  }, [isLoggedInUser])

  const pageCount = Math.max(
    1,
    Math.ceil(filteredTreatments.length / pagination.pageSize)
  )
  const paginationState: PaginationState = {
    pageIndex: Math.min(pagination.pageIndex, pageCount - 1),
    pageSize: pagination.pageSize,
  }

  const table = useReactTable({
    data: filteredTreatments,
    columns,
    state: {
      sorting,
      pagination: paginationState,
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    autoResetPageIndex: false,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  if (!uid && !user?.uid) {
    return (
      <div className='note'>
        <div className='note-title'>No treatment data</div>
        <p className='text-sm text-slate'>
          User information is not available to load treatments.
        </p>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className='surface overflow-hidden p-4 sm:p-5' aria-hidden='true'>
        <div className='animate-pulse space-y-3'>
          <div className='h-9 rounded-xl bg-line/70' />
          <div className='h-12 rounded-xl bg-paper' />
          <div className='h-12 rounded-xl bg-paper' />
          <div className='h-12 rounded-xl bg-paper' />
          <div className='h-12 rounded-xl bg-paper' />
          <div className='h-12 rounded-xl bg-paper' />
        </div>
      </div>
    )
  }

  if (isError || error) {
    console.error('Error fetching treatments:', error)
    return (
      <div className='note note-urgent flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <div className='note-title'>Couldn't load treatments</div>
          <p className='text-sm text-slate'>
            The database didn't respond. Try again or refresh the page.
          </p>
        </div>
        <button
          type='button'
          onClick={() => query.refetch()}
          className='btn btn-secondary btn-sm shrink-0 self-start sm:self-center'
        >
          Try again
        </button>
      </div>
    )
  }

  if (!treatments || treatments.length === 0) {
    return (
      <div className='note flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <div className='note-title'>No treatments yet</div>
          <p className='text-sm text-slate'>
            {isLoggedInUser
              ? 'Log your first infusion or bleed to start tracking insights and history.'
              : 'This person has not logged any treatments yet.'}
          </p>
        </div>
        {isLoggedInUser ? (
          <button
            type='button'
            className='btn btn-primary shrink-0 self-start sm:self-center'
            onClick={() => openTreatmentDialog()}
          >
            Log your first treatment
          </button>
        ) : null}
      </div>
    )
  }

  const visibleRows = table.getRowModel().rows

  return (
    <div className='space-y-3'>
      {showFilters && yearFilteredTreatments.length > 0 && (
        <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <fieldset
            className='m-0 flex flex-wrap items-center gap-1.5 border-0 p-0'
            aria-label='Filter treatments by reason'
          >
            <button
              type='button'
              aria-pressed={typeFilter === 'ALL'}
              onClick={() => {
                setTypeFilter('ALL')
                setPagination((prev) => ({ ...prev, pageIndex: 0 }))
              }}
              className={`min-h-[34px] cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                typeFilter === 'ALL'
                  ? 'bg-ink text-paper'
                  : 'border border-line bg-surface text-slate hover:text-ink'
              }`}
            >
              All
            </button>
            {TREATMENT_TYPE_ORDER.map((typeKey) => {
              const meta = TREATMENT_TYPE_STYLES[typeKey]
              const isSelected = typeFilter === typeKey
              return (
                <button
                  key={typeKey}
                  type='button'
                  aria-pressed={isSelected}
                  onClick={() => {
                    setTypeFilter(typeKey)
                    setPagination((prev) => ({ ...prev, pageIndex: 0 }))
                  }}
                  className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    isSelected
                      ? 'bg-ink text-paper'
                      : 'border border-line bg-surface text-slate hover:text-ink'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${meta.dotClass}`}
                    aria-hidden='true'
                  />
                  {meta.label}
                </button>
              )
            })}
          </fieldset>

          <div className='relative w-full sm:max-w-xs'>
            <IconSearch
              size={15}
              aria-hidden='true'
              className='pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate'
            />
            <input
              type='search'
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPagination((prev) => ({ ...prev, pageIndex: 0 }))
              }}
              aria-label='Search treatments'
              placeholder='Search sites, cause, medication, lot...'
              className='field min-h-[38px] py-1.5 pr-8 pl-9 text-sm'
            />
            {searchQuery ? (
              <button
                type='button'
                aria-label='Clear search'
                onClick={() => {
                  setSearchQuery('')
                  setPagination((prev) => ({ ...prev, pageIndex: 0 }))
                }}
                className='absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-slate hover:bg-paper hover:text-ink'
              >
                <IconX size={14} />
              </button>
            ) : null}
          </div>
        </div>
      )}

      <div className='surface overflow-hidden'>
        {/* Desktop table */}
        <div className='hidden overflow-x-auto sm:block'>
          <table className='min-w-full divide-y divide-line'>
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const canSort = header.column.getCanSort()
                    const sortDirection = header.column.getIsSorted()
                    const ariaSort =
                      sortDirection === 'asc'
                        ? 'ascending'
                        : sortDirection === 'desc'
                          ? 'descending'
                          : undefined

                    return (
                      <th
                        key={header.id}
                        scope='col'
                        aria-sort={canSort ? ariaSort : undefined}
                        className='px-4 py-3 text-left text-xs font-medium tracking-wide text-slate uppercase sm:px-5'
                      >
                        {canSort ? (
                          <button
                            type='button'
                            className='inline-flex cursor-pointer items-center gap-1 tracking-wide uppercase transition-colors hover:text-ink'
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                            {sortDirection === 'asc' ? (
                              <IconChevronUp size={14} aria-hidden='true' />
                            ) : sortDirection === 'desc' ? (
                              <IconChevronDown size={14} aria-hidden='true' />
                            ) : (
                              <IconSelector
                                size={13}
                                aria-hidden='true'
                                className='opacity-40'
                              />
                            )}
                          </button>
                        ) : (
                          flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )
                        )}
                      </th>
                    )
                  })}
                </tr>
              ))}
            </thead>
            <tbody className='divide-y divide-line bg-surface'>
              {visibleRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className='px-6 py-12 text-center text-slate'
                  >
                    <EmptyTableState
                      hasActiveLocalFilters={hasActiveLocalFilters}
                      isLoggedInUser={isLoggedInUser}
                      filterYear={filterYear}
                      onClearFilters={() => {
                        setTypeFilter('ALL')
                        setSearchQuery('')
                      }}
                      onShowAllTime={onShowAllTime}
                    />
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => (
                  <tr key={row.id} className='hover:bg-line/30'>
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className='px-4 py-3 text-sm whitespace-nowrap text-ink sm:px-5 sm:py-3.5'
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile card list (eliminates horizontal scroll friction) */}
        <div className='divide-y divide-line sm:hidden'>
          {visibleRows.length === 0 ? (
            <div className='px-4 py-10 text-center'>
              <EmptyTableState
                hasActiveLocalFilters={hasActiveLocalFilters}
                isLoggedInUser={isLoggedInUser}
                filterYear={filterYear}
                onClearFilters={() => {
                  setTypeFilter('ALL')
                  setSearchQuery('')
                }}
                onShowAllTime={onShowAllTime}
              />
            </div>
          ) : (
            visibleRows.map((row) => {
              const treatment = row.original
              const meta = getTreatmentTypeMeta(treatment.type)
              const brand = treatment.medication?.brand?.trim()
              const lot = treatment.medication?.lot?.trim()
              const units = treatment.medication?.units
              const sites = treatment.sites?.trim()
              const cause = treatment.cause?.trim()

              return (
                <div key={row.id} className='px-4 py-3.5'>
                  <div className='flex items-center justify-between gap-2'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <span className='font-mono text-xs font-medium text-ink'>
                        {formatTreatmentDate(treatment.date)}
                      </span>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    {isLoggedInUser ? (
                      <ActionMenu
                        treatment={treatment}
                        onEdit={editRow}
                        onDelete={requestDeleteRow}
                      />
                    ) : null}
                  </div>

                  <div className='mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm'>
                    <div className='font-medium text-ink'>
                      {brand || '—'}
                      {lot ? (
                        <span className='ml-2 font-mono text-xs font-normal text-slate'>
                          Lot {lot}
                        </span>
                      ) : null}
                    </div>
                    {units ? (
                      <span className='font-mono text-xs text-ink'>
                        {units.toLocaleString()} IU
                      </span>
                    ) : null}
                  </div>

                  {(sites || cause) && (
                    <div className='mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate'>
                      {sites ? <span>Site: {sites}</span> : null}
                      {cause ? <span>Cause: {cause}</span> : null}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>

        {/* Pagination — always outside horizontal scroll */}
        {filteredTreatments.length > paginationState.pageSize && (
          <div className='flex flex-col gap-3 border-t border-line bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5'>
            <div className='flex items-center gap-2'>
              <button
                type='button'
                className='btn btn-secondary btn-sm min-h-[36px]'
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                Previous
              </button>
              <span className='font-mono text-xs text-slate'>
                {table.getState().pagination.pageIndex + 1} /{' '}
                {table.getPageCount()}
              </span>
              <button
                type='button'
                className='btn btn-secondary btn-sm min-h-[36px]'
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                Next
              </button>
            </div>
            <div className='text-sm text-slate'>
              Showing {visibleRows.length} of {filteredTreatments.length}{' '}
              treatments
            </div>
          </div>
        )}
      </div>

      <Popup
        open={deleteTarget !== null}
        title='Delete treatment?'
        onClose={() => setDeleteTarget(null)}
        footer={
          <div className='flex justify-end gap-2'>
            <button
              type='button'
              className='btn btn-secondary'
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </button>
            <button
              type='button'
              className='btn btn-danger'
              onClick={confirmDeleteRow}
            >
              Delete treatment
            </button>
          </div>
        }
      >
        {deleteTarget ? (
          <div className='space-y-3'>
            <div className='rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm'>
              <div className='flex items-center gap-2'>
                <span className='font-mono text-xs font-medium text-ink'>
                  {formatTreatmentDate(deleteTarget.date)}
                </span>
                <span
                  className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${getTreatmentTypeMeta(deleteTarget.type).badgeClass}`}
                >
                  {getTreatmentTypeMeta(deleteTarget.type).label}
                </span>
              </div>
              <div className='mt-1 text-xs text-slate'>
                {deleteTarget.medication?.brand || 'Treatment'}
                {deleteTarget.medication?.units
                  ? ` · ${deleteTarget.medication.units.toLocaleString()} IU`
                  : ''}
                {deleteTarget.sites ? ` · ${deleteTarget.sites}` : ''}
              </div>
            </div>
            <p className='text-sm leading-relaxed text-slate'>
              This removes the treatment from your log. You cannot undo this
              action.
            </p>
          </div>
        ) : null}
      </Popup>
    </div>
  )
}

function EmptyTableState({
  hasActiveLocalFilters,
  isLoggedInUser,
  filterYear,
  onClearFilters,
  onShowAllTime,
}: {
  hasActiveLocalFilters: boolean
  isLoggedInUser: boolean
  filterYear: string
  onClearFilters: () => void
  onShowAllTime?: () => void
}): ReactElement {
  if (hasActiveLocalFilters) {
    return (
      <div className='inline-flex flex-col items-center gap-3 text-center'>
        <div>
          <div className='text-sm font-medium text-ink'>
            No matching treatments
          </div>
          <p className='mt-1 text-sm text-slate'>
            Try clearing your search or switching treatment filters.
          </p>
        </div>
        <button
          type='button'
          className='btn btn-secondary btn-sm'
          onClick={onClearFilters}
        >
          Clear filters
        </button>
      </div>
    )
  }

  return (
    <div className='inline-flex flex-col items-center gap-3 text-center'>
      <div>
        <div className='text-sm font-medium text-ink'>
          No treatments in {filterYear}
        </div>
        <p className='mt-1 text-sm text-slate'>
          {isLoggedInUser
            ? 'Log a treatment for this year or view your full history.'
            : 'This person has not logged any treatments for this period.'}
        </p>
      </div>
      {isLoggedInUser ? (
        <div className='flex flex-wrap justify-center gap-2'>
          <button
            type='button'
            className='btn btn-primary btn-sm'
            onClick={() => openTreatmentDialog()}
          >
            Log treatment
          </button>
          {onShowAllTime && filterYear !== 'All time' ? (
            <button
              type='button'
              className='btn btn-secondary btn-sm'
              onClick={onShowAllTime}
            >
              View all time
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
