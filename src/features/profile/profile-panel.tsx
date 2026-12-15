import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createThemedStyles, useAppTheme } from '@/components/app-theme';
import { useDemoSession } from '@/features/session/demo-session';

import { useAppPreferences } from './profile-preferences-context';
import { isDisplayNameValid, normalizeDisplayName } from './profile-preferences';
import { TrainingProfileForm } from './training-profile-form';

const panelTitles = {
  name: 'Alterar nome de utilizador',
  password: 'Alterar palavra-passe',
  training: 'Editar dados de treino',
  terms: 'Termos da demonstração',
  signOut: 'Terminar sessão',
};

export type ProfilePanelName = keyof typeof panelTitles;

export function ProfilePanel({ name, onClose, onSave }: { name: ProfilePanelName; onClose: () => void; onSave: (message: string) => void }) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const { signOut } = useDemoSession();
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
              {name === 'name' ? <NameForm onSave={onSave} /> : null}
              {name === 'password' ? <PasswordForm onSave={onSave} /> : null}
              {name === 'training' ? <TrainingProfileForm onSaved={() => onSave('Dados de treino atualizados.')} /> : null}
              {name === 'terms' ? <DemoTerms /> : null}
              {name === 'signOut' ? (
                <>
                  <Text style={styles.body}>Ao terminares a sessão, as séries registadas nesta demonstração são apagadas.</Text>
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

function NameForm({ onSave }: { onSave: (message: string) => void }) {
  const { ui } = useAppTheme();
  const styles = useStyles();
  const { preferences, updatePreferences } = useAppPreferences();
  const [value, setValue] = useState(preferences.displayName);
  const [error, setError] = useState('');

  function save() {
    const displayName = normalizeDisplayName(value);
    if (!isDisplayNameValid(displayName)) {
      setError('Escreve um nome válido com 2 a 50 caracteres.');
      return;
    }
    updatePreferences((current) => ({ ...current, displayName }));
    onSave('Nome de utilizador atualizado.');
  }

  return (
    <>
      <View style={ui.group}>
        <Text style={ui.label}>NOME DE UTILIZADOR</Text>
        <TextInput
          accessibilityLabel="Nome de utilizador"
          autoCapitalize="words"
          autoComplete="off"
          maxLength={50}
          onChangeText={setValue}
          onSubmitEditing={save}
          returnKeyType="done"
          style={[ui.input, styles.field]}
          value={value}
        />
      </View>
      {error ? <Text accessibilityLiveRegion="polite" style={ui.accentText}>{error}</Text> : null}
      <PanelButton onPress={save}>Guardar nome</PanelButton>
    </>
  );
}

function PasswordForm({ onSave }: { onSave: (message: string) => void }) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const { changePassword } = useDemoSession();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');

  function save() {
    if (!current) {
      setError('Introduz a palavra-passe atual.');
    } else if (next.trim().length < 8) {
      setError('Escolhe uma nova palavra-passe com pelo menos 8 caracteres.');
    } else if (next === current) {
      setError('Escolhe uma palavra-passe diferente da atual.');
    } else if (next !== confirmation) {
      setError('As palavras-passe introduzidas não coincidem.');
    } else if (!changePassword(current, next)) {
      setError('A palavra-passe atual está incorreta.');
    } else {
      onSave('Palavra-passe de demonstração atualizada.');
    }
  }

  return (
    <>
      <Text style={styles.body}>Usa uma palavra-passe de teste. A alteração dura enquanto a aplicação estiver aberta.</Text>
      <PasswordField label="Palavra-passe atual" value={current} onChange={setCurrent} />
      <PasswordField label="Nova palavra-passe" value={next} onChange={setNext} />
      <PasswordField label="Confirmar nova palavra-passe" value={confirmation} onChange={setConfirmation} onSubmit={save} />
      {error ? <Text accessibilityLiveRegion="polite" style={ui.accentText}>{error}</Text> : null}
      <PanelButton onPress={save}>Guardar palavra-passe</PanelButton>
    </>
  );
}

function PasswordField({ label, value, onChange, onSubmit }: { label: string; value: string; onChange: (value: string) => void; onSubmit?: () => void }) {
  const styles = useStyles();
  const { ui } = useAppTheme();

  return (
    <View style={ui.group}>
      <Text style={ui.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect={false}
        maxLength={128}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        secureTextEntry
        style={[ui.input, styles.field]}
        value={value}
      />
    </View>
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

function DemoTerms() {
  const styles = useStyles();

  return (
    <>
      <Text style={styles.body}>O MoveUp Connect é um projeto académico. Esta versão serve para experimentar a aplicação com uma conta fictícia.</Text>
      <Text accessibilityRole="header" style={styles.subtitle}>Dados de teste</Text>
      <Text style={styles.body}>Usa dados fictícios. O nome, a foto de perfil, os dados de treino, o tema e as preferências ficam guardados neste dispositivo. A palavra-passe de teste alterada dura até fechares a aplicação.</Text>
      <Text accessibilityRole="header" style={styles.subtitle}>Treinos e inscrições</Text>
      <Text style={styles.body}>Os planos, registos e avisos pertencem à demonstração. As inscrições feitas na app não reservam uma vaga no ginásio.</Text>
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
