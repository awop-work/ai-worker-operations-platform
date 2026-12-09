# Runner向け公開POSTの移植調査

- Worker　Coordinator
- Attempt　旧公開入口の処理選択と配布版のHTTP・DB結果を比較
- Outcome　partial
- Execution Repository　spec
- Updated At　2026-12-01T09:49:00Z

旧Runner向けPOST 30操作が配布Rustにも登録されていることを確認した。6つの公開入口の処理先選択・委譲を照合し、部分照合はControl Plane 434、Runner 88の計522ソースになった。実DBを使った比較で、旧版が受理した復元世代ゼロの小数・指数表記を、Rust版の受領可否の同期が400で拒否することを確認した。通常の整数表記は両版で200だった。

[移植計画の調査結果](../../../../../awop-rust-migration-plan-20261122.md#103-配布rust版の移植漏れと互換性)
