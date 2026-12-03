# review-result-continuation-paths-dec03ak 実行Summary

- Task: review-result-continuation-paths-dec03ak
- Worker: slot-1
- Attempt: 1a6f724b-732c-4ef9-8f39-08a86739fab8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T09:20:41.161Z

## 実行結果

旧26d9455とRust 81a55d6をローカルGitで確認した。対象名の明示がないため、結果継続に関わるtask-workflow-productionの4ファイルと解釈した。通常経路の既存測定と残る照合対象を下表に示す。残りの操作について既存資料を網羅的に突き合わせるところまでは完了していない。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6; git show / git grep: 両コミットを確認し、指定範囲のソースと測定資料を読み取り専用で調査。テストは実行していない。Gitは一時キャッシュを作成できない警告を出したが、参照は成功した。

## Findings

- 報告（未検証）: | 旧ファイル | 実際の製品呼出元とRustの通常利用元 | 既存測定で裏付けられる範囲 | 残りの具体的な照合対象 |
  |---|---|---|---|
  | src/control-server/workflow/task-workflow-production.ts | 旧 task-transport.ts:2812 が結果を受け、同ファイル:2017以降で再送判定。Rustは runner_workflow_explore_continuation.rs:294–325 と runner_task_workflow_replay.rs:247–303 | workflow-result-replay-http.tsv:2–8 は初回、同一・異なるIDや内容の再送、引継ぎ後を比較。workflow-stored-result-branches.tsv:2以降は検証5状態を比較。workflow-validation-replay-display-states.tsv の25条件中8条件は旧409・Rust204 | 実装・探索・監督の各初回受付と再送の状態別分岐、結果と発行済み命令の不一致、失効時の書込み有無をそれぞれ照合する。検証の25条件を他段階の網羅と扱えない。 |
  | src/control-server/workflow/task-workflow-production-input.ts | 旧 task-workflow-production-continuation.ts:343 が開始命令生成を呼ぶほか、task-transport経由で正規化・同一性検査が利用される。Rustは receipt_workflow_start.rs と runner_task_receipt.rs:415 で開始命令を組み立てる | worker-issued-command-fields.tsv:2–4 は探索の正常例と commandVersion の省略・nullを比較し、nullで旧拒否・Rust受理。workflow-scope-change-approval.tsv:2–5 は契約内外の停止提案と再送の承認先・保存を比較 | 実装と探索の開始命令の各入力、作業ツリー・契約・範囲の導出、命令と結果の識別子不一致、検証命令変換を通常の発行・受領で個別に照合する。探索の1項目の差から他項目を判定できない。 |
  | src/control-server/workflow/task-workflow-production-continuation.ts | 旧 task-workflow-production.ts:322 が受領後に取引内で継続し、task-transport.ts:3571 と server-runtime-owner.ts:700 が回復を呼ぶ。Rustは runner_workflow_explore_continuation.rs と runner_workflow_recovery.rs が担当する | workflow-result-replay-state.tsv:2–3 では実装結果からVALIDATEを1件生成し再送で増えないが、元STARTは旧ACKNOWLEDGED・Rust SENT。workflow-validation-evaluation-replay.tsv:2–4 は検証成功・失敗の保存と再送を比較。workflow-recovery-polling.tsv:2–5 は候補照会時刻の差を測定 | 検証失敗から再計画、評価合格からスナップショット・Finalizer待機、不合格から監督、探索後の子タスク・Gate、保存済み結果の再起動後回復を個別に照合する。候補照会時刻の測定だけでは実タスクの回復結果を証明しない。 |
  | src/control-server/workflow/task-workflow-production-persistence.ts | 旧 continuation.ts:29などが命令・証跡の読書きやCHECKPOINTを利用し、server-runtime-owner.ts:702 がFinalizer回復を呼ぶ。Rustは runner_task_workflow_replay.rs:93 と runner_workflow_finalizer_recovery.rs:291 などに分散する | workflow-result-replay-state.tsv:2–4 は実装結果の証跡・命令件数と再送を比較。finalizer-persisted-result-replays.tsv:2–4 はCOMMIT成功・失敗の保存と再送を比較し、成功時の継続処理済み印に差。workflow-recovery-polling.tsv:4–5 はFinalizer照会のタイミングを比較 | 証跡の同一性・競合時の保存、CHECKPOINTの生成と再送、Finalizer待機・配送済みへの遷移、配送失敗後や再起動後の再試行を通常経路でそれぞれ照合する。COMMITの結果だけではPUSHや他のFinalizer操作を代表できない。 |
- 報告（未検証）: 上表の測定資料は ai-worker-operations-platform/docs/migrations/rust/2026-11-30-parity 配下。観測された命令状態の差は、結果件数や後続命令件数が一致したケースでも残る。
- 報告（未検証）: 未解決: 対象の「旧4ファイル」は依頼文中で列挙されていない。上記の解釈と異なる場合は対象ファイルの指定が必要。各行の残りは追加照合を提案する操作であり、未移植や不具合が確定したという意味ではない。

## Follow-up

- 対象の旧4ファイルがtask-workflow-productionの4ファイルと異なる場合は、そのパスを指定してください。
- 残りの操作について既存測定資料の全行と照合し、未測定と既測定を確定する作業が必要。
