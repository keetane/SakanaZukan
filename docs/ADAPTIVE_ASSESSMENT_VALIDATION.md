# 1問ごとの上下測定とレベル記憶（2026-12-05）

> この記録は誤入力時に即移動していたv2の検証結果です。現在の完答後判定は [ASSESSMENT_COMPLETION_VALIDATION.md](ASSESSMENT_COMPLETION_VALIDATION.md) を参照してください。

計画は [ADAPTIVE_ASSESSMENT_PLAN.md](ADAPTIVE_ASSESSMENT_PLAN.md)。変更は測定とレベルの初期選択。日本語はJP1〜JP7、英語はEN1〜EN3。通常の釣りの採点・時間・解放条件・魚IDは維持する。

## 実装の根拠

- `src/features/assessment/assessment.ts:51`：全体で1個の時計、初期レベル1。`:69`：初回の受理文字で開始、誤入力1回で不正解/下降、全文完了で正解/上昇。上下限で止め、毎回新しい問題。途中の正解キーだけでは上がらない。`:64`：期限以降の入力を拒否する。
- `src/features/assessment/assessment.ts:18`：回答した時点のレベルの直近5問から中央値。偶数は低い側、3問未満はnull。値はassessment.jsonに集約し、結果にスナップショットを保存。最高到達と終了時はおすすめと別に表示。
- `src/features/assessment/assessment.ts:24`：測定結果とlastLevelIdを同一保存。重複IDでは再更新しない、nullでは前回選択を消さない。`:29`：旧プロフィールは最新の使用可能な履歴から復元。
- `src/app/App.tsx:277`：通常/苦手克服の開始前に船長別lastLevelIdを保存。失敗時は開始せず元のデータを保持。完了したPlaySessionもlastLevelIdを更新。準備画面を開くと現在の船長の値を選択。測定は保存レベルにかかわらず1から始める。
- `src/storage/assessment.ts:26`：旧v1と新v2を分岐。v2は有限整数、範囲、回答順序、1段階の上下、終了時/最高到達/中央値を再計算。`src/storage/repository.ts:144`：lastLevelIdは既存10IDのみ、欠落可。破損・未知値は自動初期化しない。

## 検証

- `npm test`：147件成功（7ファイル）。日英の上下限・全文判定・部分入力での誤入力・期限ちょうど・30/60/90秒・最初の入力・停止/再開・直近中央値・最少回答数・破損レコード・旧記録維持・プロフィール分離・最新プレイ優先・重複保存・保存容量境界を含む。
- `npm run build`：型検査と本番ビルド成功。アプリJS約412.72kB、gzip約93.04kB。ソースマップなし。依存追加なし。
- `npm run test:launcher`：5件成功。ループバック配信、パス/シンボリックリンク逸脱、外部Host、書き込み要求、使用中ポートの保護を確認。
- 新しい測定のE2E単独8件成功。日英UI、レベル1→2→1、問題間で時計をリセットしないこと、JP2/EN2の安定結果、30秒の英語測定、旧v1混在、保存失敗→再保存1回、再読込・船長切替・通常練習中断後の初期選択、判定不能、入力待ち、blur、モバイル幅を確認。

## 全体・ランチャーの最終確認

`npm run test:e2e`：全44件成功（約2.7分）。既存の釣り・採点・時間・保存競合・ブラウザ再起動・図鑑100種の画像・出典/拡大モーダル・日英表示・390〜1365pxを含む。最初の単独実行ではテスト側の英語時間ボタン名と、非同期保存中に準備画面の装飾シーンも拾う待機指定を修正した。最終実行ではすべて成功。

ランチャーは別コピーでWeb部分だけを更新し、100画像のSHA-256と本番indexの一致、アドホック署名を検証。旧版を `.launcher-backups/` に退避して反映。既存のプロセスや利用者のWebView/ブラウザデータは操作しない。ネイティブコードの変更・再コンパイルは行っていない。

実際に起動済みのランチャー配信 `http://127.0.0.1:5173/` を新規Chromeコンテキストで確認。エントリーは `./assets/index-H-qOXagT.js`、本番indexと配信HTMLが一致。120秒入力を待っても残り60秒、1→2→1で下降、1秒後は59秒、直近回答からJP2を判定して保存、再読込後JP2を初期選択。次に通常練習JP3を開始/中断して再読込してもJP3を初期選択し、元の測定履歴を保持。釣果/完了履歴の追加なし。ブラウザ例外なし、通信は同じループバックoriginのみ。

証跡：[adaptive-assessment-bundle-verification.json](adaptive-assessment-bundle-verification.json)。画面：[日英測定](previews/adaptive-playing-en.png)、[結果](previews/adaptive-result-ja.png)、[モバイル結果](previews/adaptive-mobile-result.png)、[ランチャーで測定](previews/adaptive-launcher-playing.png)、[ランチャー結果](previews/adaptive-launcher-result.png)、[プレイ後の初期選択](previews/adaptive-launcher-remembered-level.png)。公開なし。

## 安全規則20項目への適用

01–04：APIキー・環境変数・秘密・Git履歴操作を追加しない。対象はGitなし。05–08：有料API・公開・画像配信・認証変更なし。09：保存対象は測定/プレイ開始時の船長のみ（AppのownerId/ownerと保存関数、プロフィール分離E2E）。10–15：DB・管理権限・パスワード・ログイン・SQL・アップロード追加なしのため非該当。16–17：既存の安全な保存エラー/競合・容量保護を使用。入力本文や生のキー列は保存・記録しない（型定義と保存境界）。18–19：外部文書やAI副作用の機能追加なし。20：外部SDK・解析・監視送信追加なし。新規Chromeの架空プロフィールで通信先とブラウザ例外を確認する。利用者の実ブラウザ/データは操作しない。

## 未確認事項

中央値の窓5問・最低3問は暫定の練習目安で、児童の実測による校正は未実施。Safari/Firefox、実機の各キーボード/IME、実スクリーンリーダーは未確認。既存の生態説明・ゲーム用サイズの最終監修は今回の範囲外。公開/配布サービスへの送信なし。
