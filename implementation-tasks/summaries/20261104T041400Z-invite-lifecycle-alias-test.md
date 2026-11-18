# Invite Lifecycleの途中確認

- 途中の変更に対し、既存のInvite Lifecycle unit testをTypeScript path aliasを有効にして実行した。15件成功、失敗・skipなし。
- 実装内には独自エラーfamilyと直接の応答判定が残っており、この結果だけでは移行完了を示さない。実DB、メール、ブラウザー、ソケットは使用していない。
