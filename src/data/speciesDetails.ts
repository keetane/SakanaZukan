import records from './speciesDetails.json';
import type { Language } from '../types';

export type LocalizedText = Record<Language, string>;
export type SizeBasis = 'TL' | 'SL' | 'FL' | 'WD' | 'DW' | 'ML' | 'SHL' | 'ShL' | 'SHH' | 'CL' | 'CW' | 'TD' | 'SCALED' | 'L' | 'BH' | 'SD' | 'BD' | 'AS';
export interface SpeciesSize {
  cm: number;
  maxCm?: number;
  basis: SizeBasis;
  kind: 'common' | 'maximum' | 'reference' | 'estimated';
  note?: LocalizedText;
}
export interface SpeciesMass {
  kg?: number;
  maxKg?: number;
  kind: 'published' | 'reference' | 'common' | 'estimated';
  text?: LocalizedText;
  note?: LocalizedText;
}
export interface SpeciesSeason {
  kind: 'angling' | 'harvest' | 'observation' | 'extinct' | 'unconfirmed';
  summary: LocalizedText;
  region: LocalizedText;
  sources: { name: string; url: string; referenceIds: number[] }[];
}
export interface SpeciesDetails {
  fishId: string;
  checkedAt: string;
  sizes: SpeciesSize[];
  mass: SpeciesMass | null;
  massUnconfirmed?: LocalizedText;
  season: SpeciesSeason;
  habitat: LocalizedText;
  episode: LocalizedText;
  sources: { name: string; url: string; referenceIds: number[] }[];
}

// Read-only reference information. Never use these values for catch generation or saves.
export const speciesDetails = records as SpeciesDetails[];
export const speciesDetailsById = new Map(speciesDetails.map(record => [record.fishId, record]));
export const sizeBasisLabels: Record<SizeBasis, string> = {
  TL: '全長', SL: '体長（尾びれを除く）', FL: '尾叉長（尾の分かれ目まで）',
  WD: '体幅', DW: '体幅', ML: '外套長（胴の長さ）', SHL: '殻長', ShL: '殻長', SHH: '殻高',
  CL: '甲長', CW: '甲幅', TD: '殻径（とげを除く）', SCALED: '被鱗体長',
  L: '長さ（資料の表記）', BH: '体高（被嚢を含む）', SD: '殻の直径', BD: '傘の直径', AS: '腕を広げた幅',
};

export function formatBiologicalLength(cm: number, language: Language): string {
  const value = cm >= 100 ? cm / 100 : cm;
  return `${new Intl.NumberFormat(language, { maximumFractionDigits: 2 }).format(value)} ${cm >= 100 ? 'm' : 'cm'}`;
}

export function formatBiologicalMass(kg: number, language: Language): string {
  const value = kg < 1 ? kg * 1000 : kg >= 1000 ? kg / 1000 : kg;
  return `${new Intl.NumberFormat(language, { maximumFractionDigits: 2 }).format(value)} ${kg < 1 ? 'g' : kg >= 1000 ? 't' : 'kg'}`;
}

// Keep one unit throughout a range even when it crosses a unit boundary.
function formatRange(low: number, high: number | undefined, factor: number, unit: string, language: Language): string {
  const format = (n: number) => new Intl.NumberFormat(language, { maximumFractionDigits: 2 }).format(n / factor);
  return `${format(low)}${high == null ? '' : `–${format(high)}`} ${unit}`;
}

export function formatBiologicalLengthRange(cm: number, maxCm: number | undefined, language: Language): string {
  return formatRange(cm, maxCm, cm >= 100 ? 100 : 1, cm >= 100 ? 'm' : 'cm', language);
}

export function formatBiologicalMassRange(kg: number, maxKg: number | undefined, language: Language): string {
  return formatRange(kg, maxKg, kg < 1 ? .001 : kg >= 1000 ? 1000 : 1, kg < 1 ? 'g' : kg >= 1000 ? 't' : 'kg', language);
}
