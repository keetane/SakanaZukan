import art from './pixelDiving.json';

/** Shared presentation identity for encounter selection and drawing; never a species ID. */
export function divingAppearance(fishId?: string | null): keyof typeof art.assets | null {
  if (!fishId || fishId === 'starfish') return null;
  return (art.bySpecies as Record<string, keyof typeof art.assets>)[fishId]
    ?? (art.genericFishIds.includes(fishId) ? art.genericFish : art.genericShell) as keyof typeof art.assets;
}
