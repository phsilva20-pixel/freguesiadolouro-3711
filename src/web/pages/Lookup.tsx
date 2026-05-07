import { useState } from "react"
import { supabase } from "@/lib/supabase"
import { fmt, durationHours, pluralDays } from "@/lib/utils"
import StatusBadge from "@/components/StatusBadge"
import Panel from "@/components/Panel"
import PageHero from "@/components/PageHero"
import type { UnavailableSlot } from "@/lib/supabase"

export default function Lookup() {
  const [code, setCode] = useState("")
  const [result, setResult] = useState<UnavailableSlot | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const lookup = async () => {
    const q = code.trim().toUpperCase()
    if (!q) return
    setLoading(true); setError(null); setResult(null)

    const { data } = await supabase
      .from("junta_van_unavailable")
      .select("*")
      .eq("reservation_code", q)
      .single()

    if (data) {
      setResult(data)
    } else {
      setError("Código não encontrado. Verifique se introduziu o código correto.")
    }
    setLoading(false)
  }

  const STATUS_INFO: Record<string, string> = {
    pending:   "O pedido aguarda análise pelos serviços da Junta de Freguesia.",
    accepted:  "A reserva foi aprovada. Pode levantar a carrinha na data indicada.",
    rejected:  "O pedido não foi aprovado pelos serviços da Junta.",
    cancelled: "A reserva foi cancelada.",
    completed: "A reserva foi concluída.",
  }

  const inputCls = "inp text-center font-mono tracking-[.15em] text-sm uppercase placeholder:normal-case placeholder:tracking-normal"

  return (
    <div className="max-w-[1480px] mx-auto px-4 sm:px-6 py-6">
      <PageHero
        title="Consultar Reserva"
        subtitle="Introduza o código de reserva para ver o estado do seu pedido."
      />

      <div className="max-w-xl mx-auto space-y-4">
        <Panel title="Pesquisa por Código">
          <div className="flex flex-col gap-1.5 mb-4">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Código de Reserva</label>
            <div className="flex gap-2">
              <input
                value={code}
                onChange={e => setCode(e.target.value)}
                placeholder="JF-2025-XXXXXX"
                className={inputCls}
                onKeyDown={e => e.key === "Enter" && lookup()}
              />
              <button onClick={lookup} disabled={loading || !code.trim()}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-green-700 hover:bg-green-600 transition disabled:opacity-50 whitespace-nowrap">
                {loading ? "…" : "Consultar"}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-400/8 border border-red-200 dark:border-red-400/20 text-sm text-red-700 dark:text-red-400">
              {error}
            </div>
          )}

          {result && (
            <div className="border border-border rounded-2xl overflow-hidden">
              <div className="px-4 py-3 bg-muted/30 border-b border-border flex items-center justify-between">
                <span className="font-bold font-mono text-base text-foreground tracking-widest">{result.reservation_code}</span>
                <StatusBadge status={result.status} />
              </div>
              <div className="p-4 space-y-3">
                <div>
                  <div className="text-[.65rem] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Estado</div>
                  <div className="text-sm text-foreground">{STATUS_INFO[result.status] || result.status}</div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    ["Levantamento", fmt(result.pickup_at)],
                    ["Entrega", fmt(result.return_at)],
                    ["Duração", pluralDays(durationHours(result.pickup_at, result.return_at))],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <div className="text-[.65rem] font-semibold uppercase tracking-wider text-muted-foreground">{k}</div>
                      <div className="text-sm font-medium text-foreground mt-0.5">{v}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="px-4 py-3 bg-muted/20 border-t border-border text-xs text-muted-foreground">
                Questões? Contacte: <a href="mailto:geral@freguesiadolouro.com" className="text-green-700 dark:text-green-400 font-medium hover:underline">geral@freguesiadolouro.com</a>
              </div>
            </div>
          )}
        </Panel>

        <Panel title="Como funciona?">
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex gap-2"><span className="text-green-600 font-bold mt-0.5">1.</span> Submeta uma reserva através da página "Reservar".</li>
            <li className="flex gap-2"><span className="text-green-600 font-bold mt-0.5">2.</span> Receberá um código único no formato <code className="bg-muted px-1 rounded text-xs font-mono">JF-2025-XXXXXX</code>.</li>
            <li className="flex gap-2"><span className="text-green-600 font-bold mt-0.5">3.</span> Use esse código aqui para acompanhar o estado do pedido.</li>
            <li className="flex gap-2"><span className="text-green-600 font-bold mt-0.5">4.</span> Após aprovação, receberá também email de confirmação.</li>
          </ul>
        </Panel>
      </div>
    </div>
  )
}
