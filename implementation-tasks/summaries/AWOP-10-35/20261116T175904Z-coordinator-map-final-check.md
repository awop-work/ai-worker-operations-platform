# AWOP-10-35 実行Summary

- Worker: coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: spec、control-plane、runner、protocol、web
- Updated At: 2026-11-16T17:59:04Z

## 実行結果

Map適用の実DB経路を、現行Control Planeと現行Protocolから作成した隔離Snapshotで確認した。既存のMap domain E2Eを基に、Git解析結果だけを合成し、DB更新と既存の検証条件は製品実装を使用した。既存の履歴操作は実行していない。

取消結果の特殊な再送不備は、利用者の指示により今回の追加修正から除外した。修正候補は製品ソースに適用していない。

## 変更Path

- 製品ソースの変更なし。今回の検証用コードは共通基盤の内部領域に置いた。

## 検証

- `awop-08-09-c1-map-domain-e2e.test.ts` を基にした実DB検証: 1件成功、失敗・skipなし。正常適用、入力・整合性の拒否、rollback、Map Version、Node／Edge、証拠、監査とTask状態を確認。Git解析部分は合成であり、その部分のE2Eを実行したものではない。
- 上記検証用TypeScriptの型検査: 成功。専用ローカルテストDBの隔離Schemaを使用し、検証後に当該Schemaのみを削除した。
- Control Plane、Runner、Web、Protocolのソース・テストの自作クラス構文: 0件。変更済み・未追跡TypeScriptの再exportのみのファイル: 0件。4 Repositoryの `git diff --check`: 成功。
- Control PlaneのMap適用実装 `src/control-server/persistence/map-change-set-apply-repository.ts` はSHA-256 `94de449fcb67d8bb173eae809e0a3fd75f883a99d87e8d0c835b20fbedc32ceb`。Protocolはソース全体を隔離ビルドし、検証の前後で内容が変化していないことを確認した。
- 他の型検査、ビルド、ブラウザ、取消の接続検証は `20261116T153608Z-coordinator-grouped-validation.md` を参照する。同じSnapshotの成功済み検証は繰り返していない。

## Findings

- 取消時にRepository bindingの確認が失敗し、さらにその拒否結果の通知も失われると、該当取消は自動的に収束しない。既存の実装は結果を保持して停止する。この条件と同一操作の複数Journal instanceを用いた模擬競合の調査は `AWOP-07-12-R6/20261116T163800Z-coordinator-binding-replay-investigation.md` を参照する。模擬競合が通常の配布起動で発生するかは未確認である。
- 実DB検証の初回は古いProtocol buildを参照していたため、現行Protocolを隔離ビルドして再実行し、成功を確認した。
- 現行CLIから過去の対象Taskを参照できず、指定された旧評価項目も現行のCLI方式とは一致しない。今回、正式受入済みとはしていない。

## Follow-up

- 正式受入は対象Taskと指定された評価を扱えるセッションで行う。Hosted CI上の速度比較は今回実施していない。
