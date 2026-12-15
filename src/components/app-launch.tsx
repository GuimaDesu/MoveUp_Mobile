import * as SplashScreen from 'expo-splash-screen';
import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Image, type ImageSourcePropType, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useAppTheme } from './app-theme';
import { useMotionPreference } from './motion';

const moveUpLogo: ImageSourcePropType = require('../../assets/brand/moveup-launch-logo.png');
const launchDrop: ImageSourcePropType = require('../../assets/brand/launch-drop.png');
const logoArtwork = { width: 2172, height: 724, circleLeft: 646, circleRight: 992, circleCenterY: 417 };
const dropLandingY = 25;
const launchRed = '#ff383b';

export function AppLaunch({ children }: { children: ReactNode }) {
  const { mode, ui } = useAppTheme();
  const reducedMotion = useMotionPreference();
  const { width } = useWindowDimensions();
  const [visible, setVisible] = useState(true);
  const [laidOut, setLaidOut] = useState(false);
  const [logoStatus, setLogoStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [playback, setPlayback] = useState<'motion' | 'static' | null>(null);
  const [fall] = useState(() => new Animated.Value(0));
  const [reveal] = useState(() => new Animated.Value(0));
  const [exit] = useState(() => new Animated.Value(0));
  const showStaticLogo = playback === 'static' || reducedMotion === true;
  const logoWidth = Math.min(326, (width || 390) * 0.85);
  const artworkScale = logoWidth / logoArtwork.width;
  const logoHeight = logoArtwork.height * artworkScale;
  const circleLeft = logoArtwork.circleLeft * artworkScale;
  const circleWidth = (logoArtwork.circleRight - logoArtwork.circleLeft) * artworkScale;
  const circleTop = logoArtwork.circleCenterY * artworkScale - circleWidth / 2;
  // Place the O at the centre of the scaling view. The whole logo recentres as that view pulls back.
  const circleX = circleLeft + circleWidth / 2 - logoWidth / 2;
  const circleY = logoArtwork.circleCenterY * artworkScale - logoHeight / 2;
  const logoImageStyle = { width: logoWidth, height: logoHeight, tintColor: launchRed };
  const motion = useMemo(() => {
    const pullback = [0, 0.54, 0.67, 0.8, 0.93, 1];

    return {
      dropY: fall.interpolate({ inputRange: [0, 1], outputRange: [0, dropLandingY] }),
      dropWidth: fall.interpolate({ inputRange: [0, 0.72, 1], outputRange: [1, 1.04, 1.55] }),
      dropHeight: fall.interpolate({ inputRange: [0, 0.72, 1], outputRange: [1, 1.48, 0.62] }),
      dropOpacity: reveal.interpolate({ inputRange: [0, 0.09, 1], outputRange: [1, 0, 0] }),
      pulseOpacity: reveal.interpolate({ inputRange: [0, 0.05, 0.18, 0.4, 1], outputRange: [0, 0.66, 0.28, 0, 0] }),
      pulseScale: reveal.interpolate({ inputRange: [0, 0.14, 0.4, 1], outputRange: [0.35, 1.8, 3.2, 3.2] }),
      circleOpacity: reveal.interpolate({ inputRange: [0, 0.13, 0.94, 1], outputRange: [0, 1, 1, 0] }),
      circleRotation: reveal.interpolate({ inputRange: [0, 0.12, 0.29, 0.48, 1], outputRange: ['-36deg', '-25deg', '-8deg', '0deg', '0deg'] }),
      wordmarkOpacity: reveal.interpolate({ inputRange: [0, 0.8, 0.87, 0.94, 1], outputRange: [0, 0, 0.62, 1, 1] }),
      logoX: reveal.interpolate({ inputRange: pullback, outputRange: [0, 0, circleX * 0.42, circleX * 0.87, circleX, circleX] }),
      logoY: reveal.interpolate({
        inputRange: [0, 0.15, 0.38, 0.54, 0.67, 0.8, 0.93, 1],
        outputRange: [dropLandingY, dropLandingY * 0.64, 0, 0, circleY * 0.42, circleY * 0.87, circleY, circleY],
      }),
      logoScale: reveal.interpolate({
        inputRange: [0, 0.05, 0.15, 0.28, 0.53, 0.65, 0.79, 0.93, 1],
        outputRange: [0.4, 1.22, 2.1, 2, 2, 1.65, 1.12, 0.99, 1],
      }),
      coverOpacity: exit.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
      exitScale: exit.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] }),
    };
  }, [circleX, circleY, exit, fall, reveal]);

  useEffect(() => {
    if (!laidOut || playback) return;
    if (reducedMotion !== null && logoStatus !== 'loading') {
      const frame = requestAnimationFrame(() => setPlayback(!reducedMotion && logoStatus === 'ready' ? 'motion' : 'static'));
      return () => cancelAnimationFrame(frame);
    }
  }, [laidOut, logoStatus, playback, reducedMotion]);

  useEffect(() => {
    if (!visible || !playback) return;

    const nativeTransition = { isInteraction: false, useNativeDriver: Platform.OS !== 'web' };
    const sequence = showStaticLogo ? Animated.delay(220) : Animated.sequence([
      Animated.timing(fall, { ...nativeTransition, toValue: 1, duration: 210, easing: Easing.in(Easing.quad) }),
      Animated.timing(reveal, { ...nativeTransition, toValue: 1, duration: 740, easing: Easing.linear }),
      Animated.delay(350),
      Animated.timing(exit, { ...nativeTransition, toValue: 1, duration: 160, easing: Easing.out(Easing.quad) }),
    ]);
    const frame = requestAnimationFrame(() => {
      void SplashScreen.hideAsync().catch(() => undefined);
      sequence.start(({ finished }) => {
        if (finished) setVisible(false);
      });
    });

    return () => {
      cancelAnimationFrame(frame);
      sequence.stop();
    };
  }, [exit, fall, playback, reveal, showStaticLogo, visible]);

  return (
    <View style={ui.flex}>
      <StatusBar style={visible || mode === 'dark' ? 'light' : 'dark'} />
      <NavigationBar style={mode === 'dark' ? 'light' : 'dark'} />
      <View
        style={ui.flex}
        pointerEvents={visible ? 'none' : 'auto'}
        accessibilityElementsHidden={visible}
        importantForAccessibility={visible ? 'no-hide-descendants' : 'auto'}
        aria-hidden={visible}
      >
        {children}
      </View>
      {visible && (
        <Animated.View
          onLayout={() => setLaidOut(true)}
          style={[styles.cover, { opacity: motion.coverOpacity }]}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="A abrir o MoveUp Connect"
        >
          {(!showStaticLogo || logoStatus !== 'ready') && (
            <Animated.View
              aria-hidden
              style={showStaticLogo ? undefined : {
                opacity: logoStatus === 'ready' ? motion.dropOpacity : 1,
                transform: [
                  { translateY: motion.dropY },
                  { scaleX: motion.dropWidth },
                  { scaleY: motion.dropHeight },
                ],
              }}
            >
              <Image
                source={launchDrop}
                defaultSource={Platform.OS === 'web' ? launchDrop : undefined}
                fadeDuration={0}
                style={styles.drop}
              />
            </Animated.View>
          )}
          {!showStaticLogo && (
            <View aria-hidden style={styles.centerLayer}>
              <Animated.View style={[styles.pulse, {
                opacity: motion.pulseOpacity,
                transform: [{ translateY: dropLandingY }, { scale: motion.pulseScale }],
              }]} />
            </View>
          )}
          <Animated.View aria-hidden style={[styles.centerLayer, { transform: [{ scale: motion.exitScale }] }]}>
            <Animated.View
              style={{
                width: logoWidth,
                height: logoHeight,
                transform: [
                  { translateX: showStaticLogo ? circleX : motion.logoX },
                  { translateY: showStaticLogo ? circleY : motion.logoY },
                  { scale: showStaticLogo ? 1 : motion.logoScale },
                ],
              }}
            >
              <View style={[styles.artwork, { left: -circleX, top: -circleY, width: logoWidth, height: logoHeight }]}>
                <Animated.Image
                  source={moveUpLogo}
                  defaultSource={Platform.OS === 'web' ? moveUpLogo : undefined}
                  onLoad={() => setLogoStatus('ready')}
                  onError={() => setLogoStatus('error')}
                  fadeDuration={0}
                  resizeMode="contain"
                  resizeMethod="resize"
                  resizeMultiplier={2}
                  style={[logoImageStyle, { opacity: showStaticLogo && logoStatus === 'ready' ? 1 : motion.wordmarkOpacity }]}
                />
                {!showStaticLogo && (
                  <Animated.View style={[styles.circleCrop, {
                    left: circleLeft,
                    top: circleTop,
                    width: circleWidth,
                    height: circleWidth,
                    opacity: motion.circleOpacity,
                    transform: [{ rotate: motion.circleRotation }],
                  }]}>
                    <Image
                      source={moveUpLogo}
                      defaultSource={Platform.OS === 'web' ? moveUpLogo : undefined}
                      fadeDuration={0}
                      resizeMode="contain"
                      resizeMethod="resize"
                      resizeMultiplier={2}
                      style={[styles.artwork, logoImageStyle, { left: -circleLeft, top: -circleTop }]}
                    />
                  </Animated.View>
                )}
              </View>
            </Animated.View>
          </Animated.View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, backgroundColor: '#101011', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', zIndex: 1 },
  drop: { width: 24, height: 24 },
  centerLayer: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  artwork: { position: 'absolute' },
  circleCrop: { position: 'absolute', overflow: 'hidden' },
  pulse: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: launchRed },
});
