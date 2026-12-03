# migration-source-verdict-033 実行Summary

- Task: migration-source-verdict-033
- Worker: slot-2
- Attempt: a184b84b-32f3-41ee-b88d-6765e91bd5e0
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:54:18.553Z

## 実行結果

固定版の一部を比較したが、10ファイルの全分岐、失敗時の副作用、通常起動への接続を照合しきれなかった。以下の判定は保留であり、機能の移植完了を意味しない。ファイルは変更していない。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree at 26d9455 and 81a55d6: 固定版のソースを部分的に確認。Gitは一時キャッシュを作成できない警告を出したが、表示した内容は取得できた。テストは実行していない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/workflow/explore-worker-command/explore-worker-command-contract.ts:611 | 配布:crates/awop-control-plane/src/runner_workflow_explore_result.rs:273 | 旧版はExplore commandの検証とpayload digestの算出を提供する。配布側には発行済みcommandに対する結果検証があるが、command生成時のscope・claim・履歴・digest検証と呼出元の照合が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/workflow/explore-worker-result/explore-worker-result-contract.ts:807 | 配布:crates/awop-control-plane/src/runner_workflow_explore_result.rs:273 | 旧版はExplore結果とcommandのtrace、調査内容、証拠、scope、書込み禁止を検証する。配布側validateはcommandと結果を受け取るが、全失敗分岐と受付時の副作用および通常起動からの呼出経路の照合が必要。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/workflow/implementation-worker-command/implementation-worker-command-contract.ts:715 | 配布:crates/awop-control-plane/src/runner_workflow_implementation.rs:292 | 旧版はImplementation commandのclaim、lease、execution、scope、contract、worktree、runnerを検証する。配布側handoffは確認したが、command発行時にこれらの境界がすべて検証されるかとその呼出元の証拠が必要。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/workflow/implementation-worker-result/implementation-worker-result-contract.ts:708 | 配布:crates/awop-control-plane/src/runner_workflow_implementation.rs:105、crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:293 | 旧版は変更ファイル、検証、未確認事項、stop・task proposalを含む結果を検証する。配布側normalizeはcontinuationから呼ばれるが、各proposalと失敗時の状態・保存副作用を照合する必要がある。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/workflow/validation-command/validation-command-contract.ts:123 | 配布:crates/awop-control-plane/src/runner_workflow_validation.rs:122 | 旧版はValidation commandの検証とpayload digest算出を提供する。配布側はissuedとresultのcommandをvalidation_inputで照合するが、発行時検証とdigestの同等性、呼出経路を確認する必要がある。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/workflow/validation-result-acceptance/validation-result-acceptance-contract.ts:1 | 配布:crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:293、crates/awop-control-plane/src/runner_task_workflow_replay.rs:254 | 旧ファイルはproject scope、command不一致、stale、duplicate、persistence等の受付エラーと入力契約を定義する。配布側には結果正規化とreplay経路があるが、各エラーの受付処理と永続化失敗時の副作用を確認する必要がある。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/workflow/validation-result/validation-result-contract.ts:392 | 配布:crates/awop-control-plane/src/runner_workflow_validation.rs:102、crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:295 | 配布側normalizeは発行commandとの一致、要求された検証結果、失敗・未実行等からのgate導出を行い、continuationから呼ばれる。旧版のprivacy、completeness、全aliasと失敗時の扱いを逐次照合する必要がある。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/workflow/verification-snapshot/verification-snapshot-content-contract.ts:295 | 配布:crates/awop-control-plane/src/runner_workflow_verified_snapshot.rs:261 | 旧版はsnapshot contentの正規化、digest算出、identity比較を行う。配布側activateはcontent identifierを保存するが、ファイル単位の正規化・digest生成と比較の実装および呼出元を確認する必要がある。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/workflow/verification-snapshot/verification-snapshot-contract.ts:311 | 配布:crates/awop-control-plane/src/runner_workflow_verified_snapshot.rs:230 | 旧版はsnapshot referenceとidentityを検証する。配布側activateはvalidation receiptとimpactを確認し、snapshot保存後にtaskをREVIEWへ遷移するが、旧identityの全項目・不正入力・transaction失敗時の同等性とactivateの起動経路を確認する必要がある。
- 報告（未検証）: 10 | 保留 | 旧:src/control-server/workflow/verification-snapshot/verification-snapshot-invalidation-contract.ts:579 | 配布:crates/awop-control-plane/src/verification_fence.rs:48、crates/awop-control-plane/src/browser_finalizer_start.rs:194 | 旧版はcode、contract、verified impactの変更を理由としてfreshnessを判定し、異なるidentityを拒否する。配布側にはfinalizerの現在snapshot確認とその呼出元があるが、各変更理由、既存INVALIDATED状態、旧データ、永続的な無効化副作用の照合が必要。

## Follow-up

- 各旧関数の全分岐と直接・間接呼出元を読み、配布版の通常起動からDB mutationまで追跡して判定を確定する。
- 失敗時のtransaction rollback、stale・duplicate、旧データと未接続経路を固定SHA上で個別に確認する。
