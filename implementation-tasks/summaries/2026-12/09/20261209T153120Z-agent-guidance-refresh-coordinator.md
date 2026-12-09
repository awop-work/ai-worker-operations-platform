# リポジトリ作業指示を現行の実装に合わせる

- 担当はCoordinator。結果は `completed`。更新時刻は `2026-12-09T15:31:20Z`。

## 実行結果

- `runner`、`web`、`protocol` の `AGENTS.md` で、開発Agentの起動方法を共通基盤のMakeコマンドに更新した。
- `control-plane` の `AGENTS.md` からNodeNextの記述を削った。RunnerとProtocolでは、RustとTypeScriptの検証先を現行のCIと照合した。
- `spec` の `AGENTS.md` は業務ライブラリを含むリポジトリ境界を参照するようにした。作業指示の参照先を更新し、B-09のTypeScriptに関する段落を当時の判断として明示した。

## 検証

各リポジトリの `git diff --check`、コマンドと参照先、B-09の設定値7件を確認した。仕様の決定事項チェック2件の診断は、変更前と一致した。
