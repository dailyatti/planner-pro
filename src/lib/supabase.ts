import { createClient } from '@supabase/supabase-js'

type UserDataType = 
  | { [key: string]: unknown }[]  // Arrays for notes, goals, plans, etc.
  | { [key: string]: unknown }    // Objects for budget_settings

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Production mode - minimal logging
if (import.meta.env.DEV) {
  console.log('🔧 SUPABASE KONFIGURÁCIÓ ELLENŐRZÉS:')
  console.log('📍 URL:', supabaseUrl)
  console.log('🔑 Anon Key létezik:', !!supabaseAnonKey)
}

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ KRITIKUS HIBA: Hiányzó Supabase környezeti változók!')
  throw new Error('Missing Supabase environment variables')
}

// Validate URL format
if (!supabaseUrl.startsWith('https://') || !supabaseUrl.includes('.supabase.co')) {
  console.error('❌ HIBÁS URL FORMÁTUM:', supabaseUrl)
  throw new Error('Invalid Supabase URL format')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
    debug: import.meta.env.DEV,
  },
  global: {
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'X-Client-Info': 'contentplanner-pro@1.0.0',
    },
  },
  db: {
    schema: 'public',
  },
  realtime: {
    params: {
      eventsPerSecond: 2,
    },
  },
})

// Production connection test - minimal logging
if (import.meta.env.DEV) {
  console.log('🧪 SUPABASE KAPCSOLAT TESZTELÉSE...')
  
  supabase.auth.getSession()
    .then(({ error }) => {
      if (error) {
        console.error('❌ AUTH SESSION HIBA:', error.message)
      } else {
        console.log('✅ AUTH SESSION SIKERES!')
      }
    })
    .catch((err) => {
      console.error('❌ AUTH SESSION HIBA:', err.message)
    })
}

export type Database = {
  public: {
    Tables: {
      user_data: {
        Row: {
          id: string
          user_id: string
          data_type: 'notes' | 'goals' | 'plans' | 'drawings' | 'subscriptions' | 'transactions' | 'budget_settings'
          data: UserDataType
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          data_type: 'notes' | 'goals' | 'plans' | 'drawings' | 'subscriptions' | 'transactions' | 'budget_settings'
          data: UserDataType
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          data_type?: 'notes' | 'goals' | 'plans' | 'drawings' | 'subscriptions' | 'transactions' | 'budget_settings'
          data?: UserDataType
          created_at?: string
          updated_at?: string
        }
      }
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}