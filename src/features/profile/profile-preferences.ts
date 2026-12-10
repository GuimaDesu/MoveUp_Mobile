export type NotificationCategory = 'gym' | 'classes' | 'coaching';

export type AppPreferences = {
  displayName: string;
  theme: 'dark' | 'light';
  notifications: Record<NotificationCategory, boolean>;
};

export const demoCustomerNumber = '0001';

export const defaultPreferences: AppPreferences = {
  displayName: 'Tomás Lima',
  theme: 'dark',
  notifications: { gym: true, classes: true, coaching: true },
};

export function normalizeDisplayName(value: string) {
  return value.trim().replace(/\s+/g, ' ');
}

export function isDisplayNameValid(value: string) {
  return value.length >= 2 && value.length <= 50 && !/[\p{Cc}\p{Cf}]/u.test(value);
}

export function readPreferences(value: string | null): AppPreferences {
  if (!value) return defaultPreferences;

  const saved = JSON.parse(value) as Partial<AppPreferences> | null;
  const displayName = typeof saved?.displayName === 'string' ? normalizeDisplayName(saved.displayName) : '';
  const notifications = saved?.notifications;

  return {
    displayName: isDisplayNameValid(displayName) ? displayName : defaultPreferences.displayName,
    theme: saved?.theme === 'light' ? 'light' : 'dark',
    notifications: {
      gym: typeof notifications?.gym === 'boolean' ? notifications.gym : defaultPreferences.notifications.gym,
      classes: typeof notifications?.classes === 'boolean' ? notifications.classes : defaultPreferences.notifications.classes,
      coaching: typeof notifications?.coaching === 'boolean' ? notifications.coaching : defaultPreferences.notifications.coaching,
    },
  };
}
