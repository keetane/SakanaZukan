# Codex Prompt: Replace encyclopedia photos with bundled 2D pixel-art sprites

Use the local PNG files in `public/assets/encyclopedia2d_pixel/species/` to replace the current real-photo / free-photo encyclopedia images.

## Objective
- Replace every encyclopedia image with the matching local 2D pixel-art PNG.
- Preserve all current game rules, catch logic, rarity, save data, fish-zukan progress, and sorting behavior.
- Change only the encyclopedia image source wiring.
- Use the exact species mapping from the provided manifest.

## Files to read
- `docs/species_manifest.json`
- `docs/species_manifest.csv`
- `public/assets/encyclopedia2d_pixel/species/*.png`
- `FISH_LIST.md`

## Requirements
1. Remove remote image dependencies for the encyclopedia where possible.
2. Create or update a local lookup table that maps each encyclopedia entry / species ID / master-data order to its bundled PNG path.
3. The provided asset order is aligned to the fish list order 1-200.
4. Use the exact species file for each entry. Do not merge similar fish.
5. Keep all names, descriptions, stats, and existing encyclopedia metadata unchanged unless you need to add a local `image` or `sprite` field.
6. If the app already has detail and thumbnail views, use the same PNG for both.
7. Keep existing save-data compatibility.
8. Confirm that all 200 entries render without broken images.

## Suggested implementation
- Add a file such as `src/data/encyclopediaPixelSprites.ts`.
- Build a dictionary keyed by the stable fish ID or master-data order.
- Each value should point to the local file path from `species_manifest.json`.
- In the encyclopedia UI component, replace the current photo URL selection logic with the local bundled sprite path.
- Keep a small fallback placeholder only for debugging.

## Acceptance criteria
- All 200 encyclopedia entries show local pixel-art illustrations.
- No remote photo is needed for encyclopedia art.
- The species order remains unchanged.
- Similar species remain distinguishable.
- Existing fish-zukan progress and save data continue to work.
