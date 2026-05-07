import { useLocation, Link } from "wouter"
import { useReservations } from "@/contexts/ReservationsContext"
import { useTheme } from "@/contexts/ThemeContext"
import { cn } from "@/lib/utils"
import { Toaster } from "@/components/ui/sonner"

const NAV = [
  { path: "/", label: "Reservar" },
  { path: "/calendario", label: "Calendário" },
  { path: "/consultar", label: "Consultar" },
  { path: "/regulamento", label: "Regulamento" },
  { path: "/admin", label: "Administração" },
]

function SyncDot({ status }: { status: string }) {
  const map = {
    idle:    { dot: "bg-gray-400",  label: "A iniciar" },
    syncing: { dot: "bg-amber-400 animate-pulse", label: "A sincronizar" },
    ok:      { dot: "bg-green-400", label: "Online" },
    error:   { dot: "bg-red-500",   label: "Offline" },
  } as Record<string, { dot: string; label: string }>
  const { dot, label } = map[status] || map.idle
  return (
    <span className="flex items-center gap-1.5 text-[.7rem] font-medium text-white/60">
      <span className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", dot)} />
      {label}
    </span>
  )
}

function MoonIcon() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>
    </svg>
  )
}
function SunIcon() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
      <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    </svg>
  )
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation()
  const { syncStatus } = useReservations()
  const { theme, toggle } = useTheme()

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">

      {/* ── Top nav ── */}
      <header className="header-mesh sticky top-0 z-50 shadow-lg">
        <div className="max-w-[1480px] mx-auto px-4 sm:px-6 h-14 flex items-center gap-4">

          {/* Brand */}
          <Link href="/" className="flex items-center gap-3 flex-shrink-0 no-underline group">
            <img
              src="/logo.png"
              alt="Junta de Freguesia do Louro"
              className="h-9 w-auto flex-shrink-0 object-contain drop-shadow"
            />
            <div className="flex flex-col leading-none">
              <span className="text-white text-[.82rem] font-semibold tracking-tight">JF do Louro</span>
              <span className="text-white/45 text-[.6rem] tracking-wide">Aluguer da Carrinha</span>
            </div>
          </Link>

          {/* Divider */}
          <div className="w-px h-6 bg-white/15 mx-1 hidden sm:block" />

          {/* Nav links */}
          <nav className="flex items-center gap-0.5 flex-1 overflow-x-auto scrollbar-hide">
            {NAV.map(({ path, label }) => {
              const active = location === path || (path !== "/" && location.startsWith(path))
              return (
                <Link key={path} href={path} className={cn(
                  "px-3 py-1.5 rounded-lg text-[.8rem] font-medium whitespace-nowrap transition-all",
                  active
                    ? "bg-white/15 text-white"
                    : "text-white/55 hover:text-white hover:bg-white/08"
                )}>
                  {label}
                </Link>
              )
            })}
          </nav>

          {/* Right: sync + dark mode */}
          <div className="flex items-center gap-3 ml-auto">
            <SyncDot status={syncStatus} />
            <button
              onClick={toggle}
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/18 text-white/70 hover:text-white flex items-center justify-center transition"
              title={theme === "dark" ? "Modo claro" : "Modo escuro"}
            >
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            </button>
          </div>
        </div>
      </header>

      {/* ── Content ── */}
      <main className="flex-1 min-h-0">
        {children}
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-border bg-card mt-auto">
        <div className="max-w-[1480px] mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Junta de Freguesia do Louro — Plataforma de Aluguer da Carrinha
          </span>
          <span className="text-xs text-muted-foreground">
            <a href="mailto:geral@freguesiadolouro.com" className="hover:text-foreground transition">geral@freguesiadolouro.com</a>
          </span>
        </div>
      </footer>

      <Toaster richColors position="top-right" />
    </div>
  )
}
