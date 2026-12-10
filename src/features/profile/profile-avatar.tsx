import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { createThemedStyles } from '@/components/app-theme';

export function ProfileAvatar({ name, photo, size, cornerRadius = size / 2 }: {
  name: string;
  photo: string | null;
  size: number;
  cornerRadius?: number;
}) {
  const styles = useStyles();
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  const parts = name.split(' ');
  const initials = parts.filter((_, index) => index === 0 || index === parts.length - 1)
    .map((part) => Array.from(part)[0]).join('').toLocaleUpperCase('pt-PT');

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={[styles.avatar, { width: size, height: size, borderRadius: cornerRadius }]}
    >
      {photo && photo !== failedPhoto ? (
        <Image source={{ uri: photo }} resizeMode="cover" style={styles.photo} onError={() => setFailedPhoto(photo)} />
      ) : <Text style={[styles.initials, { fontSize: Math.round(size * 0.3) }]}>{initials}</Text>}
    </View>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  avatar: {
    flexShrink: 0, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.accentWash, borderWidth: 1.5, borderColor: colors.action,
  },
  initials: { color: colors.text, fontWeight: '800' },
  photo: { width: '100%', height: '100%' },
}));
