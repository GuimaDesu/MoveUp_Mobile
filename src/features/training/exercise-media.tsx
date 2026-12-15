import { useEvent } from 'expo';
import { type VideoSource, useVideoPlayer, VideoView } from 'expo-video';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { createThemedStyles, useAppTheme } from '@/components/app-theme';
import type { EquipmentExercise } from './catalog';

export function ExerciseMedia({ exercise, active = true }: { exercise: EquipmentExercise; active?: boolean }) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const [showVideo, setShowVideo] = useState(false);
  const [imageError, setImageError] = useState(false);
  const { image, video } = exercise.media ?? {};
  if (!image && video === undefined) return null;

  const videoOpen = showVideo && active;

  return (
    <View style={styles.media}>
      {image && !videoOpen && (
        imageError ? (
          <Text style={ui.muted}>Não foi possível carregar a imagem.</Text>
        ) : (
          <Image
            accessibilityLabel={`Demonstração de ${exercise.name}`}
            accessible
            onError={() => setImageError(true)}
            resizeMode="contain"
            source={image}
            style={styles.preview}
          />
        )
      )}
      {video !== undefined && (
        <>
          {videoOpen && <ExerciseVideo source={video} />}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: videoOpen }}
            onPress={() => setShowVideo(!videoOpen)}
            style={ui.secondaryButton}
          >
            <Text style={ui.buttonText}>{videoOpen ? 'Fechar vídeo' : 'Ver demonstração em vídeo'}</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

function ExerciseVideo({ source }: { source: NonNullable<VideoSource> }) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const player = useVideoPlayer(source);
  const { status } = useEvent(player, 'statusChange', { status: player.status });

  if (status === 'error') {
    return <Text accessibilityLiveRegion="polite" style={ui.muted}>Não foi possível carregar o vídeo. Fecha o vídeo e tenta novamente.</Text>;
  }

  return (
    <VideoView
      player={player}
      style={styles.preview}
      contentFit="contain"
      fullscreenOptions={{ enable: true }}
      nativeControls
    />
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  media: { gap: 8 },
  preview: { width: '100%', aspectRatio: 16 / 9, backgroundColor: colors.background, borderRadius: 12 },
}));
