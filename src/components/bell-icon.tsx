import { StyleSheet, View } from 'react-native';

export function BellIcon({ color }: { color: string }) {
  return (
    <View accessible={false} aria-hidden style={styles.bell}>
      <View style={[styles.body, { borderColor: color }]} />
      <View style={[styles.base, { backgroundColor: color }]} />
      <View style={[styles.clapper, { backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  bell: { width: 20, height: 22, alignItems: 'center', justifyContent: 'center' },
  body: { width: 14, height: 14, borderWidth: 1.7, borderBottomWidth: 0, borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  base: { position: 'absolute', bottom: 3, width: 18, height: 2, borderRadius: 1 },
  clapper: { position: 'absolute', bottom: 0, width: 4, height: 4, borderRadius: 2 },
});
