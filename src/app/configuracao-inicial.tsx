import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createThemedStyles, useAppTheme } from '@/components/app-theme';
import { TrainingProfileForm } from '@/features/profile/training-profile-form';

export default function InitialSetupScreen() {
  const styles = useStyles();
  const { ui } = useAppTheme();

  return (
    <SafeAreaView style={ui.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={ui.flex}>
        <ScrollView contentContainerStyle={ui.scroll} keyboardShouldPersistTaps="handled">
          <View style={[ui.column, styles.content]}>
            <Text accessibilityRole="header" style={styles.title}>Configura o teu treino</Text>
            <Text style={ui.muted}>Define a tua semana e as tuas metas. Podes alterar tudo no Perfil.</Text>
            <TrainingProfileForm allowSkip />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  content: { gap: 16 },
  title: { color: colors.text, fontSize: 32, fontWeight: '900' },
}));
