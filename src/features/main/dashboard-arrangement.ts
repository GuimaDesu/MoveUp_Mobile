import type { HomeSection, HomeSectionId } from '@/features/profile/profile-preferences';

export type DashboardDrop = { visible: boolean; index: number };
export type DashboardBox = { x: number; y: number; width: number; height: number };
export type DashboardZones = Partial<Record<'visible' | 'hidden', DashboardBox>>;
export type DashboardTile = DashboardDrop & DashboardBox & { id: HomeSectionId };

export function moveDashboardSection(sections: readonly HomeSection[], id: HomeSectionId, target: DashboardDrop): readonly HomeSection[] {
  const section = sections.find((item) => item.id === id);
  if (!section) return sections;

  const sourceIndex = sections.filter((item) => item.visible === section.visible).findIndex((item) => item.id === id);
  if (section.visible === target.visible && sourceIndex === target.index) return sections;

  const visible = sections.filter((item) => item.visible && item.id !== id);
  const hidden = sections.filter((item) => !item.visible && item.id !== id);
  const destination = target.visible ? visible : hidden;
  destination.splice(Math.max(0, Math.min(target.index, destination.length)), 0, { ...section, visible: target.visible });
  return [...visible, ...hidden];
}

export function findDashboardDrop(
  x: number,
  y: number,
  sourceVisible: boolean,
  sourceIndex: number,
  zones: DashboardZones,
  tiles: readonly DashboardTile[],
): DashboardDrop | null {
  const inside = (box: DashboardBox | undefined) => box && x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;
  const visible = inside(zones.visible) ? true : inside(zones.hidden) ? false : null;
  if (visible === null) return null;

  let closest: DashboardTile | undefined;
  let distance = Infinity;
  for (const tile of tiles) {
    if (tile.visible !== visible) continue;
    const dx = x - (tile.x + tile.width / 2);
    const dy = y - (tile.y + tile.height / 2);
    const candidateDistance = dx * dx + dy * dy;
    if (candidateDistance < distance) {
      closest = tile;
      distance = candidateDistance;
    }
  }

  if (!closest) return { visible, index: 0 };
  const afterTile = y > closest.y + closest.height || (y >= closest.y && x > closest.x + closest.width / 2);
  const insertionIndex = closest.index - (sourceVisible === visible && sourceIndex < closest.index ? 1 : 0);
  return { visible, index: Math.max(0, insertionIndex + (afterTile ? 1 : 0)) };
}
