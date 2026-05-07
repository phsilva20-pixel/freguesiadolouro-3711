import { useState } from "react"
import { cn, dateKey, overlap, fmtShort, statusLabel } from "@/lib/utils"
import type { UnavailableSlot } from "@/lib/supabase"
import { format, addMonths, subMonths, startOfMonth, getDay } from "date-fns"
import { pt } from "date-fns/locale"

interface Props {
  unavailable: UnavailableSlot[]
  onDayClick?: (key: string) => void
  compact?: boolean
}

const DOWS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"]

export default function VanCalendar({ unavailable, onDayClick, compact = false }: Props) {
  const [current, setCurrent] = useState(() => {
    const d = new Date(); d.setDate(1); return d
  })

  const month = current.getMonth()
  const todayKey = dateKey(new Date())
  const firstDay = startOfMonth(current)
  const startOffset = (getDay(firstDay) + 6) % 7
  const start = new Date(firstDay)
  start.setDate(firstDay.getDate() - startOffset)

  const cells = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    const ds = new Date(d); ds.setHours(0, 0, 0, 0)
    const de = new Date(d); de.setHours(23, 59, 59, 999)
    const matches = unavailable.filter(x =>
      overlap(ds, de, new Date(x.pickup_at), new Date(x.return_at))
    )
    const isThis = d.getMonth() === month
    const isToday = dateKey(d) === todayKey
    const hasPending = matches.some(x => x.status === "pending")
    const hasAccepted = matches.some(x => x.status === "accepted")
    return { d, matches, isThis, isToday, hasPending, hasAccepted, key: dateKey(d) }
  })

  return (
    <div>
      {/* Month nav */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setCurrent(subMonths(current, 1))}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-secondary hover:text-foreground transition text-sm font-semibold"
        >‹</button>
        <span className="text-sm font-semibold text-foreground capitalize">
          {format(current, "MMMM yyyy", { locale: pt })}
        </span>
        <button
          onClick={() => setCurrent(addMonths(current, 1))}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-secondary hover:text-foreground transition text-sm font-semibold"
        >›</button>
      </div>

      {/* Day-of-week headers */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {DOWS.map(d => (
          <div key={d} className="text-center text-[.58rem] font-semibold text-muted-foreground uppercase tracking-wider py-1">
            {d}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-1">
        {cells.map(({ d, matches, isThis, isToday, hasPending, hasAccepted, key }, i) => (
          <div
            key={i}
            onClick={() => isThis && onDayClick?.(key)}
            className={cn(
              "border rounded-[10px] transition-all duration-100 select-none",
              compact ? "min-h-[44px] p-1" : "min-h-[68px] p-2",
              !isThis && "opacity-20 pointer-events-none",
              isThis && !hasPending && !hasAccepted && "cal-free cursor-pointer hover:border-green-400 hover:bg-green-50 dark:hover:bg-green-400/8",
              hasPending && !hasAccepted && "cal-pend cursor-pointer",
              hasAccepted && "cal-acpt cursor-pointer",
              isToday && "ring-2 ring-green-500/40 ring-offset-1",
            )}
          >
            <div className={cn(
              "font-semibold leading-none",
              compact ? "text-xs" : "text-sm",
              isToday ? "text-green-600 dark:text-green-400" : "text-foreground",
            )}>
              {d.getDate()}
            </div>

            {/* Compact: dot */}
            {compact && matches.length > 0 && (
              <div className="flex gap-0.5 mt-1 flex-wrap">
                {matches.slice(0, 2).map((m, idx) => (
                  <span key={idx} className={cn(
                    "w-1.5 h-1.5 rounded-full",
                    m.status === "accepted" ? "bg-green-500" : "bg-amber-400"
                  )} />
                ))}
              </div>
            )}

            {/* Full: notes */}
            {!compact && matches.slice(0, 2).map((m, idx) => (
              <div key={idx} className={cn(
                "text-[.5rem] leading-tight mt-1 truncate",
                m.status === "accepted" ? "text-green-700 dark:text-green-400" : "text-amber-700 dark:text-amber-400"
              )}>
                {statusLabel(m.status)} {fmtShort(m.pickup_at)}
              </div>
            ))}
            {!compact && matches.length === 0 && isThis && (
              <div className="text-[.5rem] text-muted-foreground mt-1 leading-tight">Livre</div>
            )}
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-3 mt-3 flex-wrap">
        {[
          { cls: "bg-amber-50 border-yellow-300 dark:bg-amber-400/10 dark:border-amber-400/30", label: "Pendente" },
          { cls: "bg-green-50 border-green-300 dark:bg-green-400/10 dark:border-green-400/30", label: "Aceite" },
          { cls: "ring-2 ring-green-500/40", label: "Hoje" },
        ].map(l => (
          <span key={l.label} className="flex items-center gap-1.5 text-[.65rem] text-muted-foreground">
            <span className={cn("w-3.5 h-3.5 rounded border flex-shrink-0", l.cls)} />
            {l.label}
          </span>
        ))}
      </div>
    </div>
  )
}
