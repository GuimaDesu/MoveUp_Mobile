import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Animated, BackHandler, Keyboard, Platform, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { MainNavigation } from '@/components/main-navigation';
import { useReducedMotion } from '@/components/motion';
import { DashboardScreen } from '@/features/main/dashboard';
import { ClassesScreen, type ClassNavigationRequest } from '@/features/classes/classes-screen';
import { MainBackdrop } from '@/features/main/main-backdrop';
import { MainPager } from '@/features/main/main-pager';
import { mainTabs, type MainTab, type PagerHandle } from '@/features/main/main-tabs';
import { TrainingRadialMenu } from '@/components/training-radial-menu';
import type { TrainingAction } from '@/features/main/training-actions';
import { SettingsScreen } from '@/features/main/settings';
import { TrackingScreen } from '@/features/main/tracking';
import { DashboardNotifications, getDashboardNotifications, type DashboardNotification, type NotificationTarget } from '@/features/main/dashboard-notifications';
import { useClassSchedule } from '@/features/classes/class-schedule-context';
import { useAppPreferences } from '@/features/profile/profile-preferences-context';
import { useAppTheme } from '@/components/app-theme';

export default function MainScreen() {
  const { ui } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { preferences } = useAppPreferences();
  const { notices, dismissNotice } = useClassSchedule();
  const pager = useRef<PagerHandle>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [menuOrigin, setMenuOrigin] = useState<number | null>(null);
  const [notificationsVisible, setNotificationsVisible] = useState(false);
  const [hasUnreadPersonalMessages, setHasUnreadPersonalMessages] = useState(false);
  const [classNavigationRequest, setClassNavigationRequest] = useState<ClassNavigationRequest | null>(null);
  const [trackingNotificationRequest, setTrackingNotificationRequest] = useState<{
    requestId: number;
    target: Extract<NotificationTarget, { tab: 'acompanhamento' }>;
  } | null>(null);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const [deletedNotificationIds, setDeletedNotificationIds] = useState<string[]>([]);
  const [readPersonalConversationIds, setReadPersonalConversationIds] = useState<string[]>([]);
  useFocusEffect(useCallback(() => () => setMenuOrigin(null), []));
  const [scrollPosition] = useState(() => new Animated.Value(0));
  const [scrollOffset] = useState(() => new Animated.Value(0));
  const [verticalOffsets] = useState(() => ({
    inicio: new Animated.Value(0),
    acompanhamento: new Animated.Value(0),
    aulas: new Animated.Value(0),
    definicoes: new Animated.Value(0),
  }));
  const notificationRequestId = useRef(0);
  const classNavigationRequestId = useRef(0);
  const markMessageConversationRead = useCallback((conversationId: string) => {
    setReadPersonalConversationIds((current) => current.includes(conversationId) ? current : [...current, conversationId]);
    const notificationId = `message-${conversationId}`;
    setReadNotificationIds((current) => current.includes(notificationId) ? current : [...current, notificationId]);
  }, []);
  const notifications = getDashboardNotifications(preferences.notifications, notices)
    .filter((notification) => !deletedNotificationIds.includes(notification.id))
    .map((notification) => (
      readNotificationIds.includes(notification.id) ? { ...notification, unread: false } : notification
    ));
  const indicatorPosition = useMemo(() => Animated.add(scrollPosition, scrollOffset).interpolate({
    inputRange: [0, mainTabs.length - 1],
    outputRange: [0, mainTabs.length - 1],
    extrapolate: 'clamp',
  }), [scrollPosition, scrollOffset]);
  const reducedMotion = useReducedMotion();
  const active = mainTabs[activeIndex].id;
  const backdropOffsets = useMemo(() => mainTabs.map(({ id }) => verticalOffsets[id]), [verticalOffsets]);

  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => subscription.remove();
  }, []));

  const dismissTrainingMenu = useCallback((action?: TrainingAction) => {
    setMenuOrigin(null);
    if (action) router.push({ pathname: '/treino', params: { action } });
  }, []);

  function goTo(tab: MainTab, animated = !reducedMotion) {
    const index = mainTabs.findIndex((item) => item.id === tab);
    if (index === activeIndex) return;
    Keyboard.dismiss();
    if (!animated) {
      scrollOffset.setValue(0);
      scrollPosition.setValue(index);
      setActiveIndex(index);
    }
    pager.current?.goTo(index, animated);
  }

  function openClass(date?: string, classId?: string) {
    if (date || classId) {
      setClassNavigationRequest({ date, classId, requestId: ++classNavigationRequestId.current });
    }
    goTo('aulas');
  }

  function openTrainerMessage() {
    setTrackingNotificationRequest({
      requestId: ++notificationRequestId.current,
      target: { tab: 'acompanhamento', section: 'Mensagens', conversationId: 'trainer' },
    });
    goTo('acompanhamento');
  }

  function openNotifications() {
    const viewedIds = notifications.filter((notification) => notification.unread).map((notification) => notification.id);
    if (viewedIds.length) {
      setReadNotificationIds((current) => [...new Set([...current, ...viewedIds])]);
    }
    setNotificationsVisible(true);
  }

  function openNotification(notification: DashboardNotification) {
    const { target } = notification;
    if (notification.unread) {
      setReadNotificationIds((current) => current.includes(notification.id) ? current : [...current, notification.id]);
    }
    const requestId = ++notificationRequestId.current;
    if (target.tab === 'aulas') {
      setClassNavigationRequest({ date: target.date, classId: target.classId, requestId });
    }
    if (target.tab === 'acompanhamento') {
      if (target.conversationId) markMessageConversationRead(target.conversationId);
      setTrackingNotificationRequest({ target, requestId });
    }
    setNotificationsVisible(false);
    goTo(target.tab);
  }

  function deleteNotification(notificationId: string) {
    const notification = notifications.find((item) => item.id === notificationId);
    if (notification?.dismissible) {
      dismissNotice(notificationId);
      return;
    }
    setDeletedNotificationIds((current) => current.includes(notificationId) ? current : [...current, notificationId]);
  }

  return (
    <SafeAreaView edges={['left', 'right']} style={ui.screen}>
      <MainBackdrop activeIndex={activeIndex} pagePosition={indicatorPosition} scrollOffsets={backdropOffsets} />
      <View style={[ui.flex, { paddingTop: insets.top }]}>
        <MainPager
          ref={pager}
          activeIndex={activeIndex}
          scrollPosition={scrollPosition}
          scrollOffset={scrollOffset}
          onSelect={(index) => {
            if (mainTabs[index] && index !== activeIndex) {
              setMenuOrigin(null);
              setActiveIndex(index);
            }
          }}
          pages={{
          inicio: <DashboardScreen
            active={active === 'inicio'}
            scrollY={verticalOffsets.inicio}
            readNotificationIds={readNotificationIds}
            openSettings={() => goTo('definicoes')}
            openClasses={openClass}
            openTraining={() => router.push({ pathname: '/treino', params: { action: 'training' } })}
            openHistory={(selection) => router.push({ pathname: '/treino', params: {
              action: 'history',
              ...(selection?.entryId ? { entry: selection.entryId } : {}),
              ...(selection?.exerciseId ? { exercise: selection.exerciseId } : {}),
            } })}
            openObjectives={() => router.push({ pathname: '/treino', params: { action: 'objectives' } })}
            openEvolution={() => router.push({ pathname: '/treino', params: { action: 'evolution' } })}
            openTrainerMessage={openTrainerMessage}
            openNotifications={openNotifications}
          />,
          acompanhamento: <TrackingScreen
            scrollY={verticalOffsets.acompanhamento}
            onOpenNotifications={openNotifications}
            onReadMessageConversation={markMessageConversationRead}
            readConversationIds={readPersonalConversationIds}
            onUnreadMessagesChange={setHasUnreadPersonalMessages}
            unreadNotificationCount={notifications.filter((notification) => notification.unread).length}
            notificationRequest={trackingNotificationRequest}
          />,
          aulas: <ClassesScreen
            key={classNavigationRequest?.requestId ?? 'default'}
            scrollY={verticalOffsets.aulas}
            initialDate={classNavigationRequest?.date}
            initialClassId={classNavigationRequest?.classId}
          />,
          definicoes: <SettingsScreen scrollY={verticalOffsets.definicoes} />,
          }}
        />
        <MainNavigation
          active={active}
          personalHasUnread={hasUnreadPersonalMessages || notifications.some((notification) => notification.unread && notification.kind !== 'message' && notification.target.tab === 'acompanhamento')}
          classesHasUnread={notifications.some((notification) => notification.unread && notification.target.tab === 'aulas')}
          position={reducedMotion ? activeIndex : indicatorPosition}
          onSelect={(tab) => goTo(tab)}
          menuOpen={menuOrigin !== null}
          onOpen={(origin) => { Keyboard.dismiss(); setMenuOrigin(origin); }}
        />
      </View>
      {menuOrigin !== null && <TrainingRadialMenu originBottom={menuOrigin} onDismiss={dismissTrainingMenu} />}
      {notificationsVisible && <DashboardNotifications
        visible
        notifications={notifications}
        onDismissNotification={deleteNotification}
        onClose={() => setNotificationsVisible(false)}
        onOpenNotification={openNotification}
      />}
    </SafeAreaView>
  );
}
