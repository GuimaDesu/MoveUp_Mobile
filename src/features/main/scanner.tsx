import { useWorkout } from '@/features/training/workout-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import { Animated, AppState, Linking, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Reveal, useReducedMotion } from '@/components/motion';
import { type ScannedEquipment } from '@/features/training/catalog';
import { ExerciseInstructions, MuscleTags } from '@/features/training/exercise-instructions';
import { createThemedStyles, useAppTheme } from '@/components/app-theme';
import { TabScrollView } from '@/components/tab-scroll-view';

import { PlanExerciseButton } from '@/features/training/plan-exercise-button';

export function ScannerScreen({ active, scrollY, onBack, openPlan }: { active: boolean; scrollY: Animated.Value; onBack: () => void; openPlan: () => void }) {
  const styles = useStyles();
  const { colors, ui } = useAppTheme();
  const [permission, requestPermission, refreshPermission] = useCameraPermissions();
  const [appActive, setAppActive] = useState(() => AppState.currentState !== 'background');
  const [equipment, setEquipment] = useState<ScannedEquipment>();
  const { findEquipment } = useWorkout();
  const [code, setCode] = useState('');
  const [feedback, setFeedback] = useState('');
  const [cameraError, setCameraError] = useState(false);
  const locked = useRef(false);
  const [beam] = useState(() => new Animated.Value(0));
  const reduced = useReducedMotion();
  const scanning = active && appActive && permission?.granted && !equipment && !cameraError;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setAppActive(state === 'active');
      if (active && state === 'active') refreshPermission().catch(() => undefined);
    });
    return () => subscription.remove();
  }, [active, refreshPermission]);

  useEffect(() => {
    beam.setValue(0);
    if (!scanning || reduced) return;
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(beam, { toValue: 1, duration: 1250, useNativeDriver: Platform.OS !== 'web', isInteraction: false }),
      Animated.timing(beam, { toValue: 0, duration: 1250, useNativeDriver: Platform.OS !== 'web', isInteraction: false }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [beam, reduced, scanning]);

  function identify(value: string) {
    if (locked.current) return;
    const match = findEquipment(value);
    if (!match) {
      setFeedback(value.trim() ? 'Código desconhecido. Experimenta um código MoveUp válido.' : 'Introduz o código do equipamento.');
      return;
    }
    locked.current = true;
    setFeedback('');
    setEquipment(match);
  }

  function reset() {
    locked.current = false;
    setEquipment(undefined);
    setCode('');
    setFeedback('');
    setCameraError(false);
  }

  async function enableCamera() {
    try {
      if (permission?.canAskAgain === false && Platform.OS !== 'web') {
        await Linking.openSettings();
      } else {
        const result = await requestPermission();
        if (!result.granted) setFeedback('Podes introduzir o código do equipamento abaixo.');
        else setFeedback('');
      }
    } catch {
      setFeedback('Não foi possível abrir a câmara. Introduz o código abaixo.');
    }
  }

  return (
    <View style={ui.flex}>
      <TabScrollView scrollY={scrollY} keyboardShouldPersistTaps="handled">
        <View style={[ui.column, styles.content]}>
          <Reveal>
            <Pressable accessibilityRole="button" onPress={onBack} style={styles.back}>
              <Text style={ui.accentText}>‹  Voltar</Text>
            </Pressable>
            <Text accessibilityRole="header" style={styles.heading}>Ler QR do equipamento</Text>
            <Text style={ui.muted}>Aponta a câmara para o código QR do equipamento.</Text>
          </Reveal>

          {!equipment && (
            <>
              <Reveal order={1}>
                <View style={styles.preview}>
                  {scanning && (
                    <CameraView
                      style={StyleSheet.absoluteFill}
                      facing="back"
                      barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                      onBarcodeScanned={({ data }) => identify(data)}
                      onMountError={() => setCameraError(true)}
                    />
                  )}
                  <View pointerEvents="none" style={styles.frame} />
                  {scanning && <Animated.View pointerEvents="none" style={[styles.beam, {
                    transform: [{ translateY: beam.interpolate({ inputRange: [0, 1], outputRange: [-75, 75] }) }],
                  }]} />}
                  {!permission?.granted && (
                    <Pressable accessibilityRole="button" onPress={enableCamera} style={ui.primaryButton}>
                      <Text style={[ui.buttonText, ui.onAction]}>Permitir acesso à câmara</Text>
                    </Pressable>
                  )}
                </View>
                {scanning && <Text style={styles.scanning}>●  À procura de um QR MoveUp</Text>}
                {cameraError && (
                  <View style={ui.group}>
                    <Text accessibilityLiveRegion="polite" style={ui.muted}>Câmara indisponível. Tenta novamente ou introduz o código manualmente.</Text>
                    <Pressable accessibilityRole="button" onPress={() => setCameraError(false)} style={ui.secondaryButton}>
                      <Text style={ui.buttonText}>Tentar abrir a câmara</Text>
                    </Pressable>
                  </View>
                )}
              </Reveal>
              <Reveal order={2}>
                <View style={styles.content}>
                  <TextInput
                    accessibilityLabel="Código do equipamento"
                    placeholder="Código do equipamento"
                    placeholderTextColor={colors.muted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={code}
                    onChangeText={setCode}
                    onSubmitEditing={() => identify(code)}
                    style={ui.input}
                  />
                  <Pressable accessibilityRole="button" onPress={() => identify(code)} style={ui.secondaryButton}>
                    <Text style={ui.buttonText}>Identificar equipamento</Text>
                  </Pressable>
                  {feedback ? <Text accessibilityLiveRegion="polite" style={ui.accentText}>{feedback}</Text> : null}
                </View>
              </Reveal>
            </>
          )}

          {equipment && (
            <Reveal order={1}>
              <View style={styles.result}>
                <Text accessibilityLiveRegion="polite" style={styles.scanning}>EQUIPAMENTO DETETADO</Text>
                <Text accessibilityRole="header" style={styles.heading}>{equipment.name}</Text>
                {equipment.instructions ? <Text style={ui.muted}>{equipment.instructions}</Text> : null}
                {equipment.exercises.map((exercise) => <View key={exercise.id} style={ui.group}>
                  {exercise.name !== equipment.name && <Text style={ui.buttonText}>{exercise.name}</Text>}
                  <MuscleTags muscles={exercise.muscles} />
                  <ExerciseInstructions exercise={exercise} />
                  <PlanExerciseButton exercise={exercise} openPlan={openPlan} />
                </View>)}
                <Pressable accessibilityRole="button" onPress={reset} style={ui.primaryButton}>
                  <Text style={[ui.buttonText, ui.onAction]}>Ler outro código</Text>
                </Pressable>
              </View>
            </Reveal>
          )}
        </View>
      </TabScrollView>
    </View>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  content: { gap: 10 },
  back: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  heading: { color: colors.text, fontSize: 26, fontWeight: '900', marginBottom: 5 },
  preview: { height: 224, borderRadius: 18, overflow: 'hidden', backgroundColor: colors.surfaceLow, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', alignItems: 'center' },
  frame: { position: 'absolute', width: 184, height: 184, borderWidth: 2, borderColor: colors.accent, borderRadius: 20 },
  beam: { position: 'absolute', width: 172, height: 2, borderRadius: 1, backgroundColor: colors.accent },
  scanning: { color: colors.accent, fontSize: 12, fontWeight: '800', paddingVertical: 5 },
  result: { backgroundColor: colors.surfaceLow, borderRadius: 18, padding: 16, gap: 10 },
}));
