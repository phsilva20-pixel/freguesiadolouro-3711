import React, { createContext, useContext, useState, useEffect, useCallback } from "react"
import { fetchUnavailable } from "@/lib/reservations"
import type { UnavailableSlot } from "@/lib/supabase"

interface ReservationsContextType {
  unavailable: UnavailableSlot[]
  loading: boolean
  error: string | null
  syncStatus: "idle" | "syncing" | "ok" | "error"
  refresh: () => Promise<void>
}

const ReservationsContext = createContext<ReservationsContextType>({
  unavailable: [],
  loading: true,
  error: null,
  syncStatus: "idle",
  refresh: async () => {},
})

export function ReservationsProvider({ children }: { children: React.ReactNode }) {
  const [unavailable, setUnavailable] = useState<UnavailableSlot[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [syncStatus, setSyncStatus] = useState<"idle" | "syncing" | "ok" | "error">("idle")

  const refresh = useCallback(async () => {
    setSyncStatus("syncing")
    setError(null)
    try {
      const data = await fetchUnavailable()
      setUnavailable(data)
      setSyncStatus("ok")
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Erro desconhecido"
      setError(msg)
      setSyncStatus("error")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  return (
    <ReservationsContext.Provider value={{ unavailable, loading, error, syncStatus, refresh }}>
      {children}
    </ReservationsContext.Provider>
  )
}

export function useReservations() {
  return useContext(ReservationsContext)
}
