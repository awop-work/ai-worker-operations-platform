# review-draft-plan-error-consumers-dec02 実行Summary

- Task: review-draft-plan-error-consumers-dec02
- Worker: slot-1
- Attempt: e7e08c89-61a8-414a-9730-fda01dcbcd1e
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T13:16:17.267Z

## 実行結果

3経路の通常入口と拒否の集約先を固定版で追跡した。計画・契約草案のエラーと同条件のRust試験、および旧公開応答までの対応は一部未確認。

## 変更Path

- なし

## 検証

- task-plan-repository-errors.ts: 26d9455 / 81a55d6 の参照・実装・試験を確認: 旧 request-plan-control.ts:1903-1927 は版競合時に既存Planと依存グラフを照合し、条件付きREPLAY、競合または再送出とする。explore-result-acceptance/explore-result-acceptance.ts:1034-1051,1612-1631 は型付きエラーを IMPLEMENTATION_TASK_FAILED に包む。Rustの公開Runner配送は runner_conversation_delivery.rs:43-89,329-337 から検証・既存グラフ再利用または保存・競合判定へ進む。request_initial_plan_graph.rs:304-317 は不正グラフの単体試験であり、旧版競合REPLAYと同条件の試験は未確認。配送の一般的な公開比較は http-operation-results.tsv:74 にあるが、この競合条件の実測とは確認できない。
- contract-draft-contract.ts: 26d9455 / 81a55d6 の参照・実装・試験を確認: 旧 contract-draft/contract-draft-repository.ts:951-1004 の書込前拒否は INVALID・STALE・SCOPE に分かれ、request/supervisor/requester-runner-supervisor-result-ingress.ts:316-341 がそれぞれ結果無効・古い結果・認可拒否へ集約する。Rust公開Runner配送 runner_conversation_delivery.rs:342-345 → runner_conversation_decisions.rs:130-134 → runner_conversation_contract_draft.rs:82-124,228-256 は草案一致・保存と版更新を扱い、不一致を INVALID_SPECIFICATION、更新競合を Stale とする。同条件試験と旧公開応答への対応は未確認。同ファイル:316-329 の単体試験は影響メタデータであり拒否の同条件試験ではない。http-operation-results.tsv:74 の配送比較はあるが、この拒否条件の実測とは確認できない。
- baseline-draft-repository-errors.ts: 26d9455 / 81a55d6 の参照・実装・記録を確認: 旧 analysis/baseline-draft-lifecycle.ts:158-164,220-276 は版・状態・担当者競合をFAILEDに写し、その他を再送出する。公開 route-shared.ts:612-615 は役割拒否403、版・状態競合409へ変換する。Rust公開 browser_baseline_draft.rs:24-32,56-60 と baseline_draft_edit.rs:177-183,208-223,315-341 が対応し、tests/browser_auth_http.rs:2798-2810 に状態・版競合の公開試験がある。公開比較は http-operation-results.tsv:35-37 と baseline-draft-handover.tsv に記録され、版違い・同時確定等を含む。

## Findings

- なし

## Follow-up

- 計画の版競合REPLAYと契約草案の各書込前拒否について、旧公開応答とRustの同条件試験・公開比較を引き続き照合する。
