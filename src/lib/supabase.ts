
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        // Bypass the Navigator LockManager lock — it only coordinates token
        // refresh across browser tabs, and under load its acquire timeout
        // produced "lock timed out" warnings that stalled every request.
        // Same-tab refresh concurrency is already deduped by the client.
        lock: async <R>(_name: string, _acquireTimeout: number, fn: () => Promise<R>): Promise<R> => await fn(),
    },
})
