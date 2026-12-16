import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createThemedStyles, useAppTheme } from '@/components/app-theme';
import { useAuth } from '@/features/auth/auth-context';
import { isStrongPassword } from '@/features/auth/password-policy';
import { getSupabaseClient } from '@/services/supabase/client';

export default function AccountScreen() {
  const { ui } = useAppTheme();
  const styles = useStyles();
  const auth = useAuth();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [nonce, setNonce] = useState('');
  const [email, setEmail] = useState('');
  const [factorId, setFactorId] = useState<string | null>(null);
  const [factorSecret, setFactorSecret] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaLevel, setMfaLevel] = useState('aal1');

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client || auth.status !== 'active') return;
    let active = true;
    void Promise.all([client.auth.mfa.listFactors(), client.auth.mfa.getAuthenticatorAssuranceLevel()]).then(([factors, level]) => {
      if (!active) return;
      setFactorId(factors.data?.totp?.[0]?.id ?? null);
      setMfaLevel(level.data?.currentLevel ?? 'aal1');
    });
    return () => { active = false; };
  }, [auth.status]);

  async function run(action: () => Promise<void>, success: string) {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      await action();
      setMessage(success);
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'A operação falhou. Tenta novamente.');
    } finally {
      setBusy(false);
    }
  }

  async function enrollMfa() {
    const client = getSupabaseClient();
    if (!client) throw new Error('Configuração Supabase em falta.');
    const { data, error } = await client.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'MoveUp Connect' });
    if (error || !data?.totp?.secret) throw new Error('Não foi possível iniciar a autenticação de dois fatores.');
    setFactorId(data.id);
    setFactorSecret(data.totp.secret);
  }

  async function verifyMfa() {
    const client = getSupabaseClient();
    if (!client || !factorId || !/^\d{6}$/.test(mfaCode)) throw new Error('Introduz um código de seis dígitos da aplicação autenticadora.');
    const { error } = await client.auth.mfa.challengeAndVerify({ factorId, code: mfaCode });
    if (error) throw new Error('O código não foi confirmado. Tenta um código novo.');
    setFactorSecret(null);
    setMfaCode('');
    setMfaLevel('aal2');
  }

  return (
    <SafeAreaView style={ui.screen}>
      <ScrollView contentContainerStyle={[ui.scroll, styles.content]} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={styles.title}>{auth.displayName ?? 'A tua conta'}</Text>
        {auth.status === 'pending' ? <Text style={ui.muted}>A conta ainda aguarda aprovação do ginásio. O acesso aos dados está suspenso.</Text> : null}
        {auth.status === 'disabled' ? <Text style={ui.muted}>Esta conta está desativada. Contacta o ginásio para obter ajuda.</Text> : null}
        {auth.error ? <Text style={ui.accentText}>{auth.error}</Text> : null}
        {auth.status === 'active' ? (
          <>
            {auth.roles.includes('member') && <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace('/inicio')} style={ui.secondaryButton}>
              <Text style={ui.accentText}>‹ Voltar</Text>
            </Pressable>}
            <Text accessibilityRole="header" style={styles.subtitle}>Autenticação de dois fatores</Text>
            <Text style={ui.muted}>Nível atual: {mfaLevel === 'aal2' ? 'confirmado' : 'por confirmar'}.</Text>
            {!factorId ? <Action label="Configurar autenticador" disabled={busy} onPress={() => void run(enrollMfa, 'Introduz o segredo na tua aplicação autenticadora.')} /> : null}
            {factorSecret ? <Text selectable style={styles.secret}>Segredo TOTP: {factorSecret}</Text> : null}
            {factorId && mfaLevel !== 'aal2' ? (
              <>
                <TextInput accessibilityLabel="Código de autenticação" keyboardType="number-pad" maxLength={6} value={mfaCode} onChangeText={setMfaCode} style={ui.input} />
                <Action label="Confirmar código" disabled={busy} onPress={() => void run(verifyMfa, 'Autenticação de dois fatores confirmada.')} />
              </>
            ) : null}
            <Text accessibilityRole="header" style={styles.subtitle}>Alterar palavra-passe</Text>
            <TextInput accessibilityLabel="Palavra-passe atual" secureTextEntry value={currentPassword} onChangeText={setCurrentPassword} style={ui.input} />
            <TextInput accessibilityLabel="Nova palavra-passe" secureTextEntry value={nextPassword} onChangeText={setNextPassword} style={ui.input} />
            <Text style={ui.muted}>Se a sessão tiver mais de 24 horas, pede um código de reautenticação por email.</Text>
            <Action label="Enviar código de reautenticação" disabled={busy} onPress={() => void run(auth.requestReauthentication, 'Código enviado para o email da conta.')} />
            <TextInput accessibilityLabel="Código de reautenticação, se necessário" keyboardType="number-pad" value={nonce} onChangeText={setNonce} style={ui.input} />
            <Action label="Guardar nova palavra-passe" disabled={busy} onPress={() => void run(async () => {
              if (!currentPassword || !isStrongPassword(nextPassword)) throw new Error('Usa a palavra-passe atual e uma nova com 15 caracteres, maiúsculas, minúsculas, números e símbolos.');
              await auth.updatePassword(nextPassword, currentPassword, nonce || undefined);
              setCurrentPassword('');
              setNextPassword('');
              setNonce('');
            }, 'Palavra-passe atualizada.')} />
            <Text accessibilityRole="header" style={styles.subtitle}>Alterar email</Text>
            <TextInput accessibilityLabel="Novo email" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} value={email} onChangeText={setEmail} style={ui.input} />
            <Action label="Pedir alteração de email" disabled={busy} onPress={() => void run(async () => {
              if (!email.includes('@')) throw new Error('Introduz um email válido.');
              await auth.changeEmail(email);
              setEmail('');
            }, 'Confirma a alteração nas mensagens de email enviadas.')} />
          </>
        ) : null}
        {message ? <Text accessibilityLiveRegion="polite" style={ui.muted}>{message}</Text> : null}
        <Action label="Voltar a verificar o acesso" disabled={busy} onPress={() => void run(auth.refresh, 'Estado atualizado.')} />
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => void run(auth.signOut, 'Sessão terminada.')} style={ui.secondaryButton}><Text style={ui.buttonText}>Terminar sessão</Text></Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Action({ label, disabled, onPress }: { label: string; disabled: boolean; onPress: () => void }) {
  const { ui } = useAppTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={ui.primaryButton}><Text style={[ui.buttonText, ui.onAction]}>{label}</Text></Pressable>;
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  content: { gap: 14 },
  title: { color: colors.text, fontSize: 32, fontWeight: '900' },
  subtitle: { color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 16 },
  secret: { color: colors.text, backgroundColor: colors.surface, padding: 12, borderRadius: 10 },
}));
