# macOSランチャーと浮きのアイコン

2026-12-06の変更で、利用者提供の浮きの画像をアプリ/フォルダー/ヘッダー/ファビコンへ反映し、従来の案内ウィンドウを撤去しました。

## 使い方

1. `Typing Fishing.app`をダブルクリックすると、案内画面を挟まず、通常のブラウザに`http://127.0.0.1:5173/`を開きます。
2. Dockのランチャーをクリックするか、メニューの「ブラウザで開く」で再表示できます。
3. 終了はDockの「終了」、またはランチャーのメニュー「Typing Fishing を終了」（⌘Q）。自分が起動したローカルサーバーだけ停止します。

既に動いている旧ランチャーには変更が適用されないため、一度終了してから開き直してください。既存のウィンドウやサーバーをビルド側から勝手に停止しません。ブラウザのウィンドウを閉じるだけでは、ランチャーのサーバーは終了しません。

保存は従来と同じブラウザ・プロフィール・オリジンのlocalStorageです。ブラウザ/OSの設定、Dock登録、ログイン項目、Gatekeeper等の保護設定は変更しません。5173番が使用中のときは通知し、既存プロセスを停止せず終了します。起動失敗時の通知は残しています。

## アイコンと権利

- 原画像：`docs/source-assets/fishing-icon-supplied.png`（利用者が添付した2枚目）。
- ヘッダー等：`public/assets/icons/fishing.png`（512px）。
- ファビコン：`fishing-favicon.png`（64px）、タッチ用：`fishing-touch.png`（180px）。
- アプリとフォルダー：`Fishing.icns`（16〜1024pxの10サイズ）。

絵の内容や透明度は変えず、サイズとファイル形式のみ変換します。原ファイルと変換後のSHA-256を台帳へ記録します。利用者提供の画像にこのプロジェクトから再利用許諾は付与せず、UNLICENSEDとして旧CC0素材と分離します。原作者の権利を独立に確認したものではありません。旧クジラのSVG/PNG/ICNS等は既存CC0のまま保持します。

## 再作成と検証

```sh
npm run launcher:build
TYPING_FISHING_NATIVE_TEST_APP="$PWD/Typing Fishing.app" npm run test:launcher
```

macOS 13以降、Node.js 22.12以上、Xcode Command Line Tools、インストール済みの既存依存が必要です。新しい依存は追加しません。`scripts/prepare-app-icon.swift`が提供画像を変換し、`macos/Launcher.swift`をAppKitとしてコンパイルします。ステージ内でWeb成果物・Info.plist・ad-hoc署名・全ハッシュを検証してから、旧.appを`.launcher-backups`へ保持して差し替え、プロジェクトのフォルダーアイコンを適用します。別の識別子の同名アプリは上書きしません。

Node本体は同梱せず、このMacで確認した実行ファイルを使います。移動・更新したら再作成してください。Developer ID署名/公証/他のMac向け配布は今回行いません。

`--smoke-test --language=ja/en`はブラウザを開かず、ウィンドウ数を出力して終了する診断です。診断だけは127.0.0.1の一時ポートを使い、通常の5173利用者に触れません。通常起動のポートは5173のままです。診断が終了すると自身の子サーバーも停止します。

配信はGET/HEADだけ、正しいHost、ループバック限定、隠しファイル/越境/symlink/過大パスを拒否します。保存API/アップロード/認証/DB/外部送信は追加しません。子プロセスへNODE_OPTIONS等の余計な環境変数を継承せず、終了時は自身の子だけを停止します。

最新結果は[COLLECTION_LAUNCHER_ICON_VALIDATION.md](COLLECTION_LAUNCHER_ICON_VALIDATION.md)。以下は旧案内ウィンドウがあった版の履歴です。

## 旧版の検証結果（2026-12-03 日本時間）

- TypeScriptとViteの本番ビルド：成功。
- 既存ゲームの単体テスト：94/94成功。
- `npm run test:launcher`：5/5成功。正常配信、HEAD、POST/PUT/PATCH/DELETE拒否、ディレクトリ越境・隠しファイル・symlink・不正パス拒否、Host拒否、長いURL拒否、ポート競合を確認。
- Info.plist検証と `codesign --verify --deep --strict`：成功。
- ランチャー内のICNSと元ICNSのSHA-256：一致。
- フォルダーのFinderInfo custom-iconフラグ（0x0400）：設定を確認。
- `--smoke-test`：実際のネイティブ実行ファイルがサーバー起動を受信し、ブラウザを開かずに自動終了。成功終了コード0。
- LaunchServicesの通常起動：成功。子プロセスがランチャーから起動し、127.0.0.1:5173だけでlistenすることを確認。HTMLと同じクジラfaviconのHTTP 200を確認。
- GUI操作ツールが応答しなかったため、ランチャーのウインドウ・既定ブラウザの前面表示はGUIによる目視確認ができていません。アイコンPNG自体は目視確認済み。

Appleの参照資料： [NSWorkspace](https://developer.apple.com/documentation/AppKit/NSWorkspace)、[Info.plistのアイコン指定](https://developer.apple.com/library/archive/documentation/General/Reference/InfoPlistKeyReference/Articles/CoreFoundationKeys.html)、[アプリ終了のデリゲート](https://developer.apple.com/documentation/appkit/nsapplicationdelegate/applicationshouldterminateafterlastwindowclosed(_:))。
