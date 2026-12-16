import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createThemedStyles, useAppTheme } from '@/components/app-theme';
import { useAppPreferences } from '@/features/profile/profile-preferences-context';

const steps = [
  { title: 'Bem-vindo ao MoveUp Connect', body: 'A aplicação reúne o teu plano, as aulas e o acompanhamento do ginásio. Vamos mostrar-te onde encontrar cada parte.' },
  { title: 'Início', body: 'Personaliza os cartões do painel e desliza para mudar de separador. Toca no sino para ver os avisos.' },
  { title: 'Treino', body: 'Abre o botão central para consultar o plano, ler o código de uma máquina, procurar exercícios ou registar uma atividade.' },
  { title: 'Aulas', body: 'Consulta horários e vagas. Uma inscrição só fica confirmada quando o servidor aceitar a reserva.' },
  { title: 'Acompanhamento', body: 'Consulta as tuas mensagens, o calendário de presenças e as notas de nutrição.' },
  { title: 'Perfil', body: 'Atualiza o perfil de treino, as preferências e a segurança da conta. Podes voltar a estas definições quando precisares.' },
] as const;

export default function WelcomeScreen() {
  const { ui } = useAppTheme();
  const styles = useStyles();
  const { preferences: { displayName }, completeOnboarding } = useAppPreferences();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const item = steps[step];

  async function next() {
    if (busy) return;
    if (step < steps.length - 1) {
      setStep(step + 1);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await completeOnboarding();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível guardar o tutorial. Tenta novamente.');
    } finally {
      setBusy(false);
    }
  }

  return <SafeAreaView style={ui.screen}><ScrollView contentContainerStyle={[ui.scroll, styles.content]}>
    <Text style={styles.eyebrow}>PRIMEIRO ACESSO · {step + 1}/{steps.length}</Text>
    {step === 0 && displayName ? <Text style={styles.greeting}>Olá, {displayName}!</Text> : null}
    <Text accessibilityRole="header" style={styles.title}>{item.title}</Text>
    <Text style={styles.body}>{item.body}</Text>
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: steps.length, now: step + 1 }} style={styles.progress}>
      <View style={[styles.progressFill, { width: `${((step + 1) / steps.length) * 100}%` }]} />
    </View>
    {error ? <Text accessibilityLiveRegion="polite" style={ui.accentText}>{error}</Text> : null}
    <View style={styles.actions}>
      {step > 0 ? <Pressable accessibilityRole="button" disabled={busy} onPress={() => setStep(step - 1)} style={ui.secondaryButton}>
        <Text style={ui.buttonText}>Anterior</Text>
      </Pressable> : null}
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={() => void next()} style={ui.primaryButton}>
        <Text style={[ui.buttonText, ui.onAction]}>{busy ? 'A guardar…' : step === steps.length - 1 ? 'Começar' : 'Seguinte'}</Text>
      </Pressable>
    </View>
  </ScrollView></SafeAreaView>;
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', gap: 20 },
  eyebrow: { color: colors.accentStrong, fontSize: 13, fontWeight: '800', letterSpacing: 1 },
  greeting: { color: colors.text, fontSize: 20, fontWeight: '700' },
  title: { color: colors.text, fontSize: 34, lineHeight: 40, fontWeight: '900' },
  body: { color: colors.muted, fontSize: 18, lineHeight: 28 },
  progress: { height: 7, borderRadius: 4, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.accent },
  actions: { gap: 12, marginTop: 16 },
}));
