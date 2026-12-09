# AWOP-09-22-C5-D1 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／判断回答の再送契約
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T22:06:09Z

## 実行結果

旧版が内部で返した同一Execution IDの重複結果は、公開HTTPでは応答検証に失敗して503になる。現行Rustは同じ条件を `EXECUTION_STALE` として扱う。明示再開を新Executionとして作成する既存要件と、旧・現行のProtocolは一致している。内部結果を公開成功として数えていた移植調査の記述を訂正する。

## 変更Path

- なし。

## 検証

- 固定の旧Control Plane `26d9455` のルートと応答アダプタ、Protocol `11c5bc6` のパーサーをNode 24で実行。認証と永続化のポートに合成入力を渡し、同一IDはHTTP 503、別IDはHTTP 200の `DUPLICATE` になることを確認した。
- 現行Rustの `answers_use_the_closed_result_envelope` は1件成功。下記の現在実行の選び方はソースで照合した。今回、現行Rustの同一IDと別IDのDB再現は実行していない。

## Findings

- 旧 `src/control-server/runner-transport/task-decision-answer.ts` が応答を検証し、`src/app/api/runner/v1/tasks/decision/route-implementation.ts` がその例外を503へ変換する。
- 現行の `crates/awop-control-plane/src/runner_task_decision.rs` は、受理済み回答と同じExecutionなら `EXECUTION_STALE`、別の現行Executionなら `DUPLICATE` と現行IDを返す。固定Protocol `37b6880` も同一IDを拒否する。
- [先のレビュー](./20261203T165209Z-slot-1-attempt-01.md)には旧ルート実装が読取範囲に含まれていなかった。今回追加で旧ルートを確認した。

## Follow-up

- 同じ仕様競合Gateの再評価で担当者・理由・版を更新する処理は別件として扱う。
