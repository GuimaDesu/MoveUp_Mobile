export type NotificationCategory = 'gym' | 'classes' | 'coaching';

const homeSectionIds = ['entryCode', 'objectives', 'evolution', 'trainingPlan', 'nextClass', 'recentActivity', 'personalRecord', 'trainerMessage', 'agenda'] as const;
export type HomeSectionId = (typeof homeSectionIds)[number];
export type HomeSectionSize = 'small' | 'wide';
export type HomeSection = { id: HomeSectionId; visible: boolean; size: HomeSectionSize };

const compactHomeSectionIds: readonly HomeSectionId[] = ['entryCode', 'objectives', 'evolution'];

export function canUseCompactHomeSection(id: HomeSectionId) {
  return compactHomeSectionIds.includes(id);
}

const defaultHomeSections: readonly HomeSection[] = homeSectionIds.map((id) => ({
  id,
  visible: id === 'entryCode' || id === 'objectives' || id === 'evolution',
  size: id === 'entryCode' ? 'small' : 'wide',
}));

export type AppPreferences = {
  displayName: string;
  theme: 'dark' | 'light';
  notifications: Record<NotificationCategory, boolean>;
  homeSections: readonly HomeSection[];
};

export const demoCustomerNumber = '0001';
const previousDemoDisplayName = 'Tom\u00E1s Lima';

export const defaultPreferences: AppPreferences = {
  displayName: 'Rodrigo Reidelas',
  theme: 'dark',
  notifications: { gym: true, classes: true, coaching: true },
  homeSections: defaultHomeSections,
};

export function normalizeDisplayName(value: string) {
  return value.trim().replace(/\s+/g, ' ');
}

export function isDisplayNameValid(value: string) {
  return value.length >= 2 && value.length <= 50 && !/[\p{Cc}\p{Cf}]/u.test(value);
}

function readHomeSections(value: unknown): readonly HomeSection[] {
  if (!Array.isArray(value)) return defaultHomeSections;

  const sections = new Map<HomeSectionId, HomeSection>();
  const entries: unknown[] = value;
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object' || !('id' in entry) || !('visible' in entry)) continue;
    const id = homeSectionIds.find((sectionId) => sectionId === entry.id);
    if (id && typeof entry.visible === 'boolean' && !sections.has(id)) {
      sections.set(id, {
        id,
        visible: id === 'agenda' && !('size' in entry) ? false : entry.visible,
        size: 'size' in entry && entry.size === 'small' && canUseCompactHomeSection(id) ? 'small' : 'wide',
      });
    }
  }

  const missing = defaultHomeSections.filter(({ id }) => !sections.has(id));
  return [...sections.values(), ...missing.map((item) => item.id === 'agenda' ? { ...item, visible: false } : item)];
}

export function readPreferences(value: string | null): AppPreferences {
  if (!value) return defaultPreferences;

  const saved = JSON.parse(value) as Partial<AppPreferences> | null;
  const savedDisplayName = typeof saved?.displayName === 'string' ? normalizeDisplayName(saved.displayName) : '';
  const displayName = savedDisplayName === previousDemoDisplayName ? defaultPreferences.displayName : savedDisplayName;
  const notifications = saved?.notifications;

  return {
    displayName: isDisplayNameValid(displayName) ? displayName : defaultPreferences.displayName,
    theme: saved?.theme === 'light' ? 'light' : 'dark',
    homeSections: readHomeSections(saved?.homeSections),
    notifications: {
      gym: typeof notifications?.gym === 'boolean' ? notifications.gym : defaultPreferences.notifications.gym,
      classes: typeof notifications?.classes === 'boolean' ? notifications.classes : defaultPreferences.notifications.classes,
      coaching: typeof notifications?.coaching === 'boolean' ? notifications.coaching : defaultPreferences.notifications.coaching,
    },
  };
}
