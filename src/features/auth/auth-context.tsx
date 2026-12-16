import * as Linking from 'expo-linking';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { getSupabaseClient } from '@/services/supabase/client';
import { supabaseConfigurationMessage } from '@/services/supabase/config';
import type { AccountRole, AccountStatus } from '@/services/supabase/database.types';

type AuthState = {
  ready: boolean;
  userId: string | null;
  status: AccountStatus | null;
  memberNumber: string | null;
  displayName: string | null;
  roles: AccountRole[];
  recovery: boolean;
  error: string | null;
};

type AuthContextValue = AuthState & {
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  acceptEmailLink: (url: string) => Promise<boolean>;
  updatePassword: (password: string, currentPassword?: string, nonce?: string) => Promise<void>;
  requestReauthentication: () => Promise<void>;
  changeEmail: (email: string) => Promise<void>;
  refresh: () => Promise<void>;
};

const signedOut: AuthState = { ready: true, userId: null, status: null, memberNumber: null, displayName: null, roles: [], recovery: false, error: null };
const AuthContext = createContext<AuthContextValue | null>(null);

function clientOrThrow() {
  const client = getSupabaseClient();
  if (!client) throw new Error(supabaseConfigurationMessage);
  return client;
}

function accountStatus(value: string | undefined): AccountStatus {
  if (value === undefined || value === 'pending') return 'pending';
  if (value === 'active' || value === 'disabled') return value;
  throw new Error('Invalid account status.');
}

function accountRole(value: string): AccountRole {
  if (value === 'member' || value === 'instructor' || value === 'personal_trainer'
    || value === 'nutritionist' || value === 'admin') return value;
  throw new Error('Invalid account role.');
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ ...signedOut, ready: false });
  const refreshVersion = useRef(0);

  const refresh = useCallback(async () => {
    const version = ++refreshVersion.current;
    const client = getSupabaseClient();
    if (!client) {
      setState(signedOut);
      return;
    }
    try {
      const { data: local, error: storageError } = await client.auth.getSession();
      if (version !== refreshVersion.current) return;
      if (storageError) throw storageError;
      if (!local.session) {
        setState(signedOut);
        return;
      }
      const { data: userData, error: userError } = await client.auth.getUser();
      if (version !== refreshVersion.current) return;
      if (userError || !userData.user) throw userError ?? new Error('Session user is missing.');
      const [accountResult, rolesResult] = await Promise.all([
        client.from('account_profiles').select('status, display_name, member_number').eq('user_id', userData.user.id).maybeSingle(),
        client.from('account_roles').select('role').eq('user_id', userData.user.id),
      ]);
      const { data: account, error: accountError } = accountResult;
      if (accountError) throw accountError;
      const { data: roles, error: rolesError } = rolesResult;
      if (rolesError) throw rolesError;
      if (version !== refreshVersion.current) return;
      const verifiedStatus = accountStatus(account?.status);
      const verifiedRoles = roles.map(({ role }) => accountRole(role));
      setState((previous) => ({
        ready: true, userId: userData.user.id, status: verifiedStatus, memberNumber: account?.member_number ?? null, displayName: account?.display_name ?? null,
        roles: verifiedRoles,
        recovery: previous.recovery, error: null,
      }));
    } catch {
      if (version === refreshVersion.current) {
        setState((previous) => ({ ...signedOut, recovery: previous.recovery, error: 'Não foi possível confirmar o acesso. Verifica a ligação e tenta novamente.' }));
      }
    }
  }, []);

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) {
      setTimeout(() => setState(signedOut), 0);
      return;
    }
    setTimeout(() => { void refresh(); }, 0);
    const { data: { subscription } } = client.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        refreshVersion.current += 1;
        setState(signedOut);
      }
      else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        // Avoid awaiting another Supabase request inside the auth callback.
        setTimeout(() => { void refresh(); }, 0);
      }
    });
    return () => subscription.unsubscribe();
  }, [refresh]);

  const signIn = useCallback(async (email: string, password: string) => {
    const client = clientOrThrow();
    const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw new Error('Não foi possível entrar. Confirma os dados da conta ou pede ajuda ao ginásio.');
    await refresh();
  }, [refresh]);

  const signOut = useCallback(async () => {
    const client = clientOrThrow();
    refreshVersion.current += 1;
    const { error } = await client.auth.signOut({ scope: 'global' });
    if (error) {
      await client.auth.signOut({ scope: 'local' });
      setState(signedOut);
      throw new Error('Sessão removida deste dispositivo. A revogação nos outros dispositivos requer ligação à Internet.');
    }
    setState(signedOut);
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    const client = clientOrThrow();
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), { redirectTo: Linking.createURL('auth/callback') });
    if (error) throw new Error('Não foi possível pedir a recuperação. Tenta novamente mais tarde.');
  }, []);

  const acceptEmailLink = useCallback(async (url: string) => {
    const client = clientOrThrow();
    const parsed = new URL(url);
    const redirect = new URL(Linking.createURL('auth/callback'));
    if (parsed.protocol !== redirect.protocol || parsed.host !== redirect.host || parsed.pathname !== redirect.pathname) {
      throw new Error('Ligação de autenticação inválida.');
    }
    const params = new URLSearchParams(parsed.search);
    new URLSearchParams(parsed.hash.slice(1)).forEach((value, key) => params.set(key, value));
    if (params.get('error')) throw new Error('A ligação expirou ou foi rejeitada. Pede uma nova ligação.');
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    const code = params.get('code');
    if ((!accessToken || !refreshToken) && !code) throw new Error('A ligação não contém uma sessão válida. Pede uma nova ligação.');
    const { error } = accessToken && refreshToken
      ? await client.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
      : await client.auth.exchangeCodeForSession(code!);
    if (error) throw new Error('Não foi possível confirmar a ligação. Pede uma nova ligação.');
    const recovery = params.get('type') === 'recovery' || params.get('type') === 'invite';
    setState((previous) => ({ ...previous, recovery }));
    await refresh();
    return recovery;
  }, [refresh]);

  const requestReauthentication = useCallback(async () => {
    const client = clientOrThrow();
    const { error } = await client.auth.reauthenticate();
    if (error) throw new Error('Não foi possível enviar o código de reautenticação. Tenta novamente.');
  }, []);

  const updatePassword = useCallback(async (password: string, currentPassword?: string, nonce?: string) => {
    const client = clientOrThrow();
    const { error } = await client.auth.updateUser({ password, ...(currentPassword ? { current_password: currentPassword } : {}), ...(nonce ? { nonce } : {}) });
    if (error) throw new Error('Não foi possível alterar a palavra-passe. Confirma os requisitos e, se necessário, volta a autenticar-te.');
    setState((previous) => ({ ...previous, recovery: false }));
  }, []);

  const changeEmail = useCallback(async (email: string) => {
    const client = clientOrThrow();
    const { error } = await client.auth.updateUser({ email: email.trim() }, { emailRedirectTo: Linking.createURL('auth/callback') });
    if (error) throw new Error('Não foi possível pedir a alteração de email. Tenta novamente.');
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    ...state, signIn, signOut, requestPasswordReset, acceptEmailLink, updatePassword, requestReauthentication, changeEmail, refresh,
  }), [state, signIn, signOut, requestPasswordReset, acceptEmailLink, updatePassword, requestReauthentication, changeEmail, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('Auth provider is missing.');
  return context;
}
