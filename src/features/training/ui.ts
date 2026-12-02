import { StyleSheet } from 'react-native';

export const colors = {
  background: '#101011',
  surface: '#222224',
  text: '#F7F5F5',
  muted: '#B9B2B4',
  accent: '#FF4B50',
  action: '#C71524',
  border: '#3A3537',
};

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingVertical: 28 },
  column: { width: '100%', maxWidth: 480, alignSelf: 'center' },
  group: { gap: 6 },
  muted: { color: colors.muted, fontSize: 14 },
  accentText: { color: colors.accent },
  label: { color: colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 0.6 },
  input: { backgroundColor: colors.surface, color: colors.text, borderRadius: 12, minHeight: 54, paddingHorizontal: 15, paddingVertical: 12, fontSize: 16 },
  primaryButton: { backgroundColor: colors.action, borderRadius: 12, minHeight: 52, alignItems: 'center', justifyContent: 'center', padding: 12 },
  secondaryButton: { backgroundColor: colors.surface, borderRadius: 12, minHeight: 48, alignItems: 'center', justifyContent: 'center', padding: 12 },
  buttonText: { color: colors.text, fontSize: 15, fontWeight: '700', textAlign: 'center' },
});
