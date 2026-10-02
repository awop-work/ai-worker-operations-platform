# AWOP-05-10-R7-C10: PR統合テストの不整合修正

- 状態：DONE
- Group Branch：coordination/awop-runner-download-20261001
- 親：AWOP-05-10-R7
- 所有Repository：awop-runner
- 優先度：P1
- 依存：AWOP-05-10-R7-C9（DONE）
- 見積もり：0.25人日

## 目的

Runner PR #45のHead 08daa8cでCI Integration testsが失敗。既存macOS installationの8件がNOT_RUN、既存VM Worker boundaryの1件がDISABLEDになっている。App初回設定と最新CLI統合後のfixture入力・既存Gate契約を調べ、同じPRで必要最小限の修正を行う。既存テストをskipしたり期待値だけを弱めたりしない。

## Read Scope

- src/installation/
- src/runtime/
- tests/integration/
- tests/fixtures/
- package.json
- .github/workflows/ci.yml

## Write Scope

- tests/integration/
- tests/fixtures/
- src/installation/
- src/runtime/cli.ts
- src/runtime/main.ts

## 受け入れ条件

- [x] macOS installationのNOT_RUNとVM Worker boundaryのDISABLEDの直接原因を特定する
- [x] 既存認可・署名・未登録service保護とTask/Coordinator契約を維持して修正する
- [x] 失敗した既存2 Integrationファイルと関連型検査が成功する
- [x] 変更ファイルと原因・検証結果をReportに記載する

## 制約

製品変更はWorkerが担当。Git操作・外部通信・署名・実HOME install・実サービス変更は不要。既存依存を使用。新規テスト・全面リファクタリング不要。まずfixtureが新しい登録前提・引数を満たしているか確認。無関係なCLI変更へ拡大せず、必要なファイルだけを編集。正式Ticket/SummaryはWorkerが編集しない。

## Evidence

GitHub Actions run 36970401625、Runner PR #45。失敗はtests/integration/awop-05-10-c1-macos-installation.test.tsとtests/integration/awop-09-22-c3-d0-worker-boundary.test.ts。Unit/型検査は成功しIntegration段階で失敗。

## Coordinator受入

変更は既存install Fixture 1ファイルのみ。署名・未登録service保護を維持し、App登録成功後の開始へ試験を合わせた。対象Integration 11 pass / 0 fail / 0 skipをCoordinatorも確認。型検査、test compile、関連Unit 13件も成功。Runner PR #45の52b3345へ反映しCIで全体回帰を確認する。
