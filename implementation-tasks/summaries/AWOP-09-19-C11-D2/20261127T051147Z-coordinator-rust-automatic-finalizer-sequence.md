# AWOP-09-19-C11-D2 自動 Finalizer の全段階と同時再送を検証

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T05:11:47Z

## 実行結果

先行する自動開始が検証とキュー保存を行っている間、同時再送側は Controller ロックの取得を短時間であきらめていた。再試行の待機時間に上限を設け、各回で新しい DB トランザクションを開き、保存済みの同じ指示を返す。Commit の現在のコンテンツ識別子が有効な Snapshot と異なる場合は、旧版と同じ `VERIFICATION_SNAPSHOT_FINALIZER_GUARD_STALE` を返す。

保存済みの成功結果があっても、現在の設定で無効な段階は `DISABLED` と返す。Draft PR の設定を後から OFF にした場合も、以前に保存した PR 向けの統合確認指示を保持する。永続化する Workflow 証跡の結果文字列は従来の形式を使う。

## 変更Path

- `crates/awop-control-plane/src/runner_finalizer_automatic.rs`
- `crates/awop-control-plane/src/runner_finalizer_automatic_test.rs`
- `crates/awop-control-plane/src/runner_workflow_finalizer_queue.rs`
- `crates/awop-control-plane/src/runner_workflow_finalizer_recovery.rs`

## 検証

- 検証結果、評価結果、Verified Impact、現行 Lease と承認を備えた合成 PostgreSQL で、自動開始から Commit、Push、Draft PR の3件を取得し、結果を配送した。
- 修正前は同時再送の一方が503になった。修正後は2要求が同じ Commit 操作 ID を返し、別 ID を指定した再送は拒否した。各結果の同一再送は重複扱いで、最後は3件が `DELIVERED`、自動開始の再送は `COMPLETED` となった。
- コンテンツ変更時は409で指示も監査も更新しなかった。完了後に Push または Draft PR の自動設定を OFF にしても、保存済み結果を保持したまま、該当段階を `DISABLED` と返した。
- 固定旧版の自動設定、検証証跡、HTTP エラーの単体試験11件が成功。現行ローカルビルドの Rust 通常試験139件と合成 PostgreSQL 試験16件が成功。

## Follow-up

Git 操作は合成結果を使用した。`--routes` の `partial` は、旧版が返す各安全拒否と、検証入力の未照合の形式を含む。[認証と入力の先後に関する検証](20261127T045738Z-coordinator-rust-automatic-finalizer-auth-precedence.md)
