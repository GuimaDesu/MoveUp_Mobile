export const trackingSections = ['Mensagens', 'Calendário', 'Nutrição'] as const;

export type TrackingSection = (typeof trackingSections)[number];

export type TrackingSectionRequest = {
  section: TrackingSection;
  requestId: number;
};
