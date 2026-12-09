# AWOP-10-02-C0 Rust Control Plane配布の通し試験

- Worker: coordinator
- Attempt: 改訂6の受け入れ
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-05T08:33:18Z

## 検証

現行のローカル模擬ホストで、Rust Control Planeのマイグレーション計画、適用、起動、再確認を通す既存試験1件が成功した。所要約292秒。前回の12件とは別の試験。 [Worker報告](20261205T083318Z-slot-1-attempt-06.md)

- 古い計画、受付停止が未確認、排出の未完了、サービスの停止失敗では、マイグレーションと公開切替に進まない。
- 適用後の再確認に失敗すると、配布成功として記録しない。
- 正常なStagingの記録を照合し、模擬本番への受け渡しでRelease IDとアーカイブの内容が同一であることを確認した。

## Follow-up

実VPSと稼働中DBの検証は未実施。

## 変更Path

なし。
