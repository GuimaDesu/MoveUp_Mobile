export type SupabaseConfig = { url: string; key: string };

// Public client configuration travels with every checkout and native bundle.
const defaultSupabaseConfig: SupabaseConfig = {
  url: 'https://qtkaqeovvhxhzglaxudi.supabase.co',
  key: 'sb_publishable_lvC8rD27TeQGA50S3qbZVg_sdvgUxIg',
};

export function readSupabaseConfig(
  url = process.env.EXPO_PUBLIC_SUPABASE_URL,
  key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_KEY,
): SupabaseConfig | null {
  // An override must supply both values to avoid mixing different projects.
  if (url === undefined && key === undefined) {
    url = defaultSupabaseConfig.url;
    key = defaultSupabaseConfig.key;
  }
  url = url?.trim();
  key = key?.trim();
  if (!url || !key || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key) || key === 'sb_publishable_replace_me') return null;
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
export const supabaseConfigurationMessage = 'Configura EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY com o URL base e a Publishable Key do projeto de teste e recarrega a aplicação.';
