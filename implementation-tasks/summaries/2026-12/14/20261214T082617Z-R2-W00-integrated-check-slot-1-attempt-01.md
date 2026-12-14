# R2-W00-integrated-check 実行Summary

- Task: R2-W00-integrated-check
- Worker: slot-1
- Attempt: 5e05979b-bac9-4f45-8e4d-08f7d114351b
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-14T08:26:17.682Z

## 実行結果

前回の4件を再確認し、旧ポート表記、一括再解析の応答喪失、受領の結合引き継ぎは解消を確認しました。Markdownの引用符付き絶対パスは拒否されますが、通常文も拒否するケースが残っています。この1件の修正までWaveの完了判定を保留することを推奨します。

## 変更Path

- なし

## 検証

- git rev-parse --short HEAD、git diff HEAD、git ls-files --others --exclude-standard（指定範囲）: spec a8fa84cd、protocol d069a96、project-access 4c89fd2、runner 76fbced、control-plane 3383236、web a511216を基準に差分と新規ファイルを確認しました。
- 正式チケット、要件、設計、公開契約、Rust・TypeScriptの判定処理と共有適合例の静的照合: 前回の4件と周辺の利用経路を確認しました。12件の進捗と後続の結合確認を区別して照合しました。
- ビルド、テスト、実DB・実機検証: 依頼の制約に従い未実施です。過去の試験報告は再実行していません。

## Findings

- 報告（未検証）: 【修正必要・中】AWOP-17-04-C1。awop-protocol/schemas/browser/request.schema.json:17 の正規表現は、引用符の直後にスラッシュがあるだけで後続文字を問わず拒否します。例えば通常文「“保存”/“取消”を選択する」をgoalに入れると、閉じ引用符と区切りのスラッシュが禁止条件に一致します。同ファイル:24-26,68-69,113 と schemas/runner/request-intake.schema.json:26 を通じ、Web・CLIのプレビューと訂正の両方に影響します。requirements/03-request-contract.md:82-84 と implementation-tasks/17-phase-2/tickets/AWOP-17-04-C1.md:52 の通常文を扱える条件に反します。静的照合による指摘です。
- 報告（未検証）: 【確認済み・引用境界】awop-protocol/conformance/v1/markdown-candidates.json:61-68 には一重・二重引用符内の絶対パスの拒否例と、引用符内のHTTPS・相対パスの許可例があります。conformance/v1/verify-common.mts:61-81 と crates/awop-protocol/tests/conformance.rs:219-263 で両入口に適用されます。引用語同士をスラッシュで区切った通常文は未確認です。
- 報告（未検証）: 【確認済み・旧登録】awop-project-access/src/github_identity.rs:41-54 は既定ポートをASCII数字のu16として比較し、src/repositories.rs:41-45 は数値IDが不明な場合だけ旧キー判定を追加します。src/authorization.rs:435-503 には先頭ゼロ付きの旧キーを保留し、別IDなら許可する新規・既存Project双方の例があります。AWOP-17-02-C2の条件と一致します。
- 報告（未検証）: 【確認済み・一括再解析】awop-protocol/openapi/browser-map.yaml:813-825,916-924 は送信前のbatchIdと対象の保持、元の予約の照会、不明時の再送抑止を定義しています。browser-api/baseline-analysis.ts:62-78 と crates/awop-protocol/src/rules/browser/baseline_analysis.rs:73-107 はProject、batchId、対象集合を照合します。conformance/v1/baseline-analysis.json:9-15 に順序違いの許可と別ID・別対象の拒否例があります。requirements/09-interface-and-artifacts.md:324 と整合します。
- 報告（未検証）: 【確認済み・受領】implementation-tasks/EXECUTION_ORDER.md:76,111-113 はWeb・Runner双方で保存済み実行を特定し、照合前の再送と割当・実行の重複を防ぐ確認を後続に引き継いでいます。requirements/12-acceptance-scenarios.md:506、awop-protocol/openapi/browser-task.yaml:37-39,77-80 と openapi/runner-task.yaml:212-225,257-260 に対応します。
- 報告（未検証）: 【構造】追加修正による新たな外部依存、不要なフラグ、Runtimeへの逆依存、実害のある循環は確認できませんでした。awop-protocol/browser-api/baseline-analysis.ts:7 と runner-api/request-intake-contract.ts:4,18 の境界間参照は前回からの共有判定の再利用です。
- 報告（未検証）: 【後続・未検証】implementation-tasks/EXECUTION_ORDER.md:7-13,76-86 の12件完了は子チケットの進捗です。awop-web/src/app/current-user/current-user-api.ts:457 と awop-control-plane/crates/awop-control-plane/src/runner_registration.rs:122-125 の現行の空要求は、新しい schemas/runner/pairing.schema.json:21-24 と非互換です。AWOP-17-06-C3・C4の同期更新に明記されています。実DBでの重複防止、画面の復旧、正式署名済みDMGの実機検証も後続です。

## Follow-up

- AWOP-17-04-C1の共有スキーマで引用語を区切るスラッシュと絶対パスの開始を区別してください。既存の引用符付き絶対パス拒否例を維持し、通常文「“保存”/“取消”を選択する」の許可例を共有適合例に追加して、Rust・TypeScript双方のWeb・CLIでプレビューと訂正を確認してください。
