import data from "../../data/assetCredits.json";
import fishData from "../../data/fish.json";
export interface SourceCredit {
  id: string; title: string; titleJa: string; creators: string; publication: string;
  holdingInstitutionJa: string; holdingInstitutionEn: string;
  recordUrl: string; catalogUrl: string; termsUrl: string; rightsUrl: string;
  licenseId: string; licenseLabelJa: string; licenseLabelEn: string;
  rightsSummaryJa: string; rightsSummaryEn: string; checkedAt: string;
}
export interface Artwork {
  mediaType?: "photo" | "illustration";
  id: string; fishId: string; sourceId: string; localPath: string;
  plate: string; figure: string; canvasPage: number; canvasUrl: string; imageUrl: string;
  historicalScientificName: string; width: number; height: number; viewport: number[];
  sha256: string; checkedAt: string; clipPolygon: string;
  creator?: string; workTitle?: string; workTitleJa?: string;
  holdingInstitutionJa?: string; holdingInstitutionEn?: string;
  recordUrl?: string; licenseId?: string; licenseUrl?: string;
  licenseLabelJa?: string; licenseLabelEn?: string; catalogId?: string; identificationUrl?: string;
  creatorUrl?: string; attributionNotice?: string;
  processingNoteJa?: string; processingNoteEn?: string;
}
export const sources: SourceCredit[] = data.sources;
export const artworks: Artwork[] = data.artworks.map(artwork => {
  if (artwork.mediaType !== "photo" && artwork.mediaType !== "illustration") throw new Error("Unknown image media type");
  return { ...artwork, mediaType: artwork.mediaType };
});
export const assetCounts = {
  species: fishData.length,
  total: artworks.length,
  photos: artworks.filter(a => a.mediaType === "photo").length,
  illustrations: artworks.filter(a => a.mediaType !== "photo").length,
  placeholders: fishData.length - artworks.length,
};
export const artworkByFishId = new Map(artworks.map((a) => [a.fishId, a]));
export const sourceById = new Map(sources.map((s) => [s.id, s]));

// Each independently sourced work retains its own author, collection and rights.
export function artworkCredit(artwork: Artwork) {
  const source = sourceById.get(artwork.sourceId);
  if (!source) throw new Error("Unknown bundled artwork source");
  return {
    ...source,
    title: artwork.workTitle ?? source.title,
    titleJa: artwork.workTitleJa ?? artwork.workTitle ?? source.titleJa,
    creators: artwork.creator ?? source.creators,
    recordUrl: artwork.recordUrl ?? source.recordUrl,
    termsUrl: artwork.licenseUrl ?? source.termsUrl,
    holdingInstitutionJa: artwork.holdingInstitutionJa ?? source.holdingInstitutionJa,
    holdingInstitutionEn: artwork.holdingInstitutionEn ?? source.holdingInstitutionEn,
    licenseId: artwork.licenseId ?? source.licenseId,
    licenseLabelJa: artwork.licenseLabelJa ?? source.licenseLabelJa,
    licenseLabelEn: artwork.licenseLabelEn ?? source.licenseLabelEn,
  };
}
