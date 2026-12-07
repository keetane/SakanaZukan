import { describe, it, expect } from "vitest";
import {
  LocalRepository,
  STORAGE_KEY,
  newProfile,
  emptySave,
  validateSave,
  migrate,
} from "../../src/storage/repository";
import {
  aggregate,
  collection,
  localDate,
  recordSession,
  unlockedSpots,
} from "../../src/features/statistics/aggregate";
import { metrics } from "../../src/features/fishing/score";
import type { PlaySession, SaveData } from "../../src/types";
const memory = () => {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
};
function sample(
  id = "s1",
  correct = 30,
  incorrect = 0,
  duration: 30 | 60 | 90 = 30,
): PlaySession {
  return {
    id,
    endedAt: "2026-12-03T01:00:00.000Z",
    localDate: "2026-12-03",
    spotId: "pier",
    levelId: "JP1",
    mode: "normal",
    durationSeconds: duration,
    correct,
    incorrect,
    points: correct,
    maxCombo: correct,
    ...metrics({ correct, incorrect, points: correct }, duration),
    catchRank: 1,
    catch: { fishId: "starfish", lengthCm: 10, weightKg: 0.1 },
    keyStats: { a: { correct, incorrect } },
  };
}
const save = (): SaveData => {
  const p = newProfile("うみ", "fish");
  return { ...emptySave(), activeProfileId: p.id, profiles: [p] };
};
describe("local storage boundary", () => {
  it("loads empty only when there is no data", () =>
    expect(new LocalRepository(memory()).load()).toEqual(emptySave()));
  it("persists round-trip and revision", async () => {
    const repo = new LocalRepository(memory());
    const saved = await repo.save(save(), 0);
    expect(repo.load()).toEqual(saved);
    expect(saved.revision).toBe(1);
  });
  it("refuses stale tab writes without overwriting", async () => {
    const port = memory(),
      r1 = new LocalRepository(port),
      r2 = new LocalRepository(port);
    const one = await r1.save(save(), 0);
    await expect(r2.save(save(), 0)).rejects.toMatchObject({
      code: "conflict",
    });
    expect(r2.load()).toEqual(one);
  });
  it.each([
    "{bad",
    "null",
    '{"schemaVersion":999}',
    '{"schemaVersion":1,"profiles":[]}',
  ])("protects malformed or future data %s", (raw) => {
    const port = memory();
    port.setItem(STORAGE_KEY, raw);
    expect(() => new LocalRepository(port).load()).toThrow();
    expect(port.getItem(STORAGE_KEY)).toBe(raw);
  });
  it("detects quota and keeps prior data", async () => {
    const port = memory(),
      r = new LocalRepository(port);
    const saved = await r.save(save(), 0);
    port.setItem = () => {
      throw new DOMException("quota", "QuotaExceededError");
    };
    await expect(r.save(saved, 1)).rejects.toMatchObject({ code: "quota" });
    expect(r.load()).toEqual(saved);
  });
  it("detects denied storage access", () => {
    const port = memory();
    port.getItem = () => {
      throw new Error("blocked");
    };
    expect(() => new LocalRepository(port).load()).toThrow("保存ができません");
  });
  it("migrates v0 without erasing history and preserves terminal data", () => {
    const data = save();
    data.profiles[0].sessions.push(sample());
    const old = JSON.parse(JSON.stringify(data));
    old.schemaVersion = 0;
    delete old.revision;
    delete old.profiles[0].settings.keyboardLayout;
    delete old.profiles[0].sessions[0].localDate;
    const converted = migrate(old);
    expect(converted.schemaVersion).toBe(1);
    expect(converted.profiles[0].settings.keyboardLayout).toBe("JIS");
    expect(converted.profiles[0].sessions).toHaveLength(1);
    expect(converted.profiles[0].sessions[0].localDate).toBe(
      localDate(new Date(sample().endedAt)),
    );
  });
  it("rejects invalid session fish/metrics/settings or duplicate IDs", () => {
    for (const mutate of [
      (d: SaveData) => {
        d.profiles[0].sessions[0].catch.fishId = "fake";
      },
      (d: SaveData) => {
        d.profiles[0].sessions[0].accuracy = 101;
      },
      (d: SaveData) => {
        d.profiles[0].settings.ambientVolume = 3;
      },
      (d: SaveData) => {
        d.profiles[0].sessions.push(d.profiles[0].sessions[0]);
      },
    ]) {
      const d = save();
      d.profiles[0].sessions.push(sample());
      mutate(d);
      expect(validateSave(d)).toBe(false);
    }
  });
  it("safely stores HTML-looking nicknames as plain strings", () => {
    const d = save();
    d.profiles[0].name = "<img onerror=x>";
    expect(validateSave(d)).toBe(true);
  });
  it("keeps historical sizes readable when master ranges are retuned", () => {
    const d = save();
    const s = sample();
    s.catch.lengthCm = 40;
    s.catch.weightKg = 1;
    d.profiles[0].sessions.push(s);
    expect(validateSave(d)).toBe(true);
  });
});
describe("profile aggregates and unlocks", () => {
  it("uses weighted accuracy and CPM rather than session means", () => {
    const a = aggregate([sample("a", 30, 0, 30), sample("b", 0, 90, 90)]);
    expect(a.accuracy).toBe(25);
    expect(a.cpm).toBe(15);
    expect(a.seconds).toBe(120);
    expect(a.calendar["2026-12-03"]).toBe(2);
  });
  it("returns finite empty stats", () =>
    expect(aggregate([])).toMatchObject({
      plays: 0,
      seconds: 0,
      correct: 0,
      cpm: 0,
      accuracy: 0,
      maxCombo: 0,
    }));
  it("tracks max length and max weight independently", () => {
    const a = sample("a"),
      b = sample("b");
    a.catch = { fishId: "starfish", lengthCm: 20, weightKg: 0.1 };
    b.catch = { fishId: "starfish", lengthCm: 10, weightKg: 0.2 };
    expect(collection([a, b]).starfish).toMatchObject({
      maxLength: 20,
      maxWeight: 0.2,
      count: 2,
    });
  });
  it("unlocks with capture OR species count, keeps unlocks and isolates profiles", () => {
    let p = newProfile("一人目", "fish");
    const other = newProfile("二人目", "anchor");
    for (let i = 0; i < 10; i++) p = recordSession(p, sample(`s${i}`));
    expect(p.unlockedSpotIds).toContain("beach");
    expect(unlockedSpots(other)).toEqual(["pier"]);
    p = { ...p, sessions: [] };
    expect(unlockedSpots(p)).toContain("beach");
  });
  it("unlocks from species threshold even below capture threshold", () => {
    const p = newProfile("船長", "fish");
    const ids = [
      "starfish",
      "trachurus-japonicus",
      "sardinops-melanostictus",
      "scomber-japonicus",
      "mugil-cephalus",
    ];
    for (let i = 0; i < 5; i++)
      p.sessions.push({
        ...sample(String(i)),
        catch: { ...sample().catch, fishId: ids[i] },
      });
    expect(unlockedSpots(p)).toContain("beach");
    expect(p.sessions.length).toBeLessThan(10);
  });
  it("records each completed session exactly once", () => {
    const p = newProfile("うみ", "fish");
    const once = recordSession(p, sample());
    expect(recordSession(once, sample())).toBe(once);
  });
});
