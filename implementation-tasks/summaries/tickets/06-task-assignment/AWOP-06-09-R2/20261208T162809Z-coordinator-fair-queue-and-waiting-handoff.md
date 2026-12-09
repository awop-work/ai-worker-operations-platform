# AWOP-06-09-R2 公平なキュー選択とWAITING時の受領制御

- Task: AWOP-06-09-R2
- Worker: Coordinator
- Attempt: Control Plane `f9c1ecf` 上の統合候補
- Outcome: partial
- Execution Repository: control-plane、spec
- Updated At: 2026-12-08T16:28:09Z

## 実行結果

旧 `26d9455` のキュー選択・再起動時の復旧を、Rust Control Planeの内部処理に移した。復旧、候補の引き渡しと確定を同じDBトランザクションで処理し、成功時だけProjectの選択順を進める。WAITINGの再開候補はそのProject内で優先し、新規受領の制限は対象担当者に限る。実行開始には既存の受領手続きを使う。

## 変更Path

- `crates/awop-control-plane/src/runner_queue_handoff.rs`
- `crates/awop-control-plane/src/receipt_waiting_admission.rs`
- `crates/awop-control-plane/src/runner_session.rs`
- `crates/awop-control-plane/src/runner_task_receipt.rs`
- `control-plane/.github/workflows/ci.yml` の既存Rust実DBジョブ
- `spec/docs/migrations/rust/compatibility-matrix.md`

## 検証

- 同じ一時PostgreSQLで対象3試験が成功。公平なProject選択、安全処理の優先、未完備のWAITING投影、担当者制限、再接続後セッションの選択を確認した。途中失敗時はTask、Queue、Claim、Lease、Change Reservation、Execution、Outboxに変更が残らず、再起動時は未受領のQueueだけを復旧した。
- 認証付き受領がProjectのロックを待つ間に、受領権限または競合判定が変わる2条件で拒否を確認した。現行状態で再送しても拒否され、関連行は変化しなかった。
- RustのClippy、CI定義のYAML読込、候補差分の適用・逆適用確認が成功した。差分のSHA-256は `65837479b31d8896dc70bf34dea447f7a62796421120a2d2429acbcf457649b2`。

## Findings

- 旧必須DBジョブで選択する21ファイルのうち、前回残った公平な入場とWAITING中の担当者制御の2ファイル分にRust試験の結果がそろった。新しい試験は既存のRust実DBジョブにまとめた。
- 固定旧版の通常キュー選択は内部関数で、製品のWeb・CLIの入口では利用者がTaskを明示して受領する。Rustではこの入口を維持した。Project候補はID順に輪番で選ぶ。旧版のロケール依存の初期順とは、通常発行されるUUIDの範囲を根拠に照合した。

## Follow-up

- 統合候補のGitHub Actionsは未実行。旧必須DBジョブの21ファイルを外す差分を準備した。G1の受入と、統合候補での必須Rust DB CI成功を確認してから適用する。独立したWorkflow結果継続の旧ゲートは今回の除去候補に含まれない。
