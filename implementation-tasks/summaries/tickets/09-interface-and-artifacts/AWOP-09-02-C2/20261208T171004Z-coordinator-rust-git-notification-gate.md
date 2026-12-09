# AWOP-09-02-C2 Git結果の再送と通知済み記録

- Worker: Coordinator
- Attempt: 手動記録。Runner `5375901` を基準とする統合候補
- Outcome: `partial`
- Execution Repository: `runner`、`spec`
- Updated At: 2026-12-08T17:10:04Z

## 実行結果

未通知のCommit・Push・Draft PRの結果は、成功として記録した場合も、外部で操作が成立した可能性を残す失敗の場合も、現在のGit状態を読み取りで照合してから再送する。状態を判断できない結果は未通知のまま保持する。再接続では現在のセッションから保存済みの操作IDと結果を送る。Control Planeが受理または重複と応答した後、照合したものと同じJournal行を通知済みにする。

旧Git通知試験を外し、既存Rustジョブで対象試験の実行と成功を確認するCI差分を作成した。Rustジョブの実行は1回のままとした。

## 変更Path

- `crates/awop-runner/src/finalizer.rs`
- `crates/awop-runner/src/runtime/installed_finalizer.rs`
- `crates/awop-runner/src/runtime/installed_finalizer/{claimed,manual,ownership}.rs`
- `crates/awop-runner/src/state/journal.rs`
- 旧CIの撤去候補は `.github/workflows/ci.yml` と `tests/integration/awop-09-02-git-notification-reconcile.test.ts`
- specの `docs/migrations/rust/compatibility-matrix.md`

## 検証

- Runnerの対象Rust試験7件が成功。既存Journalと製品の送信形式を使い、状態不一致、通信失敗、拒否応答、途中の権限失効では通知済みにならないことを確認した。再接続後に保存済みの結果を送り、重複応答で同じ行だけを通知済みにできた。
- セッションと送信内容のアサーションを補ったあと、上記の再送試験と既存のCLI受領・再開試験の2件が成功。Rustの書式と差分の逆適用、CIのYAMLとシェルの構文も確認した。
- 再送修正のtreeは `cde299efc1fca20ca31e37d7ee54c461ef68e255`。ネイティブ起動・配布検査と旧Git通知CIの撤去まで含むtreeは `cd7f451b4d693ac3e5b2b45e7d5cf4174cf2eb5e`。

## Findings

- 旧版は結果が失敗でも状態を照合した。再送修正の最初の候補では失敗扱いの結果に照合が欠けていたため、確定可能なGit状態を成功・失敗の両方で確認するようにした。
- 局所試験ではGitの観測とHTTP応答を試験用に置き換えた。CI、署名済み配布物、Stagingでの再送は未確認。

## Follow-up

- 他のRunner変更を含む統合候補で必須CIを確認する。旧Git通知試験の撤去と配布は、その結果を見て進める。
