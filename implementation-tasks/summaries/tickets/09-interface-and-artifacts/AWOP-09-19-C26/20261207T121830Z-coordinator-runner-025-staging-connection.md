# AWOP-09-19-C26 実行Summary

- Worker: `coordinator`
- Attempt: Rust Runner 0.2.5の公証・実機更新・Staging再接続
- Outcome: `partial`
- Execution Repository: `runner`、`spec`
- Updated At: 2026-12-07T12:18:30Z

## 実行結果

Runner 0.2.5のAppとDMGをDeveloper IDで署名し、Appleの公証を受けた。このMacを通常の更新経路で0.2.5に更新し、既存のRunner IDと登録内容、旧0.2.4を保持した。0.2.5を通常起動し、Rust Control Plane `80a6048` への接続をMacとStaging VPSの両方で確認した。

## 変更Path

- Runnerのソース変更なし。使用したGit treeは、`main` の `ac3e22e8` と検証済みPR #73の `b22b78b` に共通の `02e5adb462699cb3d3736aef3e621a2cf951f771`。
- specの `docs/migrations/rust/compatibility-matrix.md` に配布と受入の記録を追加した。

## 検証

- `scripts/runner-release.sh` が固定版Nodeアーカイブのハッシュと未署名Appを検証した。ビルド時に参照したTypeScriptのロック情報と同梱入力を、既存のローカル依存と照合した。配布検査でシンボリックリンクが拒否されたため、同じ入力を通常のディレクトリに複製し、検査を再実行した。
- AppとDMGの公証が成功し、双方の公証チケットを検証した。DMGのSHA-256、Appの署名、Gatekeeper評価、同梱Appの版と同じ署名者を確認した。FinderのAppと通常CLIが指すAppは同じ署名を持つ。
- 通常CLIは稼働・接続・会話受付を報告した。VPS側でもRustの稼働とローカルHealthが正常、接続中の対象Runnerが1件、直近Heartbeatが9秒前、準備通知が1件だった。対象Projectの一般TaskとLeaseは0件で、初期解析の受領・草案も0件だった。

## Findings

- [GitHub Runner Release](https://github.com/awop-work/awop-runner/actions/runs/47813520122)の未署名ビルドは成功したが、環境から署名ID・公証プロファイル・プロビジョニングプロファイルが渡らず署名前に失敗した。0.2.4と同じローカルの署名・公証経路で配布物を作成した。GitHubの環境設定や成果物には変更を加えていない。
- Staging再接続で以前の依頼を再送せず、新規依頼も起票していない。一般Taskや初期解析の停止を試した結果は得ていない。

## Follow-up

- 署名済み0.2.5とStagingで、既存の承認済みシナリオを使ってR1のFinalizer再接続とR7の初期解析停止通知を検証する。AWOP-05-11の一般Task安全境界と5条件の受入は引き続き確認する。
