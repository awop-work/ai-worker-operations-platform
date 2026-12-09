# G2 Runner・Projectの旧DBゲートの判定

- Worker: Coordinator
- Attempt: `f9c1ecf` のレビュー2件と局所試験の確認
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T09:05:27Z

## 実行結果

2件のレビュー報告を受け入れた。登録解除、Repository所有権、Project作成の機能全体の受入は引き続き別に判定する。旧版と同じ再認証の回帰試験、Project作成直後のRepository 0件を追加し、専用PostgreSQLで各1件成功した。先に確認した待機中の受領制限と招待受諾を含む、4ファイルのローカル候補の差分SHA-256は `dd3ddec13f877dbaae1787f93979e761da144692563b4fbf8a710086e2636469`。

## 変更Path

- `.github/workflows/ci.yml`
- `crates/awop-control-plane/src/runner_task_receipt.rs` の試験
- `crates/awop-control-plane/tests/browser_auth_http.rs`
- `crates/awop-control-plane/tests/runner_session_http.rs`

## 検証

- 各差分の対象試験、統合した4ファイルのClippy、YAMLとshellの構文、固定版へのパッチ適用が成功した。成功済み試験とGitHub CIは再実行していない。

## Findings

下表のJev結果は、各レビューの現在の改訂・試行と照合した。次確認の助言は返ったものがすべて閾値未満だった。必要性と次の作業はCoordinatorが旧新ソースと試験結果から判断した。[Runnerのレビュー](20261208T085218Z-review-g2-browser-runner-revocation-f9c1ecf-slot-1-attempt-01.md) · [Projectのレビュー](20261208T085255Z-review-g2-project-ownership-and-creation-f9c1ecf-slot-2-attempt-01.md)

| 指摘 | Jev | 確認した事実と次の作業 |
| --- | --- | --- |
| Runner finding-1 登録解除 | UNRESOLVED | 旧 `runner-registration-removal.test.ts` と異なり、現在の実DBで競合・rollbackを検査する入口は自己失効。Browserの認証・解除・DBの一体検証を補う。 |
| Runner finding-2 復元後の再認証 | UNRESOLVED | 旧 `awop-07-12-r6-runner-authentication.test.ts` の同一IDと新旧Credentialの検査を、Rustの局所試験で確認した。次は統合候補の必須CI。 |
| Runner finding-3 既存IDの再認証条件 | UNRESOLVED | 入力の出典長が上限を超えたため、最初の評価は入力不備だった。根拠を分割して再評価した。旧 `runner-registration.ts:169–183,242–255,427–444` とRustの `runner_registration.rs:305–308,361–381` は同じ初期状態を要求する。旧競合試験のAVAILABLE状態での成功はCredential直接発行。移植差には計上しない。稼働履歴のあるRunnerの復元は仕様との照合が残る。 |
| Project finding-1〜3 試験一覧・CI選択・既存初期値 | NO_FIX、UNRESOLVED、NO_FIX | 最初は各項目の根拠が未入力。現在は旧試験の一覧、PR #183の両DBジョブの実行、Rust `check_project_creation` の作成初期値を照合済み。事実確認のみで個別修正は不要。 |
| Project finding-4 Repository件数 | UNRESOLVED | 旧 `project-creation-production.test.ts:131–158` のRepository 0件をRustの局所試験で確認した。次は統合候補の必須CI。 |
| Project finding-5 作成の原子性 | UNRESOLVED | 旧 `src/auth/server-bootstrap.ts:1716–1739` と `src/control-server/demo/demo-project-creation.ts:20–29` のどちらも作成時にRepositoryを渡さない。現行公開作成の原子性はMAP監査失敗のRust試験で確認済み。Repository付き内部経路の個別試験は、今後の所有権試験整理で扱う。 |
| Project finding-6 同一Identityの競合 | UNRESOLVED | `browser_repository_register.rs` に排他と監査の処理がある。別Projectで競合したときの勝者と監査の実DB結果を確認する。 |
| Project finding-7、8、11 無効化・移行・履歴 | UNRESOLVED、REQUIRED_FIX、UNRESOLVED | 旧 `repository-ownership.test.ts:909–1034,1215–1249` は拒否、同じProjectでの再登録、監査を検証する。Rustの同じデータ状態と、要件上の別Projectへの移行をまとめて確認する。 |
| Project finding-9 旧世代からの更新 | UNRESOLVED | 旧 `repository-ownership.test.ts:1036–1150` は更新拒否と保存状態、監査を検査する。現行Browser認証で失効する段階と、拒否時のDB状態を照合する。 |
| Project finding-10 移行SQL | UNRESOLVED | 旧 `repository-ownership.test.ts:570–662,1152–1210` に正規化と衝突時rollbackの実DB証拠がある。汎用Rust Migration試験ではこのデータを再現しない。移行SQLを適用する本番経路と保持すべき回帰を確認する。 |
| Project finding-12 remote branch | UNRESOLVED | `github_repository_probe.rs` の単体試験は応答変換を検証する。公開入口からRepositoryとAuditの拒否・成功を観測する局所試験を追加する。 |

## Follow-up

- 追加した回帰は1回のCIにまとめる。未照合の条件を含む旧Critical DB試験は維持する。
