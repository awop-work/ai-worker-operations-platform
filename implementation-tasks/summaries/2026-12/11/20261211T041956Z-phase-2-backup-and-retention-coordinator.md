# 第2リリースのS3導入とバックアップ間隔

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-11T04:19:56Z

## 実行結果

東京のAmazon S3 Standardをバックアップ先として導入する要件を第15章に収録した。既存の復旧目標と保管料を踏まえ、本番は12時間間隔と直近5回の成功分の保持を採用する。Stagingは検証時に手動で実行する。

## 変更Path

- `requirements-phase-2-draft.md`
- `requirements/15-second-release.md`
- `requirements-draft.md`

## 検証

第1リリースの保存・復元要件、バックアップの正式チケットと運用手順、Control Planeの `82266be` にある定期取得と暗号化ファイルの出力処理を照合した。保管料は[AWS公式の東京リージョンの例](https://aws.amazon.com/jp/cdp/backup-image/)に基づいて試算した。

## Findings

本番データの暗号化後の容量は未計測。試算は5世代が同じサイズという仮定を置いた。実S3への転送、保存した世代との照合、隔離環境での復元は導入時の検証項目とした。

## Follow-up

バックアップ取得後に削除したProjectが復元で戻らないことを確かめる試験について、第2リリースの公開との順序を決める。
