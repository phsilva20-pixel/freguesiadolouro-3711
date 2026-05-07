import { useState, useCallback, useRef } from "react"
import { toast } from "sonner"
import { useReservations } from "@/contexts/ReservationsContext"
import { createReservation } from "@/lib/reservations"
import { sendReservationEmail } from "@/lib/email"
import { combine, getConflict, fmt, durationHours, pluralDays } from "@/lib/utils"
import VanCalendar from "@/components/VanCalendar"
import StatusBadge from "@/components/StatusBadge"
import Panel from "@/components/Panel"
import PageHero from "@/components/PageHero"
import { cn } from "@/lib/utils"

type Step = 1 | 2 | 3 | 4

interface FormData {
  pickupDate: string; pickupTime: string
  returnDate: string; returnTime: string
  requesterName: string; requesterNif: string
  requesterEmail: string; requesterPhone: string
  requesterAddress: string
  driverName: string; driverLicense: string
  driverPhone: string; passengerCount: string
  destination: string; purpose: string; notes: string
}

interface DocFiles {
  ccFront: File | null
  ccBack: File | null
  licFront: File | null
  licBack: File | null
}

const EMPTY: FormData = {
  pickupDate: "", pickupTime: "09:00",
  returnDate: "", returnTime: "18:00",
  requesterName: "", requesterNif: "",
  requesterEmail: "", requesterPhone: "",
  requesterAddress: "",
  driverName: "", driverLicense: "",
  driverPhone: "", passengerCount: "",
  destination: "", purpose: "", notes: "",
}

const EMPTY_DOCS: DocFiles = { ccFront: null, ccBack: null, licFront: null, licBack: null }

// ── File upload slot ─────────────────────────────────────────
function FileSlot({
  label, file, onFile, required
}: {
  label: string
  file: File | null
  onFile: (f: File | null) => void
  required?: boolean
}) {
  const ref = useRef<HTMLInputElement>(null)
  const preview = file ? URL.createObjectURL(file) : null
  const isPdf = file?.type === "application/pdf"

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <div
        onClick={() => ref.current?.click()}
        className={cn(
          "relative border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden group",
          file
            ? "border-green-400 bg-green-50 dark:bg-green-400/8 h-28"
            : "border-border bg-muted/20 hover:border-green-400 hover:bg-green-50 dark:hover:bg-green-400/8 h-28"
        )}
      >
        {file && !isPdf && preview && (
          <img src={preview} alt={label} className="absolute inset-0 w-full h-full object-cover rounded-xl opacity-80" />
        )}
        {file && isPdf && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-red-500" strokeWidth="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
            <span className="text-xs font-medium text-foreground">{file.name}</span>
          </div>
        )}
        {!file && (
          <div className="flex flex-col items-center gap-2 text-muted-foreground pointer-events-none px-3 text-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="opacity-50">
              <rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
            </svg>
            <span className="text-[.7rem] leading-tight">Clique para carregar<br/><span className="text-[.65rem] opacity-70">JPG, PNG ou PDF</span></span>
          </div>
        )}
        {/* overlay remove button */}
        {file && (
          <button
            type="button"
            onClick={e => { e.stopPropagation(); onFile(null) }}
            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/50 text-white flex items-center justify-center text-xs hover:bg-black/70 transition z-10"
          >✕</button>
        )}
        {/* overlay ok badge */}
        {file && (
          <div className="absolute bottom-1.5 left-1.5 bg-green-600 text-white text-[.6rem] font-bold rounded px-1.5 py-0.5 z-10">✓ Carregado</div>
        )}
      </div>
      <input
        ref={ref}
        type="file"
        accept="image/*,application/pdf"
        className="hidden"
        onChange={e => { const f = e.target.files?.[0]; onFile(f ?? null); e.target.value = "" }}
      />
    </div>
  )
}

function Field({ label, children, required, hint }: { label: string; children: React.ReactNode; required?: boolean; hint?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {hint && <span className="text-[.7rem] text-muted-foreground">{hint}</span>}
    </div>
  )
}

