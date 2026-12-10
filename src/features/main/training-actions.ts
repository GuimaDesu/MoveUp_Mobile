export const trainingActions = [
  { id: 'scanner', label: 'QR Code' },
  { id: 'exercises', label: 'Exercícios' },
  { id: 'training', label: 'Treinos' },
  { id: 'history', label: 'Histórico' },
  { id: 'activity', label: 'Registar atividade' },
] as const;

export type TrainingAction = (typeof trainingActions)[number]['id'];

export function radialLayout(width: number, availableHeight: number) {
  const radius = Math.max(1, Math.min(214, (width - 12) / 2, availableHeight - 8));
  const step = Math.PI / trainingActions.length;
  // Bound each 36-degree sector with the outer arc and the cutout around the hub.
  const inner = Math.min(31, radius / 3);
  const outer = radius - 1;
  const point = (angle: number, distance: number) =>
    [radius + distance * Math.cos(angle), radius - distance * Math.sin(angle)].join(' ');
  const points = trainingActions.map((action, index) => {
    const from = Math.PI - index * step;
    const to = from - step;
    const angle = (from + to) / 2;
    const path = [
      'M', point(from, inner), 'L', point(from, outer),
      'A', outer, outer, 0, 0, 1, point(to, outer), 'L', point(to, inner),
      'A', inner, inner, 0, 0, 0, point(from, inner), 'Z',
    ].join(' ');
    return {
      ...action, path, x: Math.cos(angle) * radius * 0.75, y: -Math.sin(angle) * radius * 0.75,
    };
  });
  return { radius, points, targetWidth: Math.min(94, radius * 0.43), targetHeight: Math.min(68, radius * 0.365) };
}

