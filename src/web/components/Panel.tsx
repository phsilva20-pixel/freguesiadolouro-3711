import { cn } from "@/lib/utils"

interface Props {
  title?: string
  subtitle?: string
  right?: React.ReactNode
  children: React.ReactNode
  className?: string
  bodyClass?: string
  noPad?: boolean
}

export default function Panel({ title, subtitle, right, children, className, bodyClass, noPad }: Props) {
  return (
    <div className={cn("bg-card border border-border rounded-2xl panel-shadow overflow-hidden", className)}>
      {title && (
        <div className="px-5 py-4 border-b border-border bg-muted/30 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-foreground">{title}</h2>
            {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
          </div>
          {right}
        </div>
      )}
      <div className={noPad ? "" : cn("p-5", bodyClass)}>
        {children}
      </div>
    </div>
  )
}
