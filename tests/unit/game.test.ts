import { describe, it, expect } from "vitest";
import {
  initialScore,
  scoreKey,
  metrics,
} from "../../src/features/fishing/score";
import {
  candidates,
  catchRank,
  drawCatch,
  fish,
} from "../../src/features/fishing/catch";
import { FishingGame } from "../../src/features/fishing/game";
import { PlayClock } from "../../src/features/fishing/clock";
import config from "../../src/data/settings.json";
import levels from "../../src/data/levels.json";
import spots from "../../src/data/fishingSpots.json";
import type { LevelId, SpotId, Rank, Score } from "../../src/types";
const scored = (count: number) =>
  Array.from({ length: count }).reduce<Score>(
    (s) => scoreKey(s, true, true),
    initialScore(),
  );
describe("ordered scoring", () => {
  it("10 and 20 consecutive successes score 15 and 30", () => {
    expect(scored(10).points).toBe(15);
    expect(scored(20).points).toBe(30);
  });
  it("miss after 20 yields 29, combo 0, max 20", () => {
    expect(scoreKey(scored(20), false)).toMatchObject({
      points: 29,
      combo: 0,
      maxCombo: 20,
    });
  });
  it("floor is applied on each input", () => {
    let s = initialScore();
    for (let i = 0; i < 4; i++) s = scoreKey(s, false);
    expect(s.points).toBe(0);
    expect(scoreKey(s, true).points).toBe(1);
  });
  it.each([30, 60, 90])("normalizes %s-second points to 60", (duration) =>
    expect(
      metrics({ correct: duration, incorrect: 0, points: duration }, duration)
        .normalizedScore,
    ).toBe(60),
  );
  it("no input is zero accuracy and CPM", () =>
    expect(metrics(initialScore(), 60)).toMatchObject({ accuracy: 0, cpm: 0 }));
  it.each([
    [1, 10, true],
    [1, 9, false],
    [0, 0, true],
  ])(
    "special catch at %s correct / %s incorrect",
    (correct, incorrect, special) => {
      const c = drawCatch(
        { correct, incorrect, points: 10 },
        60,
        "JP1",
        "pier",
        () => 0.5,
      );
      expect(c.catch.fishId === "starfish").toBe(special);
    },
  );
  it("threshold uses unrounded score", () => {
    expect(catchRank("JP1", 29.999)).toBe(1);
    expect(catchRank("JP1", 30)).toBe(2);
  });
});
describe("fish master and selection", () => {
  it("has exactly 214 stable unique marine creatures", () => {
    expect(fish).toHaveLength(214);
    expect(new Set(fish.map((f) => f.id)).size).toBe(214);
    expect(new Set(fish.map((f) => f.scientificName)).size).toBe(214);
  });
  it("has an R1 candidate in every spot", () => {
    for (const s of spots)
      expect(candidates(s.id as SpotId, 1).length).toBeGreaterThan(0);
  });
  it("every fish is reachable at every level without zero probability", () => {
    for (const l of levels)
      for (const f of fish.filter((f) => f.id !== "starfish")) {
        const rank = catchRank(l.id as LevelId, 10000);
        expect(f.spotIds.some((s) => candidates(s, rank).includes(f))).toBe(
          true,
        );
        expect(f.weight).toBeGreaterThan(0);
      }
  });
  it("candidate sets and bounded sizes respect spots and rank", () => {
    for (const spot of spots)
      for (const rank of [1, 2, 3, 4, 5] as Rank[])
        for (const f of candidates(spot.id as SpotId, rank)) {
          expect(f.minRank).toBeLessThanOrEqual(rank);
          expect(f.spotIds).toContain(spot.id);
        }
    for (const spot of spots)
      for (const rng of [() => 0, () => 0.999999, () => 0.37]) {
        const c = drawCatch(
          { correct: 1000, incorrect: 0, points: 1000 },
          60,
          "JP1",
          spot.id as SpotId,
          rng,
        );
        const f = fish.find((f) => f.id === c.catch.fishId)!;
        expect(c.catch.lengthCm).toBeGreaterThanOrEqual(f.lengthCm[0]);
        expect(c.catch.lengthCm).toBeLessThanOrEqual(f.lengthCm[1]);
        expect(c.catch.weightKg).toBeGreaterThanOrEqual(f.weightKg[0]);
        expect(c.catch.weightKg).toBeLessThanOrEqual(f.weightKg[1]);
      }
  });
  it("uses deterministic injected random", () =>
    expect(drawCatch(scored(40), 30, "JP5", "rocks", () => 0.2)).toEqual(
      drawCatch(scored(40), 30, "JP5", "rocks", () => 0.2),
    ));
});
describe("game lifecycle and clock", () => {
  const pre =
    config.animationMs.casting +
    config.animationMs.waitingForBite;
  it.each([30, 60, 90] as const)(
    "uses full %s seconds and ignores input after deadline",
    (duration) => {
      let now = 0;
      const game = new FishingGame(
        {
          spotId: "pier",
          levelId: "JP1",
          mode: "normal",
          durationSeconds: duration,
        },
        {},
        () => now,
        () => 0.4,
        "session",
      );
      game.start();
      now = pre;
      game.advance();
      expect(game.phase).toBe("ready");
      expect(game.key({ key: game.engine.remaining[0] })).toBe("correct");
      now += duration * 1000 - 1;
      expect(game.key({ key: game.engine.remaining[0] })).toBe("correct");
      now++;
      expect(game.key({ key: "a" })).toBeNull();
      expect(game.phase).toBe("landing");
      const first = game.session;
      game.advance();
      expect(game.session).toBe(first);
      expect(first?.correct).toBe(2);
      now += config.animationMs.landing - 1;
      game.advance();
      expect(game.phase).toBe("landing");
      expect(game.session).toBe(first);
      now++;
      game.advance();
      expect(game.phase).toBe("result");
    },
  );
  it("excludes paused time and abort produces no catch", () => {
    let now = 0;
    const game = new FishingGame(
      { spotId: "pier", levelId: "JP1", mode: "normal", durationSeconds: 30 },
      {},
      () => now,
      () => 0.3,
      "session",
    );
    game.start();
    now = pre;
    game.advance();
    game.key({ key: game.engine.remaining[0] });
    now += 2000;
    game.pause();
    const remaining = game.clock.remaining;
    now += 100000;
    game.advance();
    expect(game.clock.remaining).toBe(remaining);
    expect(game.key({ key: "a" })).toBeNull();
    game.resume();
    now += 1000;
    expect(game.clock.remaining).toBe(remaining - 1000);
    expect(game.abort()).toBe(true);
    expect(game.session).toBeNull();
  });
  it("counts single-character JP1 questions as completed questions", () => {
    let now = 0;
    const game = new FishingGame(
      { spotId: "pier", levelId: "JP1", mode: "normal", durationSeconds: 30 },
      {},
      () => now,
      () => 0.3,
      "session",
    );
    game.start();
    now = pre;
    game.advance();
    for (let i = 0; i < 20; i++) game.key({ key: game.engine.remaining[0] });
    expect(game.score).toMatchObject({ correct: 20, combo: 20, points: 30 });
  });
  it("clock is independent of frames", () => {
    let t = 0;
    const c = new PlayClock(10000, () => t);
    c.start();
    t = 3500;
    expect(c.remaining).toBe(6500);
    c.pause();
    t = 50000;
    expect(c.remaining).toBe(6500);
    c.resume();
    t = 56500;
    expect(c.expired).toBe(true);
  });
  it("does not consume practice time before the first letter, even after leaving and returning", () => {
    let now = 0;
    const game = new FishingGame(
      { spotId: "pier", levelId: "JP1", mode: "normal", durationSeconds: 30 },
      {},
      () => now,
      () => 0.3,
      "hidden",
    );
    game.start();
    now = 3000;
    game.advance();
    expect(game.phase).toBe("ready");
    game.deactivate();
    now += 200000;
    game.advance();
    expect(game.phase).toBe("ready");
    expect(game.key({ key: game.engine.remaining[0] })).toBeNull();
    game.activate();
    now += 2100;
    game.advance();
    expect(game.phase).toBe("ready");
    expect(game.clock.remaining).toBe(30000);
    expect(game.session).toBeNull();
    expect(game.key({ key: game.engine.remaining[0] })).toBe("correct");
    expect(game.phase).toBe("playing");
    expect(game.clock.remaining).toBe(30000);
  });
  it("ignores preparation, modifiers, IME and repeats; first wrong letter starts and is scored", () => {
    let now=0;
    const game=new FishingGame({spotId:'pier',levelId:'JP1',mode:'normal',durationSeconds:30},{},()=>now,()=>.3,'first-key');
    game.start();expect(game.key({key:'a'})).toBeNull();now=pre;game.advance();
    for(const event of [{key:'Shift'},{key:'a',ctrlKey:true},{key:'a',metaKey:true},{key:'a',altKey:true},{key:'a',repeat:true},{key:'a',isComposing:true}])expect(game.key(event)).toBeNull();
    now+=120000;game.advance();expect(game.phase).toBe('ready');expect(game.clock.remaining).toBe(30000);
    const expected=game.engine.remaining;
    const wrong=expected[0]==='z'?'x':'z';expect(game.key({key:wrong})).toBe('incorrect');
    expect(game.engine.remaining).toBe(expected);expect(game.score.incorrect).toBe(1);expect(game.clock.remaining).toBe(30000);
    now+=1000;expect(game.clock.remaining).toBe(29000);
  });
});
