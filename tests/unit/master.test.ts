import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { fish } from "../../src/features/fishing/catch";
import levels from "../../src/data/levels.json";
import thresholds from "../../src/data/scoring.json";
import spots from "../../src/data/fishingSpots.json";
import { questions } from "../../src/features/typing/questions";
import taxonomy from "../../docs/taxonomy-verification.json";
describe("master contracts", () => {
  it("has fourteen levels, sorted independent thresholds and unique question IDs", () => {
    expect(levels).toHaveLength(14);
    expect(Object.keys(thresholds)).toHaveLength(14);
    for (const arr of Object.values(thresholds)) {
      expect(arr).toHaveLength(4);
      expect([...arr].sort((a, b) => a - b)).toEqual(arr);
      expect(arr[0]).toBeGreaterThan(0);
    }
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length);
    for (const l of levels)
      expect(
        questions.filter((q) => q.levelId === l.id).length,
      ).toBeGreaterThan(1);
  });
  it("validates every fish and only references local licensed assets", () => {
    for (const f of fish) {
      expect(f.id).toMatch(/^[a-z-]+$/);
      expect(f.description.length).toBeGreaterThan(0);
      expect(f.englishName).toBeTruthy();
      expect(f.scientificName).toBeTruthy();
      expect(f.lengthCm).toHaveLength(2);
      expect(f.weightKg).toHaveLength(2);
      expect(f.lengthCm[1]).toBeGreaterThan(f.lengthCm[0]);
      expect(f.weightKg[1]).toBeGreaterThan(f.weightKg[0]);
      expect(f.weightKg[0]).toBeGreaterThan(0);
      expect(f.rarity).toBeGreaterThanOrEqual(1);
      expect(f.rarity).toBeLessThanOrEqual(6);
      expect(f.spotIds.length).toBeGreaterThan(0);
      expect(f.spotIds.every((id) => spots.some((s) => s.id === id))).toBe(
        true,
      );
      expect(f.illustration).toMatch(/^assets\/fish\/[a-z0-9-]+\.(svg|jpg|jpeg|png|gif)$/);
      expect(existsSync(resolve("public", f.illustration))).toBe(true);
      expect(f.assetLicense).toBeTruthy();
      expect(f.ecologySources.every((s) => s.startsWith("https://"))).toBe(
        true,
      );
    }
  });
  it("has actual WoRMS evidence for every marine taxon, keeping ecology review separate", () => {
    expect(taxonomy.records).toHaveLength(200);
    for (const f of fish.slice(0, 200)) {
      const r = taxonomy.records.find((r) => r.id === f.id)!;
      expect(r.marine).toBe(1);
      expect(r.aphiaId).toBeGreaterThan(0);
      if(f.id==='halichoeres-tenuispinis'){expect(f.acceptedScientificName).toBe('Hemiulis bleekeri');expect(f.taxonomySource).toBe('https://www.museum.kagoshima-u.ac.jp/ichthy/INHFJ_2026_069_060.pdf');}else expect(f.acceptedScientificName).toBe(r.acceptedName);
      expect(f.ecologyStatus).toBe("reference-reviewed");
    }
  });
  it("ships all nine local audio assets", () => {
    for (const name of [
      "waves",
      "wind",
      "cast",
      "splash",
      "reel",
      "miss",
      "combo",
      "landing",
      "start",
    ])
      expect(existsSync(resolve("public/assets/audio", `${name}.wav`))).toBe(
        true,
      );
  });
});
