# review-close-plan-sources-dec03ar 実行Summary

- Task: review-close-plan-sources-dec03ar
- Worker: slot-2
- Attempt: be4cb673-a122-418b-828c-a1d58506f805
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T10:11:32.862Z

## 実行結果

固定版と既存比較表から6ファイルの通常経路と比較済み入出力を整理した。各ファイル全体の同等性は確定できない。特に草案・再計画の参照検査、汎用scope利用元、別計画の同時受付は未照合である。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6、git show、git grep、および指定parity資料の読取り: 固定Commitを確認し、指定範囲のソースと既存比較結果を照合した。新たな試験や外部接続は行っていない。

## Findings

- 報告（未検証）: request-plan-control.ts：旧の通常起動は request-production-composition.ts:723 で構成し、会話送信先を優先する。Rustの対応は runner_conversation_delivery.rs と request_initial_plan_graph.rs。既存比較では初期計画の依存関係15条件が両版で8受理・7拒否、保存タスクと依存辺も一致した。一方、目標先頭U+0085は旧受理・Rust 409、明示タイトル中のタブ・改行は旧拒否・Rust保存。旧の任意Supervisor経路は通常起動の会話経路と区別する。根拠：docs/migrations/rust/2026-11-30-parity/initial-plan-graph-and-title.md、supervisor-and-browser-inputs.md。
- 報告（未検証）: supervisor-proposal-contract.ts：旧の通常呼出元には task-workflow-production.ts:166、request-intake-result-ingress.ts:393、request-plan-control.ts:1821 がある。Rustでは固定Protocolの提案検査後に request_initial_plan_graph.rs:100 が初期計画の文脈とグラフを検査する。比較済みの提案にない依存IDは双方拒否し、タスク・依存辺を保存しなかった。これは全proposalKindの契約一致を示すものではない。根拠：ordinary-provider-and-wait-recovery.md、initial-plan-graph-inputs.tsv。
- 報告（未検証）: supervisor-proposal-validation.ts：旧の通常呼出元は request-intake-result-ingress.ts:391–393 と task-workflow-production-continuation.ts:323 で、後者はREPLANをstrict検査する。Rustの初期計画側は request_initial_plan_graph.rs:100、参照・承認の確認は request_initial_plan_proof.rs に分かれる。初期計画の未知の依存IDは両版拒否・保存0件。比較表は通常草案と再計画の参照検査を未完としており、全体の照合完了とは判定できない。根拠：source-decisions-result-and-wait.tsv、ordinary-provider-and-wait-recovery.md。
- 報告（未検証）: supervisor-proposal-validation-core.ts：旧 validation.ts:430,439 からグラフ検査と検証済み提案の判定に呼ばれ、通常のREPLAN経路にも接続する。Rustの初期計画グラフ対応は request_initial_plan_graph.rs:169–180。提案外の依存IDは旧・Rustとも拒否し保存0件だが、旧汎用検査が外部タスクを照会できることだけでは通常の初期計画で許容されるとはいえない。草案・再計画固有の参照検査は未照合。根拠：source-decisions-result-and-wait.tsv、ordinary-provider-and-wait-recovery.md。
- 報告（未検証）: task-plan-workflow-admission.ts：旧 request-production-composition.ts:581 から組み立てられ、計画保存後に影響・競合・キューを処理する。Rust対応は request_initial_plan_store.rs:188–259,309–346 と request_initial_plan_conflict.rs。キュー上限4件で同一箇所を読む調査1〜4件は双方受理、5〜7件は双方拒否し、拒否時は計画・タスク・キュー・影響を保存しなかった。別接続から異なる2計画を同時配送した最終状態は未判定。同じ結果の並行配送で1計画に収束した既存観測とは区別する。根拠：initial-plan-graph-and-title.md、source-decisions-plan-and-explore.tsv、request-intake-oracles.md。
- 報告（未検証）: scope-inclusion.ts：旧の通常呼出元は task-plan-repository-storage.ts:298,319、child-task-proposal.ts:495,533、implementation-worker-command-contract.ts:687、evaluator-input-contract.ts:696 など。Rustの探索後続の対応箇所は runner_workflow_explore_result.rs:136。通常Runner結果で同一パスを2回含む提案は旧204で重複を保存、Rust 409で子0件。3パス src/a, src/B, src/c は双方204だが保存順とscope_digestが異なる。旧単独保存ポートの成功は通常Runner配送の成功を意味しない。命令生成・子提案・評価入力それぞれの未比較分岐が残る。根拠：plan-reads-and-explore-followups.md、source-decisions-plan-and-explore.tsv。

## Follow-up

- 全6ファイルの通常機能を全面的に確定する場合は、既存表が未完とする草案・再計画の参照検査、scope利用元ごとの分岐、異なる2計画の同時配送を別途照合する。現時点で新たな差を前提とする追加条件は断定できない。
