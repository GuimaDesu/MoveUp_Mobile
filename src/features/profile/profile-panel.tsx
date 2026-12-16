import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createThemedStyles, useAppTheme } from '@/components/app-theme';
import { useAuth } from '@/features/auth/auth-context';

import { TrainingProfileForm } from './training-profile-form';

const panelTitles = {
  training: 'Editar dados de treino',
  terms: 'Termos de utilização',
  signOut: 'Terminar sessão',
};

export type ProfilePanelName = keyof typeof panelTitles;

export function ProfilePanel({ name, onClose, onSave }: { name: ProfilePanelName; onClose: () => void; onSave: (message: string) => void }) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const { signOut } = useAuth();
  const [signOutError, setSignOutError] = useState('');

  async function finishSignOut() {
    setSignOutError('');
    try {
      await signOut();
      onClose();
    } catch {
      setSignOutError('Não foi possível terminar a sessão neste dispositivo. Tenta novamente.');
    }
  }

  return (
    <Modal visible animationType="none" onRequestClose={onClose}>
      <SafeAreaView style={ui.screen}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={ui.flex}>
          <ScrollView contentContainerStyle={ui.scroll} keyboardShouldPersistTaps="handled">
            <View style={[ui.column, styles.panel]}>
              <Pressable accessibilityRole="button" accessibilityLabel="Voltar ao perfil" onPress={onClose} style={styles.back}>
                <Text style={ui.accentText}>‹  Voltar ao perfil</Text>
              </Pressable>
              <Text accessibilityRole="header" style={styles.title}>{panelTitles[name]}</Text>
              {name === 'training' ? <TrainingProfileForm onSaved={() => onSave('Dados de treino atualizados.')} /> : null}
              {name === 'terms' ? <Terms /> : null}
              {name === 'signOut' ? (
                <>
                  <Text style={styles.body}>Para voltares a entrar, vais precisar dos dados da tua conta.</Text>
                  {signOutError ? <Text accessibilityLiveRegion="polite" style={ui.accentText}>{signOutError}</Text> : null}
                  <PanelButton onPress={() => void finishSignOut()}>Terminar sessão</PanelButton>
                  <Pressable accessibilityRole="button" onPress={onClose} style={ui.secondaryButton}>
                    <Text style={ui.buttonText}>Cancelar</Text>
                  </Pressable>
                </>
              ) : null}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

function PanelButton({ children, onPress }: { children: string; onPress: () => void }) {
  const { ui } = useAppTheme();

  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={ui.primaryButton}>
      <Text style={[ui.buttonText, ui.onAction]}>{children}</Text>
    </Pressable>
  );
}

function Terms() {
  const styles = useStyles();

  return (
    <>
      <Text style={styles.body}>O MoveUp Connect é um projeto académico. A fotografia de perfil fica neste dispositivo.</Text>
      <Text accessibilityRole="header" style={styles.subtitle}>Treinos e inscrições</Text>
      <Text style={styles.body}>Os registos e as reservas são guardados na tua conta.</Text>
    </>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  panel: { gap: 15 },
  back: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  title: { color: colors.text, fontSize: 28, fontWeight: '900' },
  subtitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  body: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  field: { borderWidth: 1, borderColor: colors.border },
}));
