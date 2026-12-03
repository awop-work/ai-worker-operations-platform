# port-proof-outbox-delivery 実行Summary

- Task: port-proof-outbox-delivery
- Worker: slot-1
- Attempt: b723ddfc-53c7-41c0-8a87-de0707be7509
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T01:16:00.277Z

## 実行結果

指定15ソースを機能群に整理し、既存台帳と安全停止の結果取込を照合した。安全停止のタスク版チェックと単独保存APIの全条件については、通常入口から保存結果までの対応を確定できていない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit} / 81a55d6^{commit}: 両コミットを確認。git show・git grepと既存台帳を読み取り専用で照合した。Gitは一時キャッシュを作成できない警告を出したが、対象の読み取りは成功した。テスト、DB、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 【対象の分類】通常配信・保存: command-outbox-contract.ts、command-outbox-delivery.ts、command-outbox-repository-contract.ts、command-outbox-repository-input.ts、command-outbox-repository-mapping.ts、command-outbox-repository.ts。再送の契約・同一性・入力: command-replay-contract.ts、command-replay-identity.ts、command-replay-input.ts。結果の適用・認可・正規化・保存契約: command-result-applicability.ts、command-result-authorization.ts、command-result-normalization.ts、command-result-repository-contract.ts、command-result-repository-support.ts。安全停止: command-result-waiting-safe-stop.ts。各ソースの既存照合箇所は docs/migrations/rust/2026-11-30-parity/source-behavior-index.tsv:320 および :321–328、:330–334、:336、source-branch-observations.tsv:201–210、:212、:338、:380–383。これらの候補位置は移植完了の判定ではない。
- 報告（未検証）: 【既知の通常経路】旧Sessionに紐づく通常命令の新Sessionからのclaim、Repositoryが1件または2件のclaim結果は standalone-capabilities.md:38 と command-claim-scope.tsv の既存比較を参照。通常のExplore・Implementation結果保存後の元命令のACK状態差は verification.md:17、:24 の実測を参照。これらを今回の新たな発見として数えていない。
- 報告（未検証）: 【通常サービスと単独API】旧26d9455の command-outbox-repository.ts:92、:116、:281、:299 は保存Repositoryに claimNext、read、listUnnotified等を組み立てる。通常配送の呼出しと、旧保存ライブラリのlistUnnotified・replayの区別は standalone-capabilities.md:32、:38 に記録済み。これだけでは単独APIの全条件がRustに対応すると判定できない。
- 報告（未検証）: 【安全停止の観測】旧26d9455の task-transport.ts:2907–2935 は結果認可後にcreateWithOutcomeを呼び、構成によって安全処理をキューに入れる。同:2937–2956 はキュー未使用時に待機Lease解放とCheckpoint保存を試みる。旧 command-result-applicability.ts:231–250 と command-result-waiting-safe-stop.ts:71–89 は、STARTの中断済み安全停止でTaskとExecutionがWAITING、かつ期待版からちょうど1進んだ場合に限りTask版不一致を許す。
- 報告（未検証）: 【安全停止の配布側の観測】81a55d6の runner_task_liveness.rs:188 は stop_results::record を呼ぶ。runner_task_stop_results.rs:31–53、:65–79 は停止証跡の形とSTARTのINTERRUPTED・started条件を検査し、:117–157 はSession、権限、最新ExecutionとLease等を照合する。同:272–297 は結果の正規化と同一IDの再送を判定し、:317–358 は結果保存、元命令のACK、構成に応じた安全処理の投入またはLease解放を行う。
- 報告（未検証）: 【未判定】上記Rust停止処理では runner_task_stop_results.rs:263 で expected_task_version にNoneを渡しているが、関連する認可・上流の検査を最後まで追跡していない。この観測だけでは旧版の「期待版と一致、または限定された+1」の境界が欠落すると断定できない。通常HTTP入口からの検査を追跡し、同一条件でTask版が期待値、+1、+2の場合の受付結果と保存状態を既存証拠と照合する必要がある。
- 報告（未検証）: 【未判定】15ソースに含まれる入力検証、結果認可、保存結果、replay同一性、および単独read/list/replayの全分岐について、新旧の実際の呼出元から結果までの比較は完了していない。特に通常サービスから到達する操作と旧試験・ライブラリ専用操作を、それぞれの利用箇所と分岐で追加確認する必要がある。

## Follow-up

- なし
