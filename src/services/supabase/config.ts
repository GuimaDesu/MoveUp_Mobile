export type SupabaseConfig = { url: string; key: string };

export function readSupabaseConfig(url = process.env.EXPO_PUBLIC_SUPABASE_URL, key = process.env.EXPO_PUBLIC_SUPABASE_KEY): SupabaseConfig | null {
  if (!url || !key || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return null;
  try {
    const parsed = new URL(url);
    const local = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if ((parsed.protocol !== 'https:' && !(local && parsed.protocol === 'http:')) || parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) return null;
    return { url: parsed.origin, key };
  } catch {
    return null;
  }
}

export const supabaseConfig = readSupabaseConfig();
export const supabaseConfigurationMessage = 'Configura EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_KEY com o URL base e a Publishable Key do projeto de teste.';
