# R2-W00-mac-install-check 実行Summary

- Task: R2-W00-mac-install-check
- Worker: slot-1
- Attempt: 304f4291-8f46-42f0-baa6-2d6294ac95b8
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-14T07:47:12.875Z

## 実行結果

旧指摘4点を指定範囲の9ファイルの差分と既存の利用経路で再確認しました。承認情報の独立照合、DMGの専用コピー、Finderコピー完了後の再検証は改善されています。初回導入手順に、端末での再確認と登録情報入力の順序が実装と異なる箇所が1件残ります。実機での端末継承と正式配布の可否は未判定です。

## 変更Path

- なし

## 検証

- git --no-optional-locks status --short --untracked-files=all -- <指定範囲>: 変更9ファイル、未追跡ファイルなし。
- git diff --no-ext-diff --no-textconv HEAD -- <指定範囲>: 9ファイル、1204行追加、89行削除。変更箇所と既存のSwift Host、Rust、配布ツールの呼び出し経路を静的に照合。
- 対象Ticket、要件、旧レビュー、修正Summary、回帰試験、CIの静的照合: AWOP-17-07-C1、SEC-02、AC-30、AC-36と照合。前回Summaryの試験成功記録は参照のみ。今回のレビューではビルド、テスト、署名、公証、実機操作、外部接続を実施していません。

## Findings

- 報告（未検証）: [P2] docs/dev/runner-distribution.md:55,209-211 の初回導入手順では、端末での再確認を済ませてからServer URLとPairing Codeを入力する順序に読めます。実際はnative/runner-onboarding.swift:453-493,513-524で両項目を入力して「インストールして接続」を押した後に初めてRustの導入処理が起動します。手順どおりに端末の表示を待つと先に進めません。C1の通常起動経路の案内として、アプリへの入力、接続ボタン、端末での4項目再確認、登録の順に明記してください。既にcurrentが存在する登録再試行では導入処理を省略します。
- 報告（未検証）: 確認済み。README.md:116-122 と docs/dev/runner-distribution.md:50-55,165-183 は、初回・更新とも外部検証後のOPENに統一されています。native/runner-host.swift:39-46 は引数なしで設定画面を開きます。native/runner-onboarding.swift:363-372,513-544 は導入・更新の標準入力をnullDeviceにし、登録情報だけを別プロセスのパイプに渡します。installation/install.rs:108-146 は制御端末を別途開くため、標準入力のリダイレクトだけでは再確認不能と断定できません。
- 報告（未検証）: 確認済み。crates/awop-runner/src/installation/install.rs:149-268,289-365 は、読み取り専用マウントとOSのDMGパス・デバイス・マウント先を照合し、再入力された公式情報と承認記録の一致を要求します。さらに専用コピーのSHA-256を確認して再マウントし、アプリ全体の内容を比較します。公式情報の真正性は本人が公式ページと実際の取得先を確認することが前提です。同一アカウント全体の侵害に対する保証はありません。
- 報告（未検証）: 確認済み。xtask/src/dmg.rs:228-274 と crates/awop-runner-release/src/verify.rs:112-134 は、preflight-dmgでDMGと隣接チェックサムを専用領域に確保し、同じコピーで検証、マウント、取り出し後の再照合を行います。xtask/src/dmg.rs:568-597 の回帰試験は元ファイルの置換後も専用コピーを使うことを確認します。scripts/runner-release.sh:83-99 のverify-dmgは従来の配布担当者向け経路です。
- 報告（未検証）: 確認済み。docs/dev/runner-distribution.md:109-117,168-181 は、コピー完了後に中断しても同じ導入先の既存コピーを上書きせず、署名・公証・原本との比較をやり直します。不完全なコピーや異なる内容は拒否します。一時領域が残った場合は同文書187行の復旧確認が必要です。
- 報告（未検証）: 確認済み。crates/awop-runner/src/installation/install.rs:473-509,904-928 と update.rs:114-160,543-588 はステージと配置後の検証失敗を扱い、新版を選択せず、更新時は旧版リンクと永続状態を保持します。crates/awop-runner-release/src/sign.rs:494-558,870-909 は導入時に候補Nodeを実行せず、署名者と公証判定を検査します。
- 報告（未検証）: 未確認。installation/install.rs:675-731 の試験は合成マウント情報を使い、承認入力と再マウントを代替します。xtask/src/dmg.rs:541-553 は署名検証を代替します。.github/workflows/ci.yml:96 はRustのworkspace試験を実行しますが、通常起動時の制御端末継承、実DMGのOS情報、Finder操作、Appleの実署名・公証までは証明しません。前回Summaryでも端末試験は未完了です。

## Follow-up

- 初回導入手順の入力順をSwiftの実際の起動条件に合わせ、既存currentがある場合の登録再試行と区別してください。
- 承認済みの実機検証工程で、Apple Silicon・macOS 26.xの通常起動から導入・更新時の端末再確認、Finderコピー後の再開、実DMGとの対応を確認してください。確認できるまでは正式配布の承認根拠に合成試験だけを使わないでください。
