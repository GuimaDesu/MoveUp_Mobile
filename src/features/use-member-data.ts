import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppPreferences } from '@/features/profile/profile-preferences-context';
import { getSupabaseClient } from '@/services/supabase/client';

export type MemberClient = NonNullable<ReturnType<typeof getSupabaseClient>>;

export function useMemberData<T>(
  initial: () => T,
  load: (client: MemberClient, memberId: string) => Promise<T>,
  label: string,
) {
  const { memberId } = useAppPreferences();
  const [data, setData] = useState(initial);
  const [busy, setBusy] = useState(!!memberId);
  const [error, setError] = useState('');
  const pending = useRef(false);

  const run = useCallback(async (action: typeof load, failure: string) => {
    if (pending.current || !memberId) return false;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const client = getSupabaseClient();
      if (!client) throw new Error();
      const next = await action(client, memberId);
      setData(next);
      return true;
    } catch {
      setError(failure);
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }, [memberId]);

  const refresh = useCallback(() => run(load, 'Não foi possível carregar ' + label + '. Confirma a ligação.'), [run, load, label]);
  useEffect(() => {
    if (!memberId) return;
    const timer = setTimeout(() => { void refresh(); }, 0);
    return () => clearTimeout(timer);
  }, [memberId, refresh]);

  return { data, setData, run, refresh, busy, error };
}
