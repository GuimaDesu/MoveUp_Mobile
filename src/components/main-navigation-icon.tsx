import { StyleSheet, Text, View } from 'react-native';

import type { MainTabIcon } from '@/features/main/main-tabs';

export function MainNavigationIcon({ name, color }: { name: MainTabIcon; color: string }) {
  const outline = { borderColor: color };
  const ink = { backgroundColor: color };

  if (name === 'home' || name === 'scan') {
    return <Text accessible={false} aria-hidden style={[styles.glyph, { color }, name === 'scan' && styles.scan]}>{name === 'home' ? '⌂' : '⌗'}</Text>;
  }

  return (
    <View accessible={false} aria-hidden style={styles.frame}>
      {name === 'person' ? (
        <>
          <View style={[styles.head, outline]} />
          <View style={[styles.shoulders, outline]} />
        </>
      ) : name === 'calendar' ? (
        <>
          <View style={[styles.calendar, outline]}>
            <View style={[styles.calendarDivider, ink]} />
            <View style={[styles.calendarDay, ink]} />
          </View>
          <View style={[styles.calendarPin, styles.leftPin, ink]} />
          <View style={[styles.calendarPin, styles.rightPin, ink]} />
        </>
      ) : (
        <>
          <View style={[styles.chat, outline]}>
            <View style={[styles.chatLine, ink]} />
            <View style={[styles.chatLine, styles.shortLine, ink]} />
          </View>
          <View style={[styles.chatTail, ink]} />
        </>
      )}
    </View>
  );
}

const stroke = 1.6;
const styles = StyleSheet.create({
  glyph: { fontSize: 23, lineHeight: 28, textAlign: 'center' },
  scan: { fontWeight: '700' },
  frame: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  head: { position: 'absolute', top: 2, width: 8, height: 8, borderRadius: 4, borderWidth: stroke },
  shoulders: {
    position: 'absolute', bottom: 3, width: 17, height: 9, borderWidth: stroke,
    borderTopLeftRadius: 8, borderTopRightRadius: 8, borderBottomLeftRadius: 3, borderBottomRightRadius: 3,
  },
  calendar: { width: 19, height: 18, marginTop: 2, borderWidth: stroke, borderRadius: 4 },
  calendarPin: { position: 'absolute', top: 2, width: stroke, height: 5, borderRadius: 1 },
  leftPin: { left: 7 },
  rightPin: { right: 7 },
  calendarDivider: { height: stroke, marginTop: 4 },
  calendarDay: { width: 4, height: 4, borderRadius: 1, marginTop: 2, marginLeft: 3 },
  chat: { width: 20, height: 15, marginBottom: 3, borderWidth: stroke, borderRadius: 5, paddingLeft: 3, paddingTop: 3, gap: 2 },
  chatLine: { width: 10, height: stroke, borderRadius: 1 },
  shortLine: { width: 6 },
  chatTail: { position: 'absolute', left: 6, bottom: 3, width: 5, height: stroke, borderRadius: 1, transform: [{ rotate: '-45deg' }] },
});
