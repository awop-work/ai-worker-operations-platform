# review-waiting-queue-writes-dec03af 実行Summary

- Task: review-waiting-queue-writes-dec03af
- Worker: slot-2
- Attempt: 205d4ee3-7777-4dd6-9def-a73d6687b66e
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T08:42:12.529Z

## 実行結果

指定コミットの待機リース解放とキュー書込みについて、主要な通常経路と保存済み実測を照合した。2ソースの全19実行時 export それぞれについて、Rust対応と実測行を特定する受入条件は未完了。

## 変更Path

- なし

## 検証

- git show / git grep 26d9455、81a55d6、および指定 parity 記録の読取り: 読取りのみ実施。テストは実行していない。

## Findings

- 報告（未検証）: 観測: 旧 waiting-lease-release.ts:351 の releaseWaitingLeaseInTransaction は queue-repository.ts:1491 から呼ばれる。同公開操作の直接呼出しは tests/unit/awop-06-06-waiting-lease-release.test.ts:597,638 で確認した。旧 waiting-lease-release.ts:564 の releaseWaitingLeaseAfterSafeStopResultInTransaction は task-transport.ts:2942 と queue-repository.ts:702 から呼ばれる。
- 報告（未検証）: 観測: 停止結果の永続キュー処理に対応する Rust は crates/awop-control-plane/src/runner_result_safety.rs:179,280,292。保存済み比較 docs/migrations/rust/2026-11-30-parity/ordinary-provider-and-wait-recovery.md:25,27,29,33-37 と waiting-release-queue-recovery.tsv によると、HTTP停止証跡72条件は保存結果が一致した一方、キュー処理前の状態変更12条件中6条件で差があった。5条件では旧版が PENDING で再処理可能なところ、Rust は ACKNOWLEDGED としリースを保持した。Claim が WAITING の1条件でも旧版は解放し Rust は保持した。
- 報告（未検証）: 観測: 旧 queue-repository-operations.ts:652,677 の prepareEnqueue / persistEnqueue は queue-repository.ts:1446,1448 を経由し、製品の task-plan-workflow-admission.ts:222 から呼ばれる。対応する Rust の初期計画投入は request_initial_plan_store.rs:188-215。保存済み map-artifact-and-runner-parity.md:29 は旧の受付ロック待機と Rust の NOWAIT エラーの差を記録するが、同時配送の最終HTTP・保存件数は対象外と明記している。
- 報告（未検証）: 観測: 旧 queue-repository-operations.ts:743,796 の prepareRequeue / persistRequeue は queue-repository.ts:1466,1468 を経由する。今回の指定範囲内の直接呼出し検索では requeueAtTail の利用は tests/integration/awop-06-05-queue-ordering.test.ts:365 に見つかった。製品呼出しがないことや Rust に対応がないことを、この検索だけで断定しない。
- 報告（未検証）: 未解決: queue-repository-operations.ts の残る13 export について、旧製品呼出し、Rust の個別対応、保存済み結果の行を一対一で確認できていない。source-symbol-uses.tsv:3313-3329 に旧側の利用箇所一覧があるが、これだけでは Rust の対応や挙動の一致を証明できない。

## Follow-up

- 残る export を source-symbol-uses.tsv:3313-3329 から順に追い、指定コミットの Rust 実装と各保存済み実測行を個別に照合する。
