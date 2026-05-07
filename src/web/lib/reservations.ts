import { supabase, type VanRequest, type UnavailableSlot, type ReservationPayload, type ReservationStatus } from "./supabase"

export async function fetchUnavailable(): Promise<UnavailableSlot[]> {
  let res = await supabase
    .from("junta_van_unavailable")
    .select("*")
    .order("pickup_at", { ascending: true })

  if (res.error) {
    const rpc = await supabase.rpc("get_junta_van_unavailable")
    if (!rpc.error) return rpc.data || []
    throw new Error(rpc.error.message || "Não foi possível carregar disponibilidade")
  }

  return res.data || []
}

export async function createReservation(payload: ReservationPayload): Promise<{ id: string; reservation_code: string }> {
  const { data, error } = await supabase.rpc("create_junta_van_reservation", { payload })
  if (error) throw new Error(error.message || "Erro ao criar reserva")
  const res = Array.isArray(data) ? data[0] : data
  return res
}

export async function fetchAdminRequests(): Promise<VanRequest[]> {
  const { data, error } = await supabase
    .from("junta_van_requests")
    .select("*")
    .order("pickup_at", { ascending: false })
  if (error) throw new Error(error.message)
  return data || []
}

export async function updateRequestStatus(
  id: string,
  status: ReservationStatus,
  reason?: string
): Promise<void> {
  const { error } = await supabase
    .from("junta_van_requests")
    .update({
      status,
      status_reason: reason || null,
      decided_at: new Date().toISOString(),
    })
    .eq("id", id)
  if (error) throw new Error(error.message)
}

export async function fetchRequestByCode(code: string): Promise<VanRequest | null> {
  // Public lookup — only works if authenticated or using the view
  // We use the admin path if authenticated, or try public view
  const { data, error } = await supabase
    .from("junta_van_requests")
    .select("*")
    .eq("reservation_code", code.toUpperCase())
    .single()

  if (error) return null
  return data
}
