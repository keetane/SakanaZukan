import data from '../../data/creatureInfo.json';
import type { Fish } from '../../types';
export interface CreatureInfo {
  biology: { ja: string; en: string };
  habitat: { ja: string; en: string };
  episode: { ja: string; en: string };
  sources: string[];
  searchAliases?: string[];
  danger?: { ja: string; en: string };
  extinct?: boolean;
}
const records: Record<string, CreatureInfo> = data;
export const creatureInfo = (id: string): CreatureInfo | undefined => records[id];
export function normalizeSearch(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase().replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)).trim();
}
export function matchesCreatureSearch(fish: Fish, query: string): boolean {
  const info = creatureInfo(fish.id);
  const text = normalizeSearch([fish.name, fish.englishName, fish.scientificName, fish.acceptedScientificName, info?.habitat.ja, info?.habitat.en, ...(info?.searchAliases ?? [])].join(' '));
  return normalizeSearch(query).split(/\s+/).every(word => text.includes(word));
}
