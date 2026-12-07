// Explicit development operation; never runs from the application.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
const credits = JSON.parse(readFileSync("src/data/assetCredits.json", "utf8"));
const fish = JSON.parse(readFileSync("src/data/fish.json", "utf8"));
const seen = new Set();
for (const artwork of credits.artworks) {
  const creature = fish.find(f => f.id === artwork.fishId);
  const source = credits.sources.find(s => s.id === artwork.sourceId);
  if (!creature || !source || seen.has(creature.id)) throw new Error("Invalid or duplicated artwork reference");
  seen.add(creature.id);
  if (!/^assets\/fish\/[a-z0-9-]+\.(jpg|jpeg|png|gif)$/.test(artwork.localPath)) throw new Error("Invalid asset path");
  const file = `public/${artwork.localPath}`;
  if (!existsSync(file) || createHash("sha256").update(readFileSync(file)).digest("hex") !== artwork.sha256) throw new Error("Missing or modified artwork");
  Object.assign(creature, { illustration: artwork.localPath, assetStatus: "verified", assetSource: artwork.recordUrl ?? source.recordUrl, assetLicense: artwork.licenseId ?? source.licenseId });
}
writeFileSync("src/data/fish.json", JSON.stringify(fish, null, 2) + "\n");
console.log(`Applied ${seen.size} reviewed artwork references; fish IDs and gameplay fields preserved.`);
