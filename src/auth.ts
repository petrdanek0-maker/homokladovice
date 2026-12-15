
import { supabase } from './supabase'

export async function ensureAnonymousSession() {
  // Zjistíme, zda už hráč má platnou relaci.
  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession()

  if (sessionError) {
    throw sessionError
  }

  if (sessionData.session) {
    return sessionData.session.user
  }

  // Pokud relace neexistuje, vytvoříme anonymního hráče.
  const { data, error } = await supabase.auth.signInAnonymously()

  if (error) {
    throw error
  }

  if (!data.user) {
    throw new Error('Nepodařilo se vytvořit hráče.')
  }

  return data.user
}
