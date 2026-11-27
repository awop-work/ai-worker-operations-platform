# Control Plane Rust の担当変更・Gate・Finalizer 互換性

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T16:02:25Z

## 実行結果

[前回の承認・Map・DB CI 検証](20261126T124657Z-coordinator-control-plane-rust-db-ci-and-drain.md) 以降の差を調査して作業ツリーに反映した。

- C4。担当保存では、既存の Web 受領の再送、受領済みの同一担当の保存、新たな自己受領を区別した。新たな自己受領が成立しない場合、元の担当、Claim、Lease、Reservation、Queue、Execution と指示を保持する。自己受領の受付許可はトランザクションの確定まで保持する。新規受領の権限拒否は `409 / PROJECT_ACCESS_DENIED`、保存済み受領の再送の権限拒否は `403` を返す。
- C6。Runner Finalizer の claim では Repository Binding と Project 権限の拒否を判別する。対応する Binding が使えない場合に旧版と同じ `PAUSED / REPOSITORY_BINDING_UNAVAILABLE` を返し、指示を保持する。現行 Snapshot の照合を維持した。
- C7。Task 詳細と Dashboard の Map Gate は、旧保存形式の承認者 ID を表示と認可の双方で同じように扱う。未割当の OPEN Gate と確定済みの担当を区別する。最新 Map Version の照合を維持した。

## 変更Path

- `crates/awop-control-plane/src/{browser_assignment,browser_assignment_change,browser_task_receipt,runner_session,runner_task_receipt,browser_dashboard_details,runner_finalizer_queue}.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- Rust CI の DB ステップを隔離 PostgreSQL で実行した。79件の SQL 適用と20件の DB テストが通過した。担当保存、再受領を拒否した場合の元の DB 状態、旧形式承認者の表示、関係のない Admin の非表示、Binding 失効時の Finalizer の応答と未 claim を確認した。
- 旧版の担当変更と Dashboard の関連テスト16件が通過した。同じ既存 fixture の合成データで旧版と Rust の自己受領を比較し、初回と同一再送、処理済みの担当保存、元の FIFO 位置を保った解除、古い再送の拒否、権限失効時の新規受領・再送の応答を確認した。

- 最終版で HTTP 回帰試験、Rust 通常試験140件、fmt、全ターゲットの Clippy が通過した。
- 旧版 Artifact テスト19件が通過した。旧自己受領の一括実行で失敗した5件も新しい隔離 DB で単独再実行し、5件が通過した。
- Linux amd64 配布物を2回生成して一致を確認した。SHA-256 は `d478a45a52790e46b905189f36c60ac93d7a5decfa407883f25bcdfc0ce08b0a`。両環境の起動定義で同じアーカイブを使い、79件の履歴、起動、受付停止、正常終了、同梱84ファイルのチェックサムを確認した。

## Findings

- 比較基準は旧 Control Plane `26d945574c212d03804845a25b5774eaf7e9a23f`。対象ごとの読み取り調査は [担当変更](20261126T130144Z-cp-local-assignee-transition-comparison-slot-1-attempt-01.md)、[Dashboard](20261126T130154Z-cp-local-dashboard-field-differential-slot-2-attempt-01.md)、[Runner 通信](20261126T130147Z-cp-local-runner-wire-differential-slot-3-attempt-01.md)。
- 旧 Finalizer の内部キュー試験は、Verification Snapshot を持たない合成入力も配送する。現行公開経路の Snapshot 条件を外す根拠はない。Dashboard も非現行 Map を承認の対象として扱わない。
- 旧版の通常 Artifact 保持は、呼び出し元が確認した参照の有効性と最終解除時刻を受け取る。既存データにない解除時刻の推定に基づく自動削除は有効にしていない。

## Follow-up

- 部分対応の操作には、今回の局所試験に含まれない分岐がある。O2 の配布経路には旧 Node 配布物前提があり、同一 Rust 配布物の昇格と G1 の実 Web・Runner の切替・切戻しは未確認。
