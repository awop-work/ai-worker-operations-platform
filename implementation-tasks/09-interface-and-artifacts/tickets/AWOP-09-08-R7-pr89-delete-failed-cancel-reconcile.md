# AWOP-09-08-R7: PR #89 DELETE_FAILED cancel再照合

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（PR #89再レビュー追補）
- 種別：受け入れレビュー追補
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.1、16.3、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10
- 親チケット：AWOP-09-08
- 対象Ticket：AWOP-09-08-R5
- 依存：AWOP-09-08-R6、B-04 Revision 1
- 対象PR：#89

## 目的

`DELETE_FAILED`から削除予定を解除する前にVolume本体を再照合し、本体が存在する場合だけ`ATTACHED`へ戻す。本体削除済みまたは確認不能な状態をfail-closedに保ち、`DELETED`への再照合へ収束させる。

## Write Scope

- `src/control-server/persistence/artifact-repository.ts`
- `tests/unit/awop-09-08-artifact-storage-contract.test.ts`
- `tests/integration/awop-09-08-artifact-storage.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-08-R7/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Prisma Schema／Migration、Artifact共有Ingress、Secret Scanner、Audit Store schema、Quota／暗号化方式、Package、共有tsconfig、既存Ticket status、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。追加Pathが必要な場合は実装を広げず、必要Pathと理由を`partial` ReportでCoordinatorへ返す。

## Start Gate（2026-09-07）

- Group：AWOP-09-08
- Integration target：`main`
- Group Branch／PR Head Branch：`awop-09-08-artifact-storage`
- Base Snapshot：R6受入後のGroup Head
- 依存Gate：R6のdurable cleanup差分、AC、Migration／DB fault EvidenceをCoordinatorが受入するまで開始しない。
- 要件Gate：16.3とB-04は削除失敗時に本体を保持し、参照復活時は本体が存在する削除予定だけを解除することを要求する。
- 競合確認：R6とWrite Scopeが重なるため逐次実行する。
- 外部操作：WorkerはGitHub操作を行わない。Coordinatorが最終Snapshot確認後に同じPR Head Branchへpushする。

## 対象

- [x] `DELETE_FAILED`の`cancelDeletion()`前に対象Volume bodyの実在を確認する
- [x] bodyが存在する場合だけ`ATTACHED`へ戻し、保持起点と削除予定Metadataをresetする
- [x] bodyが存在しない場合は`ATTACHED`へ戻さず、削除済みfinalization待ちとして再照合可能に保つ
- [x] Volume確認不能時はfail-closedにしてdurable stateを変更しない

## 受け入れ条件

- [x] `delete removes body but reports failure -> DELETE_FAILED -> reference restored before retry -> cancel`で`ATTACHED`にならない
- [x] 同経路を再実行するとVolume不在を再照合して`DELETED`へ収束する
- [x] bodyが残る通常の`DELETE_FAILED`では参照復活によるcancelと保持起点resetが成功する
- [x] Volume read失敗ではcancelを拒否し、Metadataは`DELETE_FAILED`のまま変化しない
- [x] caller suppliedのstate／時刻／理由を信頼しない既存境界を維持する
- [x] 対象Unit／専用PostgreSQL Integration、Spikes typecheck、対象Lint、`git diff --check`が成功する

## 検証

- [x] `tests/unit/awop-09-08-artifact-storage-contract.test.ts`
- [x] `tests/integration/awop-09-08-artifact-storage.test.ts`
- [x] bodyありcancel、bodyなしcancel拒否／再照合、Volume read失敗の否定Test
- [x] `npm run typecheck:spikes`
- [x] 変更PathのESLintと`git diff --check`

## 実装メモ

`DELETE_FAILED`というDB stateだけでは、deleteが本体削除前に失敗したか、削除後のacknowledgementで失敗したかを断定しない。cancel直前のVolume実在確認と、更新Transaction内のdurable state再確認を組み合わせ、body不在のMetadataを`ATTACHED`へ戻さない。

2026-09-07、Worker attempt 1のReport／Summaryと実差分を確認した。`cancelDeletion()`は候補stateをロック確認した後にVolumeを再照合し、更新Transaction内でstateを再確認する。body不在時は`ATTACHED`へ戻さず後続retryで`DELETED`へ収束し、Volume read失敗時はversion、時刻、retry情報を含むMetadataを変更しない。Unit 16件、専用PostgreSQL Integration 10件、対象Typecheck／Lint、`git diff --check`を確認し、差分とACを満たすためCoordinatorが受入した。
