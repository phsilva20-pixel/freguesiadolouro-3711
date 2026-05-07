import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { format, parseISO } from "date-fns"
import { pt } from "date-fns/locale"
import type { ReservationStatus, UnavailableSlot } from "./supabase"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function fmt(v: string | null | undefined): string {
  if (!v) return "—"
  try {
    return format(parseISO(v), "dd/MM/yyyy HH:mm", { locale: pt })
  } catch {
    return "—"
  }
}

export function fmtDate(v: string | null | undefined): string {
  if (!v) return "—"
  try {
    return format(parseISO(v), "dd/MM/yyyy", { locale: pt })
  } catch {
    return "—"
  }
}

export function fmtShort(v: string | null | undefined): string {
  if (!v) return "—"
  try {
    return format(parseISO(v), "dd/MM HH:mm", { locale: pt })
  } catch {
    return "—"
  }
}

export function fmtMonthYear(date: Date): string {
  return format(date, "MMMM yyyy", { locale: pt })
}

export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

export function overlap(a: Date, b: Date, c: Date, d: Date): boolean {
  return a < d && b > c
}

export function getConflict(
  pickup: string,
  returnAt: string,
  unavailable: UnavailableSlot[]
): UnavailableSlot | undefined {
  const a = new Date(pickup)
  const b = new Date(returnAt)
  return unavailable.find(x =>
    overlap(a, b, new Date(x.pickup_at), new Date(x.return_at))
  )
}

export function statusLabel(s: ReservationStatus | string): string {
  const labels: Record<string, string> = {
    pending: "Pendente",
    accepted: "Aceite",
    rejected: "Recusado",
    cancelled: "Cancelado",
    completed: "Concluído",
  }
  return labels[s] || s
}

export function statusColor(s: ReservationStatus | string): string {
  const colors: Record<string, string> = {
    pending: "bg-amber-50 text-amber-800 border-amber-200",
    accepted: "bg-green-50 text-green-800 border-green-200",
    rejected: "bg-red-50 text-red-800 border-red-200",
    cancelled: "bg-slate-50 text-slate-600 border-slate-200",
    completed: "bg-blue-50 text-blue-800 border-blue-200",
  }
  return colors[s] || "bg-gray-50 text-gray-600 border-gray-200"
}

export function combine(date: string, time: string): string | null {
  if (!date || !time) return null
  return new Date(`${date}T${time}`).toISOString()
}

export function escapeCSV(v: unknown): string {
  const s = String(v ?? "")
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function durationHours(pickup: string, returnAt: string): number {
  const diff = new Date(returnAt).getTime() - new Date(pickup).getTime()
  return Math.round(diff / 1000 / 60 / 60 * 10) / 10
}

export function pluralDays(hours: number): string {
  if (hours < 24) return `${hours}h`
  const days = Math.floor(hours / 24)
  const rem = hours % 24
  return rem > 0 ? `${days}d ${rem}h` : `${days} dia${days !== 1 ? "s" : ""}`
}
