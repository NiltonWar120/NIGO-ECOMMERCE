import { createClient } from '@supabase/supabase-js'
import { DEMO_MODE, SUPABASE_URL, SUPABASE_ANON_KEY } from './config'

export const supabase = DEMO_MODE
  ? null
  : createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
