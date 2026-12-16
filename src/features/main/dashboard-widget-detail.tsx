import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { createThemedStyles, useAppTheme } from '@/components/app-theme';

import { homeSectionLabels } from './dashboard-data';
import { EvolutionChart, PersonalObjectives } from './dashboard-widgets';

export function DashboardWidgetDetail({ section }: { section: 'objectives' | 'evolution' }) {
  const { ui } = useAppTheme();
  const styles = useStyles();
  return (
    <ScrollView contentContainerStyle={ui.tabScroll} showsVerticalScrollIndicator={false}>
      <View style={[ui.column, styles.content]}>
        <Text accessibilityRole="header" style={styles.title}>{homeSectionLabels[section]}</Text>
        <Text style={ui.muted}>
          {section === 'objectives'
            ? 'Acompanha aqui o progresso de cada objetivo pessoal.'
            : 'Vê a evolução da carga registada nos últimos cinco treinos com o mesmo exercício.'}
        </Text>
        {section === 'objectives' ? <PersonalObjectives /> : <EvolutionChart />}
      </View>
    </ScrollView>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  content: { gap: 12 },
  title: { color: colors.text, fontSize: 28, lineHeight: 34, fontWeight: '900' },
}));
