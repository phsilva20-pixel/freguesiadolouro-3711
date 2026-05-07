import { useReservations } from "@/contexts/ReservationsContext"
import VanCalendar from "@/components/VanCalendar"
import Panel from "@/components/Panel"
import PageHero from "@/components/PageHero"
import StatusBadge from "@/components/StatusBadge"
import { useLocation } from "wouter"
import { fmt, durationHours, pluralDays } from "@/lib/utils"

export default function CalendarPage() {
  const { unavailable, loading } = useReservations()
  const [, navigate] = useLocation()

  const upcoming = unavailable
    .filter(x => new Date(x.return_at) >= new Date())
    .sort((a, b) => new Date(a.pickup_at).getTime() - new Date(b.pickup_at).getTime())
    .slice(0, 12)

  return (
    <div className="max-w-[1480px] mx-auto px-4 sm:px-6 py-6">
      <PageHero
        title="Calendário de Ocupação"
        subtitle="Consulte os períodos ocupados. Clique num dia para iniciar uma reserva."
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-5 items-start">
        <Panel title="Vista Mensal" subtitle="Dias com reservas pendentes ou aceites ficam assinalados.">
          {loading ? (
            <div className="text-center py-12 text-muted-foreground text-sm">A carregar…</div>
          ) : (
            <VanCalendar unavailable={unavailable} onDayClick={(k) => navigate(`/?data=${k}`)} />
          )}
        </Panel>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-[64px]">
          {/* Upcoming */}
          <Panel title="Próximas Reservas" subtitle="Períodos pendentes e aceites">
            {upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">Sem reservas futuras.</p>
            ) : (
              <div className="space-y-2.5">
                {upcoming.map(item => (
                  <div key={item.id} className="border border-border rounded-xl p-3 bg-muted/20">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[.72rem] font-bold text-foreground font-mono">{item.reservation_code}</span>
                      <StatusBadge status={item.status} />
                    </div>
                    <div className="text-xs text-muted-foreground space-y-0.5">
                      <div><span className="font-medium text-foreground">{fmt(item.pickup_at)}</span></div>
                      <div>até {fmt(item.return_at)}</div>
                      <div className="text-[.65rem] text-muted-foreground mt-1">
                        {pluralDays(durationHours(item.pickup_at, item.return_at))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          {/* Legend */}
          <Panel title="Legenda">
            <div className="space-y-2">
              {[
                { cls: "bg-amber-50 border-yellow-300 dark:bg-amber-400/10 dark:border-amber-400/25", label: "Pendente — aguarda aprovação" },
                { cls: "bg-green-50 border-green-300 dark:bg-green-400/10 dark:border-green-400/25", label: "Aceite — reservado" },
                { cls: "ring-2 ring-green-500/40 bg-card border-border", label: "Hoje" },
                { cls: "bg-card border-border", label: "Disponível" },
              ].map(l => (
                <div key={l.label} className="flex items-center gap-2.5 text-xs text-muted-foreground">
                  <span className={`w-5 h-5 rounded-[6px] border flex-shrink-0 ${l.cls}`} />
                  {l.label}
                </div>
              ))}
            </div>
          </Panel>

          <button onClick={() => navigate("/")}
            className="w-full py-2.5 rounded-xl text-sm font-semibold text-white bg-green-700 hover:bg-green-600 transition">
            Fazer uma Reserva →
          </button>
        </aside>
      </div>
    </div>
  )
}
