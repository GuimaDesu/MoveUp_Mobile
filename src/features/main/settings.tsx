import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Reveal } from '@/components/motion';
import { useDemoSession } from '@/features/session/demo-session';
import { colors, ui } from '@/features/training/ui';

export function SettingsScreen({ onHome }: { onHome: () => void }) {
  const { signOut } = useDemoSession();

  return (
    <View style={ui.screen}>
      <ScrollView contentContainerStyle={ui.scroll}>
        <View style={[ui.column, styles.content]}>
          <Pressable accessibilityRole="button" onPress={onHome} style={styles.back}>
            <Text style={ui.accentText}>‹  Voltar ao início</Text>
          </Pressable>
          <Text accessibilityRole="header" style={styles.title}>Definições</Text>
          <Reveal order={1}><View style={styles.account}>
            <Text style={ui.label}>CONTA DE DEMONSTRAÇÃO</Text>
            <Text style={styles.name}>Tomás</Text>
            <Text style={ui.muted}>Ao terminares a sessão, as séries registadas nesta demonstração são apagadas.</Text>
          </View></Reveal>
          <Reveal order={2}><Pressable accessibilityRole="button" onPress={signOut} style={ui.primaryButton}>
            <Text style={ui.buttonText}>Terminar sessão</Text>
          </Pressable></Reveal>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  back: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  title: { color: colors.text, fontSize: 36, fontWeight: '900' },
  account: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, gap: 8 },
  name: { color: colors.text, fontSize: 20, fontWeight: '700' },
});
