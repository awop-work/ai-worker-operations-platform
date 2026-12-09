# AWOP-09-02-C2 Git結果通知喪失後のRust Runner再送

- Task: AWOP-09-02-C2
- Worker: Coordinator
- Attempt: Runner `5375901` を基準とする統合候補
- Outcome: partial
- Execution Repository: runner、spec
- Updated At: 2026-12-08T16:58:12Z

## 実行結果

Commit・Push・Draft PRの成功結果を再送する前に、保存済みの結果と現在のGit状態を読み取りで照合するようにした。再接続時は新セッションの権限とリポジトリ紐付けを確認し、元Executionの検証結果から既存Worktreeを開く。照合中に紐付けや元の記録が変わった場合、結果は未通知のまま残る。Control Planeの受理後は、確認したJournal行と現在の行が同じ場合だけ、同じロック内で通知済みにする。結果の再送経路から元のGit操作を繰り返さない。

## 変更Path

- `crates/awop-runner/src/finalizer.rs`
- `crates/awop-runner/src/runtime/installed_finalizer.rs`
- `crates/awop-runner/src/runtime/installed_finalizer/{claimed,manual,ownership}.rs`
- `crates/awop-runner/src/state/journal.rs`
- specの `docs/migrations/rust/compatibility-matrix.md`

## 検証

- Runnerの対象Rust試験6件が成功。保存済みCommit・Push・Draft PRの一致、リモートのCommit不一致、読み取り処理からのGit書込み拒否、再接続後のWorktreeの権限、古いJournal行による通知済み化の拒否を確認した。
- Rustの書式検査、差分の適用・逆適用検査が成功。差分のSHA-256は `a99660254855f65a6f3e04942b5611c71b1dbfde0a6d31e052572bc780a5e232`。先行のネイティブ起動・配布検査の差分と一緒に適用できる。

## Findings

- 旧TypeScriptのGit通知照合CIが検証する、成功済みかつ未通知のPushに対する再送前の状態照合が、0.2.7のRust通常経路に抜けていた。
- 局所試験では合成Gitとテスト用の結果配信を使った。公証済みRunnerの更新および実Stagingでの再送は未確認。

## Follow-up

- Runnerの移植差分をまとめた版で既存の必須CIを確認する。切替先の試験結果を確認してから旧Git通知ゲートの撤去を判断する。
