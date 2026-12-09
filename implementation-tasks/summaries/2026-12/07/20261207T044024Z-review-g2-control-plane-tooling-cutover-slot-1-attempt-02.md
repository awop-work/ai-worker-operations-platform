# review-g2-control-plane-tooling-cutover 実行Summary

- Task: review-g2-control-plane-tooling-cutover
- Worker: slot-1
- Attempt: c5fa6507-ac8a-4bf3-b2ff-97b85d01023e
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-07T04:40:24.457Z

## 実行結果

指定範囲のローカルソースを読み取り専用で照合した。Rustのマイグレーション適用と隔離DBテスト基盤は利用できるが、4用途の既存入口をそのまま置き換えられる同等のRust入口は確認できなかった。G1の正式な保持条件は指定された読取範囲の資料から特定できず、保持期間の断定は保留する。

## 変更Path

- なし

## 検証

- 指定範囲のソース、CI定義、テストおよび指定されたrequirementsの静的照合: 実施。GitHub接続、DB操作、デモ作成、負荷試験、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 事実・専用テストDBリセット: package.json:29-30 の入口は scripts/database/reset-test-database.ts:72-89 でループバックの awop_test を要求し、DATABASE_URL と同一のDBを拒否する。同:108-120 は Prisma migrate reset --force --skip-seed を実行する。複合Action .github/actions/run-database-gate/action.yml:65-67 がこれを呼び、.github/workflows/ci.yml:255-292 の2ゲートでリセットを有効にしている。
- 報告（未検証）: 事実・直接呼出し: tests/integration/awop-09-21-c2/request-plan-control.test.ts:222-242、awop-09-21-c14/conversation-delivery.test.ts:279-298、awop-09-21-c16/plan-route.test.ts:319-338 はコンパイル済みリセットを直接起動する。Actionの入口だけを変更しても、これらの依存は残る。
- 報告（未検証）: 提案・リセットのRust候補: crates/awop-control-plane/src/bin/awop-db.rs:11-14,65-75,93-103 の apply-local/apply-dev はマイグレーション適用であり、既存DBの破棄・再作成や上記の専用DB識別を伴うリセットではない。.github/workflows/ci.yml:83-107 は隔離PostgreSQLに空DBを作り apply-local を実行しており、テスト基盤としての代替候補になる。差し替えには各テストが必要とする初期状態、隔離、後片付け、および現行の対象DB保護を満たすことの確認が必要で、既存コマンドだけを同等品とは判定できない。
- 報告（未検証）: 事実・デモ作成: package.json:31-33 が作成と受入テストの入口。scripts/demo/create-demo-project.ts:16-31,40-55 はローカル awop_demo または awop_test、既存オーナーと現行restore generationを要求し、同:57-87 で監査付きProject作成を行う。tests/integration/awop-11-02-c1/demo-initial-analysis-flow.ts:260-273 はコンパイル済みCLIを直接呼び、tests/integration/awop-11-02-c1-demo-fixture-regression.test.ts:44-55 を .github/workflows/ci.yml:246-250,283 が利用する。指定されたRust binには同等のデモ作成CLIを確認できず、監査・生成・出力契約を含む差が残る。
- 報告（未検証）: 事実・DB計測: scripts/load/run-staging-database-measurement.ts:1-15 と scripts/load/staging-database-measurement-contract.ts:13-34 が入口と3種類の対象テストを示す。scripts/load/README.md:442-461 によればStagingホスト上でも接続先はループバックの専用 awop_test で、3つの一時スキーマを作成し削除する。個別の tests/load/database-persistence-measurement.test.ts:36-38,142,274-294 も専用DBへのopt-inとスキーマ作成・削除を伴う。指定Rust binおよびテスト内に、同じ計測・証跡契約を持つ入口は確認できなかった。
- 報告（未検証）: 事実・負荷計測: scripts/load/run-synthetic-load.ts:47,165-168 がローカルプロファイルによる合成負荷と任意のhealth計測を起動する。scripts/load/README.md:3-16 のhealth計測はループバックへの逐次GETであり、DB変更を伴わない。DBを使うQueue計測は同:168-178 の個別テストで、一時スキーマ内の書込みと認証済み経路の呼出しを伴う。指定範囲のCI workflowおよび対象複合Action内では、これらの計測入口の直接呼出しは見つからなかった。Rustの同等な計測入口も確認できず、機能・測定範囲の差が残る。
- 報告（未検証）: 事実・Rustテスト基盤: crates/awop-control-plane/tests/database_contract.rs:6-12,92-101 は隔離DBを前提とする ignored テストを持ち、.github/workflows/ci.yml:83-107,118-123 は明示的なDB作成と ignored テストの実行を行う。これはDB準備・検証の共通基盤として使えるが、TypeScriptの各テストや計測結果を自動的に代替する証拠ではない。代替には対象シナリオ、失敗時の判定、実DBでの並行性、必須テストの非skip、および後片付けの同等性の確認が必要。
- 報告（未検証）: 未解決・G1条件: requirements/10-deployment-and-quality.md:91 は切替条件を docs/migrations/rust/compatibility-matrix.md に委ねているが、この文書は指定read_scopeにもcontextにも含まれない。そのためG1まで保持すべき既存利用箇所の正式な範囲や、G1条件そのものを確定できない。上記の直接呼出しとCI依存は現時点で確認できる保持候補であり、正式条件を満たすまで削除可能とは判断しない。

## Follow-up

- G1条件と切替判定を確定するため、仕様リポジトリの docs/migrations/rust/compatibility-matrix.md と該当する正式Ticketを読取範囲に追加する。
