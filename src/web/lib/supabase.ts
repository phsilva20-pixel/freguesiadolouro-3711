import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = "https://wazmdchrcoxbacntauzg.supabase.co"
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indhem1kY2hyY294YmFjbnRhdXpnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDY2NjMzNDksImV4cCI6MjA2MjIzOTM0OX0.gASjMJOsZ4yvYlX_1aPOWV9ywgfJsVNMbVOKH8mJLkE"

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

export type ReservationStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'completed'

export interface VanRequest {
  id: string
  reservation_code: string
  requester_name: string
  requester_nif: string | null
  requester_email: string
  requester_phone: string
  requester_address: string | null
  driver_name: string
  driver_license: string | null
  driver_phone: string | null
  passenger_count: number | null
  pickup_at: string
  return_at: string
  destination: string | null
  purpose: string | null
  notes: string | null
  status: ReservationStatus
  status_reason: string | null
  created_at: string
  updated_at: string
  decided_at: string | null
}

export interface UnavailableSlot {
  id: string
  reservation_code: string
  pickup_at: string
  return_at: string
  status: ReservationStatus
}

export type ReservationPayload = {
  requester_name: string
  requester_nif?: string
  requester_email: string
  requester_phone: string
  requester_address?: string
  driver_name: string
  driver_license?: string
  driver_phone?: string
  passenger_count?: number | null
  pickup_at: string
  return_at: string
  destination?: string
  purpose?: string
  notes?: string
}
