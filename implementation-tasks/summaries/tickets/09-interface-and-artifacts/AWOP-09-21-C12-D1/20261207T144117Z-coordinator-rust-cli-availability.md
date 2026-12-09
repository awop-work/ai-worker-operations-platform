# AWOP-09-21-C12-D1 実行Summary

- Worker: `coordinator`
- Attempt: Runnerの通常起動へのCLI利用可否通知の接続
- Outcome: `partial`
- Execution Repository: `runner`、`spec`
- Updated At: 2026-12-07T14:41:17Z

## 実行結果

Rust Runnerが、会話とアプリの既存確認で得たCLI利用可否を現在のセッションからControl Planeへ報告するようにした。応答前にセッションを失った場合や、先に始まった確認が新しい結果の後に完了した場合は、古い結果を採用しない。変更は登録済みRunnerの作業ツリーに反映した。

## 変更Path

- runnerの `crates/awop-runner/src/cli_adapters/availability.rs`
- runnerの `crates/awop-runner/src/runtime.rs`、`crates/awop-runner/src/runtime/cli_availability.rs`、`crates/awop-runner/src/runtime/status.rs`
- runnerの `crates/awop-runner/src/transport/message.rs`
- specの `docs/migrations/rust/compatibility-matrix.md`

## 検証

- [Workerの対象試験](./20261207T142224Z-slot-1-attempt-02.md)で、認証済みの状態だけを `AVAILABLE` にし、余分な値を除外するケースが1件成功した。
- 通知失敗からの再送と新しいセッションでの送信、固定ワイヤー契約と古いセッションの送信拒否は、追加したRustの対象2件で成功した。[コードレビュー](../../../2026-12/07/20261207T143439Z-review-g1-cli-availability-integrated-slot-1-attempt-01.md)を受けて、古い確認結果の上書きを防ぐ修正を追加し、その試験1件だけを実行して成功した。
- 応答を受け取れなかった場合は、旧版と同じく同一Runnerの利用可否1行を更新する。受理済みと確認できた同一状態の再送は抑止する。
- `ac3e22e8` に今回の差分を適用して未署名の0.2.6を組み立てた。SwiftバイナリとTypeScript解析器は旧配布用の入力とソースが一致することを確認して再利用し、Rust本体と配布物だけを更新した。既存のG2 CIと配布済み構成の検証結果は再利用した。

## Follow-up

- 署名・公証済み配布物を導入した後、Stagingの既存初期解析1件で通知の保存、受領、停止、再接続、停止結果の反映を一続きで確認する。通常TaskとFinalizerの実機受入は、それぞれ既存の前提がそろった時点で扱う。
