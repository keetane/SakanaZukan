このZIPに含まれる素潜り用PNG素材を使って、SakanaZukan の素潜りステージを実装または更新してください。

参照ファイル:
- README_FIRST.md
- docs/DIVING_ASSET_MANIFEST.json
- public/assets/pixel2d/diving/characters/diver_idle.png
- public/assets/pixel2d/diving/characters/diver_attack.png
- public/assets/pixel2d/diving/gear/speargun_basic.png
- public/assets/pixel2d/diving/catchables/sea_urchin_black.png
- public/assets/pixel2d/diving/catchables/spiny_lobster.png
- public/assets/pixel2d/diving/catchables/abalone_shell.png
- public/assets/pixel2d/diving/catchables/octopus_common.png
- public/assets/pixel2d/diving/catchables/turban_shell_sazae.png
- public/assets/pixel2d/diving/catchables/sea_cucumber.png
- public/assets/pixel2d/diving/catchables/parrotfish_tropical.png

要件:
1. 透明PNG素材をそのまま使用し、コードで描き直さないこと。
2. 素潜りステージでは diver_idle.png と diver_attack.png を切り替えて、遊泳中と突き攻撃中を表現すること。
3. speargun_basic.png は独立表示できるようにし、必要であれば diver_attack.png と併用または差し替え可能な構造にすること。
4. 捕獲対象として sea_urchin_black, spiny_lobster, abalone_shell, octopus_common, turban_shell_sazae, sea_cucumber, parrotfish_tropical を使用可能にすること。
5. 魚図鑑や既存セーブデータの互換性を壊さない追加方式にすること。
6. 既存のタイピングルール、問題単位コンボ、スコア計算の基本構造は維持すること。
7. 正解時には対象へ接近、照準安定、または突き演出を進め、誤入力時には距離が開く・狙いがぶれる等の視覚演出に留めること。
8. 実装後はブラウザ上で動作確認し、スクリーンショットと変更ファイル一覧を報告すること。
