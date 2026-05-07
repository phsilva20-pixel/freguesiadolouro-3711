import emailjs from '@emailjs/browser'
import { fmt } from './utils'
import type { VanRequest, ReservationStatus } from './supabase'

const PUBLIC_KEY   = "Isrm50aAnzcx-FV0v"
const SERVICE_ID   = "service_bi6dhks"
const TEMPLATE_ID  = "service_bi6dhks"   // user said same value twice — keeping as is
const JUNTA_EMAIL  = "geral@freguesiadolouro.com"

let _init = false
function ensureInit() {
  if (!_init) {
    emailjs.init({ publicKey: PUBLIC_KEY })
    _init = true
  }
}

export type EmailType = 'submitted' | 'accepted' | 'rejected' | 'cancelled' | 'completed'

const SUBJECTS: Record<EmailType, string> = {
  submitted: "Pedido de reserva recebido — Carrinha JF Louro",
  accepted:  "Reserva aprovada — Carrinha JF Louro",
  rejected:  "Pedido não aprovado — Carrinha JF Louro",
  cancelled: "Reserva cancelada — Carrinha JF Louro",
  completed: "Reserva concluída — Carrinha JF Louro",
}

const MESSAGES: Record<EmailType, (reason?: string) => string> = {
  submitted: () => "O seu pedido de reserva foi recebido e aguarda aprovação pelos serviços da Junta de Freguesia do Louro.",
  accepted:  () => "A sua reserva foi aprovada. Pode levantar a carrinha na data e hora indicadas.",
  rejected:  (r) => `O seu pedido não foi aprovado pelos serviços da Junta.${r ? "\n\nMotivo: " + r : ""}`,
  cancelled: (r) => `A sua reserva foi cancelada.${r ? "\n\nMotivo: " + r : ""}`,
  completed: () => "A sua reserva foi registada como concluída. Obrigado pela utilização.",
}

export async function sendReservationEmail(
  type: EmailType,
  req: Pick<VanRequest, 'requester_email' | 'requester_name' | 'reservation_code' | 'pickup_at' | 'return_at' | 'destination' | 'purpose' | 'driver_name' | 'passenger_count'> & { id: string },
  reason = ""
) {
  try {
    ensureInit()
    const params = {
      to_email:         req.requester_email,
      to_name:          req.requester_name || "Requisitante",
      reservation_code: req.reservation_code || req.id,
      pickup_at:        fmt(req.pickup_at),
      return_at:        fmt(req.return_at),
      destination:      req.destination || "—",
      purpose:          req.purpose     || "—",
      driver_name:      req.driver_name || "—",
      passenger_count:  req.passenger_count ?? "—",
      estado:           statusLabel(type),
      mensagem:         MESSAGES[type](reason),
      assunto:          SUBJECTS[type],
      reason:           reason || "",
      junta_email:      JUNTA_EMAIL,
    }
    await emailjs.send(SERVICE_ID, TEMPLATE_ID, params)
    console.log("[email] sent", type, "→", req.requester_email)
  } catch (e) {
    // Non-blocking — reservation was already saved
    console.warn("[email] failed:", e)
  }
}

function statusLabel(s: ReservationStatus | string): string {
  const m: Record<string, string> = {
    pending: "Pendente", accepted: "Aceite", rejected: "Recusado",
    cancelled: "Cancelado", completed: "Concluído", submitted: "Submetido",
  }
  return m[s] || s
}
