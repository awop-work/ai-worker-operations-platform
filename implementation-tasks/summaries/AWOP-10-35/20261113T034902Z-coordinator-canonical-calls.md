# 内部の中継と別名の整理

- Backup、Execution、Explore、Validation、Cancel、Task Plan、Command Outbox、Map、Claimの中継関数や未使用別名を取り除き、利用元を既存実装へ直接接続した。Transaction用の独立した入口は保持した。
- 検証: 対象を含む広範なTypeScript型検査、対象のESLint、関連する既存テスト153件、`git diff --check`が成功。適用した21ファイルが検証内容と一致した。
- 実DBを使う競合・復旧確認は横断検証で行う。
