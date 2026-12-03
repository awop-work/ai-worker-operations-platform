# AWOP-08-01-C3: C0 Migration Test実行経路とDB拒否分類の追補

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（Wave品質レビュー追補。C0〜C2の当初見積もりには追加計上しない）
- P0工数：対象外
- 種別：Test-onlyのWave品質レビュー追補
- 対応要件：`requirements/08-maps.md` 13.1、13.3、13.4、13.6、13.10、13.11
- 対応AC：AC-09、AC-12、AC-15
- 親チケット：AWOP-08-01
- 依存：AWOP-08-01-C0、AWOP-08-01-C1、AWOP-08-01-C2、C2 Test hardening Follow-up

## 起票理由

追補後のWave品質レビューで、C0 Migration Integration TestがCandidateに存在するものの、`build:spikes`、標準の`npm test`、C2専用Scriptのいずれからもコンパイル・実行されないことを確認した。また、C0の否定系Helperが任意の例外を制約拒否として受け入れるため、接続障害、未適用Migration、SQL文法Error、期待外のDB Errorを成功扱いにする余地が残っている。

## 目的

C0 Migration Integration Testを再現可能なcompiled execution pathへ登録し、専用DBでの否定検証が安全な機械可読Error分類に限定される状態を作る。C0〜C2のSchema、Domain実装、公開Contractは変更しない。

## 対象

- [x] C0 Migration Integration Testを`tsconfig.spikes.json`と専用のnpm Scriptへ登録する
- [x] 明示的なDatabase Integration opt-in時の設定不備を固定ErrorでFail-closedにし、URLやCredentialを出力しない
- [x] C0のDB拒否Helperを、期待するPostgreSQL／Prismaの制約Codeだけを受け入れる実装へ変更する
- [x] 接続失敗、未適用Migration、SQL文法Error、期待外のErrorを制約拒否の成功にしない
- [x] 専用`awop_test`でMigration適用、C0 Test、Fixture Cleanupを再現できる実行証跡を残す

## Write Scope

- `package.json`
- `tsconfig.spikes.json`
- `tests/integration/awop-08-01-map-migration.test.ts`
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-01/`

Schema、Migration、Domain validator、C2 Integrity Test、業務Code、共通Test Runner、Requirements、ADR、親Ticket、`EXECUTION_ORDER.md`は変更しない。既存C2分類を共通抽象化へ移す必要がある場合は、Scopeを広げずCoordinatorへ返す。

## 対象外

- Map Schema、Migration、Domain制約、Analyzer、UI、API、Product Runtimeの変更
- C2の個別Constraint Identity照合の追加
- C0〜C2のAcceptance Criteriaや当初見積もりの変更

## 受け入れ条件

- [x] C0 Migration Integration TestをNode.js 24系でコンパイル済みArtifactから専用npm Scriptで実行できる
- [x] Opt-inなしはDBへ接続せず安全にSkipし、不正なOpt-inはSkipせず固定設定Errorで非0終了する
- [x] C0の否定系は期待する安全なPostgreSQL／Prisma Codeだけを受け入れ、接続・Migration・SQL・期待外のErrorを成功扱いにしない
- [x] Test Error、Summary、実行出力にSecret、URL、SQL、Payload、Fixture値、Raw Errorを含めない
- [x] 専用`awop_test`が利用可能な場合、Migration reset、C0 Test、Fixture Cleanupを確認する
- [x] C0〜C2のSchema、Migration、Domain実装、公開Contractを変更していない

## 検証

- [x] Node.js 24系／npm 11系で専用compiled Test経路を実行
- [x] 非Opt-in実行がDBへ接続せずSkipすることを確認
- [x] 無効Opt-in実行がSkipせず非0終了することを確認
- [x] `npm run db:generate`
- [x] `npm run typecheck`
- [x] `npm run lint`
- [x] `npm test`
- [x] 専用`awop_test`が利用可能な場合だけreset、明示Opt-in Test、Fixture Cleanupを実行
- [x] `npm run check:decisions`
- [x] `git diff --check`

## Coordinator注記

このTaskは`w4-awop-08-01-wave-quality-review-post-hardening-20260827`のReportで確認された未解決事項だけを扱う。AWOP-02-02-D4が`package.json`を予約している間は、Workerの`write_scope`を重複させないためDispatchしない。C3受入後に、専用DBによるC0〜C2の最終Wave Gateと親Acceptanceを実施する。

## Coordinator Review（2026-08-27）

`w4-awop-08-01-c3-test-execution-hardening-20260827`のReport、Summary、Group BranchのCommit `4aef3ab`、実差分を照合し、C3を受入れた。差分は`package.json`、`tsconfig.spikes.json`、C0 Migration Integration Test、Summaryに限定され、Schema、Migration、Domain実装、C2 Integrity Test、業務Source、公開Contractは変更されていない。

Node.js 24.15.0／npm 11.12.1でC0専用compiled経路を再実行し、非Opt-inは6件中2件成功・4件Skip・失敗0件、C2専用経路は3件中2件成功・1件Skip・失敗0件だった。URL未設定の明示Opt-inは固定設定Errorで非0終了し、Skipへフォールバックしなかった。Workerの専用`awop_test` reset後のC0明示Opt-in 6件成功、Fixture Cleanup、`typecheck`、`lint`、`npm test`（173件中156成功・17 Skip・失敗0）、`check:decisions`、`git diff --check`のEvidenceを確認した。

C3の受入は子Taskの完了を示すものであり、AWOP-08-01親Ticketの完了や`main`への統合を示さない。親完了前にC0〜C3の最終Wave Gateと親Acceptanceを実施する。
