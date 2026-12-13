# 第2リリースの一般Task復旧試験とコードグラフの初期表示

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-11T01:41:23Z

## 実行結果

第2リリースの公開前に、通常起動したMacのRunnerで、Stagingの一般Taskが通信断から安全に再開できることを確認する。コードグラフは全体から開き、選んだファイルや関数に入る線と出る線を、直接の相手とともに強調する方針を記録した。

## 変更Path

- `requirements-phase-2-draft.md`
- `requirements/15-second-release.md`
- `requirements-draft.md`

## 検証

復旧条件を第12章のAC-08に、グラフで表示する関係を第8章§13.3に照合した。検討稿・第15章・要件目次の参照を確認した。

## Follow-up

Stagingの実機試験は未実施。コードグラフは実装した画面で、同名の関数を区別できるか、直接の関係を両方向にたどれるかを確かめて表示を調整する。
