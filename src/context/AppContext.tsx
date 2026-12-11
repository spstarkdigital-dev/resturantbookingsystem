import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { getDemoState } from '../data/demoData'
import {
  addWaitlist as addWaitlistLocal,
  assignWaitlist as assignWaitlistLocal,
  computeStats,
  createReservation as createReservationLocal,
  removeWaitlist as removeWaitlistLocal,
  setReservationStatus as setReservationStatusLocal,
  trendData,
  updateReservation as updateReservationLocal,
} from '../services/reservationService'
import { allocateTable, getAvailableTables } from '../services/allocationService'
import { api, apiHealth, getToken, getUser } from '../services/apiClient'
import { loadState, saveState } from '../services/storageService'
import { setTableStatus, syncTableStatuses } from '../services/tableService'
import type {
  ActivityItem,
  AppState,
  Reservation,
  ReservationInput,
  ReservationStatus,
  RestaurantSettings,
  SeatingPreference,
  Table,
  TableStatus,
  WaitlistEntry,
} from '../types'
import { DEFAULT_SETTINGS } from '../data/demoData'
import { holdFromSettings } from '../utils/constants'

interface Toast {
  message: string
  type: 'success' | 'error' | 'info'
}

interface AppContextValue {
  state: AppState
  stats: ReturnType<typeof computeStats>
  trends: ReturnType<typeof trendData>
  toast: Toast | null
  apiMode: boolean
  createReservation: (
    input: ReservationInput,
  ) => Promise<{ ok: boolean; error?: string; id?: string; reason?: string }>
  updateReservation: (id: string, input: ReservationInput) => Promise<{ ok: boolean; error?: string }>
  setReservationStatus: (id: string, status: ReservationStatus) => Promise<void>
  updateTableStatus: (tableId: string, status: TableStatus) => Promise<void>
  addWaitlist: (input: Omit<WaitlistEntry, 'id' | 'status' | 'joinedAt' | 'tableId'>) => Promise<void>
  assignWaitlist: (id: string) => Promise<void>
  removeWaitlist: (id: string) => Promise<void>
  resetDemo: () => void
  refresh: () => Promise<void>
  previewAllocation: (
    guests: number,
    date: string,
    time: string,
    preference?: SeatingPreference,
    excludeId?: string,
  ) => ReturnType<typeof allocateTable>
  availableTables: (
    guests: number,
    date: string,
    time: string,
    excludeId?: string,
  ) => ReturnType<typeof getAvailableTables>
}

const AppContext = createContext<AppContextValue | null>(null)

function normalizeApiState(payload: {
  tables: Table[]
  reservations: Array<Reservation & { code?: string; table?: Table | null }>
  waitlist: WaitlistEntry[]
  activity: ActivityItem[]
  settings?: RestaurantSettings | null
}): AppState {
  return {
    tables: payload.tables,
    reservations: payload.reservations.map((r) => ({
      ...r,
      id: r.code || r.id,
      tableId: r.tableId || r.table?.id || null,
      notes: r.notes || '',
      preference: r.preference || 'any',
      source: r.source || 'staff',
      createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date(r.createdAt).toISOString(),
    })),
    waitlist: payload.waitlist.map((w) => ({
      ...w,
      joinedAt: typeof w.joinedAt === 'string' ? w.joinedAt : new Date(w.joinedAt).toISOString(),
    })),
    activity: payload.activity.map((a) => ({
      ...a,
      at: typeof a.at === 'string' ? a.at : new Date(a.at).toISOString(),
    })),
    settings: payload.settings
      ? {
          ...DEFAULT_SETTINGS,
          ...payload.settings,
        }
      : { ...DEFAULT_SETTINGS },
  }
}

