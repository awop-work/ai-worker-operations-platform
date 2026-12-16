# R2-W03の依存更新と構成マップの結合確認

- Worker: coordinator
- Attempt: 手動記録 01
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-15T06:58:36Z

## 実行結果

[Repository Map #5](https://github.com/awop-work/awop-repository-map/pull/5) と [Workflow #5](https://github.com/awop-work/awop-workflow/pull/5) をこの順に main へマージし、各作業ツリーに取り込んだ。Control Plane は両方の確定版と Protocol #30、Project Access を採用した。Control Plane の変更は R2-W03 の作業ブランチ（`3a3eecd753`）にあり、まだマージしていない。

## 変更Path

- awop-repository-map `deb3d90ea8`、awop-workflow `e6de22f913` は各リポジトリの `Cargo.toml` と `Cargo.lock` のみ。
- awop-control-plane はルートとクレートの依存定義、ロック、`.cargo/config.toml`、`vendor/` の3ライブラリ、`crates/awop-control-plane/contracts/operations.json` と `tests/http_contract.rs` を更新。

## 検証

- [Mapの検証](./20261215T060837Z-R2-W03-pin-map-slot-1-attempt-01.md)では34件、[Workflowの検証](./20261215T061941Z-R2-W03-pin-workflow-slot-1-attempt-01.md)では87件に合格。Workflow の専用PostgreSQL試験では最初に前提行が足りず2件失敗した。既存の初期データを適用後、6件すべてに合格した。
- 2件ともCI成功。開始時、PR作成後、マージ後、取り込み後に `git status --short --untracked-files=all` でステージ済み・未ステージ・未追跡の差分なし。両方とも取り込み後のHEADがマージコミットと一致した。
- [Control Planeの検証](./20261215T063600Z-R2-W03-pin-control-plane-slot-1-attempt-01.md)と合わせて、`cargo tree --locked --offline`、依存の固定先、同梱した170ファイルのチェックサムを照合。Protocol `252293591e` の17定義と137操作が一致した。契約試験5件、通常試験117件とClippyに合格。既定で91件を除外。未実装の追加20操作を含む38操作はHTTP 501、未登録の経路は404だった。
- 専用DBの `map_history_http` で移行前後の認可、改名、履歴の保持を確認した。同じ固定依存を使った試験用の複製で4版を保存し、履歴APIの応答を Web `368fa29b9e` に渡した。増分・変更なしの版を含め、各版のパス、読み込み元、呼び出し先が一致した。

## Findings

依存の更新と履歴の結合試験は完了した。受領・優先度、顧客報告などの新しい操作はサーバー実装を別に要する。

## Follow-up

サーバー側の変更はR2-W03の機能変更と合わせてPRに含める。専用DBでの結果とStagingの配布結果を分けて追跡する。
