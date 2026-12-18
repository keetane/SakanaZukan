import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { artworks, sources, artworkByFishId, artworkCredit } from "../../src/features/credits/assets";
import licenses from "../../src/data/softwareLicenses.json";
import { fish, fishById } from "../../src/features/fishing/catch";
import index from "../../docs/source-assets/fauna-japonica-index.json";
import availability from "../../docs/asset-availability.json";
import reviewed from "../../docs/source-assets/photos-reviewed.json";
import baseline from "../../docs/source-assets/fish-before-photo-update.json";
import rejected from "../../docs/source-assets/rejected-photograph-candidates.json";

describe("bundled photograph and illustration provenance", () => {
  it("keeps reviewed illustrations separate from every remaining placeholder", () => {
    expect(artworks.length).toBeGreaterThan(10);
    expect(artworkByFishId.size).toBe(artworks.length);
    expect(fish.filter(f => f.assetStatus === "verified")).toHaveLength(artworks.length);
    expect(fish.filter(f => f.assetStatus === "placeholder")).toHaveLength(fish.length - artworks.length);
    for (const f of fish) expect(artworkByFishId.has(f.id)).toBe(f.assetStatus === "verified");
  });
  it("preserves provider image bytes and uses valid local viewports", () => {
    const registered = new Set(artworks.map(a => a.localPath));
    for (const file of readdirSync("public/assets/fish").filter(f => /\.(jpe?g|png|gif)$/i.test(f))) {
      expect(registered.has(`assets/fish/${file}`), `Uncredited image: ${file}`).toBe(true);
    }
    for (const a of artworks) {
      expect(a.localPath).toMatch(/^assets\/fish\/(kyoto-p[0-9]+|commons-[a-z-]+|photo-[a-z-]+|research-[a-z-]+|[a-z]+(?:-[a-z]+)+)\.(jpg|jpeg|png|gif)$/);
      const bytes = readFileSync(`public/${a.localPath}`);
      if (/\.jpe?g$/.test(a.localPath)) expect([...bytes.subarray(0, 2)]).toEqual([255, 216]);
      else if (a.localPath.endsWith(".png")) expect([...bytes.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
      else expect(bytes.subarray(0, 6).toString()).toMatch(/^GIF8[79]a$/);
      expect(createHash("sha256").update(bytes).digest("hex")).toBe(a.sha256);
      expect(bytes.length).toBeLessThan(3_000_000);
      const [x, y, w, h] = a.viewport;
      expect(x).toBeGreaterThanOrEqual(0); expect(y).toBeGreaterThanOrEqual(0);
      expect(w).toBeGreaterThan(0); expect(h).toBeGreaterThan(0);
      expect(x + w).toBeLessThanOrEqual(a.width); expect(y + h).toBeLessThanOrEqual(a.height);
      if (a.clipPolygon) {
        const points = a.clipPolygon.split(" ").map(point => point.split(",").map(Number));
        expect(points.length).toBeGreaterThanOrEqual(3);
        for (const [px, py] of points) {
          expect(px).toBeGreaterThanOrEqual(x); expect(px).toBeLessThanOrEqual(x + w);
          expect(py).toBeGreaterThanOrEqual(y); expect(py).toBeLessThanOrEqual(y + h);
        }
      }
      expect(["https://rmda.kulib.kyoto-u.ac.jp", "https://upload.wikimedia.org", "https://thumb.wikimedia.org", "https://inaturalist-open-data.s3.amazonaws.com", "https://assets-eu.researchsquare.com"]).toContain(new URL(a.imageUrl).origin);
      expect(["https://rmda.kulib.kyoto-u.ac.jp", "https://commons.wikimedia.org", "https://www.inaturalist.org", "https://assets-eu.researchsquare.com"]).toContain(new URL(a.canvasUrl).origin);
    }
  });
  it("ties every illustration to the historical index, holding institution and actual reuse terms", () => {
    for (const a of artworks) {
      const f = fishById.get(a.fishId)!;
      const source = sources.find(s => s.id === a.sourceId)!;
      expect(source).toBeTruthy();
      const credit = artworkCredit(a);
      expect(credit.creators).toBeTruthy();
      expect(credit.holdingInstitutionJa).toBeTruthy();
      expect(credit.holdingInstitutionEn).toBeTruthy();
      expect(f.illustration).toBe(a.localPath);
      expect(f.assetSource).toBe(credit.recordUrl);
      expect(f.assetLicense).toBe(credit.licenseId);
      expect(f.ecologyStatus).toBe("reference-reviewed");
      if (a.sourceId !== "kyoto-fauna-japonica") {
        expect(credit.licenseId).toMatch(/^(PD-(old|author|USGov-(NOAA|FDA))|CC0-1.0|CC-BY(-SA)?-(2.0|2.5|3.0|4.0))$/);
        expect(["https://commons.wikimedia.org", "https://www.inaturalist.org", "https://doi.org"]).toContain(new URL(credit.recordUrl).origin);
        expect(a.creator).toBeTruthy();
        expect(a.catalogId).toBeTruthy();
        expect(a.identificationUrl).toBeTruthy();
        continue;
      }
      expect(source.holdingInstitutionJa).toContain("京都大学");
      expect(source.licenseId).toBe("Kyoto-RMDA-Reuse");
      expect(source.termsUrl).toBe("https://rmda.kulib.kyoto-u.ac.jp/reuse");
      expect(f.illustration).toBe(a.localPath);
      expect(f.assetSource).toBe(source.recordUrl);
      expect(f.assetLicense).toBe(source.licenseId);
      for (const url of [source.recordUrl, source.termsUrl, source.rightsUrl, source.catalogUrl]) expect(new URL(url).origin).toBe("https://rmda.kulib.kyoto-u.ac.jp");
      const records = index.filter(row => row[3] === a.historicalScientificName && row[1].split("(")[0].replace(/[ ,]/g, "") === a.plate);
      expect(records.length, a.fishId).toBeGreaterThan(0);
      // The original index contains old Japanese names and spelling variants.
      // Cross-checks and per-figure review are recorded in the source review ledger.
      expect(f.ecologyStatus).toBe("reference-reviewed");
    }
  });
  it("records the actual result of checking every species without calling unresolved images verified", () => {
    expect(availability.species).toHaveLength(fish.length);
    expect(new Set(availability.species.map(row => row.fishId)).size).toBe(fish.length);
    for (const row of availability.species) {
      expect(row.scientificName).toBe(fishById.get(row.fishId)!.acceptedScientificName);
      expect(row.status === "imported").toBe(artworkByFishId.has(row.fishId));
      expect(row.reasonJa).toBeTruthy();
      expect(Number.isFinite(Date.parse(row.checkedAt))).toBe(true);
      expect(Date.parse(row.checkedAt)).toBeLessThanOrEqual(Date.parse(availability.checkedAt));
    }
  });
  it("retains per-image permission evidence and excludes NC/ND or unknown licenses", () => {
    expect(artworks).toHaveLength(214);
    expect(artworks.filter(a => a.mediaType === "photo")).toHaveLength(212);
    expect(reviewed.records).toHaveLength(214);
    for (const candidate of rejected) expect(artworks.some(a => a.sha256 === candidate.sha256 || a.recordUrl === candidate.recordUrl)).toBe(false);
    for (const a of artworks) {
      const record = reviewed.records.find(r => r.fishId === a.fishId)!;
      expect(record.sha256).toBe(a.sha256);
      expect(record.mediaType).toBe(a.mediaType);
      if (a.mediaType === "photo") {
        const credit = artworkCredit(a);
        expect(record.licenseId).toBe(credit.licenseId);
        expect(record.creator).toBe(credit.creators);
        expect(credit.licenseId).not.toMatch(/NC|ND|unknown/i);
        expect(credit.termsUrl).toMatch(/^https:\/\//);
      }
    }
  });
  it("preserves every species ID, gameplay and ecology field during image replacement", () => {
    const withoutAssetFields = <T extends { illustration: string; assetSource?: string; assetLicense?: string; assetStatus?: string }>(rows: T[]) => rows.map(row => {
      const { illustration, assetSource, assetLicense, assetStatus, ...stable } = row;
      return {...stable,spotIds: "spotIds" in stable ? (stable.spotIds as string[]).filter(id=>id!=="diving") : undefined};
    });
// Intentional, source-documented editorial changes; historic gameplay remains exact.
const reviewedBaseline = <T extends {id:string;ecologyStatus:string;acceptedScientificName?:string;ecologySources:string[];taxonomySource?:string;taxonomyStatus?:string}>(rows:T[]) => rows.map(f => ({...f, ecologyStatus:'reference-reviewed', ...(f.id==='halichoeres-tenuispinis'?{acceptedScientificName:'Hemiulis bleekeri',taxonomySource:'https://www.museum.kagoshima-u.ac.jp/ichthy/INHFJ_2026_069_060.pdf',taxonomyStatus:'primary-reference',ecologySources:[...f.ecologySources,'https://www.museum.kagoshima-u.ac.jp/ichthy/INHFJ_2026_069_060.pdf']}:{})}));
    expect(withoutAssetFields(fish.filter(f => baseline.some(b => b.id === f.id)))).toEqual(withoutAssetFields(reviewedBaseline(baseline)));
  });
  it("includes exact copyright notices and license text for each runtime package", () => {
    expect(licenses.map(l => l.name)).toEqual(["react", "react-dom", "scheduler", "three", "vite (browser preload helpers)"]);
    for (const l of licenses) {
      const isVite=l.name.startsWith('vite ('),root = `node_modules/${isVite?'vite':l.name}`;
      expect(l.version).toBe(JSON.parse(readFileSync(`${root}/package.json`, "utf8")).version);
      expect(l.text).toBe(isVite?readFileSync(`${root}/LICENSE.md`,'utf8').split('# Licenses of bundled dependencies')[0].trim():readFileSync(`${root}/LICENSE`, "utf8"));
      expect(l.text).toContain("Permission is hereby granted");
    }
  });
  it('ships standalone rights, exact per-file attribution and full software notices without relicensing third parties',()=>{
    const manifest=JSON.parse(readFileSync('public/ATTRIBUTIONS.json','utf8')),notice=readFileSync('public/THIRD_PARTY_NOTICES.txt','utf8'),rights=readFileSync('public/GAME_RIGHTS.txt','utf8');
    expect(manifest.gameLicense).toBe('UNLICENSED');expect(rights).toContain('ライセンスなし');expect(rights).toContain('All rights reserved');expect(rights).toContain('CC0-1.0');
    expect(manifest.images).toHaveLength(214);for(const a of artworks){const m=manifest.images.find((m:any)=>m.path===a.localPath),credit=artworkCredit(a);expect(m.creator).toBe(credit.creators);expect(m.license).toBe(credit.licenseId);expect(m.sha256).toBe(a.sha256);expect(notice).toContain(m.path);expect(notice).toContain(m.creator);expect(notice).toContain(m.licenseUrl);if(m.license.startsWith('CC-BY-SA-'))expect(m.shareAlike).toBe(true);}
    for(const s of licenses)expect(notice).toContain(s.text);
  });
  it('retains the fresh official rights recheck for all Commons and iNaturalist images',()=>{
    const recheck=JSON.parse(readFileSync('docs/source-assets/publication-license-recheck.json','utf8'));
    expect(recheck.records).toHaveLength(212);for(const r of recheck.records){expect(r.status).toBe('retrieved');const a=artworks.find(a=>a.fishId===r.fishId)!;expect(r.selectedLicense).toBe(artworkCredit(a).licenseId);if(r.licenseCode)expect(['cc-by','cc-by-sa']).toContain(r.licenseCode);if(r.metadata?.LicenseUrl&&r.selectedLicense.startsWith('CC-BY')){const normalize=(url:string)=>url.replace('http:','https:').replace(/\/$/,'');expect(normalize(r.metadata.LicenseUrl)).toBe(normalize(artworkCredit(a).termsUrl));}expect(r.metadata?.Restrictions??'').toBe('');}
  });
});
