import { useState, useEffect, useCallback } from "react"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"
import { fetchAdminRequests, updateRequestStatus } from "@/lib/reservations"
import { sendReservationEmail } from "@/lib/email"
import { useReservations } from "@/contexts/ReservationsContext"
import { fmt, statusLabel, escapeCSV, durationHours, pluralDays } from "@/lib/utils"
import StatusBadge from "@/components/StatusBadge"
import Panel from "@/components/Panel"
import PageHero from "@/components/PageHero"
import type { VanRequest, ReservationStatus } from "@/lib/supabase"
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, CartesianGrid
} from "recharts"

const PIE_COLORS = ["#f59e0b", "#16a34a", "#dc2626", "#6b7280", "#3b82f6"]

type Tab = "table" | "charts"

export default function AdminPage() {
  const { refresh: refreshUnavail } = useReservations()
  const [session, setSession] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loginError, setLoginError] = useState("")
  const [logging, setLogging] = useState(false)
  const [requests, setRequests] = useState<VanRequest[]>([])
  const [loading, setLoading] = useState(false)
  const [statusFilter, setStatusFilter] = useState<ReservationStatus | "">("")
  const [search, setSearch] = useState("")
  const [tab, setTab] = useState<Tab>("table")
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const checkSession = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    const ok = !!data.session
    setSession(ok)
    if (ok) await loadRequests()
  }, [])

  useEffect(() => { checkSession() }, [checkSession])

  const loadRequests = async () => {
    setLoading(true)
    try {
      const data = await fetchAdminRequests()
      setRequests(data)
    } catch (e: unknown) {
      toast.error("Erro: " + (e instanceof Error ? e.message : ""))
    } finally { setLoading(false) }
  }

  const login = async () => {
    setLogging(true); setLoginError("")
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setLoginError("Credenciais inválidas."); setLogging(false); return }
    setSession(true)
    await loadRequests()
    setLogging(false)
    toast.success("Sessão iniciada.")
  }

  const logout = async () => {
    await supabase.auth.signOut(); setSession(false); setRequests([])
    toast.info("Sessão terminada.")
  }

  const changeStatus = async (id: string, status: ReservationStatus, reason = "") => {
    try {
      await updateRequestStatus(id, status, reason)
      // Send notification email
      const req = requests.find(r => r.id === id)
      if (req) await sendReservationEmail(status as any, req, reason)
      await loadRequests()
      await refreshUnavail()
      toast.success(`Pedido ${statusLabel(status).toLowerCase()}.`)
    } catch (e: unknown) {
      toast.error("Erro: " + (e instanceof Error ? e.message : ""))
    }
  }

  const promptStatus = async (id: string, status: ReservationStatus) => {
    if (["rejected", "cancelled"].includes(status)) {
      const reason = window.prompt(status === "rejected" ? "Motivo da recusa:" : "Motivo do cancelamento:")
      if (reason === null) return
      await changeStatus(id, status, reason)
    } else {
      await changeStatus(id, status)
    }
  }

  const filtered = requests.filter(r =>
    (!statusFilter || r.status === statusFilter) &&
    (!search || [r.reservation_code, r.requester_name, r.requester_email, r.driver_name, r.destination, r.purpose]
      .join(" ").toLowerCase().includes(search.toLowerCase()))
  )

  const stats = {
    total: requests.length,
    pending: requests.filter(r => r.status === "pending").length,
    accepted: requests.filter(r => r.status === "accepted").length,
    upcoming: requests.filter(r => ["pending", "accepted"].includes(r.status) && new Date(r.pickup_at) >= new Date()).length,
    rejected: requests.filter(r => r.status === "rejected").length,
    completed: requests.filter(r => r.status === "completed").length,
  }

  const pieData = [
    { name: "Pendente", value: stats.pending },
    { name: "Aceite", value: stats.accepted },
    { name: "Recusado", value: stats.rejected },
    { name: "Concluído", value: stats.completed },
  ].filter(d => d.value > 0)

  const monthlyMap: Record<string, number> = {}
  requests.forEach(r => {
    const d = new Date(r.pickup_at)
    const key = `${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`
    monthlyMap[key] = (monthlyMap[key] || 0) + 1
  })
  const barData = Object.entries(monthlyMap).slice(-8).map(([month, count]) => ({ month, count }))

  const exportCSV = () => {
    const header = ["Código","Estado","Requisitante","Email","Telefone","NIF","Morada","Condutor","Carta","Pass.","Levantamento","Entrega","Duração","Destino","Finalidade","Observações","Motivo","Criado em"]
    const rows = requests.map(r => [
      r.reservation_code, r.status, r.requester_name, r.requester_email, r.requester_phone,
      r.requester_nif, r.requester_address, r.driver_name, r.driver_license, r.passenger_count,
      fmt(r.pickup_at), fmt(r.return_at), pluralDays(durationHours(r.pickup_at, r.return_at)),
      r.destination, r.purpose, r.notes, r.status_reason, fmt(r.created_at)
    ].map(escapeCSV).join(";"))
    const blob = new Blob(["\uFEFF" + [header.join(";"), ...rows].join("\n")], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = "reservas-carrinha-jfl.csv"
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url)
    toast.success("CSV exportado.")
  }

  const exportPDF = async () => {
    try {
      const { jsPDF } = await import("jspdf")
      const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" })
      doc.setFont("helvetica", "bold"); doc.setFontSize(14); doc.setTextColor(22, 101, 52)
      doc.text("Junta de Freguesia do Louro — Reservas da Carrinha", 14, 14)
      doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(100)
      doc.text(`${new Date().toLocaleDateString("pt-PT")} — ${filtered.length} registos (filtro ativo: ${statusFilter || "todos"})`, 14, 21)
      const cols = ["Código","Estado","Requisitante","Condutor","Levantamento","Entrega","Duração","Destino"]
      const colW = [28, 22, 44, 38, 38, 38, 18, 48]
      let y = 28
      // Header row
      doc.setFillColor(22, 101, 52); doc.rect(14, y, colW.reduce((a,b)=>a+b,0), 7, "F")
      doc.setTextColor(255); doc.setFont("helvetica","bold"); doc.setFontSize(7.5)
      let x = 14
      cols.forEach((c,i) => { doc.text(c, x+1.5, y+5); x += colW[i] })
      y += 7
      filtered.forEach((r, ri) => {
        if (y > 188) { doc.addPage(); y = 14 }
        doc.setFillColor(ri%2===0?255:248, ri%2===0?255:250, ri%2===0?255:252)
        doc.rect(14, y, colW.reduce((a,b)=>a+b,0), 6.5, "F")
        doc.setTextColor(20); doc.setFont("helvetica","normal"); doc.setFontSize(7)
        x = 14
        const row = [
          r.reservation_code||"—", statusLabel(r.status), r.requester_name,
          r.driver_name, fmt(r.pickup_at), fmt(r.return_at),
          pluralDays(durationHours(r.pickup_at,r.return_at)), r.destination||"—"
        ]
        row.forEach((v,i) => {
          doc.text(String(v).substring(0, Math.floor(colW[i]/1.8)), x+1.5, y+4.5)
          x += colW[i]
        })
        y += 6.5
      })
      doc.save("reservas-carrinha-jfl.pdf")
      toast.success("PDF exportado.")
    } catch (e) {
      toast.error("Erro ao gerar PDF.")
    }
  }

  const inputCls = "border border-border rounded-xl bg-card px-3 py-2.5 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/15 transition text-foreground placeholder:text-muted-foreground"

  return (
    <div className="max-w-[1480px] mx-auto px-4 sm:px-6 py-6">
      <PageHero
        title="Administração"
        subtitle="Gestão de pedidos, alteração de estados, exportação de dados."
        right={session
          ? <button onClick={logout} className="px-4 py-2 rounded-xl text-sm font-medium bg-white/10 hover:bg-white/18 text-white border border-white/20 transition">Terminar sessão</button>
          : undefined}
      />

      {/* Login */}
      {!session && (
        <div className="max-w-md mx-auto">
          <Panel title="Acesso Reservado" subtitle="Exclusivo aos funcionários da Junta de Freguesia.">
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-400/8 border border-amber-200 dark:border-amber-400/20 text-amber-800 dark:text-amber-300 text-sm mb-4">
              Por favor autentique-se para aceder à área de administração.
            </div>
            <div className="space-y-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Email institucional</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                  className={inputCls} onKeyDown={e => e.key === "Enter" && login()} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Password</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                  className={inputCls} onKeyDown={e => e.key === "Enter" && login()} />
              </div>
              {loginError && <p className="text-sm text-red-600 dark:text-red-400">{loginError}</p>}
              <button onClick={login} disabled={logging}
                className="w-full py-2.5 rounded-xl text-sm font-semibold text-white bg-green-700 hover:bg-green-600 transition disabled:opacity-50">
                {logging ? "A autenticar…" : "Entrar"}
              </button>
            </div>
          </Panel>
        </div>
      )}

      {/* Dashboard */}
      {session && (
        <div className="space-y-5">
          {/* Tab switcher */}
          <div className="flex gap-1 p-1 bg-muted rounded-xl w-fit">
            {(["table", "charts"] as Tab[]).map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${tab === t ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                {t === "table" ? "Lista" : "Gráficos"}
              </button>
            ))}
          </div>

          {/* Charts */}
          {tab === "charts" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Panel title="Distribuição por Estado">
                {pieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={230}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} dataKey="value" paddingAngle={3}>
                        {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Tooltip formatter={(v) => [v, "Pedidos"]} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : <p className="text-sm text-muted-foreground text-center py-10">Sem dados.</p>}
              </Panel>
              <Panel title="Reservas por Mês (últimos 8)">
                {barData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={230}>
                    <BarChart data={barData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#16a34a" radius={[6,6,0,0]} name="Reservas" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <p className="text-sm text-muted-foreground text-center py-10">Sem dados.</p>}
              </Panel>
            </div>
          )}

          {/* Table */}
          {tab === "table" && (
            <Panel
              title="Pedidos de Reserva"
              subtitle={`${filtered.length} resultado${filtered.length !== 1 ? "s" : ""}`}
              right={
                <div className="flex gap-2">
                  <button onClick={loadRequests} className="px-3 py-1.5 rounded-lg text-xs font-medium border border-border bg-secondary text-secondary-foreground hover:bg-muted transition">Atualizar</button>
                  <button onClick={exportCSV} className="px-3 py-1.5 rounded-lg text-xs font-medium border border-border bg-secondary text-secondary-foreground hover:bg-muted transition">CSV</button>
                  <button onClick={exportPDF} className="px-3 py-1.5 rounded-lg text-xs font-medium border border-amber-200 bg-amber-50 dark:bg-amber-400/10 dark:border-amber-400/25 text-amber-700 dark:text-amber-400 hover:bg-amber-100 transition">PDF</button>
                </div>
              }
            >
              {/* Filters */}
              <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-3 mb-4">
                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as ReservationStatus | "")}
                  className="border border-border rounded-xl px-3 py-2.5 text-sm bg-card text-foreground outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/15 transition">
                  <option value="">Todos os estados</option>
                  <option value="pending">Pendentes</option>
                  <option value="accepted">Aceites</option>
                  <option value="rejected">Recusados</option>
                  <option value="cancelled">Cancelados</option>
                  <option value="completed">Concluídos</option>
                </select>
                <input value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Pesquisar por código, nome, email, condutor, destino…"
                  className="border border-border rounded-xl px-3 py-2.5 text-sm bg-card text-foreground outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/15 transition placeholder:text-muted-foreground" />
              </div>

              {loading ? (
                <div className="text-center py-12 text-muted-foreground text-sm">A carregar…</div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-12 rounded-2xl bg-muted/30 border border-border text-muted-foreground text-sm">
                  Sem pedidos para os filtros selecionados.
                </div>
              ) : (
                <div className="overflow-auto rounded-2xl border border-border">
                  <table className="w-full min-w-[1050px] border-collapse text-sm">
                    <thead>
                      <tr className="bg-muted/40">
                        {["Código","Estado","Requisitante","Condutor","Período","Duração","Destino","Ações"].map(h => (
                          <th key={h} className="px-3 py-3 text-left text-[.65rem] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((r) => (
                        <>
                          <tr key={r.id}
                            className="border-b border-border hover:bg-muted/25 cursor-pointer transition-colors"
                            onClick={() => setExpandedId(expandedId === r.id ? null : r.id)}>
                            <td className="px-3 py-3 font-bold font-mono text-xs text-green-700 dark:text-green-400">{r.reservation_code || "—"}</td>
                            <td className="px-3 py-3">
                              <StatusBadge status={r.status} />
                              {r.status_reason && <div className="text-[.65rem] text-muted-foreground mt-1 max-w-[120px] truncate">{r.status_reason}</div>}
                            </td>
                            <td className="px-3 py-3">
                              <div className="font-semibold text-foreground leading-tight">{r.requester_name}</div>
                              <div className="text-xs text-muted-foreground">{r.requester_email}</div>
                              <div className="text-xs text-muted-foreground">{r.requester_phone}</div>
                            </td>
                            <td className="px-3 py-3">
                              <div className="font-medium text-foreground">{r.driver_name}</div>
                              {r.driver_license && <div className="text-xs text-muted-foreground">{r.driver_license}</div>}
                              {r.passenger_count != null && <div className="text-xs text-muted-foreground">{r.passenger_count} pass.</div>}
                            </td>
                            <td className="px-3 py-3 text-xs">
                              <div className="text-foreground">{fmt(r.pickup_at)}</div>
                              <div className="text-muted-foreground">→ {fmt(r.return_at)}</div>
                            </td>
                            <td className="px-3 py-3 text-xs text-muted-foreground whitespace-nowrap">
                              {pluralDays(durationHours(r.pickup_at, r.return_at))}
                            </td>
                            <td className="px-3 py-3">
                              <div className="text-sm text-foreground">{r.destination || "—"}</div>
                              {r.purpose && <div className="text-xs text-muted-foreground truncate max-w-[120px]">{r.purpose}</div>}
                            </td>
                            <td className="px-3 py-3" onClick={e => e.stopPropagation()}>
                              <div className="flex gap-1.5 flex-wrap">
                                {r.status === "pending" && <>
                                  <button onClick={() => promptStatus(r.id, "accepted")}
                                    className="px-2.5 py-1 rounded-lg text-xs font-semibold text-white bg-green-700 hover:bg-green-600 transition">Aceitar</button>
                                  <button onClick={() => promptStatus(r.id, "rejected")}
                                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-red-50 dark:bg-red-400/10 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-400/25 hover:bg-red-100 transition">Recusar</button>
                                </>}
                                {r.status === "accepted" && <>
                                  <button onClick={() => promptStatus(r.id, "cancelled")}
                                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 dark:bg-amber-400/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-400/25 hover:bg-amber-100 transition">Cancelar</button>
                                  <button onClick={() => promptStatus(r.id, "completed")}
                                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-50 dark:bg-blue-400/10 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-400/25 hover:bg-blue-100 transition">Concluir</button>
                                </>}
                                {["rejected","cancelled"].includes(r.status) && (
                                  <button onClick={() => promptStatus(r.id, "pending")}
                                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-secondary text-secondary-foreground border border-border hover:bg-muted transition">Reabrir</button>
                                )}
                              </div>
                            </td>
                          </tr>
                          {expandedId === r.id && (
                            <tr key={r.id + "-exp"} className="bg-muted/20 border-b border-border">
                              <td colSpan={8} className="px-6 py-4">
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                                  {[
                                    ["NIF", r.requester_nif],
                                    ["Morada", r.requester_address],
                                    ["Tel. Condutor", r.driver_phone],
                                    ["Criado em", fmt(r.created_at)],
                                  ].map(([k, v]) => (
                                    <div key={k as string}>
                                      <div className="text-[.65rem] font-semibold uppercase tracking-wider text-muted-foreground mb-1">{k}</div>
                                      <div className="text-foreground">{v || "—"}</div>
                                    </div>
                                  ))}
                                  {r.notes && (
                                    <div className="col-span-4">
                                      <div className="text-[.65rem] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Observações</div>
                                      <div className="text-foreground">{r.notes}</div>
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          )}
        </div>
      )}
    </div>
  )
}
