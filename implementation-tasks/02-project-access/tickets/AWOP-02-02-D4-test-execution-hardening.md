# AWOP-02-02-D4: Project Access Test実行経路とDB拒否分類の追補

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（Wave品質レビュー追補。D0〜D3の当初見積もりには追加計上しない）
- P0工数：対象外
- 種別：Wave品質レビュー追補（D0〜D3の見積もり・実装Scopeには追加計上しない）
- 対応要件：`requirements/02-project-access.md` 4.1〜4.5
- 対応AC：AC-20、20.1共通安全確認
- 親チケット：AWOP-02-02
- 依存：AWOP-02-02-D0、AWOP-02-02-D1、AWOP-02-02-D2、AWOP-02-02-D3

## 目的

Wave品質レビューで確認されたTestの実行経路とDB否定検証の弱点を、既存のD0〜D3の挙動・公開契約を変えずに補正する。Testが「実行されていない」状態や、接続障害を制約違反の成功と誤認する状態を残さない。

## 対象

- 明示的なDatabase Integration opt-in時に、未設定・不正・非PostgreSQL・非loopback・専用`awop_test`以外の接続先をSkipせず、安全な固定設定ErrorでFail-closedにする
- D0／D2のDatabase制約否定Assertionを、期待するPostgreSQL／Prismaの安定した機械可読Codeに限定する
- 接続失敗、未適用Migration、SQL文法Error、Uniqueなど期待外のErrorを、期待制約拒否として成功扱いにしない
- D0〜D3のUnit／DB Integration TestをNode.js 24系でコンパイル・実行する再現可能な専用npm経路を用意する
- Test ErrorとSummaryへRaw Error、SQL、Payload、Fixture値、接続URL、Credentialを出さない

## Write Scope

- `tests/integration/awop-02-02-persistence-contract.test.ts`
- `tests/integration/awop-02-02-membership-lifecycle.test.ts`
- `tests/integration/awop-02-02-project-transaction.test.ts`
- `tests/integration/awop-02-02-project-list.test.ts`
- `tests/unit/membership-repository.test.ts`
- `tests/unit/project-repository.test.ts`
- `tests/unit/project-list-read-model.test.ts`
- `package.json`
- `tsconfig.awop-02-02.json`

`src/`、`prisma/`、既存Schema／Migration、D0〜D3の正式Ticket、`EXECUTION_ORDER.md`、Requirements、ADRは変更しない。既存の共通Test設定を変更する必要がある場合は、変更せずCoordinatorへ返す。

## 対象外

- Project／Membership／Application Session Read Modelの実装変更
- Schema、Migration、Repository業務ロジック、Audit Writer、Role／Capability、UI、API、外部Service
- D0〜D3の受け入れ条件や公開Contractの拡張

## 受け入れ条件

- [x] D3の明示Opt-in設定不備はTest Skipにならず、接続先の値を出力しない固定設定Errorで非0終了する。Opt-inなしは接続せず安全にSkipする
- [x] D0／D2のDB制約否定Assertionは期待Codeだけを受け入れ、接続・Migration・SQL・期待外のErrorを成功扱いにしない
- [x] Error分類と固定MessageのUnit検証があり、Secret、URL、SQL、Payload、Fixture値を出力・保存しない
- [x] D0〜D3の対象Unit／Integration Testを同じ専用コンパイル済みnpm経路から再実行できる
- [x] 専用loopback `awop_test`が安全に利用できる環境ではMigration／正常系／否定系／Rollback／Cleanupを確認する
- [x] 既存D0〜D3の実装、Schema／Migration、公開Contract、正式Acceptance Criteriaを変更していない

## 検証

- [x] Node.js 24系／npm 11系で専用Test経路を実行
- [x] 非Opt-in実行がDBへ接続せずSkipすることを確認
- [x] 無効Opt-in実行がSkipせず非0終了することを確認
- [x] `npm run db:generate`
- [x] `npm run typecheck`
- [x] `npm run lint`
- [x] `npm test`
- [x] 専用`awop_test`が利用可能な場合だけ`npm run db:test:reset`と明示Opt-in Testを実行し、Fixture Cleanupを確認
- [x] `npm run check:decisions`
- [x] `git diff --check`

## Coordinator Review（2026-08-27）

`w4-awop-02-02-d4-test-execution-hardening-20260827`のReport、Summary、Group BranchのCommit `e1e5fc7`、実差分を照合し、D4を受入れた。差分はD4のWrite Scope内の`package.json`、専用`tsconfig`、D0〜D3のTest、Summaryに限定され、業務Source、Schema、Migration、正式Ticket、Requirements、公開Contractは変更されていない。

Node.js 24.15.0／npm 11.12.1で専用compiled経路を再実行し、非Opt-inは36件中21件成功・15件Skip・失敗0件、DB接続なしを確認した。URL未設定の明示Opt-inは固定設定Errorで非0終了し、Skipへフォールバックしなかった。`typecheck`、`lint`、`git diff --check`も成功した。Workerの専用`awop_test` reset後の明示Opt-in 36件成功、Migration、否定系、Rollback、Fixture CleanupのEvidenceを確認した。

D4の受入は子Taskの完了を示すものであり、AWOP-02-02親Ticketの完了や`main`への統合を示さない。親完了前に、追補後のWave品質レビューと親Acceptance Gateを実施する。

## 実装メモ

この追補は、AWOP-02-02-D0〜D3の完了後にWave品質レビューから切り出したTest-onlyの品質修正である。D0〜D3の正式Ticketを再開したり、既存の業務Repositoryへ分類処理を移したりしない。D4受入後にAWOP-02-02のWave末尾品質レビューを再実施し、親Acceptance Gateを確認する。
