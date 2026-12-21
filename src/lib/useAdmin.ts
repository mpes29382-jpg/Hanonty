import { useEffect, useState } from 'react'
import { supabase } from './supabase'
// Only controls what is SHOWN. The database (is_admin() in RLS) is what actually enforces permissions.
export function useAdmin() {
  const [admin, setAdmin] = useState<boolean | null>(null)
  useEffect(() => { supabase.rpc('is_admin').then(({ data, error }) => setAdmin(!error && data === true)) }, [])
  return admin
}
