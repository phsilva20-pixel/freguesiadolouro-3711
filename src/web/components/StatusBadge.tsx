import { cn, statusLabel } from "@/lib/utils"
import type { ReservationStatus } from "@/lib/supabase"

const VARIANTS: Record<string, string> = {
  pending:   "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-400/10 dark:text-amber-400 dark:border-amber-400/25",
  accepted:  "bg-green-50 text-green-700 border-green-200 dark:bg-green-400/10 dark:text-green-400 dark:border-green-400/25",
  rejected:  "bg-red-50 text-red-700 border-red-200 dark:bg-red-400/10 dark:text-red-400 dark:border-red-400/25",
  cancelled: "bg-gray-100 text-gray-600 border-gray-200 dark:bg-white/6 dark:text-gray-400 dark:border-white/10",
  completed: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-400/10 dark:text-blue-400 dark:border-blue-400/25",
}

export default function StatusBadge({ status, className }: { status: ReservationStatus | string; className?: string }) {
  return (
    <span className={cn(
      "inline-flex items-center px-2 py-0.5 rounded-md text-[.65rem] font-semibold tracking-wide uppercase border",
      VARIANTS[status] ?? "bg-gray-100 text-gray-600 border-gray-200",
      className
    )}>
      {statusLabel(status)}
    </span>
  )
}
