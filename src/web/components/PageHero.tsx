interface Props {
  title: string
  subtitle?: string
  right?: React.ReactNode
}

export default function PageHero({ title, subtitle, right }: Props) {
  return (
    <div className="header-mesh rounded-2xl p-6 mb-5 overflow-hidden relative">
      {/* subtle grid texture */}
      <div className="absolute inset-0 opacity-[.04]"
        style={{ backgroundImage: "radial-gradient(circle, #fff 1px, transparent 1px)", backgroundSize: "24px 24px" }}
      />
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[1.6rem] font-bold text-white leading-tight mb-1">{title}</h1>
          {subtitle && <p className="text-white/60 text-sm leading-relaxed">{subtitle}</p>}
        </div>
        {right && <div className="flex-shrink-0">{right}</div>}
      </div>
    </div>
  )
}
