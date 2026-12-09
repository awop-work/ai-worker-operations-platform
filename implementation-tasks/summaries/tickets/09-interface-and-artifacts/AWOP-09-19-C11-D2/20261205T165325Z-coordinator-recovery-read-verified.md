# AWOP-09-19-C11-D2 復旧READの受け入れ

- Worker: Coordinator
- Attempt: rev7の実装を専用PostgreSQLで照合
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-05T16:53:25Z

## 実行結果

現在のRunner認証と既存の検証条件を満たす場合だけ、期限切れの旧Finalizer割当を読み取れた。旧セッションの書き込み権限は付与せず、元の割当を保持した。

## 変更Path

- なし。

## 検証

- 受け入れ済みProtocolを参照してビルドした `finalizer_recovery_read_observes_only_the_expired_old_assignment` を、80件のMigrationを適用した専用PostgreSQLで `--ignored` 付きで実行した。1件成功。
- 対象違い、未解放Lease、未期限切れ割当、権限失効、Snapshot無効化、基準コミット不一致、依頼取下げ、復元世代違いおよび旧セッションを拒否した。正しいREADでは旧割当と照合用の値を返し、CONFIRM保留を含めて元の行は同一だった。試験で作成したデータベースとロールを削除した。

## Findings

- `verification_fence.rs@f4a0d99d` は既存の最新の承認とSnapshotの照合を共用する。通常Finalizerは従来どおり開始中または実行中のExecutionだけを対象にする。
- [初回の実DB検証](./20261205T163451Z-coordinator-recovery-read-postgresql.md) で見つけた、旧セッションを併存させるFixtureの制約違反を修正した。

## Follow-up

- CONFIRMの証拠保存、Runnerの通常再接続からの呼び出し、後続段階への引き継ぎを別に受け入れる。