const STEPS = ["Período", "Requisitante", "Condutor"]

export default function Booking() {
  const { unavailable, refresh } = useReservations()
  const [step, setStep] = useState<Step>(1)
  const [form, setForm] = useState<FormData>(EMPTY)
  const [docs, setDocs] = useState<DocFiles>(EMPTY_DOCS)
  const [rgpd, setRgpd] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<{ code: string; id: string; pickup: string; returnAt: string; name: string; email: string } | null>(null)
  const [periodError, setPeriodError] = useState<string | null>(null)

  const set = (k: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))
  const setDoc = (k: keyof DocFiles) => (f: File | null) =>
    setDocs(d => ({ ...d, [k]: f }))

  const pickup = combine(form.pickupDate, form.pickupTime)
  const returnAt = combine(form.returnDate, form.returnTime)
  const conflict = pickup && returnAt ? getConflict(pickup, returnAt, unavailable) : undefined
  const datesOk = !!(pickup && returnAt && !conflict && new Date(pickup) < new Date(returnAt))
  const hours = pickup && returnAt ? durationHours(pickup, returnAt) : 0

  const validatePeriod = useCallback((): boolean => {
    if (!pickup || !returnAt) { setPeriodError("Preencha data e hora de levantamento e entrega."); return false }
    if (new Date(pickup) >= new Date(returnAt)) { setPeriodError("A entrega tem de ser posterior ao levantamento."); return false }
    if (conflict) { setPeriodError(`Período indisponível — existe pedido ${conflict.status === "pending" ? "pendente" : "aceite"} a sobrepor-se.`); return false }
    setPeriodError(null); return true
  }, [pickup, returnAt, conflict])

  const handleDayClick = (key: string) => {
    if (!form.pickupDate) { setForm(f => ({ ...f, pickupDate: key })); return }
    if (!form.returnDate && key >= form.pickupDate) setForm(f => ({ ...f, returnDate: key }))
  }

  const handleSubmit = async () => {
    if (!pickup || !returnAt) return
    setSubmitting(true)
    try {
      const res = await createReservation({
        requester_name: form.requesterName,
        requester_nif: form.requesterNif || undefined,
        requester_email: form.requesterEmail,
        requester_phone: form.requesterPhone,
        requester_address: form.requesterAddress || undefined,
        driver_name: form.driverName,
        driver_license: form.driverLicense || undefined,
        driver_phone: form.driverPhone || undefined,
        passenger_count: form.passengerCount ? Number(form.passengerCount) : null,
        pickup_at: pickup, return_at: returnAt,
        destination: form.destination || undefined,
        purpose: form.purpose || undefined,
        notes: form.notes || undefined,
      })
      const partial = {
        id: res.id, reservation_code: res.reservation_code,
        requester_email: form.requesterEmail, requester_name: form.requesterName,
        pickup_at: pickup, return_at: returnAt,
        destination: form.destination || null, purpose: form.purpose || null,
        driver_name: form.driverName, passenger_count: form.passengerCount ? Number(form.passengerCount) : null,
      }
      await sendReservationEmail("submitted", partial)
      await refresh()
      setResult({ code: res.reservation_code, id: res.id, pickup, returnAt, name: form.requesterName, email: form.requesterEmail })
      setStep(4)
      toast.success("Reserva registada com sucesso!")
    } catch (e: unknown) {
      toast.error("Erro ao criar reserva: " + (e instanceof Error ? e.message : ""))
    } finally {
      setSubmitting(false)
    }
  }

  // ── Success ─────────────────────────────────────────
  if (step === 4 && result) {
    return (
      <div className="max-w-[1480px] mx-auto px-4 sm:px-6 py-6">
        <PageHero title="Reserva Registada" subtitle="Guarde o código — será necessário para acompanhar o estado do pedido." />
        <div className="max-w-lg mx-auto">
          <Panel>
            <div className="text-center py-4">
              <div className="w-14 h-14 rounded-full bg-green-100 dark:bg-green-400/15 flex items-center justify-center mx-auto mb-4">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-green-600 dark:text-green-400" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              </div>
              <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">Código de Reserva</div>
              <div className="text-3xl font-bold tracking-[.12em] text-foreground font-mono bg-muted/40 rounded-xl px-6 py-4 mb-5 border border-border">{result.code}</div>
              <div className="text-left bg-muted/30 rounded-xl p-4 mb-4 space-y-1.5 text-sm text-muted-foreground border border-border">
                <div className="text-foreground font-medium mb-2">{result.name}</div>
                <div>✉️ {result.email}</div>
                <div>🕐 Levantamento: <span className="text-foreground font-medium">{fmt(result.pickup)}</span></div>
                <div>🕐 Entrega: <span className="text-foreground font-medium">{fmt(result.returnAt)}</span></div>
              </div>
              <div className="p-3 rounded-xl bg-green-50 dark:bg-green-400/8 border border-green-200 dark:border-green-400/20 text-green-800 dark:text-green-300 text-sm mb-5">
                Pedido registado e aguarda aprovação. Foi enviado email de confirmação.
              </div>
              <button onClick={() => { setForm(EMPTY); setDocs(EMPTY_DOCS); setRgpd(false); setStep(1); setResult(null) }}
                className="w-full py-2.5 rounded-xl text-sm font-semibold text-white bg-green-700 hover:bg-green-600 transition">
                Nova Reserva
              </button>
            </div>
          </Panel>
        </div>
      </div>
    )
  }

  // ── Form ────────────────────────────────────────────
  return (
    <div className="max-w-[1480px] mx-auto px-4 sm:px-6 py-6">
      <PageHero
        title="Aluguer da Carrinha"
        subtitle="Serviço disponível a residentes e associações locais. Reserva sujeita a aprovação."
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-5 items-start">

        {/* ── Form Panel ── */}
        <Panel title="Nova Reserva" subtitle="Preencha os dados em 3 passos simples.">
          {/* Stepper */}
          <div className="flex items-center mb-6">
            {STEPS.map((label, i) => {
              const s = (i + 1) as Step
              const done = step > s
              const active = step === s
              return (
                <div key={s} className="flex items-center flex-1">
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all",
                      done   ? "bg-green-600 border-green-600 text-white" :
                      active ? "bg-green-700 border-green-700 text-white" :
                               "bg-card border-border text-muted-foreground"
                    )}>{done ? "✓" : s}</div>
                    <span className={cn("text-xs font-medium hidden sm:block", active || done ? "text-foreground" : "text-muted-foreground")}>{label}</span>
                  </div>
                  {i < 2 && <div className={cn("flex-1 h-0.5 mx-2", done ? "bg-green-600" : "bg-border")} />}
                </div>
              )
            })}
          </div>

          {/* ── Step 1 ── */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Levantamento — Dia" required>
                  <input type="date" value={form.pickupDate} onChange={set("pickupDate")} className="inp" />
                </Field>
                <Field label="Hora" required>
                  <input type="time" value={form.pickupTime} onChange={set("pickupTime")} className="inp" />
                </Field>
                <Field label="Entrega — Dia" required>
                  <input type="date" value={form.returnDate} onChange={set("returnDate")} className="inp" />
                </Field>
                <Field label="Hora" required>
                  <input type="time" value={form.returnTime} onChange={set("returnTime")} className="inp" />
                </Field>
                <Field label="Destino">
                  <input placeholder="Ex: Braga, Hospital…" value={form.destination} onChange={set("destination")} className="inp" />
                </Field>
                <Field label="Finalidade">
                  <input placeholder="Ex: Excursão associação…" value={form.purpose} onChange={set("purpose")} className="inp" />
                </Field>
              </div>
              {datesOk && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-green-50 dark:bg-green-400/8 border border-green-200 dark:border-green-400/20 text-sm text-green-800 dark:text-green-300">
                  <span className="mt-0.5">✓</span>
                  <div><strong>Período disponível.</strong> {fmt(pickup)} → {fmt(returnAt)} ({pluralDays(hours)})</div>
                </div>
              )}
              {periodError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-400/8 border border-red-200 dark:border-red-400/20 text-sm text-red-700 dark:text-red-400">{periodError}</div>
              )}
              {!datesOk && !periodError && conflict && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-400/8 border border-red-200 dark:border-red-400/20 text-sm text-red-700 dark:text-red-400">
                  <strong>Período indisponível.</strong> Existe pedido <StatusBadge status={conflict.status} className="mx-1" /> a sobrepor-se.
                </div>
              )}
              <button onClick={() => { if (validatePeriod()) setStep(2) }}
                className="w-full py-2.5 rounded-xl text-sm font-semibold text-white bg-green-700 hover:bg-green-600 transition">
                Continuar →
              </button>
            </div>
          )}

          {/* ── Step 2: Requester + Docs + RGPD ── */}
          {step === 2 && (
            <div className="space-y-5">

              {/* Personal data */}
              <div className="grid grid-cols-2 gap-3">
                <Field label="Nome completo" required>
                  <input placeholder="Nome e apelido" value={form.requesterName} onChange={set("requesterName")} className="inp" />
                </Field>
                <Field label="NIF">
                  <input placeholder="NIF ou BI" value={form.requesterNif} onChange={set("requesterNif")} className="inp" />
                </Field>
                <Field label="Email" required hint="Receberá a confirmação neste email">
                  <input type="email" placeholder="email@exemplo.pt" value={form.requesterEmail} onChange={set("requesterEmail")} className="inp" />
                </Field>
                <Field label="Telefone" required>
                  <input type="tel" placeholder="9XX XXX XXX" value={form.requesterPhone} onChange={set("requesterPhone")} className="inp" />
                </Field>
                <div className="col-span-2">
                  <Field label="Morada">
                    <input placeholder="Rua, nº, código postal" value={form.requesterAddress} onChange={set("requesterAddress")} className="inp" />
                  </Field>
                </div>
              </div>

              {/* Document upload section */}
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-[.65rem] font-bold uppercase tracking-widest text-muted-foreground whitespace-nowrap">
                    Documentos de identificação
                  </span>
                  <div className="flex-1 h-px bg-border" />
                </div>

                <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-400/8 border border-blue-200 dark:border-blue-400/20 text-blue-800 dark:text-blue-300 text-xs mb-4 leading-relaxed">
                  <strong>Obrigatório:</strong> Carregue foto legível do Cartão de Cidadão (frente e verso) e da Carta de Condução (frente e verso).
                  Formatos aceites: JPG, PNG ou PDF. Os documentos serão tratados de forma confidencial.
                </div>

                <div className="grid grid-cols-2 gap-3 mb-1">
                  <div>
                    <div className="text-[.65rem] font-bold uppercase tracking-widest text-muted-foreground mb-2 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded bg-blue-100 dark:bg-blue-400/15 flex items-center justify-center text-blue-600 dark:text-blue-400 text-[.6rem] font-bold flex-shrink-0">CC</span>
                      Cartão de Cidadão
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <FileSlot label="Frente" file={docs.ccFront} onFile={setDoc("ccFront")} required />
                      <FileSlot label="Verso" file={docs.ccBack} onFile={setDoc("ccBack")} required />
                    </div>
                  </div>
                  <div>
                    <div className="text-[.65rem] font-bold uppercase tracking-widest text-muted-foreground mb-2 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded bg-green-100 dark:bg-green-400/15 flex items-center justify-center text-green-700 dark:text-green-400 text-[.6rem] font-bold flex-shrink-0">C</span>
                      Carta de Condução
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <FileSlot label="Frente" file={docs.licFront} onFile={setDoc("licFront")} required />
                      <FileSlot label="Verso" file={docs.licBack} onFile={setDoc("licBack")} required />
                    </div>
                  </div>
                </div>

                {/* Doc status indicator */}
                <div className="flex gap-3 mt-2 text-xs flex-wrap">
                  {[
                    { k: "ccFront" as keyof DocFiles, label: "CC Frente" },
                    { k: "ccBack"  as keyof DocFiles, label: "CC Verso"  },
                    { k: "licFront" as keyof DocFiles, label: "Carta Frente" },
                    { k: "licBack"  as keyof DocFiles, label: "Carta Verso"  },
                  ].map(({ k, label }) => (
                    <span key={k} className={cn(
                      "flex items-center gap-1 px-2 py-0.5 rounded-full border font-medium",
                      docs[k]
                        ? "bg-green-50 dark:bg-green-400/10 border-green-200 dark:border-green-400/25 text-green-700 dark:text-green-400"
                        : "bg-muted border-border text-muted-foreground"
                    )}>
                      {docs[k] ? "✓" : "○"} {label}
                    </span>
                  ))}
                </div>
              </div>

              {/* RGPD consent */}
              <div className="border border-amber-200 dark:border-amber-400/30 rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 bg-amber-50 dark:bg-amber-400/10 border-b border-amber-200 dark:border-amber-400/30 flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-amber-600 dark:text-amber-400 flex-shrink-0" strokeWidth="2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  </svg>
                  <span className="text-[.72rem] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    Proteção de Dados Pessoais — RGPD
                  </span>
                </div>
                <div className="px-4 py-3 text-xs text-muted-foreground leading-relaxed space-y-2 bg-card">
                  <p>
                    Os dados pessoais recolhidos neste formulário, incluindo os documentos de identificação, serão tratados pela
                    <strong className="text-foreground"> Junta de Freguesia do Louro</strong> exclusivamente para efeitos de gestão
                    do serviço de aluguer da carrinha municipal.
                  </p>
                  <p>
                    Os dados serão conservados pelo período legalmente obrigatório e não serão partilhados com terceiros sem o seu consentimento,
                    salvo obrigação legal. Tem direito a aceder, retificar, apagar ou limitar o tratamento dos seus dados, nos termos do
                    <strong className="text-foreground"> Regulamento (UE) 2016/679 (RGPD)</strong> e da legislação nacional aplicável.
                  </p>
                  <p>
                    Para exercer os seus direitos, contacte: <a href="mailto:geral@freguesiadolouro.com" className="text-green-700 dark:text-green-400 font-medium hover:underline">geral@freguesiadolouro.com</a>
                  </p>
                </div>
                <div className="px-4 py-3 bg-amber-50/50 dark:bg-amber-400/5 border-t border-amber-100 dark:border-amber-400/20">
                  <label className="flex items-start gap-3 cursor-pointer group">
                    <div className="relative mt-0.5 flex-shrink-0">
                      <input
                        type="checkbox"
                        checked={rgpd}
                        onChange={e => setRgpd(e.target.checked)}
                        className="sr-only"
                      />
                      <div className={cn(
                        "w-5 h-5 rounded border-2 flex items-center justify-center transition-all",
                        rgpd
                          ? "bg-green-600 border-green-600"
                          : "bg-card border-border group-hover:border-green-400"
                      )}>
                        {rgpd && <svg width="10" height="10" viewBox="0 0 12 12" fill="none"><polyline points="2 6 5 9 10 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                      </div>
                    </div>
                    <span className="text-xs text-foreground leading-relaxed">
                      <strong>Li e aceito</strong> a política de privacidade e autorizo o tratamento dos meus dados pessoais e dos documentos
                      de identificação para os fins descritos acima, nos termos do RGPD.
                      <span className="text-red-500 ml-1">*</span>
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button onClick={() => setStep(1)}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-border bg-secondary text-secondary-foreground hover:bg-muted transition">
                  ← Voltar
                </button>
                <button onClick={() => {
                  if (!form.requesterName.trim() || !form.requesterEmail.trim() || !form.requesterPhone.trim()) {
                    toast.error("Nome, email e telefone são obrigatórios."); return
                  }
                  if (!docs.ccFront || !docs.ccBack) {
                    toast.error("Carregue o Cartão de Cidadão (frente e verso)."); return
                  }
                  if (!docs.licFront || !docs.licBack) {
                    toast.error("Carregue a Carta de Condução (frente e verso)."); return
                  }
                  if (!rgpd) {
                    toast.error("É obrigatório aceitar a política de proteção de dados (RGPD)."); return
                  }
                  setStep(3)
                }} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-green-700 hover:bg-green-600 transition">
                  Continuar →
                </button>
              </div>
            </div>
          )}

          {/* ── Step 3: Driver + Review ── */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Nome do Condutor" required>
                  <input placeholder="Nome completo" value={form.driverName} onChange={set("driverName")} className="inp" />
                </Field>
                <Field label="Carta de Condução">
                  <input placeholder="Nº da carta" value={form.driverLicense} onChange={set("driverLicense")} className="inp" />
                </Field>
                <Field label="Tel. do Condutor">
                  <input type="tel" value={form.driverPhone} onChange={set("driverPhone")} className="inp" />
                </Field>
                <Field label="N.º Passageiros">
                  <input type="number" min="0" max="20" value={form.passengerCount} onChange={set("passengerCount")} className="inp" />
                </Field>
                <div className="col-span-2">
                  <Field label="Observações">
                    <textarea placeholder="Notas adicionais, necessidades especiais…"
                      value={form.notes} onChange={set("notes")}
                      className="inp min-h-[70px] resize-y" />
                  </Field>
                </div>
              </div>

              {/* Review */}
              <div className="bg-muted/40 border border-border rounded-xl p-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Resumo do Pedido</div>
                <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm mb-3">
                  {[
                    ["Levantamento", fmt(pickup)],
                    ["Entrega", fmt(returnAt)],
                    ["Duração", hours > 0 ? pluralDays(hours) : "—"],
                    ["Destino", form.destination || "—"],
                    ["Requisitante", form.requesterName],
                    ["Email", form.requesterEmail],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <div className="text-[.65rem] text-muted-foreground font-medium uppercase tracking-wide">{k}</div>
                      <div className="text-foreground font-medium mt-0.5 truncate">{v}</div>
                    </div>
                  ))}
                </div>
                {/* Docs summary */}
                <div className="border-t border-border pt-3">
                  <div className="text-[.65rem] text-muted-foreground font-medium uppercase tracking-wide mb-1.5">Documentos carregados</div>
                  <div className="flex gap-2 flex-wrap">
                    {[
                      { k: "ccFront", l: "CC Frente" },
                      { k: "ccBack",  l: "CC Verso"  },
                      { k: "licFront",l: "Carta Frente" },
                      { k: "licBack", l: "Carta Verso"  },
                    ].map(({ k, l }) => (
                      <span key={k} className={cn(
                        "text-xs px-2 py-0.5 rounded-full border font-medium",
                        docs[k as keyof DocFiles]
                          ? "bg-green-50 dark:bg-green-400/10 border-green-200 dark:border-green-400/25 text-green-700 dark:text-green-400"
                          : "bg-red-50 dark:bg-red-400/10 border-red-200 dark:border-red-400/25 text-red-600 dark:text-red-400"
                      )}>
                        {docs[k as keyof DocFiles] ? "✓" : "✗"} {l}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button onClick={() => setStep(2)}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-border bg-secondary text-secondary-foreground hover:bg-muted transition">
                  ← Voltar
                </button>
                <button onClick={() => {
                  if (!form.driverName.trim()) { toast.error("Indique o nome do condutor."); return }
                  handleSubmit()
                }} disabled={submitting}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-green-700 hover:bg-green-600 transition disabled:opacity-50 disabled:cursor-not-allowed">
                  {submitting ? "A submeter…" : "Submeter Pedido de Reserva"}
                </button>
              </div>
            </div>
          )}
        </Panel>

        {/* ── Sidebar ── */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-[64px]">
          <Panel title="Disponibilidade" subtitle="Clique num dia para preencher as datas.">
            <VanCalendar unavailable={unavailable} onDayClick={handleDayClick} compact />
          </Panel>

          <Panel title="Resumo">
            {(!pickup || !returnAt) && <p className="text-sm text-muted-foreground">Preencha as datas para ver o resumo.</p>}
            {pickup && returnAt && new Date(pickup) >= new Date(returnAt) && (
              <p className="text-sm text-red-600 dark:text-red-400">A entrega tem de ser posterior ao levantamento.</p>
            )}
            {datesOk && (
              <div className="space-y-1.5 text-sm">
                <div className="flex items-center gap-1.5 text-green-700 dark:text-green-400 font-semibold mb-2">
                  <span className="w-2 h-2 rounded-full bg-green-500" /> Disponível
                </div>
                {[["Levantamento", fmt(pickup)], ["Entrega", fmt(returnAt)], ["Duração", pluralDays(hours)]].map(([k, v]) => (
                  <div key={k} className="flex justify-between text-xs">
                    <span className="text-muted-foreground">{k}</span>
                    <span className="font-medium text-foreground">{v}</span>
                  </div>
                ))}
              </div>
            )}
            {conflict && pickup && returnAt && new Date(pickup) < new Date(returnAt) && (
              <div className="text-sm space-y-1.5">
                <div className="flex items-center gap-1.5 text-red-600 dark:text-red-400 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-red-500" /> Indisponível
                </div>
                <p className="text-xs text-muted-foreground">Existe pedido <StatusBadge status={conflict.status} /> em conflito.</p>
              </div>
            )}
          </Panel>

          <Panel title="Veículo" subtitle="Carrinha municipal — transporte de passageiros">
            <svg viewBox="0 0 300 110" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
              <rect x="10" y="28" width="278" height="62" rx="10" fill="#166534"/>
              <path d="M10 52 L10 90 Q10 90 20 90 L96 90 L96 28 Q68 28 48 40 L10 52Z" fill="#14532d"/>
              <rect x="106" y="36" width="50" height="32" rx="5" fill="#bfdbfe" opacity=".9"/>
              <rect x="164" y="36" width="50" height="32" rx="5" fill="#bfdbfe" opacity=".9"/>
              <rect x="222" y="36" width="54" height="32" rx="5" fill="#bfdbfe" opacity=".88"/>
              <path d="M52 42 L94 32 L94 66 L52 66Z" fill="#bfdbfe" opacity=".85"/>
              <line x1="100" y1="33" x2="100" y2="86" stroke="white" strokeWidth="1.5" opacity=".15"/>
              <line x1="158" y1="33" x2="158" y2="86" stroke="white" strokeWidth="1.5" opacity=".15"/>
              <line x1="218" y1="33" x2="218" y2="86" stroke="white" strokeWidth="1.5" opacity=".15"/>
              <rect x="10" y="75" width="278" height="3" fill="#4ade80"/>
              <circle cx="72" cy="93" r="15" fill="#1f2937"/><circle cx="72" cy="93" r="9" fill="#374151"/><circle cx="72" cy="93" r="4" fill="#9ca3af"/>
              <circle cx="236" cy="93" r="15" fill="#1f2937"/><circle cx="236" cy="93" r="9" fill="#374151"/><circle cx="236" cy="93" r="4" fill="#9ca3af"/>
              <rect x="12" y="56" width="11" height="8" rx="2" fill="#fef9c3"/>
              <rect x="277" y="56" width="9" height="8" rx="2" fill="#fca5a5"/>
              <text x="155" y="69" textAnchor="middle" fill="rgba(255,255,255,.22)" fontSize="7.5" fontFamily="Georgia,serif" fontWeight="bold" letterSpacing="2">JF DO LOURO</text>
            </svg>
            <p className="text-xs text-muted-foreground text-center mt-3 leading-relaxed">
              Reserva sujeita a validação.<br/>Períodos pendentes e aceites ficam bloqueados.
            </p>
          </Panel>
        </aside>
      </div>
    </div>
  )
}
