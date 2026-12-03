# Remote Cancel結果再送の境界

- Task: AWOP-07-12-R6
- Worker: coordinator
- Outcome: 調査継続
- Execution Repository: runner、control-plane

## 確認

Runnerの結果送信はCredentialで認証されるが、現在のSession IDをResult Routeへ渡していない。Control Planeは期限切れや旧attemptを既存Resultとの一致確認より先に拒否するため、応答消失後の受理済みResultと未受理Resultを同じstale応答から区別できない。既存の一致Result処理は成功後の処理も実行するため、単に判定順を変えて読取専用の確認とみなすこともできない。

同一Resultの保存・通知対応、現行Sessionの認可、再接続後の再照合とJournalの不変性を一緒に満たす必要がある。現在のRunner限定Scopeだけで完全な復旧を保証できる根拠は得られていない。対象ソースと既存の再現結果を追加し、Task分解を再評価した。Jevの評価と追加確認の両方は低確信度で、独立したコード確認でも依存境界が未解決である。

## 検証

既存のローカル再現と現行ソースを照合した。今回、DB接続、実Git操作、外部サービスへの接続は行っていない。
