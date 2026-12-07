import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import ts from "typescript";
import {
  createI18n,
  translate,
  englishMessages,
  englishFishDescriptions,
  isLanguage,
} from "../../src/i18n/core";
import {
  emptySave,
  newProfile,
  migrate,
  LocalRepository,
  STORAGE_KEY,
} from "../../src/storage/repository";
import { fish } from "../../src/features/fishing/catch";
import spots from "../../src/data/fishingSpots.json";
import levels from "../../src/data/levels.json";
import { FishingGame } from "../../src/features/fishing/game";
describe("local display-language support", () => {
  it("permits only Japanese and English", () => {
    expect(isLanguage("ja")).toBe(true);
    expect(isLanguage("en")).toBe(true);
    for (const invalid of ["fr", "EN", "", null, 1, {}, "<script>"])
      expect(isLanguage(invalid)).toBe(false);
  });
  it("keeps Japanese as the source and preserves parameter boundaries", () => {
    expect(translate("ja", "こんにちは、{name}船長。", { name: "Sora" })).toBe(
      "こんにちは、Sora船長。",
    );
    expect(translate("en", "こんにちは、{name}船長。", { name: "Sora" })).toBe(
      "Hello, Captain Sora.",
    );
    expect(
      translate("en", "こんにちは、{name}船長。", { name: "<b>{v0}</b>" }),
    ).toBe("Hello, Captain <b>{v0}</b>.");
    expect(translate("en", "{v0}配列 {v1}", { v0: "US", v1: false })).toBe(
      "US layout ",
    );
  });
  it("does not treat object-prototype names as translated messages", () => {
    expect(translate("en", "__proto__")).toBe("__proto__");
    expect(translate("en", "constructor")).toBe("constructor");
  });
  it("has matching interpolation placeholders in every translation", () => {
    for (const [ja, en] of Object.entries(englishMessages)) {
      const params = (s: string) =>
        [...s.matchAll(/\{([A-Za-z][A-Za-z0-9]*)\}/g)].map((m) => m[1]).sort();
      expect(params(en), ja).toEqual(params(ja));
      expect(en, ja).not.toMatch(
        /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u,
      );
    }
  });
  it("covers every static UI message and every master label", () => {
    const files = [
      "src/app/App.tsx",
      "src/components/Modal.tsx",
      "src/features/fishing/GameView.tsx",
      "src/features/assessment/AssessmentView.tsx",
      "src/features/assessment/AssessmentResult.tsx",
      "src/features/typing/KeyboardGuide.tsx",
      "src/features/encyclopedia/Encyclopedia.tsx",
      "src/features/encyclopedia/IllustrationPreview.tsx",
      "src/features/credits/Artwork.tsx",
      "src/features/credits/ArtworkDialogs.tsx",
      "src/features/credits/AssetStatus.tsx",
      "src/features/credits/Credits.tsx",
      "src/features/statistics/Statistics.tsx",
      "src/rendering/SeaScene.tsx",
      "src/rendering/immersive/ImmersiveScene.tsx",
      "src/features/settings/RenderingSettings.tsx",
      "src/i18n/LanguagePicker.tsx",
    ];
    for (const file of files) {
      const source = ts.createSourceFile(
        file,
        readFileSync(file, "utf8"),
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      );
      const visit = (node: ts.Node) => {
        if (
          ts.isCallExpression(node) &&
          ts.isIdentifier(node.expression) &&
          node.expression.text === "t" &&
          node.arguments[0] &&
          ts.isStringLiteral(node.arguments[0])
        )
          expect(
            Object.hasOwn(englishMessages, node.arguments[0].text),
            `${file}: ${node.arguments[0].text}`,
          ).toBe(true);
        ts.forEachChild(node, visit);
      };
      visit(source);
    }
    for (const spot of spots)
      for (const value of [spot.name, spot.subtitle, spot.description])
        expect(Object.hasOwn(englishMessages, value), value).toBe(true);
    for (const level of levels)
      for (const value of [level.name, level.hint])
        expect(Object.hasOwn(englishMessages, value), value).toBe(true);
    for (const f of fish)
      expect(Object.hasOwn(englishMessages, f.measurement), f.measurement).toBe(
        true,
      );
  });
  it("provides descriptions and English names for all 200 species", () => {
    expect(Object.keys(englishFishDescriptions)).toHaveLength(200);
    for (const f of fish) {
      expect(englishFishDescriptions[f.id]?.length, f.id).toBeGreaterThan(10);
      expect(englishFishDescriptions[f.id]).not.toMatch(
        /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u,
      );
      expect(createI18n("en").fishName(f)).toBe(f.englishName);
      expect(createI18n("ja").fishDescription(f)).toBe(f.description);
    }
  });
  it("localizes labels and calendars without changing gameplay IDs", () => {
    const ja = createI18n("ja"),
      en = createI18n("en");
    expect(en.spots.map((s) => s.id)).toEqual(ja.spots.map((s) => s.id));
    expect(en.levels.map((l) => l.id)).toEqual(ja.levels.map((l) => l.id));
    expect(en.spots[0].name).toBe("Pier");
    expect(en.weekdays).toEqual([
      "Sun",
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
    ]);
    expect(ja.weekdays).toEqual(["日", "月", "火", "水", "木", "金", "土"]);
    expect(en.formatMonth(new Date(2026, 11, 3))).toBe("December 2026");
  });
  it("adds language to legacy saves without writing or discarding existing records", () => {
    const profile = newProfile("Sora", "fish");
    let elapsed = 0;
    const game = new FishingGame(
      { spotId: "pier", levelId: "JP1", durationSeconds: 30, mode: "normal" },
      {},
      () => elapsed,
      () => 0.5,
      "legacy-session",
    );
    game.start();
    elapsed = 2100;
    game.key({ key: game.engine.remaining[0] });
    elapsed += 30000;
    game.advance();
    profile.sessions.push(game.session!);
    profile.unlockedSpotIds.push("beach");
    const original: any = {
      ...emptySave(),
      activeProfileId: profile.id,
      profiles: [profile],
    };
    delete original.language;
    delete original.profiles[0].settings.language;
    const raw = JSON.stringify(original);
    const port = {
      getItem: () => raw,
      setItem: () => {
        throw new Error("must not write on load");
      },
      removeItem: () => {
        throw new Error("must not delete");
      },
    };
    const loaded = new LocalRepository(port).load();
    expect(loaded.language).toBe("ja");
    expect(loaded.profiles[0].settings.language).toBe("ja");
    expect(loaded.profiles[0].unlockedSpotIds).toEqual(["pier", "beach"]);
    expect(loaded.profiles[0].id).toBe(profile.id);
    expect(loaded.profiles[0].sessions).toEqual(profile.sessions);
  });
  it("preserves explicit languages, rejects corrupt language fields and keeps data", () => {
    const first = newProfile("Sora", "fish", "ja"),
      second = newProfile("Coral", "whale", "en");
    const saved = {
      ...emptySave(),
      language: "en",
      profiles: [first, second],
    } as const;
    expect(migrate(saved).profiles.map((p) => p.settings.language)).toEqual([
      "ja",
      "en",
    ]);
    for (const bad of ["fr", null, {}, 1]) {
      const invalid = structuredClone(saved) as any;
      invalid.profiles[1].settings.language = bad;
      const raw = JSON.stringify(invalid);
      const repo = new LocalRepository({
        getItem: () => raw,
        setItem: () => {},
        removeItem: () => {},
      });
      expect(() => repo.load()).toThrow();
      expect(repo.load.bind(repo)).toThrow();
    }
  });
});
