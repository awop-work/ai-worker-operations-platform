# 改善解析の実行先とS3復元の公開条件

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-11T04:35:07Z

## 実行結果

手動の改善解析は、ボタンを押したProject Admin本人のRunnerで実行する。対象Projectに保存した差し戻し当時の契約と評価・検証結果を使う。元のTaskの担当者の接続は必要としない。

本番公開前にStagingで行う通常の復元試験には、実S3へのバックアップ後に削除したProjectが復元されないことの確認を含めた。残した検証用Projectのデータと添付が読めることも公開条件とした。

## 変更Path

- `requirements-phase-2-draft.md`
- `requirements/15-second-release.md`
- `requirements-draft.md`

## 検証

第1リリースの保存範囲と、Control Planeの `82266be` における再計画時の失敗結果の照合を確認した。復元条件はAC-17とRust移植の引き渡し記録を参照した。要件3文書のローカル参照341件と空白を確認した。

## Follow-up

会話ログとエラーログについて、利用者が追加で調べたい場面と閲覧者を確認する。実S3による復元の確認は公開前の作業として残る。
