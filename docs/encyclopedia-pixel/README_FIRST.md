# SakanaZukan 2D Pixel Encyclopedia Assets for Codex

This package contains 200 individual pixel-art PNGs for the encyclopedia, cropped from 10 sprite sheets, plus mapping manifests and a Codex prompt.

## Contents
- `public/assets/encyclopedia2d_pixel/species/` : 200 PNG files (one per species)
- `docs/species_manifest.json` : main mapping manifest
- `docs/species_manifest.csv` : spreadsheet-friendly mapping manifest
- `docs/source_sheets/` : original 10 source sheets (5 columns x 4 rows)
- `PROMPT_replace_photos_with_pixel_art_images.md` : Codex-ready instruction
- `FISH_LIST.md` : source species list

## Naming convention
`NNN_english_species_name.png`
Example: `001_northern_pacific_sea_star.png`

## Notes
- Asset order matches the fish list order 1-200.
- Use the manifest for exact mapping.
- These are designed for local bundled use in the encyclopedia.