/** Keep uuid map for API mutations when UI shows reservation codes */
function useIdMaps(reservations: Reservation[], raw?: Array<{ id: string; code: string }>) {
  const codeToUuid = new Map<string, string>()
  raw?.forEach((r) => codeToUuid.set(r.code, r.id))
  reservations.forEach((r) => {
    if (!codeToUuid.has(r.id)) codeToUuid.set(r.id, r.id)
  })
  return codeToUuid
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [apiMode, setApiMode] = useState(false)
  const [rawReservations, setRawReservations] = useState<Array<{ id: string; code: string }>>([])
  const [state, setState] = useState<AppState>(() => {
    const saved = loadState()
    if (saved?.tables && saved?.reservations) {
      return {
        ...saved,
        activity: saved.activity || [],
        settings: saved.settings || { ...DEFAULT_SETTINGS },
        tables: syncTableStatuses(saved.tables, saved.reservations),
      }
    }
    return getDemoState()
  })
  const [toast, setToast] = useState<Toast | null>(null)

  const showToast = useCallback((message: string, type: Toast['type'] = 'success') => {
    setToast({ message, type })
    window.setTimeout(() => setToast(null), 3000)
  }, [])

  const refresh = useCallback(async () => {
    if (!getToken()) throw new Error('Not authenticated')
    const payload = await api<{
      tables: Table[]
      reservations: Array<Reservation & { code: string; table?: Table | null }>
      waitlist: WaitlistEntry[]
      activity: ActivityItem[]
      settings: RestaurantSettings | null
    }>('/state')
    setRawReservations(payload.reservations.map((r) => ({ id: r.id, code: r.code })))
    setState(normalizeApiState(payload))
  }, [])

  useEffect(() => {
    let cancelled = false
    let timer: number | undefined

    const pollMs = 15_000

    const tick = () => {
      if (document.hidden || !getToken()) return
      refresh().catch(() => undefined)
    }

    ;(async () => {
      const online = await apiHealth()
      if (cancelled) return
      if (online && getToken()) {
        setApiMode(true)
        try {
          await refresh()
        } catch {
          setApiMode(false)
        }
        timer = window.setInterval(tick, pollMs)
      } else if (online) {
        setApiMode(true)
      }
    })()

    const onVisibility = () => {
      if (!document.hidden) tick()
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      cancelled = true
      if (timer) window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [refresh])

  useEffect(() => {
    if (!apiMode) saveState(state)
  }, [state, apiMode])

  const codeToUuid = useIdMaps(state.reservations, rawReservations)
  const resolveId = (idOrCode: string) => codeToUuid.get(idOrCode) || idOrCode

  const value = useMemo<AppContextValue>(() => {
    return {
      state,
      stats: computeStats(state),
      trends: trendData(state.reservations),
      toast,
      apiMode,
      refresh,
      createReservation: async (input) => {
        if (apiMode) {
          try {
            const user = getUser()
            const path = user?.role === 'customer' ? '/reservations' : '/reservations/staff'
            const created = await api<Reservation & { code: string }>(path, {
              method: 'POST',
              body: JSON.stringify(input),
            })
            await refresh()
            showToast(`Reservation ${created.code} confirmed`)
            return { ok: true, id: created.code, reason: created.tableId ? 'Table assigned' : undefined }
          } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed'
            showToast(message, 'error')
            return { ok: false, error: message }
          }
        }
        const result = createReservationLocal(state, input)
        if (result.error) {
          showToast(result.error, 'error')
          return { ok: false, error: result.error }
        }
        setState(result.state)
        showToast(`Reservation ${result.reservation!.id} confirmed`)
        return { ok: true, id: result.reservation!.id, reason: result.reason }
      },
      updateReservation: async (id, input) => {
        if (apiMode) {
          try {
            await api(`/reservations/${resolveId(id)}`, {
              method: 'PATCH',
              body: JSON.stringify(input),
            })
            await refresh()
            showToast('Reservation updated')
            return { ok: true }
          } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed'
            showToast(message, 'error')
            return { ok: false, error: message }
          }
        }
        const result = updateReservationLocal(state, id, input)
        if (result.error) {
          showToast(result.error, 'error')
          return { ok: false, error: result.error }
        }
        setState(result.state)
        showToast('Reservation updated')
        return { ok: true }
      },
      setReservationStatus: async (id, status) => {
        if (apiMode) {
          try {
            await api(`/reservations/${resolveId(id)}/status`, {
              method: 'PATCH',
              body: JSON.stringify({ status }),
            })
            await refresh()
            showToast(`Marked as ${status.replace('_', ' ')}`)
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Failed', 'error')
          }
          return
        }
        const result = setReservationStatusLocal(state, id, status)
        if (result.error) {
          showToast(result.error, 'error')
          return
        }
        setState(result.state)
        showToast(`Marked as ${status.replace('_', ' ')}`)
      },
      updateTableStatus: async (tableId, status) => {
        if (apiMode) {
          try {
            await api(`/tables/${tableId}/status`, {
              method: 'PATCH',
              body: JSON.stringify({ status }),
            })
            await refresh()
            showToast(`Table set to ${status}`)
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Failed', 'error')
          }
          return
        }
        setState((prev) => ({
          ...prev,
          tables: setTableStatus(prev.tables, tableId, status),
        }))
        showToast(`Table set to ${status}`)
      },
      addWaitlist: async (input) => {
        if (!input.customerName.trim()) {
          showToast('Name is required', 'error')
          return
        }
        if (apiMode) {
          try {
            await api('/waitlist', { method: 'POST', body: JSON.stringify(input) })
            await refresh()
            showToast('Added to waiting list')
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Failed', 'error')
          }
          return
        }
        setState((prev) => addWaitlistLocal(prev, input))
        showToast('Added to waiting list')
      },
      assignWaitlist: async (id) => {
        if (apiMode) {
          try {
            await api(`/waitlist/${id}/assign`, { method: 'POST' })
            await refresh()
            showToast('Guest seated from waitlist')
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Failed', 'error')
          }
          return
        }
        const result = assignWaitlistLocal(state, id)
        if (result.error) {
          showToast(result.error, 'error')
          return
        }
        setState(result.state)
        showToast('Guest seated from waitlist')
      },
      removeWaitlist: async (id) => {
        if (apiMode) {
          try {
            await api(`/waitlist/${id}`, { method: 'DELETE' })
            await refresh()
            showToast('Removed from waitlist', 'info')
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Failed', 'error')
          }
          return
        }
        setState((prev) => removeWaitlistLocal(prev, id))
        showToast('Removed from waitlist', 'info')
      },
      resetDemo: () => {
        if (apiMode) {
          showToast('Reset seed from backend: npm run seed', 'info')
          return
        }
        setState(getDemoState())
        showToast('Demo data restored')
      },
      previewAllocation: (guests, date, time, preference = 'any', excludeId) =>
        allocateTable(
          state.tables,
          state.reservations,
          guests,
          date,
          time,
          preference,
          excludeId,
          holdFromSettings(state.settings),
        ),
      availableTables: (guests, date, time, excludeId) =>
        getAvailableTables(
          state.tables,
          state.reservations,
          guests,
          date,
          time,
          excludeId,
          holdFromSettings(state.settings),
        ),
    }
  }, [state, toast, apiMode, refresh, showToast, codeToUuid])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
