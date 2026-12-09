# AWOP-09-21-C14 CLI会話と復元後の再送

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v15`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T11:28:33Z

## 実行結果

認証済みRunnerからCLI会話を開始し、同じ入力の再送で元の依頼と命令を取得した。結果の受信前は待機を返し、受信後はルーターを再構成しても同じ結果を読めた。同一結果の再送で保存は増えず、別利用者としての読み取りは拒否された。続く質問は別の命令1件として保存された。

同じ隔離DBで復元確定処理を実行して世代を1つ進めた。旧セッションから送った保存済みの会話結果は拒否され、投稿2件、命令2件、適用済み結果1件のままだった。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`
- `.github/workflows/ci.yml`

## 検証

- `cli_conversation_reads_the_saved_result_without_duplicate_writes` は専用PostgreSQLで1件成功、失敗・スキップ0件。初回は共有fixtureの実行とTaskの状態が不整合で復元確定が止まったため、復元前の試験データを実行中の状態に合わせた。
- Rustフォーマット、対象Clippy、CIのYAML・シェル構文、PR #183のマージツリー `ce546746` へのパッチ適用検査が成功。

## Findings

- 旧C14のCLI送信・結果取得・再送に対応する。続く質問の状態は受領待ちまでを確認した。復元後の拒否を確認した対象は会話結果。

## Follow-up

- 承認命令の受理から初回計画を一度だけ保存するシナリオと、通常Taskの結果について復元前後の証拠を照合する。統合候補の必須CIで新規試験の実行を確認する。
