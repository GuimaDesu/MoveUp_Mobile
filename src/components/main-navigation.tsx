import { Pressable, StyleSheet, Text, View } from 'react-native';

import { mainTabs, type MainTab } from '@/features/main/main-tabs';
import { colors } from '@/features/training/ui';

export function MainNavigation({ active, onSelect }: { active: MainTab; onSelect: (tab: MainTab) => void }) {
  return (
    <View accessibilityRole="tablist" style={styles.bar}>
      {mainTabs.map(({ title, id, icon }) => {
        const selected = id === active;
        return (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={id === 'scanner' ? 'Leitor de QR' : title}
            onPress={() => {
              if (!selected) onSelect(id);
            }}
            style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
          >
            <Text accessible={false} style={[
              styles.icon, selected && styles.selected, id === 'scanner' && styles.scan,
            ]}>{icon}</Text>
            <Text style={[styles.label, selected && styles.selected]}>{title}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'center', backgroundColor: '#19191B', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  tab: { flex: 1, maxWidth: 105, minHeight: 62, paddingHorizontal: 2, paddingVertical: 5, gap: 2, alignItems: 'center', justifyContent: 'center' },
  icon: { color: colors.muted, fontSize: 24, lineHeight: 28, textAlign: 'center' },
  label: { color: colors.muted, fontSize: 11, textAlign: 'center' },
  selected: { color: colors.accent, fontWeight: '700' },
  scan: { color: colors.text, width: 34, height: 34, lineHeight: 34, borderRadius: 17, backgroundColor: colors.action, overflow: 'hidden' },
  pressed: { opacity: 0.65 },
});
