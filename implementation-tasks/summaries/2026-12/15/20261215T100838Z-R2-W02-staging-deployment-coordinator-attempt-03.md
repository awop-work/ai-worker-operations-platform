# Stagingのサービス設定移行とサーバー・Webの配布

- Worker: coordinator
- Attempt: 手動記録 03
- Outcome: completed
- Execution Repository: ops
- Updated At: 2026-12-15T10:08:38Z

## 実行結果

[前回の停止箇所](./20261215T084858Z-R2-W02-staging-deployment-coordinator-attempt-02.md)を修正し、既存の鍵を維持してサーバー、Webの順で配布した。両サービスの稼働版、ヘルスチェック、検証記録が一致した。旧版整理は保留。本番に変更はない。

## 変更Path

[awop-ops PR #7](https://github.com/awop-work/awop-ops/pull/7) で `deployment/staging` の両サービス定義、導入と設定移行、検査、手順、および `tools/awop-ops/tests` の試験を変更した。対象は計10ファイル。既存の保護を新しい定義に統合し、確認済みの旧定義と追加設定のみを導入処理で一時退避した。

## 検証

[初回試験](./20261215T091342Z-R2-W03-staging-service-units-slot-1-attempt-01.md) の後、実機のWebで移行前の制限が5件、移行後は3件となることを確認した。旧設定を拒否する問題を再現し、[移行前・移行後・復旧時の照合を修正](./20261215T092037Z-R2-W03-staging-service-units-slot-1-attempt-02.md)した。配布定義検査と隔離試験51件、差分検査、[GitHub Actionsの検査](https://github.com/awop-work/awop-ops/actions/runs/49507242466)が成功した。

PRの `4eee99b7f42d` とマージ後の `f6432c17af2c` のファイルは一致した。`awop-ops` の作業開始時、PR作成直後、マージ直後、元のブランチへ取り込んだ後の `git status --short --untracked-files=all` はすべて差分なし。`phase-2/r2-w03`、`main`、`origin/main` は同じ版を指す。

| 対象 | 稼働版 | 結果 |
| --- | --- | --- |
| [サーバー](https://github.com/awop-work/awop-ops/actions/runs/49507871797) | `control-plane-dfe9cd512cc3-533be4d791294f76` | DB移行4件を適用。再検査で未適用なし。資格情報の参照は9件。 |
| [Web](https://github.com/awop-work/awop-ops/actions/runs/49511759471) | `web-368fa29b9ea3-3dcc05afffbe1b74` | 追加設定の移行に成功。資格情報の参照と書き込み例外はいずれも0件。 |

専用Runnerが両配布の全ジョブを実行した。各試行と確定した配布記録、配布用Macとホストの検証一覧のSHA-256、実効定義と配布した定義を照合した。切り替え後の実行ファイルと作業場所も稼働版に一致した。Stagingホスト内でWebの `/` とサーバーの `/api/health` は直接接続とHTTPS入口の両方でHTTP 200を返した。導入中の印と配布による受付停止は残っていない。

## Findings

両サービスで旧版整理の警告が出た。直前の成功版には検証一覧と導入時の照合記録がなく、`cleanup-releases.sh` の削除条件を満たさない。成功版のうち一覧の照合値があるのは、サーバー45版中1版、Web 40版中1版で、いずれも稼働版。配布前の[調査](./20261215T071837Z-R2-W02-staging-inventory-coordinator-attempt-01.md)で版名の形式が一致した89件に今回の2版が加わり、計91件となった。旧版は削除していない。

既存のGitHubログイン用設定を保持し、鍵の新設・交換は行っていない。サーバーの `dfe9cd512cc3` は `main.rs` でログイン用の参照を連携情報の暗号鍵から除外する。Stagingには専用鍵の指定がないため、この鍵を必要とするGitHubリポジトリ連携は無効。実際のGitHubログインや外部端末からのアクセスは試していない。

## Follow-up

復旧用の旧サービス設定は管理者専用の退避先に保持した。旧リリースは次の配布時に再判定する。検証記録のない旧版を自動削除の対象に加えない。
