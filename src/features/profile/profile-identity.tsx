import { launchImageLibraryAsync } from 'expo-image-picker';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { createThemedStyles, useAppTheme } from '@/components/app-theme';

import { ProfileAvatar } from './profile-avatar';
import { makeProfilePhoto } from './profile-photo';
import { useAppPreferences } from './profile-preferences-context';
import { useAuth } from '@/features/auth/auth-context';

export function ProfileIdentity() {
  const { ui } = useAppTheme();
  const styles = useStyles();
  const { memberNumber } = useAuth();
  const { preferences, profilePhoto, ready, saveProfilePhoto } = useAppPreferences();
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const disabled = !ready || busy;

  async function changePhoto(remove: boolean) {
    if (!ready || pending.current) return;
    pending.current = true;
    setBusy(true);
    setStatus('');
    setError('');

    try {
      if (remove) {
        await saveProfilePhoto(null);
        setStatus('Foto de perfil removida.');
        return;
      }

      const result = await launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
      });
      if (result.canceled) return;
      const photo = await makeProfilePhoto(result.assets[0]);
      await saveProfilePhoto(photo);
      setStatus('Foto de perfil guardada.');
    } catch {
      setError(remove ? 'Não foi possível remover a foto. Tenta novamente.' : 'Não foi possível guardar a foto. Tenta novamente ou escolhe outra imagem.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.identity}>
        <ProfileAvatar name={preferences.displayName} photo={profilePhoto} size={66} />
        <View style={styles.details}>
          <Text style={styles.eyebrow}>MOVEUP CONNECT</Text>
          <Text style={styles.name}>{preferences.displayName}</Text>
          <Text style={styles.detail}>{memberNumber ? 'N.º de cliente ' + memberNumber : 'Sócio'}</Text>
        </View>
      </View>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled, busy }}
          disabled={disabled}
          onPress={() => void changePhoto(false)}
          style={({ pressed }) => [styles.photoButton, pressed && styles.pressed]}
        >
          <Text style={styles.photoButtonText}>{profilePhoto ? 'Alterar foto de perfil' : 'Adicionar foto de perfil'}</Text>
        </Pressable>
        {profilePhoto ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled, busy }}
            disabled={disabled}
            onPress={() => void changePhoto(true)}
            style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}
          >
            <Text style={styles.removeText}>Remover foto</Text>
          </Pressable>
        ) : null}
      </View>
      {busy ? <Text accessibilityLiveRegion="polite" style={ui.muted}>A preparar a foto…</Text> : null}
      {status ? <Text accessibilityLiveRegion="polite" style={styles.success}>{status}</Text> : null}
      {error ? <Text accessibilityLiveRegion="polite" style={ui.accentText}>{error}</Text> : null}
    </View>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  card: {
    backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border,
    borderLeftWidth: 4, borderLeftColor: colors.accent, padding: 13, gap: 9,
  },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  details: { flex: 1, gap: 4 },
  eyebrow: { color: colors.accent, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  name: { color: colors.text, fontSize: 22, fontWeight: '800' },
  detail: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  photoButton: {
    minHeight: 44, borderRadius: 9, backgroundColor: colors.accentSurface,
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8,
  },
  photoButtonText: { color: colors.accent, textAlign: 'center', fontSize: 13, fontWeight: '800' },
  removeButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  removeText: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  pressed: { opacity: 0.65 },
  success: { color: colors.success, fontSize: 13 },
}));
